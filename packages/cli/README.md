# Macaw CLI

Discover the components installed in your project and set up agent guidance.
This package has no React or component runtime dependencies.

```sh
pnpm add -D @langchain/macaw-cli
pnpm exec macaw search "loading"
pnpm exec macaw inspect Button --json
pnpm exec macaw foundations spacing
pnpm exec macaw init
```

Run commands in a project with `@langchain/macaw-components` installed. Discovery
reads that version's catalog, so import suggestions match the installed API.
`list`, `search`, `inspect`, and `foundations` support `--json`; `search` also
accepts `--limit`. `foundations` lists focused sections of the installed
`DESIGN.md` and `STYLES.md`, and `foundations <topic>` prints one.
Copy the `importStatement` returned by `inspect <name> --json` exactly, including
its component subpath, to use the installed package's public API.
Search Macaw before creating or copying a shared UI primitive into an application.

The [Macaw Storybook](https://macaw.langchain.dev/) hosts
shared examples. It can be newer than your installed package, so use the installed
catalog and docs when checking API compatibility.

`init` creates `.agents/skills/macaw/SKILL.md` with links to the installed usage
guidance. It leaves existing files unchanged. No configuration is written during
npm installation. Agent integration templates live in this package; canonical
component guidance lives in `@langchain/macaw-components`.
If a Macaw skill already exists, manually merge guidance updates from the
installed CLI's `templates/SKILL.md`, preserving project-specific instructions
and the existing documentation links.
