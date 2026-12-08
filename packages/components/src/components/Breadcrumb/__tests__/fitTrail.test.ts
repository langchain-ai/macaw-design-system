import { fitTrail, MIN_CURRENT_PAGE_WIDTH } from '../fitTrail';

const trail = { widths: [120, 80, 100], ellipsis: 20, joint: 10 };

describe('fitTrail', () => {
  it('keeps every page when the row fits', () => {
    expect(fitTrail({ ...trail, available: 320 })).toEqual({
      folded: 0,
      truncate: false,
      hidden: false,
    });
  });

  it('folds pages from the start of the trail first', () => {
    // "…" 20 + 80 + 100 + two joints of 10
    expect(fitTrail({ ...trail, available: 220 })).toEqual({
      folded: 1,
      truncate: false,
      hidden: false,
    });
    // "…" 20 + 100 + one joint of 10
    expect(fitTrail({ ...trail, available: 130 })).toEqual({
      folded: 2,
      truncate: false,
      hidden: false,
    });
  });

  it('truncates the current page once every earlier page is folded', () => {
    expect(fitTrail({ ...trail, available: 100 })).toEqual({
      folded: 2,
      truncate: true,
      hidden: false,
    });
  });

  it('hides the trail when the shortest current page still does not fit', () => {
    expect(
      fitTrail({ ...trail, available: 20 + 10 + MIN_CURRENT_PAGE_WIDTH - 1 })
    ).toEqual({ folded: 2, truncate: true, hidden: true });
  });

  it('never folds a lone current page', () => {
    expect(
      fitTrail({ widths: [200], ellipsis: 20, joint: 10, available: 100 })
    ).toEqual({ folded: 0, truncate: true, hidden: false });
  });

  it('ignores subpixel rounding at the edge', () => {
    expect(fitTrail({ ...trail, available: 319.6 }).folded).toBe(0);
  });

  it('returns no fold for an empty trail', () => {
    expect(
      fitTrail({ widths: [], ellipsis: 20, joint: 10, available: 0 })
    ).toEqual({ folded: 0, truncate: false, hidden: false });
  });
});
