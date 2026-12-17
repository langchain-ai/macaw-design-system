import type { ReactNode } from 'react';

export type ChatMessageRole = 'user' | 'assistant' | 'system' | 'tool';

export type ChatMessageStatus =
  | 'idle'
  | 'queued'
  | 'submitting'
  | 'streaming'
  | 'interrupted'
  | 'failed'
  | 'stopped'
  | 'completed';

export type ChatMessageContentBlock = {
  /** Stable within a message, including while its content streams. */
  id: string;
  appearance?: 'plain' | 'bubble';
} & (
  | { type: 'text'; text: string }
  | {
      type: 'custom';
      /** Host-rendered Markdown, attachments, tools, or rich content. */
      content: ReactNode;
    }
);

export interface ChatMessageAction {
  onClick: () => void;
  label?: string;
}

export interface ChatMessageActionCapabilities {
  copy?: ChatMessageAction;
  edit?: ChatMessageAction;
  retry?: ChatMessageAction;
  /**
   * Sends a queued message without waiting for the queue. Shown only while
   * queued.
   */
  sendNow?: ChatMessageAction;
  /** Withdraws a queued message before it sends. Shown only while queued. */
  cancel?: ChatMessageAction;
}

/** Render-ready presentation data; product payloads and parsing stay in adapters. */
export interface ChatMessageModel {
  id: string;
  role: ChatMessageRole;
  status: ChatMessageStatus;
  readOnly?: boolean;
  content: readonly ChatMessageContentBlock[];
}
