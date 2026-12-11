/**
 * Parses a Roblox asset ID that is kept as a string, for example a key of the
 * persisted badge or game pass map.
 *
 * @param id - The ID as a string.
 * @returns The ID as a number.
 */
export function parseAssetId(id: string): number {
	const parsed = tonumber(id);
	assert(parsed !== undefined, `Invalid asset id: ${id}`);
	return parsed;
}
