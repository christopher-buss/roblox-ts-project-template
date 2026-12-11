import { Badges } from "shared/bedrock/badges";

/**
 * Badge IDs as strings, the key type of the persisted badge map. The IDs come
 * from the tables that Bedrock generates.
 */
export const Badge = {
	Welcome: Badges.WelcomeBadge.badgeId,
} as const;

export type Badge = ValueOf<typeof Badge>;
