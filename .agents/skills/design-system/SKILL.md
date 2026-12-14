---
name: design-system
description: Build or change @langchain/macaw-components components, tokens, styles, icons, stories, package exports, or documentation in this repository. Use for package work, not product-specific UI in a consuming application.
---

# Macaw Design System

Maintain the shared, domain-free Macaw workspace: components, tokens, and CLI. Read [`packages/components/docs/DESIGN.md`](../../../packages/components/docs/DESIGN.md) before changing component behavior or visual rules. Read [`packages/components/docs/STYLES.md`](../../../packages/components/docs/STYLES.md) when working with tokens, CSS, Tailwind, spacing, or z-index.

## Find components and guidance

- Run `pnpm design-system search "<capability>"`, then `pnpm --silent design-system inspect <name> --json` for exact imports, source, and stories. Family names group exports; they are not always importable names.
- Keep capability keywords in the static component-level `tags` array of the colocated story. The contributor CLI reads this metadata directly; the package build exports it as a catalog for the installed CLI.
- Read long docs in bounded sections; `pnpm --silent design-system foundations` lists the common ones. For styling, read **Usage Rules** in `packages/components/docs/STYLES.md` and the sections relevant to the change.
- Use `ThinkingState` for active AI work and `LoadingIndicator` for its decorative animation. Use `Spinner` for routine loading, `Skeleton` for known content shapes, and `ProgressBar` for measurable completion.
- Component sizes are family-specific. Check `packages/components/src/utils/componentSizes.ts` and the component's actual supported tiers.

## Work from the package contract

- Search `packages/components/src/components`, colocated stories, and `packages/components/src/stories` before adding a new primitive. Extend or compose an existing component when it already owns the interaction.
- Keep product navigation, data fetching, permissions, analytics, and feature workflows in the consuming application.
- Preserve accessibility, responsive behavior, light and dark themes, loading, empty, error, and disabled states.
- Use named exports. Keep the root barrel lightweight and add an explicit component subpath when the dependency graph is intentionally isolated.
- Update the export map, types, story, tests, and docs when a public contract changes. `pnpm verify:package` checks the packaged surface.

## Component API

Aim for small APIs that keep consumers on-design without boxing them in.

- Composition keeps APIs small and flexible. Reach for a prop when the component needs to own what renders there to guarantee the design, as Chip does with its icons (size, weight, `aria-hidden`).
- Styling expressed in CSS is easier to review, override, and reuse than JS branches. A recipe that reproduces the full look lets the system and apps build custom variants (see `chipStyles`).
- Exported recipes and variant types are public API, so renaming slots, variants, or defaults breaks consumers.
- `classes` gives consumers a per-slot escape hatch while the component keeps control of sizing and spacing.
- Content the component renders should fit every size tier, so consumers can't push it off-design.

## TSDoc

TSDoc is read on every hover, `.d.ts`, and source read by people and agents, so every line costs context. Aim for what someone needs at the point of use: what it is, when not to use it and what to use instead, and constraints the types can't express. Rules that span components live once in `docs/DESIGN.md`, so they don't drift or repeat. `Chip.tsx` is a reference point.

## Tests

Tests should give confidence in what consumers rely on and survive refactors. Behavior a user or assistive tech observes (content, pass-through, keyboard, accessibility exposure, type contracts) fits unit tests well. Visual outcomes (size, color, truncation, RTL, dark mode) need a real renderer, so stories and visual review cover them better than class assertions.

## Package boundaries

- Components, hooks, icons, and usage guidance live in `packages/components`.
- Theme CSS and generated token JSON live in `packages/tokens`.
- Discovery commands and agent setup templates live in `packages/cli`.
- Keep the installed CLI independent of React and repository source files.
- Keep versions coordinated with Nx and validate all three tarballs with `pnpm pack:check`.

## Styling and icons

- Use semantic tokens and the named spacing, radius, shadow, motion, and z-index scales. Do not add raw color, primitive-token, spacing, or stacking literals when the system already represents the intent.
- Merge conditional classes with `cn` from `packages/components/src/utils/cn.tsx`.
- Import general-purpose icons from server-safe Phosphor leaf modules such as `@phosphor-icons/react/dist/ssr/Check`. Set size and weight explicitly; use `fill` only for intentionally filled states.
- Keep first-party brand geometry as local assets. Do not approximate it with a third-party icon.

## Verify changes

Use Storybook for component development and inspect meaningful interaction, theme, and responsive states. Do not claim visual correctness from static checks alone.

Run the checks proportional to the change:

```sh
pnpm exec oxfmt <changed files>  # keeps unrelated files out of the diff
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm verify:package
```

Run `pnpm check` for release-oriented or broad package changes.
