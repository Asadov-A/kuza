/**
 * postinstall for kuza-lang.
 *
 * Installing the package is deliberately side-effect-free: it never creates,
 * edits or deletes project files. Project creation is an explicit step:
 *
 *   npx kuza new my-app
 *   npx kuza new my-app --target backend
 *   npx kuza new . --mode minimal      (add Kuza to an existing project)
 *
 * Set KUZA_NO_POSTINSTALL=1 to silence the hint. Global installs stay quiet.
 */

if (process.env.npm_config_global === "true") process.exit(0);
if (/^(1|true|yes)$/i.test(process.env.KUZA_NO_POSTINSTALL || "")) process.exit(0);

console.log(
  [
    "",
    "Kuza installed — your project files were not modified.",
    "",
    "Create a project explicitly:",
    "  npm create kuza@latest              # interactive setup in an empty folder",
    "  npm create kuza@latest -- my-app     # create a new folder",
    "  npx kuza new . --mode minimal        # add Kuza to an existing project",
    "",
    "Explore locally: npx kuza welcome  ·  npx kuza docs",
    "More tools: npx kuza integrations  ·  npx kuza ai --doctor",
    "",
  ].join("\n"),
);
