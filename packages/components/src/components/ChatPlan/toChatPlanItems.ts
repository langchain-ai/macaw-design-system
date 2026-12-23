import type { ChatPlanItem, ChatPlanItemStatus } from './ChatPlan';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function toChatPlanItems(todos: unknown): ChatPlanItem[] {
  if (!Array.isArray(todos)) return [];
  const seen = new Map<string, number>();
  return todos.flatMap((todo): ChatPlanItem[] => {
    if (!isRecord(todo) || typeof todo.content !== 'string') return [];
    const status: ChatPlanItemStatus =
      todo.status === 'completed'
        ? 'completed'
        : todo.status === 'in_progress' || todo.status === 'in-progress'
          ? 'in-progress'
          : 'pending';
    // Todos carry no id and the agent may insert or remove them, so the text
    // (with a count for repeats) keeps each row's identity across rewrites.
    const occurrence = seen.get(todo.content) ?? 0;
    seen.set(todo.content, occurrence + 1);
    return [
      { id: `${occurrence}:${todo.content}`, label: todo.content, status },
    ];
  });
}
