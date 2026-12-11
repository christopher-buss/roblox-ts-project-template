import { defineConfig } from "@bedrock-rbx/core/config";

const EXAMPLE_ICON = { "en-us": "assets/marketing/example-icon.png" } as const;

// TODO(migrate): the "0" IDs are placeholders. Run `bedrock migrate --from
// mantle` to fill in the real universe and place IDs and import the Mantle
// state, or replace them by hand with the IDs of an experience you created.
export default defineConfig({
	badges: {
		// Codegen keys IDs by resource key alone, so keys must be unique across kinds.
		"welcome-badge": {
			movedFrom: "1-example",
			name: "Welcome Example Badge",
			description: "This is an example badge.",
			enabled: true,
			icon: { "en-us": "assets/badges/example-badge.png" },
		},
	},
	codegen: {
		enabled: true,
		output: "src/shared/bedrock",
		typeDeclarations: true,
	},
	environments: {
		development: {
			label: "development",
			places: {
				start: { placeId: "0" },
			},
			universe: { universeId: "0", visibility: "private" },
		},
		production: {
			places: {
				start: { placeId: "0" },
			},
			universe: { universeId: "0", visibility: "public" },
		},
	},
	passes: {
		"example-pass": {
			movedFrom: "1-example",
			name: "Example Pass",
			description: "This is an example pass.",
			icon: EXAMPLE_ICON,
			price: 5,
		},
	},
	places: {
		start: {
			description: "A project template for Roblox TypeScript projects.",
			displayName: "roblox-ts Project Template",
			filePath: "place.rbxl",
			serverSize: 700,
		},
	},
	plugins: ["@bedrock-rbx/state-s3"],
	products: {
		"example-product": {
			movedFrom: "1-example",
			name: "Example Product",
			description: "This is an example product.",
			icon: EXAMPLE_ICON,
			price: 5,
		},
	},
	state: {
		backend: "s3",
		bucket: "christopher-buss-mantle-states",
		prefix: "roblox-ts-example",
		region: "eu-central-1",
	},
	universe: {
		consoleEnabled: true,
		desktopEnabled: true,
		icon: EXAMPLE_ICON,
		mobileEnabled: true,
		privateServerPriceRobux: 0,
		tabletEnabled: true,
		voiceChatEnabled: true,
	},
});
