export function parseAssetId(id: string): number {
	const parsed = tonumber(id);
	assert(parsed !== undefined, `Invalid asset id: ${id}`);
	return parsed;
}
