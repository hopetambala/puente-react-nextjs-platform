import { createdAtRange } from 'app/epics/DataCurationManager/dateRange';

// A coordinator's day is a Dominican Republic day: UTC−4 all year, no daylight
// saving. Day D covers [D 00:00 −04:00, D+1 00:00 −04:00).
describe('createdAtRange', () => {
  it('returns no bounds when neither day is picked', () => {
    expect(createdAtRange({ from: null, to: null })).toEqual({ start: null, end: null });
  });

  it('starts "from" at midnight DR time, which is 04:00 UTC', () => {
    expect(createdAtRange({ from: '2026-10-01' }).start).toEqual(new Date('2026-10-01T04:00:00.000Z'));
  });

  it('ends "to" at midnight DR time starting the next day, as an exclusive bound', () => {
    expect(createdAtRange({ to: '2026-10-31' }).end).toEqual(new Date('2026-11-01T04:00:00.000Z'));
  });

  it('rolls the "to" bound over a year end', () => {
    expect(createdAtRange({ to: '2026-12-31' }).end).toEqual(new Date('2027-01-01T04:00:00.000Z'));
  });

  it('rolls the "to" bound over a leap day', () => {
    expect(createdAtRange({ to: '2028-02-28' }).end).toEqual(new Date('2028-02-29T04:00:00.000Z'));
  });

  it('gives the same bounds whatever time zone the browser runs in', () => {
    // The bounds are built from fixed-offset ISO strings, never from the
    // browser's local midnight, so a manager abroad sees the same October.
    const { start, end } = createdAtRange({ from: '2026-10-01', to: '2026-10-31' });
    expect(start.toISOString()).toBe('2026-10-01T04:00:00.000Z');
    expect(end.toISOString()).toBe('2026-11-01T04:00:00.000Z');
  });

  it('ignores a value that is not a YYYY-MM-DD day', () => {
    expect(createdAtRange({ from: 'Oct 1', to: '2026-13-40' })).toEqual({ start: null, end: null });
  });
});
