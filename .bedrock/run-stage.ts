// Shared runner for the `.bedrock/<command>.ts` overrides. The CLI spawns an
// override in place of its own pipeline and passes its flags on in argv.
import { getEnvironment, loadProjectAsync, serializeStateFile } from "@bedrock-rbx/core";
import type { DeployedState, DeployError, LoadedProject, LiveCheckOptions, Result } from "@bedrock-rbx/core";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

const EXIT_CODES = { SIGINT: 130, SIGTERM: 143 } as const;

/** Flags the CLI passes on to an override. */
export interface StageFlags extends LiveCheckOptions {
	readonly allowSpend: boolean;
	readonly confirmNoBadge: ReadonlyArray<string>;
}

/** What a stage gets to run with. */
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

/**
 * Describes an error with every nested `cause` and `message`, so the reader
 * sees the reason and not only the kind.
 *
 * @param value - The error.
 * @returns The description.
 */
function describe(value: unknown): string {
	if (value instanceof Error) {
		const cause = value.cause === undefined ? "" : `\n  caused by: ${describe(value.cause)}`;
		return `${value.message}${cause}`;
	}

	if (typeof value === "object" && value !== null) {
		const { cause, ...rest } = value as { readonly cause?: unknown };
		const own = JSON.stringify(rest, (_, field: unknown) => (typeof field === "bigint" ? String(field) : field));
		return cause === undefined ? own : `${own}\n  caused by: ${describe(cause)}`;
	}

	return String(value);
}

/**
 * Writes the State that a failed State write did not save, to the file the
 * CLI uses, so `bedrock state push` can save it later.
 *
 * @param environment - The environment.
 * @param err - The failed State write.
 */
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
	} catch (exception) {
		process.stderr.write(`unsaved state dump failed (${file}): ${describe(exception)}\n`);
		return;
	}

	process.stderr.write(`unsaved state written to ${file}; push it with: bedrock state push --env ${environment}\n`);
}

/**
 * Loads the project, runs one stage, and sets the exit code. Like the CLI, the
 * first SIGINT or SIGTERM starts an Interrupt, so the stage still writes
 * State; the second ends the grace period at once.
 *
 * @param command - The CLI command name, used in error messages.
 * @param run - Runs the stage.
 */
export async function runStageAsync(
	command: string,
	run: (inputs: StageInputs) => Promise<Result<DeployedState, DeployError>>,
): Promise<void> {
	function fail(message: string): void {
		process.stderr.write(`bedrock ${command}: ${message}\n`);
		process.exitCode = 1;
	}

	const { configFile, flags } = parseFlags();
	const environment = getEnvironment();
	const loaded = await loadProjectAsync(configFile === undefined ? {} : { configFile });

	if (!environment.success) {
		fail(`cannot resolve the environment: ${environment.err.kind}`);
		return;
	}

	if (!loaded.success) {
		fail(`cannot load bedrock.config.ts: ${describe(loaded.err)}`);
		return;
	}

	const interrupt = new AbortController();
	const graceEnd = new AbortController();
	let received: keyof typeof EXIT_CODES | undefined;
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

	let result: Result<DeployedState, DeployError>;
	try {
		result = await run({
			environment: environment.data,
			flags,
			interruptGraceEnd: graceEnd.signal,
			project: loaded.data,
			signal: interrupt.signal,
		});
	} finally {
		for (const [name, listener] of listeners) {
			process.off(name, listener);
		}
	}

	if (!result.success) {
		fail(`${command} of "${environment.data}" failed: ${describe(result.err)}`);
		if (result.err.kind === "stateWriteFailed") {
			await dumpUnsavedStateAsync(environment.data, result.err);
		}
	}

	if (received !== undefined) {
		process.exitCode = EXIT_CODES[received];
	}
}
