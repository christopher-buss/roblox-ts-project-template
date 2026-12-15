import type { Config, Emitter } from "@bedrock-rbx/core";

import { COMMERCE_SPECS, commerceFile } from "./commerce-file.ts";
import { resolveEnvironments } from "./environments.ts";
import { gameFile } from "./game-file.ts";
import { placesFile } from "./places-file.ts";

export function createEmitter(config: Config): Emitter {
	return ({ environments: states }) => {
		const environments = resolveEnvironments(config, states);
		return [
			gameFile(environments),
			placesFile(environments),
			...COMMERCE_SPECS.map((spec) => commerceFile(config, environments, spec)),
		];
	};
}
