import { type ReactNode, useState } from 'react';

import { ArrowSquareOutIcon } from '@phosphor-icons/react/dist/ssr/ArrowSquareOut';
import { RobotIcon } from '@phosphor-icons/react/dist/ssr/Robot';

import { useSmoothText } from '../../hooks/useSmoothText';
import { formatChatDuration } from '../ChatState';
import {
  ChatToolCall,
  ChatToolCallReasoning,
  type ChatToolCallModel,
} from '../ChatToolCall';
import { ChatToolCallGroupFrame } from '../ChatToolCall/ChatToolCallGroup';
import { IconButton } from '../IconButton';
import { MarkdownDisplay } from '../MarkdownDisplay';
import { Text } from '../Text';
import type {
  ChatThreadPart,
  ChatThreadPartSource,
  ChatThreadToolRenderer,
  ChatThreadTurn,
} from './ChatThread.types';
import { plainText, present, useThread } from './ChatThreadContext';
import { describeToolCall } from './deepAgentTools';

function ToolCallPart({
  toolCall,
  source,
}: {
  toolCall: ChatToolCallModel;
  source?: ChatThreadPartSource;
}) {
  const { tools } = useThread();
  const presentation = present(tools, toolCall, source);
  if (presentation.kind === 'hidden') return null;
  if (presentation.kind === 'element') return presentation.element;
  return <ChatToolCall toolCall={toolCall} {...presentation.props} />;
}

function SubagentTranscript({
  handle,
  running,
}: {
  handle: unknown;
  running: boolean;
}) {
  const { thread, tools } = useThread();
  // Only rendered when the controller has the hook.
  const parts = thread.useSubagentTranscript
    ? thread.useSubagentTranscript(handle, running)
    : [];
  if (parts.length === 0) {
    return (
      <Text variant="xs" color="tertiary">
        {running ? 'Starting…' : 'No activity recorded.'}
      </Text>
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      {parts.map((part) =>
        part.type === 'tool-call' ? (
          <ToolCallPart
            key={part.id}
            toolCall={part.toolCall}
            source={part.source}
          />
        ) : part.type === 'text' ? (
          <MarkdownDisplay
            key={part.id}
            content={part.text}
            isStreaming={part.streaming}
            textColor="secondary"
            className="py-space-1 text-xs"
          />
        ) : part.type === 'subagent' ? (
          <Text key={part.id} variant="xs" color="secondary">
            {describeToolCall(
              'task',
              { description: part.subagent.task },
              tools
            )}
          </Text>
        ) : null
      )}
    </div>
  );
}

const SUBAGENT_ICON = <RobotIcon size={12} weight="regular" />;

/**
 * A subagent run as a tool row named for the subagent. It shows the current
 * step while it runs, and its own transcript in the details.
 */
function SubagentPart({
  part,
}: {
  part: Extract<ChatThreadPart, { type: 'subagent' }>;
}) {
  const { thread, tools, onOpenSubagent } = useThread();
  const { subagent } = part;
  const running = subagent.status === 'running';
  // While running, follow the subagent's own tool calls for its current step.
  const step = thread.useSubagentStep
    ? thread.useSubagentStep(running ? part.handle : undefined)
    : undefined;
  const activity =
    running && step ? describeToolCall(step.name, step.args, tools) : undefined;
  const result = part.result ? plainText(part.result) : undefined;
  const canExpand = Boolean(thread.useSubagentTranscript && part.handle);
  return (
    <ChatToolCall
      toolCall={{
        id: subagent.id,
        name: 'task',
        status: subagent.status,
        args: subagent.task ? { description: subagent.task } : undefined,
        result,
        elapsedMs: subagent.elapsedMs,
      }}
      label={subagent.name}
      icon={SUBAGENT_ICON}
      summary={(running && activity) || subagent.task || null}
      meta={
        onOpenSubagent ? (
          <IconButton
            type="button"
            icon={ArrowSquareOutIcon}
            iconWeight="regular"
            size="xs"
            variant="plain"
            color="secondary"
            label={`Open ${subagent.name}`}
            onClick={() => onOpenSubagent(subagent)}
          />
        ) : undefined
      }
    >
      {canExpand ? (
        <div className="flex min-w-0 flex-col gap-space-1">
          <SubagentTranscript handle={part.handle} running={running} />
          {result && (
            <Text variant="xs" color="secondary" className="line-clamp-3">
              {result}
            </Text>
          )}
        </div>
      ) : undefined}
    </ChatToolCall>
  );
}

function ReasoningPart({
  part,
  turnActive,
}: {
  part: Extract<ChatThreadPart, { type: 'reasoning' }>;
  turnActive: boolean;
}) {
  const { text, revealing } = useSmoothText(part.text, part.streaming);
  const streaming = part.streaming || revealing;
  const [choice, setChoice] = useState<boolean>();
  const [streamed, setStreamed] = useState(part.streaming);
  if (part.streaming && !streamed) setStreamed(true);

  return (
    <ChatToolCallReasoning
      status={streaming ? 'streaming' : 'completed'}
      label={streaming ? 'Thinking' : 'Thought process'}
      // Open from the first streamed text until the turn ends, like the work
      // group, unless the reader toggles it.
      expanded={choice ?? (streamed && turnActive)}
      onExpandedChange={setChoice}
      limitHeight
    >
      <MarkdownDisplay
        content={text}
        isStreaming={streaming}
        textColor="secondary"
        className="text-xs"
      />
    </ChatToolCallReasoning>
  );
}

export function WorkParts({
  parts,
  turnActive,
}: {
  parts: ChatThreadPart[];
  /** Whether the turn is still streaming or waiting on the reader. */
  turnActive: boolean;
}) {
  const nodes: ReactNode[] = [];
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index];
    if (part.type === 'subagent') {
      nodes.push(<SubagentPart key={part.id} part={part} />);
    } else if (part.type === 'tool-call') {
      nodes.push(
        <ToolCallPart
          key={part.id}
          toolCall={part.toolCall}
          source={part.source}
        />
      );
    } else if (part.type === 'reasoning') {
      nodes.push(
        <ReasoningPart key={part.id} part={part} turnActive={turnActive} />
      );
    } else if (part.type === 'text') {
      // Narration between steps, such as "Checking the tests next."
      nodes.push(
        <MarkdownDisplay
          key={part.id}
          content={part.text}
          isStreaming={part.streaming}
          textColor="secondary"
          className="px-space-1 py-space-1 text-xs"
        />
      );
    } else if (part.type === 'image') {
      nodes.push(<ImagePart key={part.id} url={part.url} />);
    }
  }
  return <>{nodes}</>;
}

export function ImagePart({ url }: { url: string }) {
  // Generated images arrive inline; remote URLs stay links so they aren't
  // fetched without the reader's action. Other schemes come from model
  // output and aren't safe to link.
  if (!url.startsWith('data:image/')) {
    if (!/^https?:\/\//i.test(url)) return null;
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="text-xs text-brand-primary underline"
      >
        Open image
      </a>
    );
  }
  return (
    <img
      src={url}
      alt="Image from the agent"
      className="max-h-80 w-auto max-w-full rounded-lg border border-subtle"
    />
  );
}

export function visibleActionCount(
  parts: ChatThreadPart[],
  tools: Record<string, ChatThreadToolRenderer>
) {
  return parts.filter(
    (part) =>
      part.type === 'subagent' ||
      (part.type === 'tool-call' &&
        present(tools, part.toolCall, part.source).kind !== 'hidden')
  ).length;
}

export function WorkSummary({
  turn,
  parts,
  count,
  working,
}: {
  turn: ChatThreadTurn;
  parts: ChatThreadPart[];
  count: number;
  /** Whether the work is the turn's latest output. */
  working: boolean;
}) {
  const { thread } = useThread();
  const timing = thread.timings?.[turn.id];
  const waiting = turn.status === 'interrupted';
  const active = turn.status === 'streaming' || waiting;
  const [readerChoice, setReaderChoice] = useState<boolean>();
  const actions = `${count} ${count === 1 ? 'action' : 'actions'}`;
  const duration =
    timing?.endedAt !== undefined
      ? formatChatDuration(timing.endedAt - timing.startedAt)
      : undefined;
  const label = working
    ? 'Working'
    : waiting
      ? `Waiting for you · ${actions}`
      : duration
        ? `Worked for ${duration} · ${actions}`
        : actions;

  return (
    // Without actions there is nothing to summarize, so the header waits for
    // the first one; the rows keep their place when it appears.
    <ChatToolCallGroupFrame
      header={count > 0}
      label={label}
      // Open until the turn ends, so tool output doesn't vanish while the
      // answer streams.
      expanded={readerChoice ?? active}
      onExpandedChange={setReaderChoice}
      // Keeps the header working while the agent decides its next call.
      running={working}
      showElapsed={working}
      startedAt={working ? timing?.startedAt : undefined}
    >
      <WorkParts parts={parts} turnActive={active} />
    </ChatToolCallGroupFrame>
  );
}
