// `bedrock provision` runs this script in place of its own pipeline, so that
// codegen uses the TypeScript emitter in ./codegen.ts. Provision publishes no
// place, so it takes no build step and no spend flags.
import { provision } from "@bedrock-rbx/core";

import { createEmitter } from "./codegen.ts";
import { runStageAsync } from "./run-stage.ts";

await runStageAsync("provision", async ({ environment, flags, interruptGraceEnd, project, signal }) =>
	provision({
		config: project.config,
		emit: createEmitter(project.config),
		environment,
		failOnOutOfBandEdit: flags.failOnOutOfBandEdit,
		interruptGraceEnd,
		...(flags.live === undefined ? {} : { live: flags.live }),
		plugins: project.plugins,
		signal,
	}),
);
