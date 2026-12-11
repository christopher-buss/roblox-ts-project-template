import { GamePasses } from "shared/bedrock/gamepasses";
import { Products } from "shared/bedrock/products";

/**
 * Game pass IDs as strings, the key type of the persisted game pass map. The
 * IDs come from the tables that Bedrock generates.
 */
export const GamePass = {
	Example: GamePasses.ExamplePass.gamePassId,
} as const;

export type GamePass = ValueOf<typeof GamePass>;

export interface GamePassData {
	active: boolean;
}

/**
 * Developer product IDs as strings, the key type of the persisted product map.
 * The IDs come from the tables that Bedrock generates.
 */
export const Product = {
	Example: Products.ExampleProduct.productId,
} as const;

export type Product = ValueOf<typeof Product>;

export interface ProductData {
	purchaseInfo: Array<{
		purchasePrice: number;
		purchaseTime: number;
	}>;
	timesPurchased: number;
}
