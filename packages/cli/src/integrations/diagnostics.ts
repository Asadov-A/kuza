/**
 * Диагностика интеграций: поиск по каталогу, проверка установленных версий,
 * рекомендации по обновлению и разбор зависимостей проекта.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  analyzeDependencies,
  detectRuntimeFeatures,
  satisfiesVersionRange,
  type DependencyReport,
  type RuntimeFeatureSet,
} from "kuza-core";
import {
  allIntegrations,
  findIntegration,
  integrationSummary,
  type IntegrationDefinition,
} from "./index.js";
import { englishIntegration } from "./locale.js";

export interface PackageManifest {
  name?: string;
  version?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

export function readPackageJson(projectDir: string): PackageManifest | null {
  const path = join(projectDir, "package.json");
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as PackageManifest;
  } catch {
    return null;
  }
}

export function installedPackageVersion(projectDir: string, packageName: string): string | null {
  const path = join(projectDir, "node_modules", ...packageName.split("/"), "package.json");
  if (!existsSync(path)) return null;
  try {
    const data = JSON.parse(readFileSync(path, "utf8")) as { version?: string };
    return data.version ?? null;
  } catch {
    return null;
  }
}

export interface IntegrationSearchFilters {
  query?: string;
  status?: string;
  category?: string;
  installed?: boolean;
}

export function searchIntegrations(
  filters: IntegrationSearchFilters = {},
  projectDir = process.cwd(),
): Array<ReturnType<typeof integrationSummary> & { installedVersion: string | null }> {
  const query = filters.query?.trim().toLowerCase();
  return allIntegrations()
    .filter((item) => {
      if (filters.status && item.status !== filters.status) return false;
      if (filters.category && item.category !== filters.category) return false;
      if (query) {
        const english = englishIntegration(item);
        const haystack = [
          item.id,
          item.name,
          item.packageName,
          item.category,
          item.status,
          english.summary,
          english.gap ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!query.split(/\s+/).every((word) => haystack.includes(word))) return false;
      }
      if (filters.installed !== undefined) {
        const installed = installedPackageVersion(projectDir, item.packageName);
        if (Boolean(installed) !== filters.installed) return false;
      }
      return true;
    })
    .map((item) => ({
      ...integrationSummary(item),
      installedVersion: installedPackageVersion(projectDir, item.packageName),
    }));
}

export interface IntegrationInspection {
  integration: ReturnType<typeof integrationSummary>;
  docsExists: boolean;
  declaredRange: string | null;
  declaredIn: "dependencies" | "devDependencies" | "peerDependencies" | null;
  installedVersion: string | null;
  packageStatus: "not-installed" | "ok" | "version-mismatch" | "unverified";
  issues: string[];
  recommendations: string[];
  runtime: RuntimeFeatureSet;
}

export function inspectIntegration(
  definition: IntegrationDefinition,
  projectDir = process.cwd(),
): IntegrationInspection {
  const manifest = readPackageJson(projectDir);
  const installedVersion = installedPackageVersion(projectDir, definition.packageName);
  let declaredRange: string | null = null;
  let declaredIn: IntegrationInspection["declaredIn"] = null;
  for (const field of ["dependencies", "devDependencies", "peerDependencies"] as const) {
    const range = manifest?.[field]?.[definition.packageName];
    if (range) {
      declaredRange = range;
      declaredIn = field;
      break;
    }
  }
  const issues: string[] = [];
  const recommendations: string[] = [];
  let packageStatus: IntegrationInspection["packageStatus"] = definition.status === "verified" ? "not-installed" : "unverified";

  if (definition.status !== "verified") {
    recommendations.push(
      `Integration is not verified yet (${definition.status}): kuza integrate will refuse to install it.`,
    );
  } else if (installedVersion) {
    if (definition.versionRange && !satisfiesVersionRange(installedVersion, definition.versionRange)) {
      packageStatus = "version-mismatch";
      issues.push(
        `Installed ${definition.packageName}@${installedVersion}, verified range: ${definition.versionRange}.`,
      );
      recommendations.push(
        `Check npm ls ${definition.packageName}; version ${definition.testedWith} is required for guaranteed compatibility.`,
      );
    } else {
      packageStatus = "ok";
    }
    if (declaredRange && !satisfiesVersionRange(installedVersion, declaredRange)) {
      issues.push(
        `package.json requires ${definition.packageName}@${declaredRange}, but ${installedVersion} is installed.`,
      );
      recommendations.push(`Run npm install ${definition.packageName}.`);
    }
  } else {
    issues.push(`Package ${definition.packageName} is not installed in node_modules.`);
    if (declaredRange) {
      recommendations.push(`Dependency is declared (${declaredRange}) but the package is not installed — run npm install.`);
    } else {
      recommendations.push(`Run kuza integrate ${definition.id}, then npm install.`);
    }
  }

  const docsPath = definition.docs ? join(projectDir, definition.docs) : null;
  const docsExists = docsPath ? existsSync(docsPath) : false;

  return {
    integration: integrationSummary(definition),
    docsExists,
    declaredRange,
    declaredIn,
    installedVersion,
    packageStatus,
    issues,
    recommendations,
    runtime: detectRuntimeFeatures(),
  };
}

export interface ProjectIntegrationReport {
  projectDir: string;
  integrations: Array<{
    id: string;
    packageName: string;
    installedVersion: string | null;
    status: "ok" | "missing" | "version-mismatch" | "not-installed";
  }>;
  dependencies: DependencyReport[];
  runtime: RuntimeFeatureSet;
  recommendations: string[];
}

/** Проверить все проверенные интеграции, упомянутые в проекте/установленные в нём. */
export function checkProjectIntegrations(projectDir = process.cwd()): ProjectIntegrationReport {
  const manifest = readPackageJson(projectDir) ?? {};
  const installed: Record<string, string> = {};
  for (const item of allIntegrations()) {
    const version = installedPackageVersion(projectDir, item.packageName);
    if (version) installed[item.packageName] = version;
  }
  const dependencies = analyzeDependencies({
    packageJson: {
      dependencies: manifest.dependencies,
      devDependencies: manifest.devDependencies,
      peerDependencies: manifest.peerDependencies,
      peerDependenciesMeta: manifest.peerDependenciesMeta,
    },
    installed,
    required: {},
  });
  const report: ProjectIntegrationReport = {
    projectDir,
    integrations: [],
    dependencies,
    runtime: detectRuntimeFeatures(),
    recommendations: [],
  };

  for (const definition of allIntegrations()) {
    if (definition.status !== "verified") continue;
    const declared =
      manifest.dependencies?.[definition.packageName] ??
      manifest.devDependencies?.[definition.packageName] ??
      manifest.peerDependencies?.[definition.packageName];
    const installedVersion = installed[definition.packageName] ?? null;
    if (!declared && !installedVersion) continue;
    let status: ProjectIntegrationReport["integrations"][number]["status"] = "ok";
    if (!installedVersion) status = "missing";
    else if (
      (definition.versionRange && !satisfiesVersionRange(installedVersion, definition.versionRange)) ||
      (declared && !satisfiesVersionRange(installedVersion, declared))
    ) {
      status = "version-mismatch";
    }
    report.integrations.push({
      id: definition.id,
      packageName: definition.packageName,
      installedVersion,
      status,
    });
    if (status === "missing") {
      report.recommendations.push(`npm install — ${definition.packageName} is declared but not installed.`);
    } else if (status === "version-mismatch") {
      report.recommendations.push(
        `${definition.packageName}@${installedVersion} is outside the verified range ${definition.versionRange ?? "?"}; tested with ${definition.testedWith}.`,
      );
    }
  }

  for (const dep of dependencies) {
    if (dep.issues.length > 0) {
      for (const issue of dep.issues) {
        report.recommendations.push(`${dep.packageName}: ${issue}`);
      }
    }
  }
  return report;
}

export function findIntegrationForCli(id: string): IntegrationDefinition | undefined {
  return findIntegration(id);
}
