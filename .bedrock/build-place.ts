import type { BuildStep } from "@bedrock-rbx/core";

import { spawn } from "node:child_process";
import process from "node:process";

type Command = ReadonlyArray<string>;

const STEPS_BY_ENVIRONMENT: Readonly<Record<string, ReadonlyArray<Command>>> = {
	development: [
		["pnpm", "exec", "rbxtsc", "--verbose"],
		["rojo", "build", "./default.project.json", "--output", "place.rbxl"],
	],
	production: [
		["pnpm", "prod:build"],
		["rojo", "build", "./build.project.json", "--output", "place.rbxl"],
	],
};

async function runAsync(environment: string, [command, ...parameters]: Command): Promise<void> {
	if (command === undefined) {
		return;
	}

	return new Promise((resolve, reject) => {
		const child = spawn(command, parameters, {
			// The prod:build script sets NODE_ENV without exporting it.
			env: environment === "production" ? { ...process.env, NODE_ENV: "production" } : process.env,
			// pnpm is a .cmd shim on Windows, which spawn only resolves through a shell.
			shell: process.platform === "win32",
			stdio: "inherit",
		});
		child.on("error", reject);
		child.on("close", (code) => {
			if (code === 0) {
				resolve();
				return;
			}

			reject(new Error(`${command} ${parameters.join(" ")} exited with code ${code ?? "signal"}`));
		});
	});
}

/**
 * Compiles the code and builds `place.rbxl`, the file every place in
 * `bedrock.config.ts` publishes. A deploy runs this after codegen writes
 * `src/shared/bedrock`, so the build includes the new IDs.
 */
export const build: BuildStep = async ({ environment }) => {
	const steps = STEPS_BY_ENVIRONMENT[environment];
	if (steps === undefined) {
		throw new Error(`no build steps for environment "${environment}"`);
	}

	for (const step of steps) {
		await runAsync(environment, step);
	}
};
