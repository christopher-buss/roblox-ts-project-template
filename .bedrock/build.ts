// `bedrock build`, `provision` and `publish` run this script. `bedrock deploy`
// runs `.bedrock/deploy.ts`, which passes the same build step to `deploy()`.
import { getEnvironment } from "@bedrock-rbx/core";

import { build } from "./build-place.ts";

const environment = getEnvironment();
if (!environment.success) {
	throw new Error(`cannot resolve environment: ${environment.err.kind}`);
}

await build({ environment: environment.data });
