window.KUZA_DATA = {
  "version": "6.0.2",
  "coreVersion": "6.0.0",
  "counts": {
    "verified": 47,
    "candidate": 68,
    "planned": 72
  },
  "total": 187,
  "categories": [
    {
      "id": "animation",
      "count": 2
    },
    {
      "id": "auth",
      "count": 5
    },
    {
      "id": "backend",
      "count": 14
    },
    {
      "id": "build",
      "count": 19
    },
    {
      "id": "charts",
      "count": 5
    },
    {
      "id": "config",
      "count": 1
    },
    {
      "id": "data",
      "count": 4
    },
    {
      "id": "data-fetching",
      "count": 9
    },
    {
      "id": "database",
      "count": 13
    },
    {
      "id": "dates",
      "count": 4
    },
    {
      "id": "docs",
      "count": 3
    },
    {
      "id": "email",
      "count": 1
    },
    {
      "id": "frontend",
      "count": 15
    },
    {
      "id": "language",
      "count": 6
    },
    {
      "id": "logging",
      "count": 4
    },
    {
      "id": "mobile",
      "count": 13
    },
    {
      "id": "package-manager",
      "count": 2
    },
    {
      "id": "parsing",
      "count": 4
    },
    {
      "id": "payments",
      "count": 1
    },
    {
      "id": "queue",
      "count": 3
    },
    {
      "id": "realtime",
      "count": 2
    },
    {
      "id": "security",
      "count": 5
    },
    {
      "id": "state",
      "count": 7
    },
    {
      "id": "testing",
      "count": 13
    },
    {
      "id": "three-d",
      "count": 2
    },
    {
      "id": "ui",
      "count": 11
    },
    {
      "id": "utility",
      "count": 13
    },
    {
      "id": "validation",
      "count": 6
    }
  ],
  "commandCount": 202,
  "integrations": [
    {
      "id": "zod",
      "name": "Zod",
      "packageName": "zod",
      "category": "validation",
      "status": "verified",
      "testedWith": "4.6.7",
      "versionRange": "^4.0.0",
      "summary": "Runtime data validation with schemas: parse or safeParse data and get typed error issues instead of exceptions.",
      "limitations": [
        "Verified with Zod 4.6.7 (4.x only); Zod 3 has a different API and is not tested.",
        "Async refinements and transforms return a Promise; move them to a JS host because Kuza has no await expression there.",
        "Kuza does not evaluate TypeScript types; Zod's inferred types only help inside a TypeScript editor."
      ],
      "gap": null,
      "docs": "docs/integrations/zod.md"
    },
    {
      "id": "react",
      "name": "React",
      "packageName": "react",
      "category": "frontend",
      "status": "verified",
      "testedWith": "19.3.1",
      "versionRange": "^19.0.0",
      "summary": "Use Kuza logic in React components: export Kuza functions as an ES module with `kuza build --lib` and import them from JSX.",
      "limitations": [
        "Verified in an SSR/Node rendering scenario; hooks and browser-only APIs still belong to React components.",
        "Components are written in JSX/TSX in this integration; Kuza provides the logic layer, not a JSX compiler.",
        "React 19.x is tested; older major versions are not covered."
      ],
      "gap": null,
      "docs": "docs/integrations/react.md"
    },
    {
      "id": "express",
      "name": "Express",
      "packageName": "express",
      "category": "backend",
      "status": "verified",
      "testedWith": "5.3.0",
      "versionRange": "^5.0.0",
      "summary": "Build Express 5 servers and call Kuza-compiled logic from route handlers via a standard ES module boundary.",
      "limitations": [
        "Kuza business logic is compiled with `kuza build --lib` and imported by the Express app; it is not a drop-in Express API inside .kuza.",
        "Express 5.x is tested; Express 4 middleware differences are not verified.",
        "Streaming and WebSocket handlers remain plain JavaScript."
      ],
      "gap": null,
      "docs": "docs/integrations/express.md"
    },
    {
      "id": "dayjs",
      "name": "Day.js",
      "packageName": "dayjs",
      "category": "dates",
      "status": "verified",
      "testedWith": "1.11.23",
      "versionRange": "^1.11.0",
      "summary": "Parse, format, add and subtract dates with the small Day.js library through the default-import interop.",
      "limitations": [
        "Plugins (utc, timezone, customParseFormat) are not loaded automatically; import and register them in a JS host.",
        "Only core Day.js 1.11.23 behaviour is verified.",
        "Locale data is not included automatically."
      ],
      "gap": null,
      "docs": "docs/integrations/dayjs.md"
    },
    {
      "id": "lodash",
      "name": "Lodash",
      "packageName": "lodash",
      "category": "utility",
      "status": "verified",
      "testedWith": "4.18.1",
      "versionRange": "^4.0.0",
      "summary": "Call Lodash utilities (chunk, uniq, merge, camelCase and more) on Kuza values through a plain namespace object.",
      "limitations": [
        "Verified with Lodash 4.18.1; ESM tree-shaking does not apply because the CommonJS build is loaded.",
        "Chained `_(...).chain()` sequences are not supported; use separate calls.",
        "TypeScript-friendly @types/lodash is only useful in TypeScript files, not inside .kuza."
      ],
      "gap": null,
      "docs": "docs/integrations/lodash.md"
    },
    {
      "id": "vite",
      "name": "Vite",
      "packageName": "vite",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Vite (vite) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for vite (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "nextjs",
      "name": "Next.js",
      "packageName": "next",
      "category": "frontend",
      "status": "verified",
      "testedWith": "16.5.3",
      "versionRange": "^16.0.0",
      "summary": "Import compiled Kuza functions into Next.js server components.",
      "limitations": [
        "Verified with a Next.js 16 production build. Client components and automatic compilation are not covered."
      ],
      "gap": null,
      "docs": "docs/integrations/nextjs.md"
    },
    {
      "id": "semver",
      "name": "Semver",
      "packageName": "semver",
      "category": "utility",
      "status": "verified",
      "testedWith": "7.8.6",
      "versionRange": "^7.7.0",
      "summary": "Evaluate semantic version ranges and bump versions with the standard semver package.",
      "limitations": [
        "Verified with semver 7.8.6; older major versions are not tested.",
        "Loose and includePrerelease options work as plain JS objects; not every overload is covered by tests.",
        "Range parsing errors surface as ordinary thrown errors."
      ],
      "gap": null,
      "docs": "docs/integrations/semver.md"
    },
    {
      "id": "tailwindcss",
      "name": "Tailwind CSS",
      "packageName": "tailwindcss",
      "category": "ui",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Tailwind CSS (tailwindcss) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for tailwindcss (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "marked",
      "name": "Marked",
      "packageName": "marked",
      "category": "docs",
      "status": "verified",
      "testedWith": "18.4.2",
      "versionRange": "^18.0.0",
      "summary": "Convert Markdown to HTML with the Marked parser.",
      "limitations": [
        "Verified with marked 18.4.2; the API differs from marked 4.x.",
        "Marked does not sanitize HTML; sanitize untrusted output before inserting it into a page.",
        "Custom renderer and extension hooks stay in JavaScript."
      ],
      "gap": null,
      "docs": "docs/integrations/marked.md"
    },
    {
      "id": "nestjs",
      "name": "NestJS",
      "packageName": "@nestjs/core",
      "category": "backend",
      "status": "verified",
      "testedWith": "12.7.4",
      "versionRange": "^12.0.0",
      "summary": "Call compiled Kuza functions from NestJS controllers and providers.",
      "limitations": [
        "Verified with a NestJS 12 HTTP controller. Configure the host application and compile Kuza before starting it."
      ],
      "gap": null,
      "docs": "docs/integrations/nestjs.md"
    },
    {
      "id": "ms",
      "name": "ms",
      "packageName": "ms",
      "category": "utility",
      "status": "verified",
      "testedWith": "2.1.3",
      "versionRange": "^2.1.0",
      "summary": "Convert human-readable time spans such as \"2 days\" or \"2m\" to milliseconds and back.",
      "limitations": [
        "Verified with ms 2.1.3.",
        "Very large values are rounded to the nearest integer, as in the upstream library.",
        "String input parsing follows the upstream regex and accepts only its documented formats."
      ],
      "gap": null,
      "docs": "docs/integrations/ms.md"
    },
    {
      "id": "pluralize",
      "name": "Pluralize",
      "packageName": "pluralize",
      "category": "utility",
      "status": "verified",
      "testedWith": "8.0.0",
      "versionRange": "^8.0.0",
      "summary": "Pluralize and singularize English words with the pluralize package.",
      "limitations": [
        "Verified with pluralize 8.0.0; rules are English-specific.",
        "Irregular words rely on the upstream rule set including uncountable nouns.",
        "Custom rules use the upstream addRule API and are not persisted across processes."
      ],
      "gap": null,
      "docs": "docs/integrations/pluralize.md"
    },
    {
      "id": "svelte",
      "name": "Svelte",
      "packageName": "svelte",
      "category": "frontend",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Svelte (svelte) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for svelte (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "angular",
      "name": "Angular",
      "packageName": "@angular/core",
      "category": "frontend",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Angular (@angular/core) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @angular/core (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "qs",
      "name": "qs",
      "packageName": "qs",
      "category": "data",
      "status": "verified",
      "testedWith": "6.17.2",
      "versionRange": "^6.0.0",
      "summary": "Parse and stringify URL query strings, including nested keys and repeated values.",
      "limitations": [
        "Verified with qs 6.17.2.",
        "Default parsing limits (depth, parameter count) apply from the upstream library.",
        "Prototype-pollution protection follows the upstream defaults; do not disable it for untrusted input."
      ],
      "gap": null,
      "docs": "docs/integrations/qs.md"
    },
    {
      "id": "dotenv",
      "name": "dotenv",
      "packageName": "dotenv",
      "category": "config",
      "status": "verified",
      "testedWith": "18.0.10",
      "versionRange": "^18.0.0",
      "summary": "Parse .env files and configuration strings into plain objects.",
      "limitations": [
        "Verified with dotenv 18.0.10; the integration demonstrates parsing, not automatic process.env mutation.",
        "Variable expansion is not part of dotenv itself and is not provided here.",
        "Quote handling follows dotenv's parser rules."
      ],
      "gap": null,
      "docs": "docs/integrations/dotenv.md"
    },
    {
      "id": "solid",
      "name": "SolidJS",
      "packageName": "solid-js",
      "category": "frontend",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: SolidJS (solid-js) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for solid-js (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "typescript",
      "name": "TypeScript",
      "packageName": "typescript",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: TypeScript (typescript) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for typescript (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "yaml",
      "name": "YAML",
      "packageName": "yaml",
      "category": "parsing",
      "status": "verified",
      "testedWith": "2.9.1",
      "versionRange": "^2.0.0",
      "summary": "Parse and stringify YAML documents with the yaml package.",
      "limitations": [
        "Verified with yaml 2.9.1.",
        "Custom tags and schemas are not exercised by tests.",
        "Very large or untrusted documents should use the upstream library's limits."
      ],
      "gap": null,
      "docs": "docs/integrations/yaml.md"
    },
    {
      "id": "uuid",
      "name": "UUID",
      "packageName": "uuid",
      "category": "utility",
      "status": "verified",
      "testedWith": "14.0.3",
      "versionRange": "^14.0.0",
      "summary": "Generate RFC 4122 UUIDs and validate UUID strings.",
      "limitations": [
        "Verified with uuid 14.0.3.",
        "Random generation relies on the runtime crypto implementation available in Node.js.",
        "UUID v1/v6 timestamp-based modes are available upstream but only v4 was verified."
      ],
      "gap": null,
      "docs": "docs/integrations/uuid.md"
    },
    {
      "id": "nanoid",
      "name": "Nano ID",
      "packageName": "nanoid",
      "category": "utility",
      "status": "verified",
      "testedWith": "6.0.2",
      "versionRange": "^6.0.0",
      "summary": "Generate compact URL-safe unique IDs with configurable length.",
      "limitations": [
        "Verified with nanoid 6.0.2.",
        "Custom alphabets and custom random sources are not covered by tests.",
        "IDs are not cryptographically audited by Kuza; they use the upstream generator."
      ],
      "gap": null,
      "docs": "docs/integrations/nanoid.md"
    },
    {
      "id": "tanstack-query",
      "name": "TanStack Query",
      "packageName": "@tanstack/query-core",
      "category": "data-fetching",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: TanStack Query (@tanstack/query-core) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @tanstack/query-core (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "cookie",
      "name": "Cookie",
      "packageName": "cookie",
      "category": "data",
      "status": "verified",
      "testedWith": "2.0.2",
      "versionRange": "^2.0.0",
      "summary": "Parse Cookie request headers and serialize Set-Cookie values.",
      "limitations": [
        "Verified with cookie 2.0.2; the integration focuses on parsing and serialization helpers.",
        "Signed and JSON cookies require the upstream options and are not separately verified.",
        "Parsing malformed pairs is tolerant and follows upstream behaviour."
      ],
      "gap": null,
      "docs": "docs/integrations/cookie.md"
    },
    {
      "id": "jsonwebtoken",
      "name": "JSON Web Token",
      "packageName": "jsonwebtoken",
      "category": "auth",
      "status": "verified",
      "testedWith": "9.0.3",
      "versionRange": "^9.0.0",
      "summary": "Sign and verify JSON Web Tokens for authentication flows.",
      "limitations": [
        "Verified with jsonwebtoken 9.0.3.",
        "Keep secrets in environment variables; never hard-code them in .kuza files.",
        "Async callbacks and key rotation are upstream features that should be used from a JS host when needed."
      ],
      "gap": null,
      "docs": "docs/integrations/jsonwebtoken.md"
    },
    {
      "id": "redux-toolkit",
      "name": "Redux Toolkit",
      "packageName": "@reduxjs/toolkit",
      "category": "state",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Redux Toolkit (@reduxjs/toolkit) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @reduxjs/toolkit (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "jotai",
      "name": "Jotai",
      "packageName": "jotai",
      "category": "state",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Jotai (jotai) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for jotai (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "minimatch",
      "name": "Minimatch",
      "packageName": "minimatch",
      "category": "utility",
      "status": "verified",
      "testedWith": "11.0.19",
      "versionRange": "^11.0.0",
      "summary": "Match file paths against glob patterns using minimatch.",
      "limitations": [
        "Verified with minimatch 11.0.19.",
        "Windows path separators should be normalized to forward slashes by the caller when matching cross-platform patterns.",
        "Advanced options such as partial matching are not covered by tests."
      ],
      "gap": null,
      "docs": "docs/integrations/minimatch.md"
    },
    {
      "id": "picocolors",
      "name": "Picocolors",
      "packageName": "picocolors",
      "category": "utility",
      "status": "verified",
      "testedWith": "1.1.1",
      "versionRange": "^1.1.0",
      "summary": "Add ANSI colors to terminal output with the tiny picocolors library.",
      "limitations": [
        "Verified with picocolors 1.1.1.",
        "Colors are emitted as ANSI escape codes only when the terminal supports them; output tests should set NO_COLOR or compare with isColorSupported.",
        "Browser usage is not meaningful for terminal color output."
      ],
      "gap": null,
      "docs": "docs/integrations/picocolors.md"
    },
    {
      "id": "react-hook-form",
      "name": "React Hook Form",
      "packageName": "react-hook-form",
      "category": "ui",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: React Hook Form (react-hook-form) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for react-hook-form (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "framer-motion",
      "name": "Motion (Framer Motion)",
      "packageName": "motion",
      "category": "animation",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Motion (Framer Motion) (motion) for animation. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for motion (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "validator",
      "name": "Validator",
      "packageName": "validator",
      "category": "validation",
      "status": "verified",
      "testedWith": "13.15.35",
      "versionRange": "^13.15.0",
      "summary": "Validate and sanitize strings: emails, URLs, numbers and more with the validator package.",
      "limitations": [
        "Verified with validator 13.15.35.",
        "Sanitizers change the input string; keep the original value if you need it for logging.",
        "Locale-specific validators depend on the upstream bundled locale data."
      ],
      "gap": null,
      "docs": "docs/integrations/validator.md"
    },
    {
      "id": "gsap",
      "name": "GSAP",
      "packageName": "gsap",
      "category": "animation",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: GSAP (gsap) for animation. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for gsap (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "slugify",
      "name": "Slugify",
      "packageName": "slugify",
      "category": "utility",
      "status": "verified",
      "testedWith": "1.6.9",
      "versionRange": "^1.6.0",
      "summary": "Turn titles and arbitrary strings into URL-safe slugs.",
      "limitations": [
        "Verified with slugify 1.6.9.",
        "Non-Latin transliteration depends on the upstream charmap and may differ by language.",
        "Custom replacements are options of the upstream function and are not separately verified."
      ],
      "gap": null,
      "docs": "docs/integrations/slugify.md"
    },
    {
      "id": "three",
      "name": "Three.js",
      "packageName": "three",
      "category": "three-d",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Three.js (three) for three d. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for three (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "chartjs",
      "name": "Chart.js",
      "packageName": "chart.js",
      "category": "charts",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Chart.js (chart.js) for charts. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for chart.js (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "recharts",
      "name": "Recharts",
      "packageName": "recharts",
      "category": "charts",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Recharts (recharts) for charts. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for recharts (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "socketio",
      "name": "Socket.IO",
      "packageName": "socket.io",
      "category": "realtime",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Socket.IO (socket.io) for realtime. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for socket.io (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "firebase",
      "name": "Firebase",
      "packageName": "firebase",
      "category": "backend",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Firebase (firebase) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for firebase (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "supabase",
      "name": "Supabase",
      "packageName": "@supabase/supabase-js",
      "category": "backend",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Supabase (@supabase/supabase-js) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @supabase/supabase-js (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "prisma",
      "name": "Prisma",
      "packageName": "@prisma/client",
      "category": "database",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Prisma (@prisma/client) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @prisma/client (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "drizzle",
      "name": "Drizzle ORM",
      "packageName": "drizzle-orm",
      "category": "database",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Drizzle ORM (drizzle-orm) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for drizzle-orm (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "mongoose",
      "name": "Mongoose",
      "packageName": "mongoose",
      "category": "database",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Mongoose (mongoose) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for mongoose (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "typeorm",
      "name": "TypeORM",
      "packageName": "typeorm",
      "category": "database",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: TypeORM (typeorm) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for typeorm (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "redis",
      "name": "Redis",
      "packageName": "redis",
      "category": "database",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Redis (redis) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for redis (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "bullmq",
      "name": "BullMQ",
      "packageName": "bullmq",
      "category": "backend",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: BullMQ (bullmq) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for bullmq (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "passport",
      "name": "Passport",
      "packageName": "passport",
      "category": "auth",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Passport (passport) for auth. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for passport (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "authjs",
      "name": "Auth.js",
      "packageName": "next-auth",
      "category": "auth",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Auth.js (next-auth) for auth. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for next-auth (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "better-auth",
      "name": "Better Auth",
      "packageName": "better-auth",
      "category": "auth",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Better Auth (better-auth) for auth. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for better-auth (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "stripe",
      "name": "Stripe",
      "packageName": "stripe",
      "category": "payments",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Stripe (stripe) for payments. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for stripe (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "nodemailer",
      "name": "Nodemailer",
      "packageName": "nodemailer",
      "category": "email",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Nodemailer (nodemailer) for email. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for nodemailer (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "openapi",
      "name": "OpenAPI",
      "packageName": "openapi3-ts",
      "category": "docs",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: OpenAPI (openapi3-ts) for docs. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for openapi3-ts (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "swagger",
      "name": "Swagger UI",
      "packageName": "swagger-ui-express",
      "category": "docs",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Swagger UI (swagger-ui-express) for docs. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for swagger-ui-express (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "vitest",
      "name": "Vitest",
      "packageName": "vitest",
      "category": "testing",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Vitest (vitest) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for vitest (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "playwright",
      "name": "Playwright",
      "packageName": "@playwright/test",
      "category": "testing",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Playwright (@playwright/test) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @playwright/test (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "expo",
      "name": "Expo",
      "packageName": "expo",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Expo (expo) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for expo (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "react-native",
      "name": "React Native",
      "packageName": "react-native",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: React Native (react-native) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for react-native (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "react-navigation",
      "name": "React Navigation",
      "packageName": "@react-navigation/native",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: React Navigation (@react-navigation/native) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @react-navigation/native (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "nativewind",
      "name": "NativeWind",
      "packageName": "nativewind",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: NativeWind (nativewind) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for nativewind (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "reanimated",
      "name": "React Native Reanimated",
      "packageName": "react-native-reanimated",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: React Native Reanimated (react-native-reanimated) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for react-native-reanimated (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "async-storage",
      "name": "AsyncStorage",
      "packageName": "@react-native-async-storage/async-storage",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: AsyncStorage (@react-native-async-storage/async-storage) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @react-native-async-storage/async-storage (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "mmkv",
      "name": "React Native MMKV",
      "packageName": "react-native-mmkv",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: React Native MMKV (react-native-mmkv) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for react-native-mmkv (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "expo-notifications",
      "name": "Expo Notifications",
      "packageName": "expo-notifications",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Expo Notifications (expo-notifications) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for expo-notifications (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "flutter",
      "name": "Flutter",
      "packageName": "flutter",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Flutter (flutter) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for flutter (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "kotlin-multiplatform",
      "name": "Kotlin Multiplatform",
      "packageName": "kotlin",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Kotlin Multiplatform (kotlin) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for kotlin (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "native-android",
      "name": "Native Android",
      "packageName": "android",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Native Android (android) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for android (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "native-ios",
      "name": "Native iOS",
      "packageName": "ios",
      "category": "mobile",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Native iOS (ios) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for ios (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "python",
      "name": "Python (FastAPI/Django)",
      "packageName": "python",
      "category": "language",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Python (FastAPI/Django) (python) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for python (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "dotnet",
      "name": "C# / .NET (ASP.NET)",
      "packageName": "dotnet",
      "category": "language",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: C# / .NET (ASP.NET) (dotnet) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for dotnet (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "java-spring",
      "name": "Java / Spring Boot",
      "packageName": "spring-boot",
      "category": "language",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Java / Spring Boot (spring-boot) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for spring-boot (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "laravel",
      "name": "PHP / Laravel",
      "packageName": "laravel",
      "category": "language",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: PHP / Laravel (laravel) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for laravel (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "rust",
      "name": "Rust / WebAssembly",
      "packageName": "wasm-bindgen",
      "category": "language",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Rust / WebAssembly (wasm-bindgen) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for wasm-bindgen (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "go",
      "name": "Go",
      "packageName": "go",
      "category": "language",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Go (go) for language. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for go (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "esbuild",
      "name": "esbuild",
      "packageName": "esbuild",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: esbuild (esbuild) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for esbuild (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "rollup",
      "name": "Rollup",
      "packageName": "rollup",
      "category": "build",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Rollup (rollup) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for rollup (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "webpack",
      "name": "webpack",
      "packageName": "webpack",
      "category": "build",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: webpack (webpack) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for webpack (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "parcel",
      "name": "Parcel",
      "packageName": "parcel",
      "category": "build",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Parcel (parcel) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for parcel (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "tsup",
      "name": "tsup",
      "packageName": "tsup",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: tsup (tsup) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for tsup (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "turbo",
      "name": "Turborepo",
      "packageName": "turbo",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Turborepo (turbo) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for turbo (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "nx",
      "name": "Nx",
      "packageName": "nx",
      "category": "build",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Nx (nx) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for nx (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "pnpm",
      "name": "pnpm",
      "packageName": "pnpm",
      "category": "package-manager",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: pnpm (pnpm) for package manager. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for pnpm (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "yarn",
      "name": "Yarn",
      "packageName": "yarn",
      "category": "package-manager",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Yarn (yarn) for package manager. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for yarn (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "swc",
      "name": "SWC",
      "packageName": "@swc/core",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: SWC (@swc/core) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @swc/core (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "babel",
      "name": "Babel",
      "packageName": "babel",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Babel (babel) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for babel (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "postcss",
      "name": "PostCSS",
      "packageName": "postcss",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: PostCSS (postcss) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for postcss (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "autoprefixer",
      "name": "Autoprefixer",
      "packageName": "autoprefixer",
      "category": "ui",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Autoprefixer (autoprefixer) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for autoprefixer (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "sass",
      "name": "Sass",
      "packageName": "sass",
      "category": "ui",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Sass (sass) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for sass (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "biome",
      "name": "Biome",
      "packageName": "@biomejs/biome",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Biome (@biomejs/biome) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @biomejs/biome (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "eslint",
      "name": "ESLint",
      "packageName": "eslint",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: ESLint (eslint) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for eslint (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "prettier",
      "name": "Prettier",
      "packageName": "prettier",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Prettier (prettier) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for prettier (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "stylelint",
      "name": "Stylelint",
      "packageName": "stylelint",
      "category": "build",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Stylelint (stylelint) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for stylelint (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "husky",
      "name": "Husky",
      "packageName": "husky",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Husky (husky) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for husky (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "lint-staged",
      "name": "lint-staged",
      "packageName": "lint-staged",
      "category": "build",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: lint-staged (lint-staged) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for lint-staged (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "changesets",
      "name": "Changesets",
      "packageName": "@changesets/cli",
      "category": "build",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Changesets (@changesets/cli) for build. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @changesets/cli (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "jest",
      "name": "Jest",
      "packageName": "jest",
      "category": "testing",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Jest (jest) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for jest (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "mocha",
      "name": "Mocha",
      "packageName": "mocha",
      "category": "testing",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Mocha (mocha) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for mocha (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "ava",
      "name": "AVA",
      "packageName": "ava",
      "category": "testing",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: AVA (ava) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for ava (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "cypress",
      "name": "Cypress",
      "packageName": "cypress",
      "category": "testing",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Cypress (cypress) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for cypress (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "testing-library",
      "name": "Testing Library",
      "packageName": "@testing-library/react",
      "category": "testing",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Testing Library (@testing-library/react) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @testing-library/react (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "storybook",
      "name": "Storybook",
      "packageName": "storybook",
      "category": "testing",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Storybook (storybook) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for storybook (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "msw",
      "name": "MSW",
      "packageName": "msw",
      "category": "testing",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: MSW (msw) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for msw (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "happy-dom",
      "name": "Happy DOM",
      "packageName": "happy-dom",
      "category": "testing",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Happy DOM (happy-dom) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for happy-dom (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "faker",
      "name": "Faker",
      "packageName": "@faker-js/faker",
      "category": "testing",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Faker (@faker-js/faker) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @faker-js/faker (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "sinon",
      "name": "Sinon",
      "packageName": "sinon",
      "category": "testing",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Sinon (sinon) for testing. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for sinon (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "tanstack-table",
      "name": "TanStack Table",
      "packageName": "@tanstack/react-table",
      "category": "ui",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: TanStack Table (@tanstack/react-table) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @tanstack/react-table (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "tanstack-router",
      "name": "TanStack Router",
      "packageName": "@tanstack/react-router",
      "category": "frontend",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: TanStack Router (@tanstack/react-router) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @tanstack/react-router (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "react-router",
      "name": "React Router",
      "packageName": "react-router",
      "category": "frontend",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: React Router (react-router) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for react-router (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "pinia",
      "name": "Pinia",
      "packageName": "pinia",
      "category": "state",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Pinia (pinia) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for pinia (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "vuex",
      "name": "Vuex",
      "packageName": "vuex",
      "category": "state",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Vuex (vuex) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for vuex (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "mobx",
      "name": "MobX",
      "packageName": "mobx",
      "category": "state",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: MobX (mobx) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for mobx (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "valtio",
      "name": "Valtio",
      "packageName": "valtio",
      "category": "state",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Valtio (valtio) for state. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for valtio (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "swr",
      "name": "SWR",
      "packageName": "swr",
      "category": "data-fetching",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: SWR (swr) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for swr (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "ky",
      "name": "Ky",
      "packageName": "ky",
      "category": "data-fetching",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Ky (ky) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for ky (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "ofetch",
      "name": "ofetch",
      "packageName": "ofetch",
      "category": "data-fetching",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: ofetch (ofetch) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for ofetch (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "got",
      "name": "Got",
      "packageName": "got",
      "category": "data-fetching",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Got (got) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for got (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "graphql",
      "name": "GraphQL",
      "packageName": "graphql",
      "category": "data",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: GraphQL (graphql) for data. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for graphql (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "apollo-client",
      "name": "Apollo Client",
      "packageName": "@apollo/client",
      "category": "data-fetching",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Apollo Client (@apollo/client) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @apollo/client (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "urql",
      "name": "urql",
      "packageName": "urql",
      "category": "data-fetching",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: urql (urql) for data fetching. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for urql (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "trpc",
      "name": "tRPC",
      "packageName": "@trpc/server",
      "category": "backend",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: tRPC (@trpc/server) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @trpc/server (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "valibot",
      "name": "Valibot",
      "packageName": "valibot",
      "category": "validation",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Valibot (valibot) for validation. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for valibot (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "yup",
      "name": "Yup",
      "packageName": "yup",
      "category": "validation",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Yup (yup) for validation. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for yup (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "joi",
      "name": "Joi",
      "packageName": "joi",
      "category": "validation",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Joi (joi) for validation. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for joi (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "luxon",
      "name": "Luxon",
      "packageName": "luxon",
      "category": "dates",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Luxon (luxon) for dates. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for luxon (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "hapi",
      "name": "hapi",
      "packageName": "@hapi/hapi",
      "category": "backend",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: hapi (@hapi/hapi) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @hapi/hapi (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "graphql-yoga",
      "name": "GraphQL Yoga",
      "packageName": "graphql-yoga",
      "category": "backend",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: GraphQL Yoga (graphql-yoga) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for graphql-yoga (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "apollo-server",
      "name": "Apollo Server",
      "packageName": "@apollo/server",
      "category": "backend",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Apollo Server (@apollo/server) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @apollo/server (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "knex",
      "name": "Knex",
      "packageName": "knex",
      "category": "database",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Knex (knex) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for knex (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "sequelize",
      "name": "Sequelize",
      "packageName": "sequelize",
      "category": "database",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Sequelize (sequelize) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for sequelize (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "mikro-orm",
      "name": "MikroORM",
      "packageName": "@mikro-orm/core",
      "category": "database",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: MikroORM (@mikro-orm/core) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @mikro-orm/core (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "pg",
      "name": "pg",
      "packageName": "pg",
      "category": "database",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: pg (pg) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for pg (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "mysql2",
      "name": "mysql2",
      "packageName": "mysql2",
      "category": "database",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: mysql2 (mysql2) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for mysql2 (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "mongodb",
      "name": "MongoDB",
      "packageName": "mongodb",
      "category": "database",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: MongoDB (mongodb) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for mongodb (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "ioredis",
      "name": "ioredis",
      "packageName": "ioredis",
      "category": "database",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: ioredis (ioredis) for database. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for ioredis (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "kafkajs",
      "name": "KafkaJS",
      "packageName": "kafkajs",
      "category": "queue",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: KafkaJS (kafkajs) for queue. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for kafkajs (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "amqplib",
      "name": "RabbitMQ (amqplib)",
      "packageName": "amqplib",
      "category": "queue",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: RabbitMQ (amqplib) (amqplib) for queue. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for amqplib (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "agenda",
      "name": "Agenda",
      "packageName": "agenda",
      "category": "queue",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Agenda (agenda) for queue. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for agenda (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "node-cron",
      "name": "node-cron",
      "packageName": "node-cron",
      "category": "backend",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: node-cron (node-cron) for backend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for node-cron (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "winston",
      "name": "Winston",
      "packageName": "winston",
      "category": "logging",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Winston (winston) for logging. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for winston (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "morgan",
      "name": "Morgan",
      "packageName": "morgan",
      "category": "logging",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Morgan (morgan) for logging. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for morgan (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "rate-limiter-flexible",
      "name": "rate-limiter-flexible",
      "packageName": "rate-limiter-flexible",
      "category": "security",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: rate-limiter-flexible (rate-limiter-flexible) for security. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for rate-limiter-flexible (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "bcryptjs",
      "name": "bcryptjs",
      "packageName": "bcryptjs",
      "category": "security",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: bcryptjs (bcryptjs) for security. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for bcryptjs (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "argon2",
      "name": "Argon2",
      "packageName": "argon2",
      "category": "security",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Argon2 (argon2) for security. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for argon2 (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "jose",
      "name": "jose",
      "packageName": "jose",
      "category": "security",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: jose (jose) for security. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for jose (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "oauth2-server",
      "name": "OAuth2 Server",
      "packageName": "oauth2-server",
      "category": "auth",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: OAuth2 Server (oauth2-server) for auth. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for oauth2-server (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "vue-router",
      "name": "Vue Router",
      "packageName": "vue-router",
      "category": "frontend",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Vue Router (vue-router) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for vue-router (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "nuxt",
      "name": "Nuxt",
      "packageName": "nuxt",
      "category": "frontend",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Nuxt (nuxt) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for nuxt (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "astro",
      "name": "Astro",
      "packageName": "astro",
      "category": "frontend",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Astro (astro) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for astro (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "preact",
      "name": "Preact",
      "packageName": "preact",
      "category": "frontend",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Preact (preact) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for preact (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "lit",
      "name": "Lit",
      "packageName": "lit",
      "category": "frontend",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Lit (lit) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for lit (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "alpinejs",
      "name": "Alpine.js",
      "packageName": "alpinejs",
      "category": "frontend",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Alpine.js (alpinejs) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for alpinejs (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "sveltekit",
      "name": "SvelteKit",
      "packageName": "@sveltejs/kit",
      "category": "frontend",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: SvelteKit (@sveltejs/kit) for frontend. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @sveltejs/kit (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "daisyui",
      "name": "daisyUI",
      "packageName": "daisyui",
      "category": "ui",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: daisyUI (daisyui) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for daisyui (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "radix-ui",
      "name": "Radix UI",
      "packageName": "@radix-ui/react-dialog",
      "category": "ui",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Radix UI (@radix-ui/react-dialog) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @radix-ui/react-dialog (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "headlessui",
      "name": "Headless UI",
      "packageName": "@headlessui/react",
      "category": "ui",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Headless UI (@headlessui/react) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @headlessui/react (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "chakra-ui",
      "name": "Chakra UI",
      "packageName": "@chakra-ui/react",
      "category": "ui",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Chakra UI (@chakra-ui/react) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @chakra-ui/react (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "mantine",
      "name": "Mantine",
      "packageName": "@mantine/core",
      "category": "ui",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Mantine (@mantine/core) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @mantine/core (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "d3",
      "name": "D3",
      "packageName": "d3",
      "category": "charts",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: D3 (d3) for charts. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for d3 (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "echarts",
      "name": "ECharts",
      "packageName": "echarts",
      "category": "charts",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: ECharts (echarts) for charts. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for echarts (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "apexcharts",
      "name": "ApexCharts",
      "packageName": "apexcharts",
      "category": "charts",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: ApexCharts (apexcharts) for charts. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for apexcharts (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "pixi",
      "name": "PixiJS",
      "packageName": "pixi.js",
      "category": "three-d",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: PixiJS (pixi.js) for three d. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for pixi.js (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "mapbox-gl",
      "name": "Mapbox GL",
      "packageName": "mapbox-gl",
      "category": "ui",
      "status": "planned",
      "testedWith": null,
      "versionRange": null,
      "summary": "Planned integration: Mapbox GL (mapbox-gl) for ui. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for mapbox-gl (planned stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "capacitor",
      "name": "Capacitor",
      "packageName": "@capacitor/core",
      "category": "mobile",
      "status": "candidate",
      "testedWith": null,
      "versionRange": null,
      "summary": "Candidate integration: Capacitor (@capacitor/core) for mobile. Tracked in the catalogue, not verified and not installable with `kuza integrate` yet.",
      "limitations": [
        "Not verified: an adapter and an end-to-end test are required before installation is enabled."
      ],
      "gap": "Requires a verified adapter for @capacitor/core (candidate stage: no installable files or end-to-end test yet).",
      "docs": null
    },
    {
      "id": "ajv",
      "name": "AJV",
      "packageName": "ajv",
      "category": "validation",
      "status": "verified",
      "testedWith": "8.20.0",
      "versionRange": "^8.0.0",
      "summary": "Validate JSON data against JSON Schema with AJV.",
      "limitations": [
        "Verified with ajv 8.20.0.",
        "Each Ajv instance compiles schemas in memory; reuse an instance instead of recompiling per request.",
        "Formats (email, uri and others) are only available when the extra ajv-formats package is installed and registered."
      ],
      "gap": null,
      "docs": "docs/integrations/ajv.md"
    },
    {
      "id": "chalk",
      "name": "Chalk",
      "packageName": "chalk",
      "category": "utility",
      "status": "verified",
      "testedWith": "6.0.1",
      "versionRange": "^6.0.0",
      "summary": "Style terminal strings with Chalk (colors, bold, underline).",
      "limitations": [
        "Verified with chalk 6.0.1; it is ESM-only and requires Node.js 20+.",
        "Color detection depends on the terminal; set NO_COLOR or FORCE_COLOR for deterministic tests.",
        "Styles wrap strings in ANSI sequences, so length calculations must account for escape codes."
      ],
      "gap": null,
      "docs": "docs/integrations/chalk.md"
    },
    {
      "id": "moment",
      "name": "Moment.js",
      "packageName": "moment",
      "category": "dates",
      "status": "verified",
      "testedWith": "2.31.0",
      "versionRange": "^2.0.0",
      "summary": "Legacy date-time library for parsing, formatting and date arithmetic.",
      "limitations": [
        "Verified with moment 2.31.0; Day.js is a lighter option for new projects.",
        "Time zones and locales are not included unless loaded in a JS host.",
        "Moment is maintained in maintenance mode upstream; prefer Day.js or date-fns for new code."
      ],
      "gap": null,
      "docs": "docs/integrations/moment.md"
    },
    {
      "id": "cors",
      "name": "cors",
      "packageName": "cors",
      "category": "backend",
      "status": "verified",
      "testedWith": "2.8.6",
      "versionRange": "^2.8.0",
      "summary": "Create a CORS middleware function from the cors package for an Express-style server.",
      "limitations": [
        "Verified with cors 2.8.6; the integration constructs middleware, while route mounting belongs to the host server.",
        "Kuza's built-in `cors >> origin` command is enough for simple servers; use this package for complex option objects.",
        "Preflight handling depends on the host framework's OPTIONS routing."
      ],
      "gap": null,
      "docs": "docs/integrations/cors.md"
    },
    {
      "id": "helmet",
      "name": "Helmet",
      "packageName": "helmet",
      "category": "security",
      "status": "verified",
      "testedWith": "9.0.0",
      "versionRange": "^9.0.0",
      "summary": "Apply security-related HTTP headers using Helmet middleware.",
      "limitations": [
        "Verified with helmet 9.0.0; middleware must be mounted on an Express-compatible server.",
        "Content Security Policy configuration is application-specific and not provided by default.",
        "Kuza's server runtime does not include Helmet automatically."
      ],
      "gap": null,
      "docs": "docs/integrations/helmet.md"
    },
    {
      "id": "pino",
      "name": "Pino",
      "packageName": "pino",
      "category": "logging",
      "status": "verified",
      "testedWith": "10.4.0",
      "versionRange": "^10.0.0",
      "summary": "Structured JSON logging with Pino.",
      "limitations": [
        "Verified with pino 10.4.0.",
        "Pretty transport in development requires pino-pretty, which is not included.",
        "High-throughput asynchronous transports should be configured in a JS host."
      ],
      "gap": null,
      "docs": "docs/integrations/pino.md"
    },
    {
      "id": "supertest",
      "name": "Supertest",
      "packageName": "supertest",
      "category": "testing",
      "status": "verified",
      "testedWith": "7.3.2",
      "versionRange": "^7.0.0",
      "summary": "Test HTTP handlers by sending requests to an Express-style app in-process.",
      "limitations": [
        "Verified with supertest 7.3.2 and Express 5.",
        "Tests are usually run from a JS test runner; the integration shows the Kuza-side setup.",
        "It does not start an external server; use real HTTP tests for the Kuza server runtime."
      ],
      "gap": null,
      "docs": "docs/integrations/supertest.md"
    },
    {
      "id": "undici",
      "name": "Undici",
      "packageName": "undici",
      "category": "data-fetching",
      "status": "verified",
      "testedWith": "8.14.1",
      "versionRange": "^8.0.0",
      "summary": "Use Node.js's HTTP client primitives (Response, fetch, MIME parsing) from Undici.",
      "limitations": [
        "Verified with undici 8.14.1.",
        "Kuza's built-in fetch helpers cover simple requests; Undici gives access to lower-level APIs.",
        "Connection pooling must be configured explicitly for advanced use."
      ],
      "gap": null,
      "docs": "docs/integrations/undici.md"
    },
    {
      "id": "better-sqlite3",
      "name": "better-sqlite3",
      "packageName": "better-sqlite3",
      "category": "database",
      "status": "verified",
      "testedWith": "13.2.0",
      "versionRange": "^13.0.0",
      "summary": "Synchronous SQLite access: open a database, run SQL and read rows with better-sqlite3.",
      "limitations": [
        "Verified with better-sqlite3 13.2.0; it is a native addon and requires a supported Node.js/platform combination.",
        "Synchronous queries block the event loop; keep long queries out of request handlers.",
        "Use prepared statements with bound parameters for untrusted values."
      ],
      "gap": null,
      "docs": "docs/integrations/better-sqlite3.md"
    },
    {
      "id": "zustand",
      "name": "Zustand",
      "packageName": "zustand",
      "category": "state",
      "status": "verified",
      "testedWith": "5.1.0",
      "versionRange": "^5.0.0",
      "summary": "Create a small global state store with Zustand's vanilla API and read or update it from Kuza.",
      "limitations": [
        "Verified with zustand 5.1.0 using the vanilla store API; React hooks belong to React components.",
        "Browser persistence middleware is not included by default.",
        "State is per JS context; do not share mutable state across server requests."
      ],
      "gap": null,
      "docs": "docs/integrations/zustand.md"
    },
    {
      "id": "ws",
      "name": "ws",
      "packageName": "ws",
      "category": "realtime",
      "status": "verified",
      "testedWith": "8.23.4",
      "versionRange": "^8.0.0",
      "summary": "Create WebSocket servers and clients with the ws library.",
      "limitations": [
        "Verified with ws 8.23.4; the test starts and immediately closes a local server.",
        "Authentication, heartbeats and reconnection logic must be implemented by the application.",
        "Kuza's HTTP server runtime does not automatically upgrade WebSocket connections."
      ],
      "gap": null,
      "docs": "docs/integrations/ws.md"
    },
    {
      "id": "glob",
      "name": "glob",
      "packageName": "glob",
      "category": "utility",
      "status": "verified",
      "testedWith": "15.0.9",
      "versionRange": "^15.0.0",
      "summary": "Find files by glob pattern with the glob package.",
      "limitations": [
        "Verified with glob 15.0.9; Node.js only.",
        "Large directory trees can be slow; pass ignore patterns and limits as needed.",
        "Windows path results use the platform separator."
      ],
      "gap": null,
      "docs": "docs/integrations/glob.md"
    },
    {
      "id": "vue",
      "name": "Vue",
      "packageName": "vue",
      "category": "frontend",
      "status": "verified",
      "testedWith": "3.5.48",
      "versionRange": "^3.0.0",
      "summary": "Use Kuza logic inside Vue apps through a compiled ES module and Vue's reactivity API.",
      "limitations": [
        "Verified with Vue 3.5.48; Vue 2 is not covered.",
        "Single-file components (.vue) still need a Vue build tool; Kuza provides the logic module.",
        "The integration verifies reactive state interoperability, not a template compiler."
      ],
      "gap": null,
      "docs": "docs/integrations/vue.md"
    },
    {
      "id": "json5",
      "name": "JSON5",
      "packageName": "json5",
      "category": "parsing",
      "status": "verified",
      "testedWith": "2.2.3",
      "versionRange": "^2.0.0",
      "summary": "Parse JSON5 (comments, trailing commas, unquoted keys) into plain JavaScript objects.",
      "limitations": [
        "Verified with json5 2.2.3.",
        "JSON5 is a superset with extra syntax; do not use it as a strict JSON validator.",
        "Circular references are not part of the data model."
      ],
      "gap": null,
      "docs": "docs/integrations/json5.md"
    },
    {
      "id": "axios",
      "name": "Axios",
      "packageName": "axios",
      "category": "data-fetching",
      "status": "verified",
      "testedWith": "1.22.0",
      "versionRange": "^1.0.0",
      "summary": "Use Axios for HTTP requests and URL building with interceptors and instance configuration.",
      "limitations": [
        "Verified with axios 1.22.0; the built-in integration test focuses on URL/config helpers.",
        "Browser adapters need a browser bundle; server requests run in Node.js.",
        "Kuza's built-in fetch helpers are enough for simple calls and avoid the extra dependency."
      ],
      "gap": null,
      "docs": "docs/integrations/axios.md"
    },
    {
      "id": "date-fns",
      "name": "date-fns",
      "packageName": "date-fns",
      "category": "dates",
      "status": "verified",
      "testedWith": "4.4.0",
      "versionRange": "^4.0.0",
      "summary": "Immutable date utility functions: parse ISO dates, format, add and compare.",
      "limitations": [
        "Verified with date-fns 4.4.0.",
        "Tree-shaking only applies when importing individual functions from JS; `use \"date-fns\"` loads the namespace.",
        "Time zone functions live in separate packages and are not included."
      ],
      "gap": null,
      "docs": "docs/integrations/date-fns.md"
    },
    {
      "id": "rxjs",
      "name": "RxJS",
      "packageName": "rxjs",
      "category": "data",
      "status": "verified",
      "testedWith": "7.8.2",
      "versionRange": "^7.0.0",
      "summary": "Compose asynchronous streams with Observables and operators from RxJS.",
      "limitations": [
        "Verified with rxjs 7.8.2.",
        "Remember to unsubscribe long-lived subscriptions to avoid leaks.",
        "Scheduler and testing utilities are upstream APIs not separately verified."
      ],
      "gap": null,
      "docs": "docs/integrations/rxjs.md"
    },
    {
      "id": "ramda",
      "name": "Ramda",
      "packageName": "ramda",
      "category": "utility",
      "status": "verified",
      "testedWith": "0.32.0",
      "versionRange": "^0.32.0",
      "summary": "Use Ramda's curried, data-first utilities for functional data transformations.",
      "limitations": [
        "Verified with ramda 0.32.0.",
        "Some Ramda functions are curried by default; pass all arguments explicitly or wrap them in a JS host.",
        "TypeScript definitions are separate and only apply to TypeScript files."
      ],
      "gap": null,
      "docs": "docs/integrations/ramda.md"
    },
    {
      "id": "koa",
      "name": "Koa",
      "packageName": "koa",
      "category": "backend",
      "status": "verified",
      "testedWith": "3.3.1",
      "versionRange": "^3.0.0",
      "summary": "Create Koa servers and middleware chains with Koa's context and response API.",
      "limitations": [
        "Verified with Koa 3.3.1; Koa 2 middleware differences are not tested.",
        "Streaming responses and error handling middleware should be added by the application.",
        "Kuza's own server runtime is separate and does not wrap Koa."
      ],
      "gap": null,
      "docs": "docs/integrations/koa.md"
    },
    {
      "id": "hono",
      "name": "Hono",
      "packageName": "hono",
      "category": "backend",
      "status": "verified",
      "testedWith": "5.0.3",
      "versionRange": "^5.0.0",
      "summary": "Build web-standard HTTP handlers and apps with Hono's routing and request helpers.",
      "limitations": [
        "Verified with Hono 5.0.3.",
        "Platform adapters (Node, Bun, Deno, edge) depend on the deployment target.",
        "Middleware from Hono's ecosystem must be installed separately."
      ],
      "gap": null,
      "docs": "docs/integrations/hono.md"
    },
    {
      "id": "fastify",
      "name": "Fastify",
      "packageName": "fastify",
      "category": "backend",
      "status": "verified",
      "testedWith": "5.12.10",
      "versionRange": "^5.0.0",
      "summary": "Create Fastify servers, register routes and test them with the built-in inject API.",
      "limitations": [
        "Verified with Fastify 5.12.10.",
        "Plugins and schema validation are upstream features that need separate verification.",
        "Graceful shutdown is the application's responsibility."
      ],
      "gap": null,
      "docs": "docs/integrations/fastify.md"
    },
    {
      "id": "cheerio",
      "name": "Cheerio",
      "packageName": "cheerio",
      "category": "parsing",
      "status": "verified",
      "testedWith": "1.2.0",
      "versionRange": "^1.0.0",
      "summary": "Parse HTML and query it with jQuery-like selectors using Cheerio.",
      "limitations": [
        "Verified with Cheerio 1.2.0.",
        "Cheerio is not a browser DOM; scripts are not executed.",
        "Malformed HTML is repaired by the parser; verify selectors against real markup."
      ],
      "gap": null,
      "docs": "docs/integrations/cheerio.md"
    },
    {
      "id": "js-yaml",
      "name": "js-yaml",
      "packageName": "js-yaml",
      "category": "parsing",
      "status": "verified",
      "testedWith": "5.6.1",
      "versionRange": "^5.0.0",
      "summary": "Parse and dump YAML with js-yaml, including nested objects and lists.",
      "limitations": [
        "Verified with js-yaml 5.6.1.",
        "Unsafe code execution constructs are disabled by default; use safe load schemas for untrusted YAML.",
        "Custom schemas are an upstream feature not covered by tests."
      ],
      "gap": null,
      "docs": "docs/integrations/js-yaml.md"
    },
    {
      "id": "debug",
      "name": "debug",
      "packageName": "debug",
      "category": "logging",
      "status": "verified",
      "testedWith": "4.4.3",
      "versionRange": "^4.0.0",
      "summary": "Namespaced debug logging controlled by the DEBUG environment variable.",
      "limitations": [
        "Verified with debug 4.4.3.",
        "Output is disabled unless the DEBUG environment variable matches the namespace.",
        "Not intended as a structured production logger; use pino for that."
      ],
      "gap": null,
      "docs": "docs/integrations/debug.md"
    },
    {
      "id": "lru-cache",
      "name": "lru-cache",
      "packageName": "lru-cache",
      "category": "utility",
      "status": "verified",
      "testedWith": "11.6.3",
      "versionRange": "^11.0.0",
      "summary": "In-memory least-recently-used cache with size limits and eviction.",
      "limitations": [
        "Verified with lru-cache 11.6.3.",
        "The cache is per process and is not shared between workers or servers.",
        "TTL and stale-while-revalidate options follow upstream semantics and are not separately verified."
      ],
      "gap": null,
      "docs": "docs/integrations/lru-cache.md"
    }
  ]
};
