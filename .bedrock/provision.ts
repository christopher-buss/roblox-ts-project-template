import { provision } from "@bedrock-rbx/core";

import { createEmitter } from "./codegen/emitter.ts";
import { runStageAsync } from "./run-stage.ts";

await runStageAsync(
	"provision",
	async ({ environment, flags, interruptGraceEnd, project, signal }) => {
		return provision({
			config: project.config,
			emit: createEmitter(project.config),
			environment,
			failOnOutOfBandEdit: flags.failOnOutOfBandEdit,
			interruptGraceEnd,
			...(flags.live === undefined ? {} : { live: flags.live }),
			plugins: project.plugins,
			signal,
		});
	},
);
