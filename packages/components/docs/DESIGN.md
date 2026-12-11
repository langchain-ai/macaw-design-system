# Macaw Design System

Use existing components and semantic tokens. Compose or extend components to support new behavior.

Read the relevant [`STYLES.md`](./STYLES.md) sections for token choices, values, and usage rules.

## Where to look

| Question                                    | Owner                                                              |
| ------------------------------------------- | ------------------------------------------------------------------ |
| Component choice and behavior               | This file (`DESIGN.md`) and `macaw inspect <name> --json`          |
| Tokens, spacing, sizing, and casing         | [`STYLES.md`](./STYLES.md) and `@langchain/macaw-tokens`           |
| Available props and examples                | Installed `dist/catalog.json`, component declarations, and stories |
| Routing, data, permissions, and app layouts | Consuming application `AGENTS.md` and local skills                 |
| Marketing voice and campaign design         | Brand/marketing system                                             |

When an older example or consuming page disagrees with this guide or [`STYLES.md`](./STYLES.md), follow the docs and fix or avoid copying the stale pattern.

## Package contract

Import the package stylesheet once at the application entry point:

```ts
import '@langchain/macaw-components/styles.css';
```

It includes fonts, light and dark token values, base rules, and the precompiled
utilities used by package components. Use
`@langchain/macaw-tokens/tokens.css` only for a variables-only integration. Do
not import both.

Applications that author the semantic Tailwind classes may additionally extend
the optional Tailwind v4 preset:

```js
// tailwind.config.cjs
module.exports = {
  presets: [require('@langchain/macaw-components/tailwind-preset')],
};
```

Load this config explicitly from your application CSS (Tailwind v4 does not
auto-detect JavaScript config files):

```css
@import 'tailwindcss';
@config '../tailwind.config.cjs';
```

Adjust the relative config path for your stylesheet. Tailwind discovers application
sources automatically; Macaw component utilities are precompiled.

The preset intentionally does not define consumer `content` paths and does not
replace the stylesheet import. Consumers scan their own source; the package's
component classes are already precompiled. Theme switching uses `html.dark`.

## Components

Use `pnpm exec macaw search <capability>` to discover components and `pnpm exec macaw inspect <name> --json` for imports, source, and stories. Root-exported components such as `Button` and `Text` can be imported from `@langchain/macaw-components`. Components omitted from the root require direct imports, such as `TabGroup` and `TabList` from `@langchain/macaw-components/Tabs`. The CLI returns direct paths even when a root import is available.

Keep capability keywords in the static component-level `tags` array of the story beside the component in `packages/components/src/components/`. The build generates the CLI catalog from them, and Storybook exposes them as sidebar filters. Built-in tags such as `autodocs` are excluded from CLI search.

Use existing components for their interaction contracts, not just their appearance. They own focus handling, keyboard behavior, accessible names, loading states, and responsive details that a styled native element may miss.

- Use `Button` for actions and `Link` for navigation.
- Use `IconButton` for an icon-only action and provide its `label`, which becomes its accessible name and tooltip. Requires `TooltipProvider`.
- Use `Attachment` and `AttachmentList` for file rows and thumbnails; consumers own uploads, preview safety, and file operations. Set `disabled` to prevent opening, removal, and custom actions.
- Use `ChatComposer` for a chat message input; see [Chat composer](#chat-composer).
- Use `ChatRichContent` for a form or approval in chat; see [Chat rich content](#chat-rich-content).
- Use `Input` or `Textarea` for text entry, `Select` for a known option list, and `Typeahead` when the user types to search or create options. Give each `Select` an `aria-label`.
- Use `RadioGroup` for a short visible choice set and `RadioCard` when an option needs supporting content. Give the group an accessible name and label every option.
- Use `Dialog` for a short blocking decision and `Pane` for substantial editing or detail work. Give `DialogContent` a `title`, or compose `DialogTitle`, so the dialog has an accessible name.
- Use the Tabs family for tabbed navigation, with routing handled by the app, and `GroupedTabs` for a local view switch.
- Use `Banner` for persistent regional information, `useToast().createToast(...)` inside `ToastProvider` for the result of an action, and field hint/error APIs for validation. All toast variants auto-dismiss after five seconds by default; callers can set `duration: Infinity` for manual dismissal or a custom duration in milliseconds.
- Use `ErrorState` for a page-level failure or not-found state, with an `action` when the user can recover. Use `ErrorBoundary` to catch rendering failures.
- Use `ThinkingState` for active AI work (generation, reasoning, or tool use); name the work and show elapsed time only for longer waits.
- Use `LoadingIndicator` for the AI animation alone; announce status on its surrounding control or region.
- Show one progress indicator per chat message. Before any output, the message header's "Responding" owns progress. After that, the `ChatToolCallGroup` header does, or a streaming `ChatToolCallReasoning` row when there are no actions. Once the answer streams, show no indicator, because the text is the progress. Pass `showStatus={false}` to `ChatMessage` once the message has output, and when an `ErrorMessage` already shows that it failed.
- Use `size="xs"` on `ThinkingState` or `LoadingIndicator` for compact inline status (12px indicator).
- Set `speed="slow"` on `ThinkingState` or `LoadingIndicator` for a slower animation; reduced-motion preferences still take precedence.
- Use `Spinner` for routine saves, fetches, or refreshes, even within AI screens (e.g. fetching chat history).
- Use `Skeleton` for known content shapes, `LinearProgress` for regional loading, and `ProgressBar` for measurable completion.

Custom components should compose primitives and keep feature data, permissions, navigation, and domain behavior in the feature. Prefer a few composable parts over large prop surfaces and boolean-driven branches. Use named exports for new components, and update types, stories, and relevant guidance when behavior changes.

## Decisions

Choose by behavior and surface role:

| Decision               | Use                                                                                                                                                                                                         | Avoid                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Actions and navigation | `Button` for actions; `Link` with an `href` for navigation; `IconButton` with a `label` inside `TooltipProvider` for icon-only actions.                                                                     | Routing through button click handlers or using links for mutations.                                             |
| Fields and surfaces    | `bg-input` for fields (`bg-input-plain` or `bg-input-disabled` as needed); `bg-popover` for floating layers; `bg-elevated` for raised panes; `bg-surface-level-1..4` for nested regions.                    | Primitive colors, raised-pane backgrounds on menus, or fading an entire disabled field with opacity.            |
| Loading                | `ThinkingState` for active AI work; `Spinner` for routine saves and fetches; `Skeleton` for known content shapes; `LinearProgress` for regional loading; `ProgressBar` for measurable completion.           | AI indicators for loading chat history or saving settings. Name and announce the active work.                   |
| Color meaning          | Feedback tokens for validation; `status-*` for run/system states; `@langchain/macaw-components/utils/chartColors` for chart colors.                                                                         | Raw `var(--viz-*)` values or categorical colors for validation. Pair state colors with text, shape, or an icon. |
| Overlays and notices   | `Dialog` for a short blocking task; `Pane` for substantial editing; `Popover` for anchored controls; `HoverCard` for non-essential previews; toasts for transient results; `Banner` for persistent notices. | Crowded dialogs or stacked banners. Give dialogs accessible titles and use `ToastProvider` with `useToast`.     |

Verify the rendered behavior using the [quality checklist](#quality-bar).

## Chat

Import the tool-call presentation family from
`@langchain/macaw-components/ChatToolCall`, shared lifecycle presentation
from `@langchain/macaw-components/ChatState`, and agent task lists from
`@langchain/macaw-components/ChatPlan`. They are intentionally omitted from the
root barrel. `@langchain/macaw-components/ChatThread` composes them into an
agent conversation view that adapts a LangGraph `useStream` handle by default
or takes your own adapter's output. See [CHAT.md](./CHAT.md) for the
host/component boundary.

## Tabs

Use `responsiveHeight` on `TabList` when its parent establishes a row height.
The list fills that row, and each `TabLabel` centers its contents vertically
with 8px block padding and keeps the selection indicator at the bottom edge.
Without `responsiveHeight`, the list keeps its intrinsic height.

## Breadcrumbs

Import `Breadcrumb`, `BreadcrumbLink`, and `BreadcrumbPage` from
`@langchain/macaw-components/Breadcrumb`. Compose links and the noninteractive
current page directly inside `Breadcrumb`; it supplies navigation/list semantics
and slash separators. Use `href` for native links,
`as={<RouterLink to="/projects" />}` for router links, and `separator` to customize
the divider. `leftDecorator` adds an icon. Labels are sm semibold, to sit next to top bar
navigation.

Trails stay on one line and scroll horizontally when space runs out, with
keyboard scrolling for overflowing trails. Labels cap at
200px, or 148px with `condensed`. Clipped labels show the shared tooltip on hover
or focus; clipped current-page text becomes focusable. Consumers choose when to
condense and own routing, saved URLs, page titles, loading/error states, and
switchers. Compose `Skeleton` for loading and static text for unavailable ancestors.
The last page reads as the current page even when it's a link, and a child that
renders nothing isn't a page.

Pass `collapse` to keep the trail on one line without scrolling, such as in a
top bar. Earlier pages fold into a "…" menu from the top of the hierarchy, then
the current page truncates from its start, since IDs and run names differ at the
end. Below 64px the trail hides. Links and pages count as pages even inside your
own components, and anything else those components render folds with them.

## Pagination

Import `Pagination` from `@langchain/macaw-components/Pagination`. Pass a
one-based `page`, the number of pages as `pageCount`, and `onPageChange` for
in-place updates. Use `getPageHref` instead of `onPageChange` for native links
that preserve opening a page in a new tab. The application owns the URL and
current page in either mode.

For an unknown total, omit `pageCount` and pass `hasNextPage` from the
application's pagination state. The summary shows "Page 3" instead of a
total; customize it with `labels.page`.
The application owns fetching and any cursors. `labels.summary` applies
only when `pageCount` is known.

The summary comes first, followed by adjacent outlined previous/next icon
buttons. The group aligns to the end of its container, keeping the arrows
stationary as the page number changes. `size="sm"` is the default 24px
control; `md` is 32px. The arrows have accessible names and tooltips; their
provider is included. Give multiple pagers distinct `aria-label` values.
Use `labels` to translate the arrow names/tooltips and summary. Inherited
right-to-left direction reverses the layout and directional icons.

A zero `pageCount` renders nothing; a single page keeps both directions
disabled. Pages outside the current range are clamped for display without
emitting a change. Keep the application's state valid when filters or page
sizes change. Set `disabled` while navigation is unavailable and compose
loading or error messages beside it. Data fetching, result announcements,
page-size selection, and row counts belong to the application; the
`TableFooter` story places a page-size `Select` after the arrows.
With `onPageChange`, controls retain focus when they become unavailable
and stay out of the Tab order until available again.
Use `nextPageAction` to replace an unavailable Next button with a cursor-loading
or limit action; the slot becomes inert while `disabled`.

## Nested modals

Wrap a related workflow in `ModalProvider` from `@langchain/macaw-components/Dialog`
to limit it to two visible modal layers. Dialog and modal Pane share the stack
across portals and sibling roots. A further dialog replaces the foreground layer;
dismissing it restores the editor with its mounted state. Popovers, tooltips,
and non-modal SplitViewPane panels do not consume a layer.
Popover collision handling uses its enclosing Dialog as the boundary by default;
pass an explicit `collisionBoundary` to override it.

The base backdrop uses 75% of the semantic overlay color. The foreground layer
adds 50% of that color, giving a visible increase in dimming in both themes.

## Popover variants

Import the Popover family from `@langchain/macaw-components/Popover`. Set
`variant` on `PopoverContent` to `neutral` (the default floating surface) or `info`.
`info` uses a Toast-style tinted fill and semantic border; `neutral` preserves
the standard popover surface and subtle border.
`PopoverArrow` inherits the enclosing content's variant automatically. State the
intent in the content too, rather than relying on color alone.

## Data tables

Import `MacawTable`, `MacawTableToolbar`, and `MacawTablePagination` from
`@langchain/macaw-components/MacawTable` for interactive data grids. Pass an
existing TanStack v8 table or create one with `useMacawTable`. Use stable row IDs
and a meaningful table `label`. The family supports selection, sorting, column
controls, nested/full-width rows, server state, and optional virtualization.
Applications own routing, fetching, persistence, permissions, and bulk operations.
See [MacawTable usage and migration guidance](./MACAW_TABLE.md).

## Code editors

Import `Code`, `CodeToolbar`, and `CodeLanguageSelect` from
`@langchain/macaw-components/Code`. Use `Code` for editing and the lighter
`CodeLite` for read-only snippets. Supply a `toolbar` to compose language controls
and actions above the editor; include `CopyButton` there when needed. Without a
toolbar, `showCopyButton` keeps the floating copy control.

Import `CodeLite` from `@langchain/macaw-components/Code/CodeLite`. Its default
plain variant renders read-only code; `variant="block"` adds a label and copy
toolbar. Set `label` for a filename, replace the toolbar with `toolbar`, or hide
it with `toolbar={null}`. `variant="diff"` compares `oldString` and `newString`,
with an optional `fileName` and `contextLines`; the diff renderer loads on demand.
The diff toolbar remains visible when there are no changes, with an empty body.
Use `language="plaintext"` to skip syntax highlighting.

`CodeLanguageSelect` accepts language aliases such as `ts` and `py`, preserves
unknown language labels, and reports supported `CodeLanguageType` values.
`showFoldGutter={false}` hides folding controls. Use `onChange` for user edits and
`onUpdate` when an integration also needs selection or programmatic updates.

## Markdown display

Import `MarkdownDisplay` from
`@langchain/macaw-components/MarkdownDisplay` for untrusted CommonMark and
GitHub Flavored Markdown. It is intentionally omitted from the root barrel so
applications that do not display Markdown avoid loading the parser. The
component uses Macaw typography, links, task checkboxes, and read-only code
blocks. Raw HTML is never parsed, so tags display as text and the Markdown
around them still renders. Images render as links unless `loadImages` is set,
because loading a remote image from untrusted content sends a request without
user action.

Use `components` for feature-specific element overrides, `trailingContent` for
content that continues the final paragraph, and `afterContent` for adjacent
feature-owned UI. Content over 20,000 characters skips Markdown and renders as
plain text: linkified and truncated behind Show more by default, in a
virtualized viewport without linkification when `containerHeight` is set, or in
full with `fullLength`. Markdown tables remain semantic, horizontally
scrollable tables; use a feature-owned data-grid integration when sorting,
selection, virtualization, copy, or export behavior is required.

Fenced code wraps by default to fit narrow chat panes. Set
`codeOverflow="scroll"` to preserve long lines with horizontal scrolling.
Tables and code regions support keyboard scrolling with a visible focus ring.
Task checkboxes are read-only indicators, retain their enabled appearance, and
stay out of the Tab order.

Set `isStreaming` while appending response content. Incomplete emphasis and
inline code render with their intended formatting, unfinished links stay
non-interactive, and the container exposes `aria-busy`. Pass `false` when the
response settles so the original Markdown is rendered without repair. The
host owns fetching, timing, cancellation, and status announcements. Compose
this with a `ChatMessage` custom content block; the `StreamingInChat` story
demonstrates incremental updates. Oversized content still uses the unchanged
plain-text fallback.

### Run Details XML compatibility

Use `xmlTags="sections"` with raw content to render custom XML wrappers such
as `<reasoning>` as bold labels inside nested blockquotes. This preserves the
Run Details XML conventions: mixed-case closing tags, `<input>` wrappers,
self-closing/void tags, inline labels, and literal fenced code. Inline code and
native Markdown blockquotes retain their syntax in section mode. CDATA payloads
keep their tags and entities literal, join split CDATA terminators, and still
render Markdown. Raw HTML is never executed. The default `xmlTags="literal"`
continues to display tags as text.

```tsx
<MarkdownDisplay content={rawRunContent} xmlTags="sections" />
```

Consumers that already call Run Details’ `prepareMarkdownText` can continue to
pass `prepared.content` in the default mode and retain their plain-text branch.
Do not apply both XML adapters. `prepareMarkdownXml` is also exported from
`@langchain/macaw-components/MarkdownDisplay` so an application can share the
XML transformation with its search index. The renderer checks the size limit
before XML expansion or streaming repair and leaves oversized input unchanged.

For a Run Details renderer migration, keep the application’s `ListItem` export
used by other views, pass `toolCallsComponents` as `afterContent`, and retain
feature-owned component overrides, trailing content, and text options. Code
and table wrappers expose search block boundaries; code contents remain
searchable without including the toolbar or language label. The application
still owns its search index, including using the same Markdown parsing rules
as the renderer for literal tags.

The XML regression cases use the behavior of `prepareMarkdownText` at
LangChainPlus revision `dec09b917fddc52c73c7cba750869d432adaff64` as a baseline,
with additional cases for inline code and native blockquotes in section mode.
`XmlCompatibility` groups raw sections, preprocessed Markdown, literal tags,
and CDATA inputs. `CodeOverflow` compares the combined code/table/inline-code
layout at 224px with both code overflow modes.

## Chat composer

Import the parts from `@langchain/macaw-components/ChatComposer` and use them
only inside `ChatComposer`: `ChatComposerInput`, optional
`ChatComposerAttachments`, and a `ChatComposerToolbar` with
`ChatComposerAttachmentMenu`, `ChatComposerModelSelect`, and the default
`ChatComposerAction` send button.

Control the draft with `value`/`onChange` on `ChatComposerInput` and send from
`onSubmit`. Set `submitDisabled` when there is no text and no attachments, and
`disabled` to lock writing and sending. Set `action="sending"` while a send is
pending, `action="stop"` with `onStop` during generation, and
`action="stopping"` while a stop request is pending. All three block sending
and keep the input and attachments usable. Stop stays available when the
composer is also `disabled`, so pass `disabled` to your own controls inside it
as well. Skip any state your app does not have.

Enter sends from a plain paragraph, Shift+Enter adds a line, and Ctrl/⌘+Enter
sends from any block. Without `onSubmit`, Enter only adds paragraphs. Three
backticks start a code block. The input grows from `minHeight` (40px) to
`maxHeight` (240px), and its ref exposes `focus()`. If the rich editor fails to
load, the input switches to a plain textarea and reports the error to
`ErrorReporterContext` from
`@langchain/macaw-components/contexts/ErrorReporterContext`.

Use `ChatComposerTextarea` in place of `ChatComposerInput` for plain text when
the host relies on the native textarea: its ref and selection, a `name` in
form data, or its own key handling such as message history. Enter sends unless
the host's `onKeyDown` prevents it.

Validate files in `onFilesSelected`, which receives picked, dropped, and pasted
files. `accept` and `multiple` only configure the picker. Render accepted files
with `ChatComposerAttachment` inside `ChatComposerAttachments`, and set
`status="uploading"` while they upload.

`ChatComposerModelSelect` keeps the selected model name visible in narrow
composers and moves focus to the message input after selection. See
[CHAT.md](./CHAT.md#model-selection) for shared picker integration.

Use `drawer` for content above the editor, such as questions to answer before
sending. Several items stack with dividers; put the one the input answers,
such as a question, last. Set `drawerIntent` to `info`, `warning`, or `error`, and state the
severity in the drawer's text or an icon too. Validate drawer fields yourself;
only fields outside the drawer get native validation.

## Chat context window

Import `ChatContextWindowPopover` from `@langchain/macaw-components/ChatContextWindowPopover`
and place it in the composer's `actions` slot. Requires `TooltipProvider`.
Macaw provides the shared context-usage look and interaction as part of its chat
components. Product-specific content and layouts belong in `children`; actions
and status belong in `footer`. These slots support each product's patterns without
standardizing its workflows. Session cost is app-composed content, not a component
prop; apps own accounting, formatting, and compaction.

Pass current context usage (not cumulative billing) and model capacity. Use `tokensUsed={null}` for unavailable
usage and omit `contextWindow` for an unknown limit. `warningThreshold` defaults to 0.8.
Compose guidance with `description`, breakdowns with `children`, and actions or
`ThinkingState motion="subtle"` with `footer`.

## Chat rich content

Import the parts from `@langchain/macaw-components/ChatRichContent`. The host
owns the controls, answers, validation, and persistence. Pass a render function
as children to get `disabled`, `isError`, and `errorId` for custom controls,
and focus the invalid field after validation fails. With
`ChatRichContentChoices`, exclude deselected custom text from the response.

For questions above a message input, put `presentation="drawer"` in
`ChatComposer`'s `drawer` slot instead of nesting a block form. The composer
owns submission, so keep its `disabled`, `submitDisabled`, `action`, and
`drawerIntent` in sync with `state`. Set `customInput="external"` on choices to
take custom text from the composer input, and focus it from `onCustomSelect`.

Use `variant="approval"` for decisions, and `edit` when the reviewer may change
the request before approving it. Set `submitted`, `approved`, or
`rejected` only after saving. An action stays pending until `state` changes from
where it started (ignoring `submitting`), so throw from the callback when a
retry fails with the same error state. Key the card by request ID for a new
request.

Render `ChatRichContentFallback` for a payload the host can't render; pass
`actions` only for recovery the host supports.

## Tokens

Tokens flow in one direction:

```text
Primitives  ->  Semantics          ->  Components
--brand-400     --text-secondary       --button-primary-bg
raw scale       purpose alias          private detail
```

Component code uses semantic tokens through Tailwind utilities. Do not use primitive variables, component-owned variables, primitive palette utilities, or color literals. Use `cn` from `@langchain/macaw-components/utils/cn` for conditional classes.

```tsx
<div className="rounded-lg bg-surface-level-2 text-secondary" />
```

Choose color by meaning:

- `bg-surface-level-1..4` expresses nesting. Use the lowest level that creates enough separation.
- `bg-sidebar` is reserved for app navigation, independent of fields and floating surfaces.
- `bg-elevated` is for raised cards and panes; `bg-elevated-hover` and `bg-elevated-selected` are interaction states within raised or floating surfaces.
- `bg-input` is for Input and Textarea fields, Select and Typeahead controls. Select and Typeahead own their field styles; Button does not infer appearance from ARIA attributes. Custom Button-based picker migration is deferred; prefer Select for standard pickers. Action-menu buttons retain their normal button styles. Embedded inputs can use `inputContainerClassName="border-0 bg-transparent"`; embedded Textarea uses `variant="plain"`. Plain button triggers remain transparent.
- Outlined fields use `border-input` at rest and `border-input-hover` on hover. Light-mode fields use a white `bg-input` fill. Input, Textarea, and Typeahead keep `bg-input` on hover; Select uses `bg-input-hover` to override the Button hover fill. Plain Input and CommandInput fields remain borderless and use `bg-input-plain`, which stays visible on white surfaces and distinct from `bg-input-disabled`.
- `bg-input-disabled` is for disabled fields, paired with `border-muted` and disabled text/icon colors. Do not fade the entire field with opacity.
- `bg-popover` is for floating overlays: tooltips (including chart tooltips), popovers, select and typeahead menus, dropdowns, context menus, and command menus. It is independent of the field fill even when the colors match.
- Success, warning, and error tokens describe general feedback and validation.
- Status tokens describe run or system state, not generic validation.
- `text-*` is for copy; `text-icon-*` is for standalone icons.
- Pair state color with text, shape, or an icon.

Chart SVG `fill` and `stroke` are the exception to Tailwind-only color usage. Import semantic values from `@langchain/macaw-components/utils/chartColors`; do not use raw visualization variables or literals.

Import `ChartLegend` from `@langchain/macaw-components/ChartLegend` to label chart series and filter them. By default, clicking an item isolates it: wire `onItemClick` to the chart's `selectedIds`. When there are many series and most should stay visible, set `itemClickAction="exclude"` so a click leaves the item out instead, and wire `onItemClick` to the chart's `excludedIds`; clicking an excluded item includes it again.

Import `RadarChart` from `@langchain/macaw-components/RadarChart` to compare values across three or more axes. Use a shared `maxValue` when comparing charts. Compose with `ChartCard` and `ChartLegend`, and supply `renderTooltip` with chart tooltip content. To overlay series that share axes, such as experiments scored by the same evaluators, pass `axes` and `series` instead of `data`, keep to about four series, and supply `renderAxisTooltip` with one `ChartTooltipRow` per series. Build the legend from the series, and wire its hover to `activeLegendItemId` and its selection to `selectedIds`.

Import `LineChart` from `@langchain/macaw-components/LineChart` for series over time. Keep the default `line` variant to compare how individual series change. Use `variant="stacked-area"` to show a total and each series' contribution, and only for same-unit values that add up, such as counts; never stack averages, rates, latency, or percentiles. See **Line Charts** in [`STYLES.md`](./STYLES.md).

Import `SankeyChart` from `@langchain/macaw-components/SankeyChart` for weighted flow diagrams. Compose it with `ChartCard`, `ChartLegend`, and `ChartTooltip`; consumers own data, value formatting, tooltips, and navigation.

Import `HeatmapChart` and `HeatmapBlock` from `@langchain/macaw-components/HeatmapChart` for percentage matrices. Supply `getBlockLabel` for meaningful row and column names; cells expose details on hover and keyboard focus. The matrix has one Tab stop; arrow keys move between cells, Home/End move within a row, and Ctrl+Home/End move to the first/last cell.

## Icons

Use server-safe Phosphor leaf modules for general-purpose glyphs:

```tsx
import { CheckIcon } from '@phosphor-icons/react/dist/ssr/Check';

<CheckIcon aria-hidden size={16} weight="regular" />;
```

Set `size` and `weight` explicitly. Use `regular` for outline glyphs, `fill`
only for intentionally filled states, and `bold` only for a deliberate heavier
visual weight. Do not import from the Phosphor package root. The optically
adjusted wrappers used by components are exported from
`@langchain/macaw-components/icons`. This package does not provide a separate
general-purpose icon catalog.

## Typography and labels

Use `Text` for supported typography roles and let its variant own size, line height, and element choice. Use `as="span"` inside buttons and links, and `as="label"` with `htmlFor` when labelling a field. Sans is for UI and prose; mono is for code, keys, and IDs.

Use Title Case for names of things: field labels, section headings, tabs, columns, menu items, and enumerated values. Use sentence case for prose: buttons, empty states, validation, tooltips, helper text, and placeholders. Sibling labels should follow the same convention.

## Spacing, shape, and motion

Use the 4-point `space-*` scale through utilities such as `gap-space-4` and `px-space-5`. Pick spacing by relationship: small gaps bind one cluster; larger gaps separate sections. Prefer flex or grid `gap` over sibling margins.

Use named `rounded-*`, `shadow-*`, and duration utilities instead of recreating their values. Motion should explain a state change and respect `prefers-reduced-motion`. Use named values from `packages/components/src/utils/zIndices.ts` or `useZIndex` instead of numeric z-indexes.

Decorative elevation shadows are light-mode only. In dark mode, use surface
contrast and borders; preserve focus, selection, and error indicators.

Component size names are family-specific. Use the tiers supported by the component; do not infer a universal size scale. `packages/components/src/utils/componentSizes.ts` is the source of truth for shared outer-size families.

## Quality bar

Treat loading, empty, ready, error, disabled, and narrow-width behavior as part of the feature. Minimize layout shift. Keep focus styles visible and preserve keyboard behavior. Validate destructive or permission-gated changes before presenting them as complete. Error copy should state what happened or what the user must fix.

For visible changes, run the affected page or Storybook story and verify:

- the specific route or story in both light and dark themes and relevant narrow widths,
- keyboard behavior (Tab order, Enter/Space activation, Escape dismissal, and focus return),
- relevant loading, empty, error, and disabled states, and any unresolved defects or unverified states.

Lint, unit tests, and a static screenshot alone do not establish visual, interaction, or accessibility correctness.

## Source map (Macaw repository)

| Concern                          | Source                                                             |
| -------------------------------- | ------------------------------------------------------------------ |
| Token names and values           | `docs/STYLES.md`                                                   |
| Components and public barrel     | `packages/components/src/components`                               |
| Component stories                | `packages/components/src/components/<Family>/<Family>.stories.tsx` |
| Foundation and overview stories  | `packages/components/src/stories`                                  |
| Primitive and semantic variables | `packages/tokens/src/tokens.css`                                   |
| Tailwind mapping                 | `packages/components/tailwind.preset.cjs`                          |
| Component size families          | `packages/components/src/utils/componentSizes.ts`                  |
| Spacing scale                    | `packages/components/src/utils/spacing.ts`                         |
| Z-index values                   | `packages/components/src/utils/zIndices.ts`                        |
| Class merge helper               | `packages/components/src/utils/cn.tsx`                             |
