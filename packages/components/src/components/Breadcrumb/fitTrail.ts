/** How a collapsing trail fits its width. */
export type TrailFold = {
  /** How many items, counted from the start, sit in the "…" menu. */
  folded: number;
  /** Whether the current page truncates from its start. */
  truncate: boolean;
  /** Whether the whole trail hides. */
  hidden: boolean;
};

export const NO_FOLD: TrailFold = { folded: 0, truncate: false, hidden: false };

/** The narrowest a truncating current page gets before the trail hides. */
export const MIN_CURRENT_PAGE_WIDTH = 64;

// Subpixel widths can add up to a hair over the room they measure into.
const TOLERANCE = 0.5;

/**
 * Folds earlier items into the "…" menu from the start until the row fits,
 * then truncates the current page, then hides the trail.
 *
 * `widths` are each item's natural width, the current page last. `joint` is
 * the room between two visible items, separator included.
 */
export const fitTrail = ({
  available,
  widths,
  ellipsis,
  joint,
}: {
  available: number;
  widths: number[];
  ellipsis: number;
  joint: number;
}): TrailFold => {
  const count = widths.length;
  if (count === 0) return NO_FOLD;
  const fits = (width: number) => width <= available + TOLERANCE;
  const rowWidth = (folded: number, current = widths[count - 1]) => {
    const parts = [
      ...(folded > 0 ? [ellipsis] : []),
      ...widths.slice(folded, count - 1),
      current,
    ];
    return (
      parts.reduce((sum, width) => sum + width, 0) + (parts.length - 1) * joint
    );
  };

  for (let folded = 0; folded < count; folded++) {
    if (fits(rowWidth(folded)))
      return { folded, truncate: false, hidden: false };
  }
  const folded = count - 1;
  const shrunk = Math.min(widths[count - 1], MIN_CURRENT_PAGE_WIDTH);
  return { folded, truncate: true, hidden: !fits(rowWidth(folded, shrunk)) };
};
