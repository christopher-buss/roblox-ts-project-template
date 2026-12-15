import { codegenViewOf, findResource, realValue } from "@bedrock-rbx/core";
import type {
	CodegenFile,
	CodegenView,
	ResourceCurrentState,
	ResourceKey,
} from "@bedrock-rbx/core";

import type { Environment } from "./environments.ts";
import { sortedKeys } from "./names.ts";
import { file, gameImport, HEADER, table } from "./table.ts";

type PlaceView = CodegenView<ResourceCurrentState<"place">>;

function placeView(environment: Environment, key: ResourceKey): PlaceView | undefined {
	const { state } = environment;
	if (state === undefined) {
		return undefined;
	}

	const resource = findResource(state.resources, { key, kind: "place" });
	return resource === undefined ? undefined : codegenViewOf(state, resource);
}

function placeFields(
	environment: Environment,
	key: ResourceKey,
): ReadonlyArray<string> | undefined {
	const place = environment.resolved.places?.[key];
	if (place?.placeId === undefined) {
		return;
	}

	const view = placeView(environment, key);
	const name =
		(view === undefined ? undefined : realValue(view.displayName)) ?? place.displayName ?? "";
	const description =
		(view === undefined ? undefined : realValue(view.description)) ?? place.description ?? "";

	return [
		`name: ${JSON.stringify(name)},`,
		`description: ${JSON.stringify(description)},`,
		`placeId: ${JSON.stringify(place.placeId)},`,
	];
}

export function placesFile(environments: ReadonlyArray<Environment>): CodegenFile {
	const keys = [
		...new Set(environments.flatMap((environment) => sortedKeys(environment.resolved.places))),
	].sort();
	const body = table({ environments, fields: placeFields, keys, metadata: "PlaceMetadata" });

	return file("places.ts", [
		HEADER,
		"",
		...(keys.length === 0 ? [] : [gameImport(body.hasMissing), ""]),
		"export interface PlaceMetadata {",
		"\treadonly description: string;",
		"\treadonly name: string;",
		"\treadonly placeId: string;",
		"}",
		"",
		"export const Places = {",
		...body.lines,
		"} as const;",
		"",
		"export type PlaceName = keyof typeof Places;",
	]);
}
