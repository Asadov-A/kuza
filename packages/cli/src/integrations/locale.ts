/**
 * English catalogue text for integrations.
 *
 * Integration source definitions carry Russian metadata (used for internal
 * notes and older docs). Every user-facing surface goes through this overlay so
 * CLI output, the landing page and documentation remain English-only.
 */

import { readFileSync } from "node:fs";
import type { IntegrationDefinition } from "./types.js";

interface EnIntegration {
  summary: string;
  limitations: string[];
}

const EN: Record<string, EnIntegration> = JSON.parse(
  readFileSync(new URL("../../templates/integrations-en.json", import.meta.url), "utf8"),
) as Record<string, EnIntegration>;

export interface EnglishIntegrationText {
  summary: string;
  limitations: string[];
  gap?: string;
}

export function englishIntegration(definition: IntegrationDefinition): EnglishIntegrationText {
  const entry = EN[definition.id];
  if (definition.status === "verified") {
    return {
      summary: entry?.summary ?? `Verified ${definition.category} integration for ${definition.packageName}.`,
      limitations:
        entry?.limitations ??
        [`Verified with ${definition.packageName}@${definition.testedWith ?? "?"} through \`kuza integrate ${definition.id}\`.`],
      ...(definition.gap ? { gap: definition.gap } : {}),
    };
  }
  const statusLabel = definition.status === "candidate" ? "Candidate" : "Planned";
  const category = definition.category.replace(/-/g, " ");
  return {
    summary:
      `${statusLabel} integration: ${definition.name} (${definition.packageName}) for ${category}. ` +
      "Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
    limitations: ["Not verified: an adapter and an end-to-end test are required before installation is enabled."],
    gap:
      `Requires a verified adapter for ${definition.packageName}` +
      ` (${statusLabel.toLowerCase()} stage: no installable files or end-to-end test yet).`,
  };
}
