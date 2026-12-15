import { defineConfig } from "@bedrock-rbx/core/config";
import { bedrockS3Plugin } from "@bedrock-rbx/state-s3";

const EXAMPLE_ICON = {
	"en-us": "assets/marketing/example-icon.png",
};

export default defineConfig({
	badges: {
		"welcome-badge": {
			name: "Welcome Example Badge",
			description: "This is an example badge.",
			enabled: true,
			icon: {
				"en-us": "assets/badges/example-badge.png",
			},
			movedFrom: "1-example",
		},
	},
	codegen: {
		enabled: true,
		output: "src/shared/bedrock",
	},
	environments: {
		development: {
			label: "development",
			places: {
				start: {
					placeId: "17613681043",
				},
			},
			universe: {
				universeId: "6031475575",
				visibility: "private",
			},
		},
		production: {
			places: {
				start: {
					placeId: "17834656300",
				},
			},
			universe: {
				universeId: "6110424408",
				visibility: "public",
			},
		},
	},
	passes: {
		"example-pass": {
			name: "Example Pass",
			description: "This is an example pass.",
			icon: EXAMPLE_ICON,
			movedFrom: "1-example",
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
	plugins: [bedrockS3Plugin],
	products: {
		"example-product": {
			name: "Example Product",
			description: "This is an example product.",
			icon: EXAMPLE_ICON,
			movedFrom: "1-example",
			price: 5,
		},
	},
	state: {
		backend: "s3",
		bucket: "christopher-buss-bedrock-states",
		endpoint: "https://6ee9b928aba6ab11c0ba4b5d168a42fb.r2.cloudflarestorage.com",
		prefix: "roblox-ts-example",
		region: "auto",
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
