import {
  missingKeyFieldsQuery,
  noCommunityQuery,
  registeredTwiceQuery,
  resolveParseClass,
  sourceHasClientPointer,
  unresolvedParentQuery,
} from 'app/modules/data-quality';
import { recordSearchQuery } from 'app/modules/data-quality/recordSearch';

import { createdAtRange } from './dateRange';

/**
 * The records query behind data curation's table: one page of the chosen
 * source, scoped to the organization and narrowed by the dashboard signal,
 * search and filters. Its count() is the summary's total.
 *
 * Out of the page so it can run, and be tested, against a real Parse Server
 * (__tests__/app/epics/DataCurationManager/*.integration.test.js). Parse is
 * passed in.
 */

export const PAGE_SIZE = 50;

// The dashboard's "To fix" list links here with the name of the problem it
// counted; each one resolves to the shared predicate that produced that count,
// so the number the user clicked and the rows they land on stay the same set.
//
// Null-prototype, because the key comes straight off a user-supplied URL: on a
// plain object literal, ?signal=constructor (or toString, valueOf,
// hasOwnProperty) inherits a truthy non-predicate from Object.prototype and gets
// called as though it were a query builder. With no prototype, only genuinely
// registered signals resolve and everything else falls through to the ordinary
// org-scoped query.
export const SIGNAL_QUERIES = Object.assign(Object.create(null), {
  'unresolved-parent': unresolvedParentQuery,
  'missing-key-fields': missingKeyFieldsQuery,
  'no-community': noCommunityQuery,
  'registered-twice': registeredTwiceQuery,
});

/**
 * @param {{ Parse: any, source: string, filters: object, page: number, orgValues: string[], signal?: string, signalIds?: string[] }} args
 *   `signalIds`: the records a signal names outright, when the server worked it out (`registered-twice`)
 * @returns a Parse.Query; call find() for the page and count() for the total
 */
export function buildRecordsQuery({
  Parse, source, filters, page, orgValues, signal = '', signalIds = [],
}) {
  const parseClass = resolveParseClass(source);
  // Signal-scoped queues build off the shared predicates in
  // app/modules/data-quality, never off a copy. Constraining the QUERY (rather
  // than filtering the 50 fetched rows) is what lets count() honour the signal
  // too — and it adds no round trip, since find() and count() still run as the
  // one concurrent pair.
  const signalQuery = SIGNAL_QUERIES[signal];
  let q = signalQuery
    ? signalQuery({ Parse, orgValues, ids: signalIds })
    : new Parse.Query(parseClass).containedIn('surveyingOrganization', orgValues);
  // Search narrows the query itself (names, IDs, household), so count() and
  // every page describe the matches. It was set by the search box and never
  // read: typing did nothing. ANDed before include/limit, which a compound
  // query does not inherit.
  const searchQuery = recordSearchQuery({
    Parse, source, search: filters.search, orgValues,
  });
  if (searchQuery) q = Parse.Query.and(q, searchQuery);
  // Every class except SurveyData holds no person or community fields of its
  // own and points at the SurveyData record via `client`. include() resolves
  // that pointer in the same round-trip; without it the pointer arrives
  // unfetched and every read through it is undefined.
  if (sourceHasClientPointer(source)) q.include('client');
  if (source.startsWith('form-results:')) {
    q.equalTo('formSpecificationsId', source.replace('form-results:', ''));
  }
  if (filters.surveyor) q.equalTo('surveyingUser', filters.surveyor);
  if (filters.community) q.equalTo('communityname', filters.community);
  // Picked days are Dominican Republic days, and "to" includes its whole
  // day: the end bound is the next day's start, exclusive. See ./dateRange.
  const { start, end } = createdAtRange(filters);
  if (start) q.greaterThanOrEqualTo('createdAt', start);
  if (end) q.lessThan('createdAt', end);
  // Repeats of one person sit together, so they can be compared. Every other
  // view is newest first.
  if (signal === 'registered-twice') q.ascending('lname', 'fname').addDescending('createdAt');
  else q.descending('createdAt');
  q.limit(PAGE_SIZE).skip(page * PAGE_SIZE);
  return q;
}
