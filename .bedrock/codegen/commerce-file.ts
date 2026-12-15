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
	readonly idTableName: string;
	readonly kind: CommerceKind;
	readonly suffixes: ReadonlyArray<string>;
}

interface Found {
	readonly resource: ResourceCurrentState<CommerceKind>;
	readonly state: BedrockState;
}

export const COMMERCE_SPECS: ReadonlyArray<CommerceSpec> = [
	{ exportName: "Badges", idTableName: "Badge", kind: "badge", suffixes: ["badge"] },
	{
		exportName: "GamePasses",
		idTableName: "GamePass",
		kind: "gamePass",
		suffixes: ["game-pass", "gamepass", "pass"],
	},
	{
		exportName: "Products",
		idTableName: "Product",
		kind: "developerProduct",
		suffixes: ["developer-product", "product"],
	},
];

function idField({ idTableName }: CommerceSpec): string {
	return `${idTableName.charAt(0).toLowerCase()}${idTableName.slice(1)}Id`;
}

function interfaceName({ idTableName }: CommerceSpec): string {
	return `${idTableName}Metadata`;
}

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
	if (state === undefined) {
		return undefined;
	}

	const resource = findResource(state.resources, { key, kind });
	return resource === undefined ? undefined : { resource, state };
}

function priceLiteral(price: number | undefined): string {
	return price === undefined ? "undefined" : numericLiteral(price);
}

function metadataFields(
	spec: CommerceSpec,
	{ resource, state }: Found,
	key: ResourceKey,
): ReadonlyArray<string> {
	// Read real values so a redacted name or price never reaches the game.
	const view = codegenViewOf(state, resource);

	return [
		`name: ${JSON.stringify(realValue(view.name))},`,
		...[
			`${idField(spec)}: ${spec.idTableName}.${withoutSuffix(key, spec.suffixes)},`,
			`description: ${JSON.stringify(realValue(view.description))},`,
			`key: ${JSON.stringify(key)},`,
			...("price" in view ? [`price: ${priceLiteral(realValue(view.price))},`] : []),
		].sort(),
	];
}

function interfaceLines(spec: CommerceSpec): ReadonlyArray<string> {
	return [
		`export interface ${interfaceName(spec)} {`,
		...[
			`\treadonly ${idField(spec)}: ${spec.idTableName};`,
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
		metadata: interfaceName(spec),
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

	return file(`${spec.exportName.toLowerCase()}.ts`, [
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
		`export type ${spec.idTableName}Name = keyof typeof ${spec.exportName};`,
	]);
}
