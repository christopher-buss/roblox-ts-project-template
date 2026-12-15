import isentinel from "@isentinel/eslint-config";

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
		name: "project/bedrock",
		files: [".bedrock/**/*.ts"],
		rules: {
			"antfu/no-top-level-await": "off",
			"no-template-curly-in-string": "off",
			"roblox/no-invalid-identifier": "off",
			"roblox/no-null": "off",
			"roblox/no-unsupported-syntax": "off",
			"roblox/no-value-typeof": "off",
			"roblox/prefer-task-library": "off",
			"roblox/size-method": "off",
		},
	},
);
