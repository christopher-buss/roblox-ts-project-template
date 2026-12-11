import { getEnvironment } from "@bedrock-rbx/core";
import { spawnSync } from "node:child_process";
import process from "node:process";

const BUILD_STEPS: Record<string, ReadonlyArray<ReadonlyArray<string>>> = {
	development: [
		["pnpm", "exec", "rbxtsc", "--verbose"],
		["rojo", "build", "./default.project.json", "--output", "place.rbxl"],
	],
	production: [
		["pnpm", "prod:build"],
		["rojo", "build", "./build.project.json", "--output", "place.rbxl"],
	],
};

const environment = getEnvironment();
if (!environment.success) {
	throw new Error(`cannot resolve environment: ${environment.err.kind}`);
}

const steps = BUILD_STEPS[environment.data];
if (steps === undefined) {
	throw new Error(`no build steps for environment "${environment.data}"`);
}

for (const [command, ...parameters] of steps) {
	// pnpm is a .cmd shim on Windows, which spawn only resolves through a shell.
	const result = spawnSync(command, parameters, {
		// The prod:build script sets NODE_ENV without exporting it.
		env: environment.data === "production" ? { ...process.env, NODE_ENV: "production" } : process.env,
		shell: process.platform === "win32",
		stdio: "inherit",
	});
	if (result.error !== undefined) {
		throw result.error;
	}

	if (result.status !== 0) {
		throw new Error(`${command} ${parameters.join(" ")} exited with code ${result.status ?? "signal"}`);
	}
}
