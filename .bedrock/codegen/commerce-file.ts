import { codegenViewOf, findResource, realValue } from "@bedrock-rbx/core";
import type {
	BedrockState,
	CodegenFile,
	Config,
	ResourceCurrentState,
	ResourceKey,
} from "@bedrock-rbx/core";

import type { Environment } from "./environments.ts";
import { numericLiteral, sortedKeys, withoutSuffix } from "./names.ts";
import { file, gameImport, HEADER, table } from "./table.ts";
import type { Table } from "./table.ts";

type CommerceKind = "badge" | "developerProduct" | "gamePass";

interface CommerceSpec {
	readonly exportName: string;
	readonly idField: string;
	readonly idTableName: string;
	readonly interfaceName: string;
	readonly kind: CommerceKind;
	readonly nameAlias: string;
	readonly path: string;
	readonly suffixes: ReadonlyArray<string>;
}

interface Found {
	readonly resource: ResourceCurrentState<CommerceKind>;
	readonly state: BedrockState;
}

export const COMMERCE_SPECS: ReadonlyArray<CommerceSpec> = [
	{
		exportName: "Badges",
		idField: "badgeId",
		idTableName: "Badge",
		interfaceName: "BadgeMetadata",
		kind: "badge",
		nameAlias: "BadgeName",
		path: "badges.ts",
		suffixes: ["badge"],
	},
	{
		exportName: "GamePasses",
		idField: "gamePassId",
		idTableName: "GamePass",
		interfaceName: "GamePassMetadata",
		kind: "gamePass",
		nameAlias: "GamePassName",
		path: "gamepasses.ts",
		suffixes: ["game-pass", "gamepass", "pass"],
	},
	{
		exportName: "Products",
		idField: "productId",
		idTableName: "Product",
		interfaceName: "ProductMetadata",
		kind: "developerProduct",
		nameAlias: "ProductName",
		path: "products.ts",
		suffixes: ["developer-product", "product"],
	},
];

function commerceId(resource: ResourceCurrentState<CommerceKind>): string {
	switch (resource.kind) {
		case "badge": {
			return resource.outputs.badgeId;
		}
		case "developerProduct": {
			return resource.outputs.productId;
		}
		case "gamePass": {
			return resource.outputs.assetId;
		}
	}
}

function configuredKeys(config: Config, kind: CommerceKind): ReadonlyArray<ResourceKey> {
	switch (kind) {
		case "badge": {
			return sortedKeys(config.badges);
		}
		case "developerProduct": {
			return sortedKeys(config.products);
		}
		case "gamePass": {
			return sortedKeys(config.passes);
		}
	}
}

function findCommerce(
	environment: Environment,
	key: ResourceKey,
	kind: CommerceKind,
): Found | undefined {
	const { state } = environment;
	const resource = state === undefined ? undefined : findResource(state.resources, { key, kind });
	return state === undefined || resource === undefined ? undefined : { resource, state };
}

function metadataFields(
	spec: CommerceSpec,
	{ resource, state }: Found,
	key: ResourceKey,
): ReadonlyArray<string> {
	// Read real values so a redacted name or price never reaches the game.
	const view = codegenViewOf(state, resource);
	const price = "price" in view ? realValue(view.price) : undefined;

	return [
		`name: ${JSON.stringify(realValue(view.name))},`,
		...[
			`${spec.idField}: ${spec.idTableName}.${withoutSuffix(key, spec.suffixes)},`,
			`description: ${JSON.stringify(realValue(view.description))},`,
			`key: ${JSON.stringify(key)},`,
			...(spec.kind === "badge"
				? []
				: [`price: ${price === undefined ? "undefined" : numericLiteral(price)},`]),
		].sort(),
	];
}

function interfaceLines(spec: CommerceSpec): ReadonlyArray<string> {
	return [
		`export interface ${spec.interfaceName} {`,
		...[
			`\treadonly ${spec.idField}: ${spec.idTableName};`,
			"\treadonly description: string;",
			"\treadonly key: string;",
			"\treadonly name: string;",
			...(spec.kind === "badge" ? [] : ["\treadonly price: number | undefined;"]),
		].sort(),
		"}",
	];
}

function commerceTables(
	keys: ReadonlyArray<ResourceKey>,
	environments: ReadonlyArray<Environment>,
	spec: CommerceSpec,
): { readonly ids: Table; readonly metadata: Table } {
	const propertyName = (key: ResourceKey): string => withoutSuffix(key, spec.suffixes);

	const ids = table({
		environments,
		fields: (environment, key) => {
			const found = findCommerce(environment, key, spec.kind);
			return found === undefined ? undefined : JSON.stringify(commerceId(found.resource));
		},
		keys,
		propertyName,
	});
	const metadata = table({
		environments,
		fields: (environment, key) => {
			const found = findCommerce(environment, key, spec.kind);
			return found === undefined ? undefined : metadataFields(spec, found, key);
		},
		keys,
		metadata: spec.interfaceName,
		propertyName,
	});

	return { ids, metadata };
}

export function commerceFile(
	config: Config,
	environments: ReadonlyArray<Environment>,
	spec: CommerceSpec,
): CodegenFile {
	const keys = configuredKeys(config, spec.kind);
	const { ids, metadata } = commerceTables(keys, environments, spec);

	return file(spec.path, [
		HEADER,
		"",
		...(keys.length === 0 ? [] : [gameImport(ids.hasMissing || metadata.hasMissing), ""]),
		`export const ${spec.idTableName} = {`,
		...ids.lines,
		"} as const;",
		"",
		`export type ${spec.idTableName} = ValueOf<typeof ${spec.idTableName}>;`,
		"",
		...interfaceLines(spec),
		"",
		`export const ${spec.exportName} = {`,
		...metadata.lines,
		"} as const;",
		"",
		`export type ${spec.nameAlias} = keyof typeof ${spec.exportName};`,
	]);
}
