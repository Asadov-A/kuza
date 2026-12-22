#!/usr/bin/env node
/**
 * Generates derived artefacts from the command catalogue.
 *
 * commands.json is the source of truth. This script produces:
 *   - src/commands.generated.ts       typed data for the compiler and runtime
 *   - ../../docs/commands.md          the complete command reference
 *   - packages/vscode/syntaxes/*      TextMate grammar when the extension exists
 *   - packages/vscode/snippets/*      snippets when the extension exists
 *
 * English descriptions and examples come from the shared overlay in
 * packages/cli/templates/docs-en.json so every generated document and editor
 * description is English-only.
 *
 * Run from the repository root: npm run generate
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const packageDir = join(here, "..");
const repoRoot = join(packageDir, "..", "..");

function readConfig(key) {
  const configSource = readFileSync(join(packageDir, "src", "config.ts"), "utf8");
  const match = configSource.match(new RegExp(`export const ${key} = "([^"]*)"`));
  if (!match) throw new Error(`Missing ${key} in src/config.ts`);
  return match[1];
}

const NAME = readConfig("NAME");
const EXT = readConfig("EXT");
const VERSION = readConfig("VERSION");
const TAGLINE = readConfig("TAGLINE");

const dataPath = join(packageDir, "commands.json");
const data = JSON.parse(readFileSync(dataPath, "utf8"));

const overlayPath = join(repoRoot, "packages", "cli", "templates", "docs-en.json");
const overlay = existsSync(overlayPath)
  ? JSON.parse(readFileSync(overlayPath, "utf8"))
  : { commands: {}, structures: {}, keywords: {} };

const enCommand = (command) =>
  overlay.commands?.[command.id] ?? {
    description: command.description,
    example: command.example,
  };
const enStructure = (structure) =>
  overlay.structures?.[structure.name] ?? {
    description: structure.description,
    example: structure.example,
  };
const enKeyword = (keyword) =>
  overlay.keywords?.[keyword.name] ?? {
    description: keyword.description,
    example: keyword.example,
  };

/** English snippet overrides for structures whose snippet still had Russian sample data. */
const STRUCTURE_SNIPPET = {
  insert: 'insert into ${1:users} values <${2:1, "Ava"}>;$0',
  table: ':${1:users} = table<${2:id, name}>;\n${1:users}.add<${3:1, "Ava"}>;$0',
};

/** English signatures for structures whose raw syntax still has Russian placeholders. */
const STRUCTURE_SYNTAX = {
  select: "select columns from table where condition order by column desc limit N",
  update: "update table set column = value where condition;",
  delete: "delete from table where condition;",
  insert: 'insert into users values <1, "Ava", 30>;',
};

// 1. Validate commands.json.
const problems = [];
const categoryIds = new Set((data.categories ?? []).map((category) => category.id));
const seen = new Map();

for (const command of data.commands ?? []) {
  if (!categoryIds.has(command.category)) {
    problems.push(`Command "${command.name}": unknown category "${command.category}"`);
  }
  for (const name of [command.name, ...(command.aliases ?? [])]) {
    if (seen.has(name)) {
      problems.push(`Name "${name}" is used twice: ${seen.get(name)} and ${command.name}`);
    } else {
      seen.set(name, command.name);
    }
  }
  const placeholders = [...String(command.codegen).matchAll(/\{(\d+)\}/g)].map((match) =>
    Number(match[1]),
  );
  for (const index of placeholders) {
    if (index >= (command.params?.length ?? 0)) {
      problems.push(
        `Command "${command.name}": codegen uses {${index}} but only ${command.params?.length ?? 0} parameters are declared`,
      );
    }
  }
  if (command.args === "none" && placeholders.length > 0) {
    problems.push(`Command "${command.name}": args = "none" but codegen uses arguments`);
  }
}

if (problems.length > 0) {
  console.error("commands.json has errors:");
  for (const problem of problems) console.error("  - " + problem);
  process.exit(1);
}

// 2. src/commands.generated.ts.
// The generated module carries English descriptions and examples (from the
// shared overlay) so runtime, CLI help and AI context never see Russian text.
const englishData = {
  categories: data.categories.map((category) => ({
    id: category.id,
    title: category.titleEn || category.title,
    titleEn: category.titleEn || category.title,
  })),
  keywords: (data.keywords ?? []).map((keyword) => {
    const en = enKeyword(keyword);
    return { name: keyword.name, description: en.description, example: en.example };
  }),
  structures: (data.structures ?? []).map((structure) => {
    const en = enStructure(structure);
    return {
      name: structure.name,
      syntax: STRUCTURE_SYNTAX[structure.name] ?? structure.syntax,
      description: en.description,
      example: en.example,
      snippet: STRUCTURE_SNIPPET[structure.name] ?? structure.snippet,
    };
  }),
  commands: (data.commands ?? []).map((command) => {
    const en = enCommand(command);
    return {
      id: command.id,
      name: command.name,
      aliases: command.aliases,
      category: command.category,
      args: command.args,
      min: command.min,
      max: command.max,
      params: command.params,
      description: en.description,
      example: en.example,
      codegen: command.codegen,
      returns: command.returns,
    };
  }),
};

const generatedTs = `// This file is generated from commands.json. Do not edit it by hand.
// To update it, edit commands.json and run "npm run generate".

export interface CommandsDataShape {
  categories: Array<{ id: string; title: string; titleEn: string }>;
  keywords: Array<{ name: string; description: string; example: string }>;
  structures: Array<{
    name: string;
    syntax: string;
    description: string;
    example: string;
    snippet: string;
  }>;
  commands: Array<{
    id: string;
    name: string;
    aliases: string[];
    category: string;
    args: "none" | "single" | "list" | "block";
    min?: number;
    max?: number;
    params: string[];
    description: string;
    example: string;
    codegen: string;
    returns?: string;
  }>;
}

export const COMMANDS_DATA: CommandsDataShape = ${JSON.stringify(englishData, null, 2)};
`;

writeFileSync(join(packageDir, "src", "commands.generated.ts"), generatedTs, "utf8");

// 3. docs/commands.md (English).
const docs = [];
docs.push(`# ${NAME} command reference`);
docs.push("");
docs.push(
  "> Generated from `packages/core/commands.json`. To change a command, update the catalogue and run `npm run generate`.",
);
docs.push("");
docs.push(`Version: ${VERSION}. File extension: \`.${EXT}\`. ${TAGLINE}.`);
docs.push("");
docs.push(`Total commands: **${data.commands.length}**.`);
docs.push("");
docs.push("## Structures");
docs.push("");
docs.push("| Syntax | What it does |");
docs.push("| --- | --- |");
for (const structure of data.structures) {
  const en = enStructure(structure);
  docs.push(
    `| \`${(STRUCTURE_SYNTAX[structure.name] ?? structure.syntax).replace(/\|/g, "\\|")}\` | ${en.description.replace(/\|/g, "\\|")} |`,
  );
}
docs.push("");
docs.push("### Example program");
docs.push("");
docs.push("```" + EXT);
docs.push(':name = "Kuza";');
docs.push("log >> `Hello, ${name}!`;");
docs.push("");
docs.push("func add<a, b> >> [");
docs.push("  return a + b;");
docs.push("]");
docs.push("");
docs.push("?add<2, 3> > 4 >> [");
docs.push('  log >> "More than four";');
docs.push("] || [");
docs.push('  log >> "Four or fewer";');
docs.push("]");
docs.push("```");
docs.push("");
docs.push("## Keywords");
docs.push("");
docs.push("| Keyword | What it does |");
docs.push("| --- | --- |");
for (const keyword of data.keywords) {
  const en = enKeyword(keyword);
  docs.push(`| \`${keyword.name}\` | ${en.description.replace(/\|/g, "\\|")} |`);
}
docs.push("");
docs.push("## Commands by category");
for (const category of data.categories) {
  const commands = data.commands.filter((command) => command.category === category.id);
  if (commands.length === 0) continue;
  docs.push("");
  docs.push(`### ${category.titleEn || category.title}`);
  docs.push("");
  docs.push("| Command | What it does | Example |");
  docs.push("| --- | --- | --- |");
  for (const command of commands) {
    const en = enCommand(command);
    const aliases = command.aliases?.length ? ` (${command.aliases.join(", ")})` : "";
    docs.push(
      `| \`${command.name}\`${aliases} | ${en.description.replace(/\|/g, "\\|")} | \`${en.example.replace(/\|/g, "\\|")}\` |`,
    );
  }
}
docs.push("");
docs.push("## Adding your own command");
docs.push("");
docs.push("1. Edit `packages/core/commands.json`.");
docs.push(
  "2. Add an entry to `commands`: name, category, arguments, parameters, description, example and `codegen`.",
);
docs.push(
  "3. In `codegen` use `{0}`, `{1}` and so on for parameters, and `{rest}` for the remaining arguments.",
);
docs.push(
  "4. Run `npm run generate` to update the data module, the documentation, grammar and snippets.",
);
docs.push("");
docs.push("Example:");
docs.push("");
docs.push("```json");
docs.push('{ "id": "shout", "name": "shout", "aliases": ["loud"], "category": "output",');
docs.push('  "args": "single", "params": ["text"], "description": "Print text in upper case",');
docs.push('  "example": "shout >> \\"Hello\\";", "codegen": "console.log(String({0}).toUpperCase() + \\"!\\")" }');
docs.push("```");
docs.push("");

mkdirSync(join(repoRoot, "docs"), { recursive: true });
writeFileSync(join(repoRoot, "docs", "commands.md"), docs.join("\n"), "utf8");

// 4. VS Code grammar, snippets and language configuration when the extension is present.
const vscodeDir = join(repoRoot, "packages", "vscode");
if (existsSync(vscodeDir)) {
  const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const commandNames = [
    ...new Set(data.commands.flatMap((command) => [command.name, ...(command.aliases ?? [])])),
  ]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join("|");
  const syntaxKeywords = [
    "select",
    "from",
    "where",
    "order",
    "by",
    "limit",
    "desc",
    "asc",
    "update",
    "set",
    "delete",
  ];
  const keywordNames = [...data.keywords.map((keyword) => keyword.name), ...syntaxKeywords]
    .map(escapeRegex)
    .join("|");

  const grammar = {
    $schema: "https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json",
    name: NAME,
    scopeName: `source.${EXT}`,
    fileTypes: [EXT],
    patterns: [
      { include: "#comments" },
      { include: "#strings" },
      { include: "#numbers" },
      { include: "#keywords" },
      { include: "#commands" },
      { include: "#variables" },
      { include: "#operators" },
    ],
    repository: {
      comments: {
        patterns: [
          { name: "comment.line.double-hash." + EXT, match: "##.*$" },
          { name: "comment.line.double-slash." + EXT, match: "//.*$" },
        ],
      },
      strings: {
        patterns: [
          { name: "string.quoted.backtick." + EXT, begin: "`", end: "`" },
          { name: "string.quoted.double." + EXT, match: '"(?:[^"\\\\]|\\\\.)*"' },
          { name: "string.quoted.single." + EXT, match: "'(?:[^'\\\\]|\\\\.)*'" },
        ],
      },
      numbers: {
        patterns: [{ name: "constant.numeric." + EXT, match: "\\b\\d+(?:\\.\\d+)?\\b" }],
      },
      keywords: {
        patterns: [
          {
            name: "keyword.control." + EXT,
            match: `\\b(?:${keywordNames})\\b`,
          },
          { name: "constant.language." + EXT, match: "\\b(?:true|false|null)\\b" },
        ],
      },
      commands: {
        patterns: [{ name: "support.function.builtin." + EXT, match: `\\b(?:${commandNames})\\b` }],
      },
      variables: {
        patterns: [
          {
            match: ":(\\s*)([\\p{L}_$][\\p{L}\\p{N}_$]*)",
            captures: { 2: { name: "variable.other." + EXT } },
          },
        ],
      },
      operators: {
        patterns: [
          {
            name: "keyword.operator." + EXT,
            match: ">>|\\|>|->|\\.\\.|\\|\\||\\?|==|!=|<=|>=|\\*\\*|\\+=|-=|\\*=|/=|\\+\\+|--|&&|=",
          },
          { name: "punctuation.section.block.begin." + EXT, match: "\\[" },
          { name: "punctuation.section.block.end." + EXT, match: "\\]" },
        ],
      },
    },
  };

  mkdirSync(join(vscodeDir, "syntaxes"), { recursive: true });
  writeFileSync(
    join(vscodeDir, "syntaxes", `${EXT}.tmLanguage.json`),
    JSON.stringify(grammar, null, 2) + "\n",
    "utf8",
  );

  const snippets = {};
  for (const structure of data.structures) {
    const en = enStructure(structure);
    snippets[structure.name] = {
      prefix: structure.name,
      body: (STRUCTURE_SNIPPET[structure.name] ?? structure.snippet)
        .split("\n")
        .map((line) => line.replace(/^\t+/, (tabs) => "\t".repeat(tabs.length))),
      description: en.description,
    };
  }
  mkdirSync(join(vscodeDir, "snippets"), { recursive: true });
  writeFileSync(
    join(vscodeDir, "snippets", `${EXT}.json`),
    JSON.stringify(snippets, null, 2) + "\n",
    "utf8",
  );

  const languageConfiguration = {
    comments: { lineComment: "##" },
    brackets: [
      ["[", "]"],
      ["{", "}"],
      ["(", ")"],
    ],
    autoClosingPairs: [
      { open: "[", close: "]" },
      { open: "{", close: "}" },
      { open: "(", close: ")" },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
      { open: "`", close: "`" },
    ],
    surroundingPairs: [
      { open: "[", close: "]" },
      { open: "{", close: "}" },
      { open: "(", close: ")" },
      { open: '"', close: '"' },
      { open: "'", close: "'" },
    ],
    indentationRules: {
      increaseIndentPattern: "\\[\\s*$",
      decreaseIndentPattern: "^\\s*\\]",
    },
  };
  writeFileSync(
    join(vscodeDir, "language-configuration.json"),
    JSON.stringify(languageConfiguration, null, 2) + "\n",
    "utf8",
  );

  const manifestPath = join(vscodeDir, "package.json");
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    manifest.name = NAME.toLowerCase() + "-vscode";
    manifest.displayName = NAME;
    manifest.description = NAME + " language support: syntax, completions, hovers and run";
    manifest.version = VERSION;
    manifest.activationEvents = [
      "onLanguage:" + EXT,
      ...(manifest.contributes.commands ?? []).map((entry) => "onCommand:" + entry.command),
    ];
    manifest.contributes.languages = [
      {
        id: EXT,
        aliases: [NAME, EXT],
        extensions: ["." + EXT],
        icon: {
          light: "./icons/" + EXT + "-light.png",
          dark: "./icons/" + EXT + "-dark.png",
        },
        configuration: "./language-configuration.json",
      },
    ];
    manifest.contributes.grammars = [
      { language: EXT, scopeName: "source." + EXT, path: "./syntaxes/" + EXT + ".tmLanguage.json" },
    ];
    manifest.contributes.snippets = [{ language: EXT, path: "./snippets/" + EXT + ".json" }];
    const runEntry = (manifest.contributes.commands ?? []).find(
      (entry) => entry.command === NAME.toLowerCase() + ".run",
    );
    if (runEntry && !runEntry.title) runEntry.title = "Run " + NAME + " file";
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  }

  console.log("  VS Code: grammar, snippets, language-configuration and manifest updated");
}

console.log(`OK ${NAME} ${VERSION}: ${data.commands.length} commands, ${data.categories.length} categories`);
console.log("  - packages/core/src/commands.generated.ts");
console.log("  - docs/commands.md");
