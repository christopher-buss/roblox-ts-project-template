import resources from "./resources";

type Environments = typeof resources;

interface EnvironmentShape {
	readonly universe?: { readonly rootPlaceId?: number };
}

/**
 * Returns the resource table of the environment this server runs in, keyed by
 * resource key (for example `getCurrentResources()?.universe.rootPlaceId`).
 *
 * Bedrock does not emit the universe ID, so the environment is the one whose
 * universe root place matches `game.PlaceId`. This only resolves in the start
 * place, including a published start place opened in Studio. Returns undefined
 * before the first deploy, in an unpublished file, and in other places.
 */
export function getCurrentResources(): Environments[keyof Environments] | undefined {
	const environments = resources as Readonly<Record<string, EnvironmentShape>>;

	for (const [name, environment] of pairs(environments)) {
		if (environment.universe?.rootPlaceId === game.PlaceId) {
			return resources[name as keyof Environments];
		}
	}

	return undefined;
}
