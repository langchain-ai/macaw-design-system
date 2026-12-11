import { cn } from './cn';

/** Optional class override per recipe slot. */
export type SlotClasses<TSlots extends object> = Partial<
  Record<Extract<keyof TSlots, string>, string>
>;

/** Applies caller classes over recipe slot classes, resolving Tailwind conflicts. */
export const mergeSlots = <TSlot extends string>(
  slots: Record<TSlot, () => string>,
  classes?: Partial<Record<NoInfer<TSlot>, string>>
) => {
  return (slot: TSlot) => cn(slots[slot](), classes?.[slot]);
};
