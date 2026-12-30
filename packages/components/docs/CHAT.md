# Chat components

Macaw chat families provide presentation and local interaction. Applications
own network requests, authentication, persistence, analytics, tool execution,
and product-specific tool or logo mapping. `ChatThread` composes these parts
into an agent conversation view. By default it adapts a LangGraph `useStream`
handle so apps don't each rebuild that mapping, and it also takes your own
adapter's output; either way the app still owns the stream.

## Conversation scrolling

`ChatConversation` follows new output while the reader is at the bottom;
scrolling up pauses it and shows **Jump to latest**. `follow="none"` never
scrolls on its own.

Set `pinnedMessageId` to the message the reader just sent: it moves to the top,
and the reply streams in below it. Following resumes when the reader scrolls
to the end or uses **Jump to latest**.

Earlier messages inserted above the reader keep the first visible message in
place, so the host only fetches and renders them. Both find messages by
`data-chat-message-id`, which `ChatMessage` sets; give custom rows the same
attribute.

## Model selection

`ChatComposerModelSelect` (from `@langchain/macaw-components/ChatComposer`)
goes in `ChatComposerToolbar`'s `modelSelector` slot or works standalone. It
shares model rows, search, and focus handling across products; the host owns
catalogs, availability, credentials, routing, and reasoning controls.

- Control selection with `value`/`onChange`, including the initial selection.
  Initialize the app's state to preselect a model; there is no separate default
  or selected-option prop. `allowDeselect` clears to `undefined`; Auto must be
  an explicit app-owned option.
- Pass a single `options` catalog with an optional `group` label, `icon`, `badge`,
  and `description` on each model. Group headings and their order are derived
  from the options; there is no separate `groups` input. Explain unavailable
  models alongside `disabled`. Search uses case-insensitive substring matches:
  every search term must match the label, value, a keyword, or the group heading.
  Exact labels rank first, followed by label word prefixes, other label matches,
  and matches on IDs, keywords, or providers. Provider groups rank by their best
  match; clearing search restores catalog order. Searching does not change the
  trigger's selected label or icon.
- Trigger and row labels use the standard `sm` text, with `xs` descriptions.
  Control size changes do not introduce alternate text variants.
- Use `open`/`onOpenChange` for shortcuts. Put actions in `footer`, outside
  option rows, and close the picker when an action navigates or opens a dialog.

Search appears at `searchThreshold` options (default `8`; `0` always shows it).
For host filtering (Fleet and Polly), use `disableFilter` to keep search
visible and `onSearchChange` to update the query; use `loading` while pending.
Keep the selected model in `options` when paging or filtering:
`value` alone determines selection and its display metadata. Reset the host
query when `onOpenChange(false)` fires.

Import `AnthropicLogo`, `OpenAILogo`, and `GeminiLogo` from
`@langchain/macaw-components/ProviderLogo` for the marks used in LangSmith.

The [Product Adapters story](../src/components/ChatComposer/ChatComposerModelSelect.stories.tsx)
shows Fleet tiers, Polly provider groups, and Robin model selection with a
separate reasoning control. These are integration examples; product adoption
and Robin's reasoning/context workflow remain application work.

## Tool calls and shared state

Import `ChatState` from `@langchain/macaw-components/ChatState`. It owns the
stable status announcement and local elapsed clock. Supply `elapsedMs` for
replayed or server-measured durations, and key it by operation ID when a new
operation should restart the internal clock. `LoadingIndicator` remains the
shared decorative animation; `ChatState` owns its accessible lifecycle label.

Import `ChatToolCall`, `ChatToolCallGroup`, and `ChatToolCallReasoning` from
`@langchain/macaw-components/ChatToolCall`. Map host lifecycle values explicitly
to the public presentation types and preserve stable IDs and stream order.

`ChatToolCall` renders bounded plain-text or JSON previews without invoking
getters or `toJSON`. Supply `summary`, `icon`, and `children` only after
validating product-specific payloads. Every row leads with a 12px single-color
icon: map product or provider marks through `icon`; rows without one use a
generic wrench, and `icon={null}` omits it. The `simple` variant delegates inspection
through `onInspect`; the host owns navigation, dialogs, permissions, and trace
loading. Use `inspectLabel` to describe the host-owned action when the default
“View tool details” label is not accurate. Reasoning content must be an
intentionally disclosed summary, never raw hidden model reasoning.

Rows show success by omission: pending, running, failed, canceled, and
needs-input keep their own status, and a succeeded row shows none. Inside
`ChatToolCallGroup`, the header shows the loading indicator while any row is
running (those rows show only elapsed seconds) and a single check once every
row has succeeded. It also stacks up to three distinct host-supplied row icons
beside its label.

The default variant provides local expandable details. Groups preserve nested
expansion state while collapsed. Controlled `expanded` props allow a host to
coordinate disclosure without moving tool execution or event parsing into the
component.

`ChatToolCall` takes `meta` for short trailing details, such as an edit count
or a link. It sits outside the row toggle, so it can hold its own link or
button.

## Agent work

`ChatPlan` (from `@langchain/macaw-components/ChatPlan`) shows an agent's
todos with stable IDs. Put `presentation="drawer"` in `ChatComposer`'s `drawer`
slot to keep it above the input while the agent works. It can share the drawer:
the drawer stacks its items with dividers, so pass the plan first and a
question last, next to the input that answers it. The plan keeps a neutral
surface under any `drawerIntent`. `toChatPlanItems` turns a deep agent's
`todos` state or `write_todos` arguments into plan items. The plan stays
expandable while `disabled` blocks the input.

Show a delegated subagent run, such as a deep agent's `task` call, as a
`ChatToolCall` with the subagent's name as `label` and its task as `summary`.
Its own tool calls go in the details, which mount only while expanded.

Summarize a turn's work with `ChatToolCallGroup`: pass `running`,
`showElapsed`, and `startedAt` while it runs, so the header keeps working
between calls, then a label such as
`` `Worked for ${formatChatDuration(ms)} · 6 actions` ``. The header's success
check counts only `ChatToolCall` rows; if the group holds other rows that can
fail, such as an error or a failed subagent, pass `succeeded` with the turn's
outcome. `running` wins over it while work runs. `ChatToolCallReasoning`
with `expandWhileStreaming` opens while reasoning streams and closes when it
ends, unless the reader toggles it; to keep it open afterwards, control
`expanded`. Its body sets the reasoning text style (extra small, secondary)
and a rail. Pass `limitHeight` in chat for a short window: while streaming it
follows the newest text, and afterwards it shows the start with a **Show all**
button. Pass streamed text through
`useSmoothText` from `@langchain/macaw-components/hooks/useSmoothText` so
network bursts appear a word at a time; it returns `{ text, revealing }`, and
the status stays `streaming` while `streaming || revealing`. `ChatThread`
closes reasoning and the work group when the turn ends; hosts using
`ChatToolCallReasoning` directly can do the same by controlling `expanded`.

`ChatState` takes `startedAt` so a remounted row keeps counting, and
`announce={false}` when a parent announces the outcome.

## Approvals and queued messages

Approval `ChatRichContent` takes `edit` to change a request before approving
it, such as a human-in-the-loop `edit` decision. `edit.content` replaces the
body with host-owned fields; `edit.onSubmit` saves them. `ChatComposer`
takes `action="stopping"` while a stop is pending.

Put `ChatComposerQueue` in the composer's `drawer` to list messages waiting
behind a run, one line each. `onSendNow`, `onCancel`, and `onMove` add Send
now, Cancel, and reordering by drag or the Up and Down arrow keys; each control
is hidden without its handler. Its header collapses the list to the count and
the next message; `expanded`, `defaultExpanded` (`true`), and
`onExpandedChange` control it like `ChatPlan`. A host that draws queued messages as bubbles
instead uses `ChatMessageActions`, which shows `sendNow` and `cancel` on a
queued message.

## Editing messages

To edit a sent message in place, pass a `ChatMessageEditor` to `ChatMessage`
as `editor` when the message's Edit action is clicked, and clear it on cancel
or submit. The editor opens inside the message's bubble, at its width,
and grows as you type. Cancel and Send take the footer's place. It owns the draft from
`defaultValue`, and calls `onSubmit` with the text as typed. Enter sends,
Shift+Enter adds a line, and Escape cancels. Put attachments the edit keeps in
its `children`. Focus returns to Edit when the editor closes.

## Agent threads

Import from `@langchain/macaw-components/ChatThread`. A thread is one
conversation and its state, such as a LangGraph thread: messages,
checkpoints, interrupts, todos, and queued runs. `ChatThread` is a view, not
an app: the app chooses which thread to show and keeps the client, auth,
thread list, and routing. It renders from a `ChatThreadController` (the
turns, interrupts, queue, plan, and actions) and takes it one of two ways:

- **`stream` (default).** Pass a LangGraph `useStream` handle and `ChatThread`
  adapts it with the built-in `useLangGraphChatThread` hook.
- **`thread` (bring your own adapter).** `useLangGraphChatThread` is
  optional. For your own stream logic, another agent framework, or recorded
  data, build a `ChatThreadController` yourself and pass it as `thread`,
  without committing a one-off case to Macaw. Only `model` and `actions.send` are
  required: leave out `stop`, `cancelQueued`, `sendQueuedNow`, `moveQueued`, or
  `fork` and Stop, cancelling, sending now, or reordering a queued message, or
  edit and retry are hidden. Queued messages show in a `ChatComposerQueue`
  above the composer. `useLangGraphChatThread` provides only `cancelQueued`
  for the queue. The built-in request cards answer through `resume`. Optional
  hooks add edit/retry fork points
  (`useForkPoint`) and subagent details (`useSubagentTranscript`,
  `useSubagentStep`).

Pick one for the life of the component. The pieces of the default adapter
are public too: call `useLangGraphChatThread(stream, options)` yourself to
read its state or wrap its actions and pass the result as `thread`, or use
`toChatThread(snapshot)`, the pure mapping, to build part of your own model.

### The default LangGraph adapter

Macaw never imports the LangGraph SDK: it reads the `useStream` handle the app
passes in, so it works with `@langchain/react` 1.x and 2.0 under any package
alias, and with the 0.3.x hook.

The mapping merges each tool call's status from its result message, the live
tool stream, pending interrupts, and the run; groups messages into turns;
matches deep agent `task` calls to subagent handles; anchors human-in-the-loop
requests, in either casing, to the calls they gate; and reads deep agent todos
and files. Pass selector hooks from your own `@langchain/react` import to turn
on queued messages, edit and retry, and subagent details. Keep that object at
module level so it never changes between renders. If your graph uses a message
state key other than `messages`, pass the same `messagesKey` to `useStream` and
`ChatThread` (or `useLangGraphChatThread`) so sends, edit/retry, and queue
previews use that key. The adapter still reads the transcript from
`stream.messages`.

```tsx
import { ChatThread } from '@langchain/macaw-components/ChatThread';
import {
  useMessageMetadata,
  useMessages,
  useStream,
  useSubmissionQueue,
  useToolCalls,
} from '@langchain/react';

const selectors = {
  useMessageMetadata,
  useMessages,
  useSubmissionQueue,
  useToolCalls,
};

export function AgentChat() {
  const stream = useStream({ assistantId: 'agent', apiUrl: '/api/agent' });
  return <ChatThread stream={stream} selectors={selectors} />;
}
```

### Your own adapter

```tsx
import {
  ChatThread,
  type ChatThreadController,
} from '@langchain/macaw-components/ChatThread';

function useMyAgentThread(): ChatThreadController {
  const { events, isRunning, sendMessage, cancel } = useMyAgent();
  const model = useMemo(() => toModel(events, isRunning), [events, isRunning]);
  return { model, actions: { send: sendMessage, stop: cancel } };
}

export function AgentChat() {
  return <ChatThread thread={useMyAgentThread()} />;
}
```

### Presentation

Tool rows use `deepAgentTools` for the built-in deep agent tools. Pass `tools`
to present others by name: return row props, your own element, or `null` to
hide a call. A renderer's second argument holds the original AI message and
tool result, for fields Macaw doesn't map, such as artifacts or
provider-specific content; every part in `toChatThread` carries the same
`source`. `renderInterrupt` takes over requests the app understands, such
as sign-in; return undefined for the default approval, reply, or response
card. Requests paused together resume together once each has a decision, and
sending is paused until they do.

`ChatThread` pins the message the reader sends (`pinnedMessageId` on
`ChatConversation`) so the reply streams in below it. The app owns the
composer's controls: pass `modelSelector` (such as `ChatComposerModelSelect`),
`composerTools` (such as `ChatComposerAttachmentMenu`), and `composerActions`
(such as `ChatContextWindowPopover`, shown before Send/Stop).
