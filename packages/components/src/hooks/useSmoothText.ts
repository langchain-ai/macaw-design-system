import { useEffect, useRef, useState } from 'react';

import { prefersReducedMotion } from '../utils/prefersReducedMotion';

const MIN_CHARS_PER_SECOND = 90;
const MAX_LAG_SECONDS = 0.5;
const SETTLE_LAG_SECONDS = 0.3;
const SETTLE_CHARS_PER_SECOND = 600;
const MIN_UPDATE_MS = 32;
const MAX_CHUNK = 24;

const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter(undefined, { granularity: 'word' })
    : undefined;

/**
 * The index just past the word that `index` falls in, and the whitespace after
 * it. Text without spaces, such as CJK, URLs or code, advances at most
 * `MAX_CHUNK` characters at a time.
 */
function wordEnd(text: string, index: number) {
  if (index >= text.length) return text.length;
  const window = text.slice(index, index + MAX_CHUNK);
  if (segmenter) {
    const [first, second] = Array.from(segmenter.segment(window)).slice(0, 2);
    if (!first) return index;
    const end =
      second && !second.isWordLike && /^\s+$/.test(second.segment)
        ? second.index + second.segment.length
        : first.segment.length;
    return index + end;
  }
  const next = window.search(/\s/);
  return index + (next === -1 ? window.length : next + 1);
}

/**
 * Reveals streamed text a word at a time, so bursts from the network appear
 * smoothly. It speeds up the further behind it is, and catches up within a
 * fraction of a second once `streaming` is false. Text that changes other than
 * by appending is shown at once. `revealing` is true while the returned text
 * is behind the input, so callers can keep a streaming state until it catches
 * up.
 */
export function useSmoothText(text: string, streaming: boolean) {
  const [shown, setShown] = useState(text);
  const shownLength = useRef(text.length);
  const target = useRef({ text, streaming });
  target.current = { text, streaming };

  if (!text.startsWith(shown)) setShown(text);
  const behind = shown.length < text.length;

  useEffect(() => {
    if (!behind) return;
    // Hidden tabs don't run animation frames, so the text would stall.
    if (prefersReducedMotion() || document.hidden) {
      shownLength.current = target.current.text.length;
      setShown(target.current.text);
      return;
    }
    let frame = 0;
    let last = performance.now();
    let lastUpdate = 0;
    shownLength.current = shown.length;
    let position = shown.length;
    const step = (now: number) => {
      const { text: full, streaming: live } = target.current;
      // A frame's timestamp can be earlier than the effect's start.
      const elapsed = Math.max(0, now - last) / 1000;
      last = Math.max(last, now);
      const backlog = full.length - position;
      const speed = live
        ? Math.max(MIN_CHARS_PER_SECOND, backlog / MAX_LAG_SECONDS)
        : Math.max(SETTLE_CHARS_PER_SECOND, backlog / SETTLE_LAG_SECONDS);
      position = Math.min(
        full.length,
        Math.max(position, shownLength.current) + speed * elapsed
      );
      const end = wordEnd(full, Math.floor(position));
      if (end > shownLength.current && now - lastUpdate >= MIN_UPDATE_MS) {
        shownLength.current = end;
        lastUpdate = now;
        setShown(full.slice(0, end));
      }
      // Runs until the render catches up, so text that lands between the
      // last reveal and that render keeps the loop going.
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const onHidden = () => {
      if (!document.hidden) return;
      shownLength.current = target.current.text.length;
      setShown(target.current.text);
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [behind]);

  return { text: shown, revealing: behind };
}
