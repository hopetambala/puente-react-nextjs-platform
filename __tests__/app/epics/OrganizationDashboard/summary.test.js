import {
  buildFixes, buildRecordRows, chartScale, monthTotals, summarizeActivity, typesWithRecords,
} from 'app/epics/OrganizationDashboard/summary';

const figures = (total, last30Days, previous30Days, lastSyncedAt = null) => ({
  total, last30Days, previous30Days, lastSyncedAt,
});

describe('summarizeActivity', () => {
  it('adds up every record type and keeps the newest arrival among them', () => {
    // The old dashboard read people only, so an organization syncing vitals
    // every day was told its last sync was months ago.
    expect(summarizeActivity({
      SurveyData: figures(2410, 0, 0, '2026-10-28T15:00:00.000Z'),
      Vitals: figures(6200, 106, 106, '2027-01-01T01:44:00.000Z'),
      Assets: figures(0, 0, 0),
    })).toEqual({
      total: 8610,
      last30Days: 106,
      previous30Days: 106,
      lastSyncedAt: '2027-01-01T01:44:00.000Z',
      isPartial: false,
      isUnreadable: false,
    });
  });

  it('says so when a type could not be read, rather than counting it as none', () => {
    const summary = summarizeActivity({ SurveyData: figures(10, 1, 0), Vitals: null });
    expect(summary).toMatchObject({ total: 10, isPartial: true, isUnreadable: false });
    expect(summarizeActivity({ SurveyData: null, Vitals: null }))
      .toMatchObject({ isPartial: true, isUnreadable: true });
  });
});

describe('monthTotals', () => {
  it('totals each month across record types, skipping what could not be read', () => {
    expect(monthTotals([
      { month: '2026-11', counts: { SurveyData: 2, Vitals: 5 } },
      { month: '2026-12', counts: { SurveyData: null, Vitals: 7 } },
    ]).map(({ month, total }) => [month, total])).toEqual([['2026-11', 7], ['2026-12', 7]]);
  });
});

describe('typesWithRecords', () => {
  it('leaves out types the organization has never collected', () => {
    expect(typesWithRecords({
      SurveyData: figures(1, 0, 0), Vitals: figures(0, 0, 0), Assets: null,
    }).map((type) => type.className)).toEqual(['SurveyData']);
  });
});

describe('chartScale', () => {
  it.each([
    [0, 1, [0, 1]],
    [1, 1, [0, 1]],
    [3, 4, [0, 2, 4]],
    [212, 300, [0, 150, 300]],
    [980, 1000, [0, 500, 1000]],
    [1300, 2000, [0, 1000, 2000]],
  ])('a busiest month of %i runs to %i', (busiest, max, ticks) => {
    expect(chartScale(busiest)).toEqual({ max, ticks });
  });
});

describe('buildRecordRows', () => {
  const types = {
    SurveyData: figures(2410, 0, 0, '2026-10-28T15:00:00.000Z'),
    FormResults: figures(120, 3, 0, '2026-12-20T15:00:00.000Z'),
    Vitals: figures(6200, 106, 106, '2027-01-01T01:44:00.000Z'),
    EvaluationMedical: figures(40, 0, 0, '2024-01-01T00:00:00.000Z'),
    HistoryEnvironmentalHealth: null,
    Assets: figures(0, 0, 0),
  };
  const forms = [
    { formId: 'f1', name: 'Home visit', ...figures(100, 3, 0, '2026-12-20T15:00:00.000Z') },
    { formId: 'f2', name: '', ...figures(20, 0, 0, '2025-02-01T15:00:00.000Z') },
  ];

  it('lists what is being collected now first, and opens each in curation', () => {
    expect(buildRecordRows({ types, forms }).map(({ id, href }) => [id, href])).toEqual([
      ['Vitals', '/data/data-curation?source=vitals'],
      ['form:f1', '/data/data-curation?source=form-results:f1'],
      ['SurveyData', '/data/data-curation?source=survey-data'],
      ['form:f2', '/data/data-curation?source=form-results:f2'],
      ['EvaluationMedical', '/data/data-curation?source=eval-medical'],
      // Could not be read: still listed, last, never as zero.
      ['HistoryEnvironmentalHealth', '/data/data-curation?source=env-health'],
    ]);
  });

  it('shows forms as one row when they could not be told apart', () => {
    const rows = buildRecordRows({ types, forms: null });
    expect(rows.find((row) => row.id === 'FormResults')).toMatchObject({ total: 120, last30Days: 3, href: null });
    expect(rows.some((row) => row.isForm)).toBe(false);
  });

  it('links assets nowhere, because curation cannot open them', () => {
    const rows = buildRecordRows({ types: { Assets: figures(9, 1, 0) }, forms: [] });
    expect(rows).toEqual([expect.objectContaining({ id: 'Assets', href: null })]);
  });
});

describe('buildFixes', () => {
  it('lists only what needs work, each with the curation list that holds it', () => {
    expect(buildFixes({ noCommunity: 12, unresolvedParent: 0, registeredTwice: 4 })).toEqual([
      expect.objectContaining({ id: 'no-community', count: 12, href: '/data/data-curation?signal=no-community' }),
      expect.objectContaining({ id: 'registered-twice', count: 4, href: '/data/data-curation?signal=registered-twice' }),
    ]);
  });

  it('keeps a check that could not run, so an empty list never means "not checked"', () => {
    expect(buildFixes({ noCommunity: 0, unresolvedParent: null, registeredTwice: 0 }))
      .toEqual([expect.objectContaining({ id: 'unresolved-parent', count: null })]);
  });
});
