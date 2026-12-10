import { recordSearchQuery, searchTerms } from 'app/modules/data-quality/recordSearch';

// The curation search box set `filters.search` and the query never read it:
// typing did nothing. It now matches a person's name, an ID (the record's own
// id or the cédula number) or a household. These tests run against the real
// Parse SDK and assert the `where` clause it would send, which is the contract
// with the server.
const { Parse } = jest.requireActual('parse');

const ORG = ['WOF', 'HOF'];
const where = (q) => q.toJSON().where;
const like = (value) => ({ $regex: value, $options: 'i' });

const personFields = (term) => [
  { fname: like(term) },
  { lname: like(term) },
  { nickname: like(term) },
  { cedulaNumber: like(term) },
  { householdId: like(term) },
];

describe('searchTerms', () => {
  it('splits on whitespace and drops empties', () => {
    expect(searchTerms('  Ana   Ejemplo ')).toEqual(['Ana', 'Ejemplo']);
  });

  // One letter matches most of an organization's records and costs a scan of
  // all of them; two is where a search starts to narrow.
  it('searches nothing until there are two characters', () => {
    expect(searchTerms('')).toEqual([]);
    expect(searchTerms(' a ')).toEqual([]);
    expect(searchTerms('an')).toEqual(['an']);
  });
});

describe('recordSearchQuery — people records (SurveyData)', () => {
  it('returns null when there is nothing to search for', () => {
    expect(recordSearchQuery({
      Parse, source: 'survey-data', search: 'a', orgValues: ORG,
    })).toBeNull();
  });

  it('matches a name, ID number or household, case-insensitively, or the record id exactly', () => {
    const q = recordSearchQuery({
      Parse, source: 'survey-data', search: 'Ana', orgValues: ORG,
    });
    expect(q.className).toBe('SurveyData');
    expect(where(q)).toEqual({
      $or: [...personFields('Ana'), { objectId: 'Ana' }],
    });
  });

  // "Ana Ejemplo" is two terms: each must match somewhere, so the full name
  // finds Ana Ejemplo and not every Ana.
  it('requires every word to match', () => {
    const q = recordSearchQuery({
      Parse, source: 'survey-data', search: 'Ana Ejemplo', orgValues: ORG,
    });
    expect(where(q)).toEqual({
      $and: [
        { $or: [...personFields('Ana'), { objectId: 'Ana' }] },
        { $or: [...personFields('Ejemplo'), { objectId: 'Ejemplo' }] },
      ],
    });
  });

  // A regex built from raw input would treat "HH-01 (b)" or "a.b" as a
  // pattern, and an unbalanced "(" would fail the whole query.
  it('searches for the characters typed, not a pattern', () => {
    const q = recordSearchQuery({
      Parse, source: 'survey-data', search: 'HH(01)', orgValues: ORG,
    });
    expect(where(q).$or[4]).toEqual({ householdId: like('HH\\(01\\)') });
  });
});

describe('recordSearchQuery — records that point at a person', () => {
  it.each([
    ['vitals', 'Vitals'],
    ['eval-medical', 'EvaluationMedical'],
    ['env-health', 'HistoryEnvironmentalHealth'],
    ['form-results:abc', 'FormResults'],
  ])('finds %s records by their person, or by their own id', (source, cls) => {
    const q = recordSearchQuery({
      Parse, source, search: 'Ana', orgValues: ORG,
    });
    expect(q.className).toBe(cls);
    expect(where(q)).toEqual({
      $or: [
        {
          client: {
            $inQuery: {
              className: 'SurveyData',
              // Scoped: unscoped, the person lookup would read every
              // organization's people.
              where: { $or: personFields('Ana'), surveyingOrganization: { $in: ORG } },
            },
          },
        },
        { objectId: 'Ana' },
      ],
    });
  });

  it('looks up no people when the organization has no scope', () => {
    expect(recordSearchQuery({
      Parse, source: 'vitals', search: 'Ana', orgValues: [],
    })).toBeNull();
  });
});
