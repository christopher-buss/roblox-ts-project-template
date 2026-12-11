import { deploy } from "@bedrock-rbx/core";

import { build } from "./build-place.ts";
import { createEmitter } from "./codegen.ts";
import { runStageAsync } from "./run-stage.ts";

await runStageAsync("deploy", async ({ environment, flags, interruptGraceEnd, project, signal }) =>
	deploy({
		...flags,
		// The CLI skips build.ts when this override exists.
		build,
		config: project.config,
		emit: createEmitter(project.config),
		environment,
		interruptGraceEnd,
		plugins: project.plugins,
		signal,
	}),
);
