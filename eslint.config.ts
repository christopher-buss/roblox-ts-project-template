import isentinel from "@isentinel/eslint-config";

const ROBLOX_CONFIGS = new Set([
	"isentinel/roblox",
	"isentinel/roblox/parser",
	"isentinel/roblox/rules-type-aware",
	"isentinel/roblox/type-aware-parser",
]);

export default isentinel(
	{
		name: "project/base",
		flawless: true,
		perfectionist: {
			customClassGroups: [
				"onInit",
				"onStart",
				"onPlayerJoin",
				"onPlayerLeave",
				"onRender",
				"onPhysics",
				"onTick",
			],
			sortObjects: {
				customGroups: {
					id: "^id$",
					name: "^name$",
					callbacks: ["\b(on[A-Z][a-zA-Z]*)\b"],
					reactProps: ["^children$", "^ref$"],
					reflex: ["^loadPlayerData$", "^closePlayerData$"],
				},
				groups: ["id", "name", "reflex", "unknown", "reactProps", "callbacks"],
			},
		},
		pnpm: true,
		react: true,
		type: "game",
		typescript: {
			tsconfigPath: "tsconfig.node.json",
		},
	},
	{
		name: "project/bedrock-scripts",
		files: [".bedrock/*.ts"],
		rules: { "antfu/no-top-level-await": "off" },
	},
	{
		name: "project/bedrock-codegen",
		files: [".bedrock/codegen/*.ts"],
		rules: { "no-template-curly-in-string": "off" },
	},
).then(async (composer) => {
	const configs = await composer;
	return configs.map((item) => {
		return item.name !== undefined && ROBLOX_CONFIGS.has(item.name)
			? { ...item, ignores: [...(item.ignores ?? []), ".bedrock/**"] }
			: item;
	});
});
