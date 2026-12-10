import { resolveParseClass, sourceHasClientPointer } from './index';

/**
 * Record search for data curation: a person's name, an ID (the record's own id
 * or the cédula number) or a household.
 *
 * The search box used to set a filter the query never read, so typing did
 * nothing. Kept here, beside the other curation predicates, and free of React,
 * so the query and its tests share one definition.
 */

// Fields on the person (SurveyData) that a search matches, case-insensitively
// and anywhere in the value.
const PERSON_FIELDS = ['fname', 'lname', 'nickname', 'cedulaNumber', 'householdId'];

// One letter matches most of an organization and costs a scan of all of it.
export const MIN_SEARCH_LENGTH = 2;

/** The words to search for: none until the input has MIN_SEARCH_LENGTH characters. */
export function searchTerms(input) {
  const trimmed = (input || '').trim();
  if (trimmed.length < MIN_SEARCH_LENGTH) return [];
  return trimmed.split(/\s+/).filter(Boolean);
}

// Matched as typed: "HH(01)" or "a.b" is text, not a pattern, and an
// unbalanced "(" can't fail the query.
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function personMatches(Parse, term) {
  const pattern = escapeRegex(term);
  return PERSON_FIELDS.map((field) => new Parse.Query('SurveyData').matches(field, pattern, 'i'));
}

function termQuery(Parse, source, term, orgValues) {
  const cls = resolveParseClass(source);
  const byId = new Parse.Query(cls).equalTo('objectId', term);
  if (!sourceHasClientPointer(source)) {
    return Parse.Query.or(...personMatches(Parse, term), byId);
  }
  // The person is behind `client`. The lookup is scoped to the organization:
  // unscoped, it would read every organization's people.
  const people = Parse.Query.or(...personMatches(Parse, term))
    .containedIn('surveyingOrganization', orgValues);
  return Parse.Query.or(new Parse.Query(cls).matchesQuery('client', people), byId);
}

/**
 * The search constraint for a curation source, to AND with the page's query,
 * or null when there is nothing to search for. Every word must match
 * somewhere, so "Ana Ejemplo" finds Ana Ejemplo, not every Ana.
 *
 * @param {{ Parse: any, source: string, search: string, orgValues: string[] }} args
 * @returns {any|null} a Parse.Query on the source's class
 */
export function recordSearchQuery({
  Parse, source, search, orgValues,
}) {
  const terms = searchTerms(search);
  if (!terms.length) return null;
  if (sourceHasClientPointer(source) && !(orgValues && orgValues.length)) return null;
  const queries = terms.map((term) => termQuery(Parse, source, term, orgValues));
  return queries.length === 1 ? queries[0] : Parse.Query.and(...queries);
}
