import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { act, renderHook } from '@testing-library/react';

import { useSmoothText } from '../useSmoothText';

const words = (count: number) =>
  Array.from({ length: count }, (_, index) => `word${index}`).join(' ');

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function renderSmooth(text: string, streaming = true) {
  return renderHook(
    ({ text, streaming }) => useSmoothText(text, streaming).text,
    {
      initialProps: { text, streaming },
    }
  );
}

describe('useSmoothText', () => {
  it('shows the whole text in a hidden tab, where frames do not run', () => {
    const { result, rerender } = renderSmooth('');
    const full = words(40);
    rerender({ text: full, streaming: true });
    expect(result.current).toBe('');

    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe(full);
  });

  it('shows the text it mounts with at once', () => {
    const { result } = renderSmooth('Already here.');
    expect(result.current).toBe('Already here.');
  });

  it('reveals appended text a word at a time', () => {
    const { result, rerender } = renderSmooth('');
    const full = words(40);
    rerender({ text: full, streaming: true });
    expect(result.current).toBe('');

    act(() => vi.advanceTimersByTime(100));
    expect(result.current.length).toBeGreaterThan(0);
    expect(result.current.length).toBeLessThan(full.length);
    expect(result.current).toMatch(/(\s|^)$/);
    expect(full.startsWith(result.current)).toBe(true);

    act(() => vi.advanceTimersByTime(2_000));
    expect(result.current).toBe(full);
  });

  it('reports revealing until it catches up', () => {
    const { result, rerender } = renderHook(
      ({ text }) => useSmoothText(text, false),
      { initialProps: { text: '' } }
    );
    rerender({ text: words(10) });
    expect(result.current.revealing).toBe(true);
    act(() => vi.advanceTimersByTime(800));
    expect(result.current).toEqual({ text: words(10), revealing: false });
  });

  it('reveals text without spaces in chunks', () => {
    const { result, rerender } = renderSmooth('');
    const full = '思'.repeat(200);
    rerender({ text: full, streaming: true });
    act(() => vi.advanceTimersByTime(100));
    expect(result.current.length).toBeGreaterThan(0);
    expect(result.current.length).toBeLessThan(full.length);
    act(() => vi.advanceTimersByTime(2_000));
    expect(result.current).toBe(full);
  });

  it('reveals a large first chunk when frames start before the effect', () => {
    const { result, rerender } = renderSmooth('');
    const full = words(40);
    const requestFrame = window.requestAnimationFrame;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) =>
      requestFrame((time) => callback(time - 20))
    );
    rerender({ text: full, streaming: true });
    act(() => vi.advanceTimersByTime(2_000));
    expect(result.current).toBe(full);
  });

  it('keeps pace with tokens that arrive every few milliseconds', () => {
    const tokens = words(400).split(/(?<=\s)/);
    const { result, rerender } = renderSmooth('');
    let lag = 0;
    for (let index = 1; index <= tokens.length; index += 1) {
      const text = tokens.slice(0, index).join('');
      rerender({ text, streaming: true });
      act(() => vi.advanceTimersByTime(4));
      lag = Math.max(lag, text.length - result.current.length);
    }
    expect(lag).toBeLessThan(1_000);
  });

  it('catches up faster once streaming ends', () => {
    const { result, rerender } = renderSmooth('');
    const full = words(60);
    rerender({ text: full, streaming: false });
    act(() => vi.advanceTimersByTime(800));
    expect(result.current).toBe(full);
  });

  it('shows text that changed other than by appending at once', () => {
    const { result, rerender } = renderSmooth('First draft');
    rerender({ text: 'Rewritten', streaming: true });
    expect(result.current).toBe('Rewritten');
  });

  it('skips the reveal when the reader prefers reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({ matches: query.includes('reduce') }) as MediaQueryList
    );
    const { result, rerender } = renderSmooth('');
    rerender({ text: words(20), streaming: true });
    act(() => vi.advanceTimersByTime(0));
    expect(result.current).toBe(words(20));
  });
});
