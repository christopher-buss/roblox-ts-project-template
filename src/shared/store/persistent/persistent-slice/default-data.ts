import type { Badge } from "shared/bedrock/badges";
import type { GamePass } from "shared/bedrock/gamepasses";
import type { Product } from "shared/bedrock/products";

export interface GamePassData {
	active: boolean;
}

export interface ProductData {
	purchaseInfo: Array<{
		purchasePrice: number;
		purchaseTime: number;
	}>;
	timesPurchased: number;
}

export interface PlayerAchievements {
	readonly badges: Map<Badge, boolean>;
}

export interface PlayerBalance {
	readonly currency: number;
}

export type PlayerBalanceType = keyof PlayerBalance;

export interface PlayerData {
	readonly achievements: PlayerAchievements;
	readonly balance: PlayerBalance;
	readonly mtx: PlayerMtx;
	readonly settings: PlayerSettings;
}

export interface PlayerMtx {
	readonly gamePasses: Map<GamePass, GamePassData>;
	readonly products: Map<Product, ProductData>;
	readonly receiptHistory: Array<string>;
}

export type PlayerMtxType = keyof PlayerMtx;
export interface PlayerSettings {
	readonly musicVolume: number;
	readonly sfxVolume: number;
}
export type PlayerSettingsType = keyof PlayerSettings;

export const defaultPlayerData: PlayerData = {
	achievements: {
		badges: new Map<Badge, boolean>(),
	},
	balance: {
		currency: 0,
	},
	mtx: {
		gamePasses: new Map<GamePass, GamePassData>(),
		products: new Map<Product, ProductData>(),
		receiptHistory: [],
	},
	settings: {
		musicVolume: 0.5,
		sfxVolume: 0.5,
	},
};
