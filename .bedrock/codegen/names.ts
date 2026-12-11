import { asResourceKey } from "@bedrock-rbx/core";
import type { ResourceKey } from "@bedrock-rbx/core";

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

function words(value: string): ReadonlyArray<string> {
	return value.split(/[-_\s]+/).filter((part) => part.length > 0);
}

function isRetired(entry: unknown): boolean {
	return (
		typeof entry === "object" && entry !== null && "retired" in entry && entry.retired !== false
	);
}

export function isIdentifier(name: string): boolean {
	return IDENTIFIER.test(name);
}

export function pascalCase(value: string): string {
	return words(value)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join("");
}

export function withoutSuffix(key: ResourceKey, suffixes: ReadonlyArray<string>): string {
	const parts = words(key);
	for (const suffix of suffixes) {
		const tail = words(suffix);
		const rest = parts.slice(0, -tail.length);
		if (
			rest.length > 0 &&
			parts.slice(-tail.length).join("-").toLowerCase() === tail.join("-")
		) {
			return pascalCase(rest.join("-"));
		}
	}

	return pascalCase(key);
}

export function numericLiteral(value: number | string): string {
	const digits = String(value);
	if (digits.length < 5) {
		return digits;
	}

	const groups: Array<string> = [];
	let end = digits.length;
	while (end > 3) {
		groups.unshift(digits.slice(end - 3, end));
		end -= 3;
	}

	groups.unshift(digits.slice(0, end));
	return groups.join("_");
}

export function sortedKeys(
	record: Readonly<Record<string, unknown>> | undefined,
): ReadonlyArray<ResourceKey> {
	return Object.entries(record ?? {})
		.filter(([, entry]) => !isRetired(entry))
		.map(([key]) => key)
		.sort()
		.map(asResourceKey);
}

export function assertUnique<T>(
	items: ReadonlyArray<T>,
	keyOf: (item: T) => string,
	describe: (owner: T, item: T, key: string) => string,
): void {
	const owners = new Map<string, T>();
	for (const item of items) {
		const key = keyOf(item);
		const owner = owners.get(key);
		if (owner !== undefined) {
			throw new Error(describe(owner, item, key));
		}

		owners.set(key, item);
	}
}
