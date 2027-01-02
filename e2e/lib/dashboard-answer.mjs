/**
 * What the organizationDashboard Cloud function answers for the invented
 * organization, and the shapes a real partner comes in: one that syncs all
 * year, one that works in bursts, one that is new, and one whose numbers could
 * only partly be read. No real partner's figures or places.
 */
const figures = (total, last30Days, previous30Days, lastSyncedAt = null) => ({
  total, last30Days, previous30Days, lastSyncedAt,
});

const AS_OF = '2027-01-01T18:00:00.000Z';
const MONTHS = ['2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07',
  '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01'];
const NONE = {
  SurveyData: 0, FormResults: 0, Vitals: 0, EvaluationMedical: 0, HistoryEnvironmentalHealth: 0, Assets: 0,
};
const months = (rows) => MONTHS.map((month, i) => ({ month, counts: { ...NONE, ...rows[i] } }));

const VITALS = [120, 135, 128, 160, 110, 125, 150, 140, 118, 112, 105, 4];

export const STEADY = {
  organization: 'Example Health Trust',
  asOf: AS_OF,
  types: {
    SurveyData: figures(2410, 0, 0, '2026-10-28T15:12:00.000Z'),
    FormResults: figures(8100, 0, 0, '2026-10-28T15:20:00.000Z'),
    Vitals: figures(6200, 106, 106, '2027-01-01T01:44:00.000Z'),
    EvaluationMedical: figures(1150, 0, 0, '2025-03-11T15:00:00.000Z'),
    HistoryEnvironmentalHealth: figures(640, 0, 0, '2024-06-02T15:00:00.000Z'),
    Assets: figures(0, 0, 0),
  },
  months: months(VITALS.map((count, i) => ({
    Vitals: count, ...(i === 8 ? { SurveyData: 31, FormResults: 42 } : {}),
  }))),
  forms: [
    { formId: 'FSPs000001', name: 'Household visit (example)', ...figures(3100, 0, 0, '2026-10-28T15:20:00.000Z') },
    { formId: 'FSPs000002', name: 'Clinic sign-in (example)', ...figures(2480, 0, 0, '2026-10-27T15:20:00.000Z') },
    { formId: 'FSPs000003', name: 'Water filter follow-up after the first and second visits (example)', ...figures(1350, 0, 0, '2026-04-02T15:20:00.000Z') },
    { formId: 'FSPs000004', name: 'Vision screening (example)', ...figures(720, 0, 0, '2025-11-15T15:20:00.000Z') },
    { formId: 'FSPs000005', name: 'School survey (example)', ...figures(310, 0, 0, '2025-05-15T15:20:00.000Z') },
    { formId: 'FSPs000006', name: '', ...figures(90, 0, 0, '2024-05-15T15:20:00.000Z') },
    { formId: 'FSPs000007', name: 'Pilot form (example)', ...figures(50, 0, 0, '2023-05-15T15:20:00.000Z') },
  ],
  communities: {
    total: 40,
    top: [
      { name: 'Comunidad Ejemplo', people: 620, spellings: 4 },
      { name: 'Barrio Prueba', people: 380, spellings: 2 },
      { name: 'Batey Muestra de los Nombres Largos', people: 260, spellings: 7 },
      { name: 'Villa Inventada', people: 140, spellings: 1 },
      { name: 'Loma Ficticia', people: 75, spellings: 1 },
    ],
  },
  fixes: { noCommunity: 46, unresolvedParent: 12, registeredTwice: 18 },
  warnings: [],
};

/** Two busy stretches a year and nothing between. */
export const BURSTS = {
  ...STEADY,
  types: {
    ...STEADY.types,
    SurveyData: figures(1600, 10, 700, '2026-12-04T19:05:00.000Z'),
    FormResults: figures(1000, 0, 500, '2026-11-28T15:20:00.000Z'),
    Vitals: figures(0, 0, 0),
    EvaluationMedical: figures(0, 0, 0),
    HistoryEnvironmentalHealth: figures(0, 0, 0),
  },
  months: months(MONTHS.map((_, i) => ({ 3: { SurveyData: 600, FormResults: 400 }, 9: { SurveyData: 700, FormResults: 500 }, 10: { SurveyData: 10 } }[i] || {}))),
  forms: [
    { formId: 'FSPs000001', name: 'Household visit (example)', ...figures(750, 0, 350, '2026-11-28T15:20:00.000Z') },
    { formId: 'FSPs000002', name: 'Clinic sign-in (example)', ...figures(250, 0, 150, '2026-11-27T15:20:00.000Z') },
  ],
  communities: {
    total: 2,
    top: [
      { name: 'Comunidad Ejemplo', people: 900, spellings: 2 },
      { name: 'Barrio Prueba', people: 700, spellings: 1 },
    ],
  },
  fixes: { noCommunity: 0, unresolvedParent: 0, registeredTwice: 0 },
};

/** Signed up, nothing synced yet. */
export const NEW_ORGANIZATION = {
  ...STEADY,
  types: Object.fromEntries(Object.keys(STEADY.types).map((type) => [type, figures(0, 0, 0)])),
  months: months([]),
  forms: [],
  communities: { total: 0, top: [] },
  fixes: { noCommunity: 0, unresolvedParent: 0, registeredTwice: 0 },
};

/** The server could not read people, so their count, places and problems are unknown. */
export const PARTLY_READ = {
  ...STEADY,
  types: { ...STEADY.types, SurveyData: null },
  months: STEADY.months.map(({ month, counts }) => ({ month, counts: { ...counts, SurveyData: null } })),
  communities: null,
  fixes: { noCommunity: null, unresolvedParent: null, registeredTwice: null },
  warnings: ['Could not read SurveyData.'],
};
