// `bedrock build` spawns this file; `bedrock deploy` uses deploy.ts instead.
import { getEnvironment } from "@bedrock-rbx/core";

import { build } from "./build-place.ts";

const environment = getEnvironment();
if (!environment.success) {
	throw new Error(`cannot resolve environment: ${environment.err.kind}`);
}

await build({ environment: environment.data });
