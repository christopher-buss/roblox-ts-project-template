import type { CodegenFile } from "@bedrock-rbx/core";

import { developmentEnvironment } from "./environments.ts";
import type { Environment } from "./environments.ts";
import { numericLiteral } from "./names.ts";
import { file, HEADER } from "./table.ts";

const MISSING_VALUE_HELPERS = [
	"const missingValueMetatable: LuaMetatable<object> = {",
	"\t// eslint-disable-next-line flawless/naming-convention -- Luau metamethod name",
	"\t__index: (_, key) => {",
	"\t\terror(`Bedrock has no value for game ${game.GameId}; cannot read ${tostring(key)}`);",
	"\t},",
	"};",
	"",
	"export function missingConfigValue(): never {",
	"\treturn setmetatable({}, missingValueMetatable) as never;",
	"}",
	"",
	"function isGameId(value: number): value is GameId {",
	"\treturn value in GameId;",
	"}",
];

export function gameFile(environments: ReadonlyArray<Environment>): CodegenFile {
	const development = developmentEnvironment(environments);

	return file("game.ts", [
		HEADER,
		"",
		'import { $NODE_ENV } from "rbxts-transform-env";',
		"",
		"export enum GameId {",
		...environments.map(
			({ member, universeId }) => `\t${member} = ${numericLiteral(universeId)},`,
		),
		"}",
		"",
		...MISSING_VALUE_HELPERS,
		"",
		"export function getConfigValueForGame<const T>(gameIdToValueTable: Record<GameId, T>): T {",
		'\tif ($NODE_ENV === "development" && game.PlaceId === 0) {',
		`\t\treturn gameIdToValueTable[GameId.${development.member}];`,
		"\t}",
		"",
		"\tassert(isGameId(game.GameId), `Invalid game id for place: ${game.GameId}`);",
		"\treturn gameIdToValueTable[game.GameId];",
		"}",
	]);
}
