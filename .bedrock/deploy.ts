// `bedrock deploy` runs this script in place of its own pipeline, so that
// codegen uses the TypeScript emitter in ./codegen.ts. The CLI does not run
// .bedrock/build.ts when this script exists; the build step is passed here.
import { deploy } from "@bedrock-rbx/core";

import { build } from "./build-place.ts";
import { createEmitter } from "./codegen.ts";
import { runStageAsync } from "./run-stage.ts";

await runStageAsync("deploy", async ({ environment, flags, interruptGraceEnd, project, signal }) =>
	deploy({
		...flags,
		build,
		config: project.config,
		emit: createEmitter(project.config),
		environment,
		interruptGraceEnd,
		plugins: project.plugins,
		signal,
	}),
);
