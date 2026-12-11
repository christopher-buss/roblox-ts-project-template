import { selectEnvironment } from "@bedrock-rbx/core";
import type { BedrockState, Config, ResolvedConfig, StatesByEnvironment } from "@bedrock-rbx/core";

import { assertUnique, isIdentifier, pascalCase } from "./names.ts";

const DEVELOPMENT_ENVIRONMENT = "development";

export interface Environment {
	readonly member: string;
	readonly name: string;
	readonly resolved: ResolvedConfig;
	readonly state: BedrockState | undefined;
	readonly universeId: string;
}

function resolveEnvironment(
	config: Config,
	states: StatesByEnvironment,
	name: string,
): Environment {
	const member = pascalCase(name);
	if (!isIdentifier(member)) {
		throw new Error(
			`environment "${name}" gives "${member}", which is not a valid GameId member name`,
		);
	}

	const selected = selectEnvironment(config, name);
	if (!selected.success) {
		throw new Error(`cannot resolve environment "${name}": ${selected.err.kind}`);
	}

	const universeId = selected.data.universe?.universeId;
	if (universeId === undefined) {
		throw new Error(`environment "${name}" has no universe ID`);
	}

	return { name, member, resolved: selected.data, state: states[name], universeId };
}

export function resolveEnvironments(
	config: Config,
	states: StatesByEnvironment,
): ReadonlyArray<Environment> {
	const environments = Object.keys(config.environments)
		.sort()
		.map((name) => resolveEnvironment(config, states, name));

	assertUnique(
		environments,
		({ member }) => {
			return member;
		},
		(owner, environment, member) => {
			return `environments "${owner.name}" and "${environment.name}" both give the GameId member "${member}"`;
		},
	);
	assertUnique(
		environments,
		({ universeId }) => {
			return universeId;
		},
		(owner, environment, universeId) => {
			return `environments "${owner.name}" and "${environment.name}" share universe ID ${universeId}`;
		},
	);

	return environments;
}

export function developmentEnvironment(environments: ReadonlyArray<Environment>): Environment {
	const development = environments.find(
		(environment) => environment.name === DEVELOPMENT_ENVIRONMENT,
	);
	if (development === undefined) {
		throw new Error(
			`bedrock.config.ts has no "${DEVELOPMENT_ENVIRONMENT}" environment, which unpublished places use`,
		);
	}

	return development;
}
