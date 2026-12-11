import { GamePasses } from "shared/bedrock/gamepasses";
import { Products } from "shared/bedrock/products";

export const GamePass = {
	Example: GamePasses.ExamplePass.gamePassId,
} as const;

export type GamePass = ValueOf<typeof GamePass>;

export interface GamePassData {
	active: boolean;
}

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
