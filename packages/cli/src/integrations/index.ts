/**
 * Реестр интеграций Kuza: проверенные адаптеры + приоритизированный каталог.
 */

import type {
  IntegrationCategory,
  IntegrationContext,
  IntegrationDefinition,
  IntegrationFile,
} from "./types.js";
import { ROADMAP_INTEGRATIONS } from "./planned.js";
import { VERIFIED_INTEGRATIONS } from "./verified.js";

export type {
  IntegrationCategory,
  IntegrationContext,
  IntegrationDefinition,
  IntegrationFile,
  IntegrationStatus,
} from "./types.js";
export { VERIFIED_INTEGRATIONS, ROADMAP_INTEGRATIONS };

const ALL: IntegrationDefinition[] = [...VERIFIED_INTEGRATIONS, ...ROADMAP_INTEGRATIONS];

export function allIntegrations(): IntegrationDefinition[] {
  return [...ALL].sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
}

export function verifiedIntegrations(): IntegrationDefinition[] {
  return VERIFIED_INTEGRATIONS.slice().sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
}

export function findIntegration(id: string): IntegrationDefinition | undefined {
  const normalized = id.trim().toLowerCase();
  return ALL.find((integration) => integration.id === normalized);
}

export function integrationCategories(): IntegrationCategory[] {
  const order: IntegrationCategory[] = [];
  for (const integration of allIntegrations()) {
    if (!order.includes(integration.category)) order.push(integration.category);
  }
  return order;
}

export function integrationFiles(integration: IntegrationDefinition, context: IntegrationContext): IntegrationFile[] {
  if (!integration.files) return [];
  return typeof integration.files === "function" ? integration.files(context) : integration.files;
}

/** Компактная запись для `kuza integrations --json` и документации. */
import { englishIntegration } from "./locale.js";

export function integrationSummary(integration: IntegrationDefinition) {
  const text = englishIntegration(integration);
  return {
    id: integration.id,
    name: integration.name,
    packageName: integration.packageName,
    category: integration.category,
    status: integration.status,
    priority: integration.priority,
    summary: text.summary,
    testedWith: integration.testedWith,
    versionRange: integration.versionRange,
    docs: integration.docs,
    gap: text.gap,
    limitations: text.limitations,
  };
}
