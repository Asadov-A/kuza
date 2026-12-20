/**
 * Контракт интеграции Kuza.
 *
 * Статусы честные:
 *   verified  — реализовано, покрыто реальным тестом с настоящим пакетом;
 *   candidate — технически оценено, но адаптер ещё не реализован и не проверен;
 *   planned   — приоритетное направление из каталога, без обещания совместимости.
 */

import type { ProjectDetection } from "../detect.js";

export type IntegrationStatus = "verified" | "candidate" | "planned";

export type IntegrationCategory =
  | "validation"
  | "dates"
  | "frontend"
  | "backend"
  | "database"
  | "mobile"
  | "testing"
  | "state"
  | "data-fetching"
  | "ui"
  | "animation"
  | "auth"
  | "payments"
  | "realtime"
  | "email"
  | "charts"
  | "three-d"
  | "docs"
  | "build"
  | "language"
  | "utility"
  | "data"
  | "config"
  | "parsing"
  | "package-manager"
  | "logging"
  | "security"
  | "queue";

export interface IntegrationFile {
  path: string;
  content: string;
}

export interface IntegrationContext {
  detection: ProjectDetection;
}

export interface IntegrationDefinition {
  id: string;
  name: string;
  packageName: string;
  category: IntegrationCategory;
  status: IntegrationStatus;
  /** Чем меньше число, тем выше приоритет. */
  priority: number;
  summary: string;
  why: string;
  /** Технический способ интеграции (ESM import, компиляция --lib, HTTP и т.д.). */
  approach: string;
  /** Точная версия, на которой интеграция реально проверена. */
  testedWith?: string;
  /** Диапазон версий, который ставит `kuza integrate`. */
  versionRange?: string;
  requirements?: string[];
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
  limitations: string[];
  usage?: string;
  /** Путь к документации внутри репозитория (docs/...). */
  docs?: string;
  files?: IntegrationFile[] | ((context: IntegrationContext) => IntegrationFile[]);
  nextSteps?: string[];
  /** Что именно проверено автотестом (для verified). */
  verification?: string[];
  /** Причина, почему пока candidate/planned. */
  gap?: string;
}

export function isVerified(definition: IntegrationDefinition): boolean {
  return definition.status === "verified";
}
