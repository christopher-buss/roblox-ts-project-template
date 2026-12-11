import { Badges } from "shared/bedrock/badges";

export const Badge = {
	Welcome: Badges.WelcomeBadge.badgeId,
} as const;

export type Badge = ValueOf<typeof Badge>;
