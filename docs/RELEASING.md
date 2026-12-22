# Releasing Kuza

Run these commands from the repository root. Publishing makes packages public
and requires access to their npm names and the VS Code Marketplace publisher.
Review the version numbers and your changes before publishing.

## Verify and package

```sh
npm ci
npm run build
npm run site
npm test
npm run verify:frameworks
npm run package:vscode
npm pack -w kuza-core --dry-run
npm pack -w kuza-lang --dry-run
npm pack -w create-kuza --dry-run
```

The site build copies the landing page and offline documentation into
`kuza-lang`'s `templates/welcome`. Run `npm run site` after changing the
website or documentation generator. The VSIX is written to `packages/vscode`.

## npm

Check `npm whoami` and log in with `npm login` if needed. Each published
version must be new. Update package versions and the dependent version ranges
in the workspace manifests, then run `npm install --package-lock-only`.
Publish in dependency order:

```sh
npm run publish:npm
```

This builds and publishes `kuza-core`, `kuza-lang`, then `create-kuza`.
If a publish fails partway through, use the individual scripts for the
remaining packages after checking the registry. The creator enables
`npm create kuza@latest`. Test it in an empty directory after publishing.

## VS Code Marketplace

Register or use the publisher named in `packages/vscode/package.json`.
Authenticate with the Marketplace using the method in the official
[publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension).
After incrementing the extension version, run:

```sh
npm run publish:vscode
```

Users can then search for Kuza in VS Code Extensions. For local testing,
use `npm run package:vscode` and install the resulting VSIX from the
Extensions menu.
