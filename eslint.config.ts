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
	},
	{
		name: "project/bedrock-ignores",
		// Node files for the bedrock CLI that the roblox-ts tsconfig cannot
		// type, and the generated codegen output.
		ignores: [".bedrock/**", "bedrock.config.ts", "src/shared/bedrock/resources.*"],
	},
);
