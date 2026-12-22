# Publish the Kuza website

The public product website lives in `site/`. It includes the landing page,
documentation and interactive examples. The project starter is generated
separately from `packages/cli/templates/main.kuza`.

## Vercel

1. Run `npm run build` and `npm run site` from the repository root after
   changing the language or documentation. Commit the generated `site/` files.
2. Import the GitHub repository as a new Vercel project.
3. Set Root Directory to `site` and Framework Preset to Other. The included
   `site/vercel.json` serves the checked-in static files without a build step.
4. Deploy and test the assigned `*.vercel.app` address. Add a custom domain
   under Settings → Domains if desired.

The site works as a static deployment. The local CLI's `npm run server`
is a separate Node.js process and is not deployed by this configuration.

## Technology detection

Kuza-generated HTML includes a `generator` meta tag, `data-kuza` on the
HTML element and `window.__KUZA__`. Detection services can use those signals
once they support Kuza. Submit the public URL and signals to
[Wappalyzer](https://www.wappalyzer.com/technologies/suggest/).
Actual technologies used by a page may also appear in its report.
