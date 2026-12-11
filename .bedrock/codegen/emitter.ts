import type { CodegenFile, Config, Emitter, StatesByEnvironment } from "@bedrock-rbx/core";

import { COMMERCE_SPECS, commerceFile } from "./commerce-file.ts";
import { resolveEnvironments } from "./environments.ts";
import { gameFile } from "./game-file.ts";
import { placesFile } from "./places-file.ts";

export function generateFiles(
	config: Config,
	states: StatesByEnvironment,
): ReadonlyArray<CodegenFile> {
	const environments = resolveEnvironments(config, states);
	return [
		gameFile(environments),
		placesFile(environments),
		...COMMERCE_SPECS.map((spec) => commerceFile(config, environments, spec)),
	];
}

export function createEmitter(config: Config): Emitter {
	return ({ environments }) => generateFiles(config, environments);
}
