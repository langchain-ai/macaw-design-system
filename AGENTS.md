# General Guidelines for working with Nx

- This project uses nx to manage the monorepo, builds, and deployments, along with pnpm. Do not deviate from using these tools.

# Design-system changes

Before changing components, tokens, styles, icons, stories, exports, or package documentation, read [.agents/skills/design-system/SKILL.md](.agents/skills/design-system/SKILL.md). Follow its component discovery, package boundaries, accessibility, and verification rules. Read [DESIGN.md](packages/components/docs/DESIGN.md) for component behavior and [STYLES.md](packages/components/docs/STYLES.md) for styling changes. Keep product workflows in consuming applications and reuse existing components and semantic tokens.

# Where changes land

This workspace is `sdks/macaw` in LangChain's internal monorepo. Copybara exports it to `langchain-ai/macaw-design-system`, where `nx release` publishes each export. Make changes in the monorepo; a change merged only on that repository is reverted by the next export. Leave the `CHANGELOG.md` files and the `version` in each package manifest alone: `nx release` writes them on that repository's `main`, and the export keeps them there.

In the monorepo, the LangSmith app and other internal apps install these
packages from this directory, not from npm, so they use a change as soon as it
merges. When a change alters a component's API or behavior, update their call
sites in the same pull request; their CI runs against this directory. `make
macaw` from the monorepo root rebuilds Macaw and refreshes their installed
copies.
