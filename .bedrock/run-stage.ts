import { getEnvironment, loadProjectAsync, serializeStateFile } from "@bedrock-rbx/core";
import type {
	DeployedState,
	DeployError,
	LiveCheckOptions,
	LoadedProject,
	Result,
} from "@bedrock-rbx/core";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

const ExitCode = { SIGINT: 130, SIGTERM: 143 } as const;

type Signal = keyof typeof ExitCode;

export interface StageFlags extends LiveCheckOptions {
	readonly allowSpend: boolean;
	readonly confirmNoBadge: ReadonlyArray<string>;
}

interface Interrupts {
	readonly dispose: () => void;
	readonly graceEnd: AbortSignal;
	readonly received: () => Signal | undefined;
	readonly signal: AbortSignal;
}

interface Stage {
	readonly environment: string;
	readonly flags: StageFlags;
	readonly project: LoadedProject;
}

export interface StageInputs {
	readonly environment: string;
	readonly flags: StageFlags;
	readonly interruptGraceEnd: AbortSignal;
	readonly project: LoadedProject;
	readonly signal: AbortSignal;
}

function parseFlags(): { readonly configFile: string | undefined; readonly flags: StageFlags } {
	const { values } = parseArgs({
		options: {
			"allow-spend": { type: "boolean" },
			"config": { type: "string" },
			"confirm-no-badge": { multiple: true, type: "string" },
			"env": { type: "string" },
			"fail-on-out-of-band-edit": { type: "boolean" },
			"live": { type: "boolean" },
			"no-live": { type: "boolean" },
		},
		strict: false,
	});
	const confirmNoBadge = values["confirm-no-badge"];

	return {
		configFile: typeof values.config === "string" ? values.config : undefined,
		flags: {
			allowSpend: values["allow-spend"] === true,
			confirmNoBadge: Array.isArray(confirmNoBadge) ? confirmNoBadge.map(String) : [],
			failOnOutOfBandEdit: values["fail-on-out-of-band-edit"] === true,
			...(values.live === true ? { live: true } : {}),
			...(values["no-live"] === true ? { live: false } : {}),
		},
	};
}

function describe(value: unknown): string {
	if (value instanceof Error) {
		const cause = value.cause === undefined ? "" : `\n  caused by: ${describe(value.cause)}`;
		return `${value.message}${cause}`;
	}

	if (typeof value === "object" && value !== null) {
		const { cause, ...rest } = value as { readonly cause?: unknown };
		const own = JSON.stringify(rest, (_, field: unknown) => {
			return typeof field === "bigint" ? String(field) : field;
		});
		return cause === undefined ? own : `${own}\n  caused by: ${describe(cause)}`;
	}

	return String(value);
}

async function dumpUnsavedStateAsync(
	environment: string,
	err: Extract<DeployError, { kind: "stateWriteFailed" }>,
): Promise<void> {
	if (err.unrecorded.length > 0) {
		const named = err.unrecorded.map((resource) => `${resource.kind}.${resource.key}`);
		process.stderr.write(`applied but not recorded: ${named.join(", ")}\n`);
	}

	const directory = path.join(process.cwd(), ".bedrock", "recovery");
	const file = path.join(directory, `${environment}.json`);
	try {
		await mkdir(directory, { recursive: true });
		await writeFile(file, serializeStateFile(err.unsavedState));
	} catch (err_) {
		process.stderr.write(`unsaved state dump failed (${file}): ${describe(err_)}\n`);
		return;
	}

	process.stderr.write(
		`unsaved state written to ${file}; push it with: bedrock state push --env ${environment}\n`,
	);
}

function listenForInterrupts(): Interrupts {
	const interrupt = new AbortController();
	const graceEnd = new AbortController();
	let received: Signal | undefined;
	const listeners = (["SIGINT", "SIGTERM"] as const).map((name) => {
		const listener = (): void => {
			if (received === undefined) {
				received = name;
				interrupt.abort(new Error(`received ${name}`));
				return;
			}

			graceEnd.abort();
		};

		process.on(name, listener);
		return [name, listener] as const;
	});

	return {
		dispose: () => {
			for (const [name, listener] of listeners) {
				process.off(name, listener);
			}
		},
		graceEnd: graceEnd.signal,
		received: () => received,
		signal: interrupt.signal,
	};
}

async function loadStageAsync(): Promise<Stage | string> {
	const { configFile, flags } = parseFlags();
	const environment = getEnvironment();
	const loaded = await loadProjectAsync(configFile === undefined ? {} : { configFile });

	if (!environment.success) {
		return `cannot resolve the environment: ${environment.err.kind}`;
	}

	if (!loaded.success) {
		return `cannot load bedrock.config.ts: ${describe(loaded.err)}`;
	}

	return { environment: environment.data, flags, project: loaded.data };
}

async function reportFailureAsync(
	command: string,
	environment: string,
	err: DeployError,
): Promise<void> {
	process.stderr.write(
		`bedrock ${command}: ${command} of "${environment}" failed: ${describe(err)}\n`,
	);
	process.exitCode = 1;
	if (err.kind === "stateWriteFailed") {
		await dumpUnsavedStateAsync(environment, err);
	}
}

export async function runStageAsync(
	command: string,
	run: (inputs: StageInputs) => Promise<Result<DeployedState, DeployError>>,
): Promise<void> {
	const stage = await loadStageAsync();
	if (typeof stage === "string") {
		process.stderr.write(`bedrock ${command}: ${stage}\n`);
		process.exitCode = 1;
		return;
	}

	const interrupts = listenForInterrupts();
	let result: Result<DeployedState, DeployError>;
	try {
		result = await run({
			...stage,
			interruptGraceEnd: interrupts.graceEnd,
			signal: interrupts.signal,
		});
	} finally {
		interrupts.dispose();
	}

	if (!result.success) {
		await reportFailureAsync(command, stage.environment, result.err);
	}

	const received = interrupts.received();
	if (received !== undefined) {
		process.exitCode = ExitCode[received];
	}
}
