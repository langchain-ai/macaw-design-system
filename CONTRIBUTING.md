# Contributing to Macaw Design System

Bug reports, component fixes, and documentation improvements are welcome.
Use [GitHub issues](https://github.com/langchain-ai/macaw-design-system/issues)
for bugs and proposals. Include a small reproduction, package and React
versions, browser, and screenshots when relevant. Report vulnerabilities
privately through [SECURITY.md](SECURITY.md).

All contributors must follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Where changes land

Macaw is developed in `sdks/macaw` in LangChain's internal monorepo, and
Copybara pushes each merged change from there to this repository's `main`.
Open issues and pull requests here; maintainers make accepted changes in the
monorepo so the next export does not revert them.

Do not edit the `CHANGELOG.md` files or the `version` in the package manifests.
The release workflow writes them on this repository's `main`, and the export
leaves them there.

## Develop locally

Use the Node.js version supported by `engines.node` and the pnpm version pinned
in `packageManager` in the root [package.json](package.json).

```sh
pnpm install --frozen-lockfile
pnpm build-all
pnpm storybook
```

Storybook runs at <http://localhost:5264>. Build the packages with `pnpm build-all`;
each package writes its output to `packages/<name>/dist/`.

Read [DESIGN.md](packages/components/docs/DESIGN.md) for component rules and
[STYLES.md](packages/components/docs/STYLES.md) for tokens. Components live in
`packages/components/src/components/<Name>/`, alongside their stories and tests. Cross-component
examples live in `packages/components/src/stories/`.

Keep product routing, data fetching, authentication, analytics, and business
logic in the consuming application. Use named exports and update the package
export map and consumer examples when changing the public API.

## Find components

Use `pnpm design-system search <capability>` and
`pnpm --silent design-system inspect <name> --json` to find exact imports and
colocated stories. This contributor command reads live source and story tags. The published `macaw`
command reads the built catalog instead.

## Link to a consuming project

To test local Macaw changes in any project that depends on
`@langchain/macaw-components`, link your checkout instead of publishing a test
version. First, follow the [consumer setup](README.md#install) in that project.

```sh
# Terminal 1: your Macaw checkout
cd /path/to/macaw-design-system
pnpm build-all

# Terminal 2: the consuming application's package directory
cd /path/to/your-project
pnpm link /path/to/macaw-design-system/packages/components
pnpm dev
```

Replace the paths with your local directories and use your application's dev
command in place of `pnpm dev` if it differs. Wait for the Macaw build to finish
before starting the application. After editing Macaw source, rerun `pnpm build-all`
from the Macaw checkout to update the linked packages.

Relative paths work too, such as `../macaw-design-system/packages/components`
from a sibling checkout. In LangChain's monorepo, the apps already install Macaw
from `sdks/macaw`, so run `make macaw` from the monorepo root instead of linking.

Link `packages/tokens` too when testing direct imports from
`@langchain/macaw-tokens`. Only code that imports Macaw packages will use the
linked changes; linking does not replace a project's own components.

For publication checks, run `pnpm pack:check` from the Macaw checkout to test all
three tarballs in an isolated consumer. To return to the version in the consuming
project's `package.json` and lockfile, run this from its package directory:

```sh
pnpm unlink @langchain/macaw-components
```

Unlink `@langchain/macaw-tokens` too if you linked it.

## Accessibility checks

The Storybook Accessibility panel runs axe checks on each story, including
portaled content. Existing catalog findings are reported as warnings (`todo`)
while stories tagged `a11y-test` use `parameters.a11y.test: 'error'` and block CI
on violations. The suite uses the addon's default axe rules without additional exclusions.

Run the browser suite locally (Node 26+):

```sh
pnpm exec playwright install chromium
pnpm test:a11y
```

The suite runs the tagged stories in Chromium in both light and dark themes.
It also checks keyboard toggling, tab selection, disabled-tab navigation, and dialog focus trapping/restoration.
To expand coverage, tag a story `a11y-test` and set its a11y test mode to `error`.
Use `play` functions to expose interactive states before the automatic axe scan.
Keep meaningful accessible names and avoid blanket rule exclusions. Automated
checks complement manual keyboard and screen-reader testing.

## Before opening a pull request

```sh
pnpm format
pnpm lint
pnpm check
pnpm pack:check
```

`pnpm check` runs the typecheck, tests, package build and verification, and a
production Storybook build. For documentation-only changes, formatting and
checking the rendered content and links are sufficient.

Add tests for behavior changes. Inspect keyboard navigation, focus,
disabled/loading/error states, light and dark themes, and narrow viewports in
Storybook when changing components.

Describe the problem, solution, and validation in your pull request. Include
screenshots for visual changes and call out changes to APIs, tokens, or default
behavior. Review and understand every change you submit, including generated
code; PR authors should be able to explain and defend their work.

## Package boundaries

- `packages/tokens`: token CSS, generated JSON, and framework-independent docs.
- `packages/components`: React code, stories, styles, Tailwind preset, usage docs,
  and generated catalog. Depends on tokens.
- `packages/cli`: dependency-free CLI and agent setup templates. Reads the
  consumer's installed catalog without importing React or repository source.

Keep behavior and visuals unchanged when moving files across these boundaries.
A public contract change needs the matching export map, documentation, and
consumer verification updates. Releases use a shared version.
