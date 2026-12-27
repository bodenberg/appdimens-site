# appdimens-site

The website of [AppDimens](https://github.com/bodenberg/appdimens): what it does, a calculator that writes the code for every library, downloads, guides, the skills for coding agents and the MCP server. English at `/`, Portuguese at `/pt/`.

It is a static site made with [Astro](https://astro.build), with two 3D scenes in Three.js. Without WebGL or JavaScript the drawings are flat and the content is all there. With "reduce motion" nothing moves by itself.

## Run it

Node 22.12 or newer; PHP only to build the WordPress plugin among the downloads.

```sh
npm ci
npm run downloads   # builds the files of public/downloads from the commits in src/data/pins.json
npm run dev
```

Before sending a change:

```sh
npm run typecheck && npm test && npm run build && npm run check:dist
npx playwright install chromium && npm run test:e2e
```

## Where the facts come from

Nothing about the libraries is typed twice. Do not edit the generated files by hand.

| Command | Reads | Writes |
| --- | --- | --- |
| `npm run sync` | the newest `main` of the hub, skills, MCP server, design plugin and PHP | `src/content/docs`, `src/data/*.json`, `tests/unit/factors.json` |
| `npm run status` | the package registries | `src/data/status.json` |
| `npm run downloads` | the commits in `src/data/pins.json` | `public/downloads`, `src/data/downloads.json` |

`SITE_SOURCES=<folder>` uses clones you already have. Behind a proxy, add `NODE_USE_ENV_PROXY=1`.

An install command appears only when the registry really has the package; until then the page offers the repository. The names, texts and commands of each library are in `src/lib/libraries.ts`. The calculator (`src/lib/engine.ts`) is tested against the shared conformance cases.

## Publishing

`.github/workflows/site.yml` tests every change. On `main`, and once a day, it also reads the newest guides and versions, builds and publishes to GitHub Pages. Pages has to be on once: Settings, Pages, Source, **GitHub Actions**. Until then the workflow builds, tests and says that it did not publish.

Another address: set `SITE_URL` and `SITE_BASE` for the build, and change `public/robots.txt`.

## Em português

Este é o site do AppDimens. Para rodar: `npm ci`, `npm run downloads`, `npm run dev`. Os guias, as versões e os downloads vêm dos outros repositórios pelos comandos da tabela acima; não edite esses arquivos à mão. Para publicar, ative o GitHub Pages uma vez em Settings, Pages, Source, **GitHub Actions**.

## License

[Apache 2.0](LICENSE)
