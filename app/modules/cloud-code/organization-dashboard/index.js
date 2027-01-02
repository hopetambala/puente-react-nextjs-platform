import { Parse as defaultParse } from 'parse';

/**
 * The Cloud functions behind the dashboard. The server reads the organization
 * off the signed-in account, so neither takes one. Both throw on failure: a
 * page that turned a failed read into zeros would tell a partner its data is
 * gone.
 */

/**
 * Counts, months, forms, communities and problems for the caller's own
 * organization. A null inside the answer means "could not be read", not zero.
 */
export async function loadOrganizationDashboard({ Parse = defaultParse } = {}) {
  return Parse.Cloud.run('organizationDashboard', {});
}

/**
 * The people records that share a full name and date of birth, repeats side by
 * side: `{ ids, truncated }`.
 */
export async function loadRepeatedPeople({ Parse = defaultParse } = {}) {
  return Parse.Cloud.run('organizationRepeatedPeople', {});
}
