/**
 * Renaming a community's misspellings to one canonical name, across every
 * class that records a community. Used by data curation's Community Audit.
 *
 * Out of the component so it can run, and be tested, against a real Parse
 * Server (__tests__/app/modules/data-quality/communityRename.integration.test.js).
 * Free of React; Parse is passed in.
 */

/**
 * How many records the rename rewrites per round trip.
 *
 * The rename previously set no limit at all, so Parse applied its server
 * default of 100 while the confirm dialog promised "every matching record".
 * For La Islita - 10,439 records across six spellings - that renamed 100 and
 * silently abandoned the rest, irreversibly.
 */
export const RENAME_PAGE_SIZE = 1000;

/** Safety bound on the re-query loop. See the comment at its use. */
export const RENAME_MAX_PASSES = 200;

export const AUDIT_CLASSES = ['SurveyData', 'EvaluationMedical', 'Vitals', 'HistoryEnvironmentalHealth'];

/**
 * Renames every record of these organizations whose community is one of
 * `variants` to `target`, in every audited class.
 *
 * Throws on the first failed query or save. Records saved before then stay
 * renamed, and running it again finishes the job: renamed records no longer
 * match a variant, so the next run only sees what is left.
 *
 * @param {{ Parse: any, orgValues: string[], variants: string[], target: string, classes?: string[] }} args
 */
export async function renameCommunity({
  Parse, orgValues, variants, target, classes = AUDIT_CLASSES,
}) {
  await Promise.all(classes.map(async (cls) => {
    await Promise.all(variants.map(async (variant) => {
      // Renamed records drop out of this filter, so the next query returns the
      // ones still unrenamed. That makes re-querying correct and `skip` wrong:
      // skip would step over records that were never touched.
      //
      // The bound is a safety net, not a page count: if a save silently fails
      // the filter never empties, and without it this loops forever.
      for (let pass = 0; pass < RENAME_MAX_PASSES; pass += 1) {
        const q = new Parse.Query(cls);
        q.containedIn('surveyingOrganization', orgValues);
        q.equalTo('communityname', variant);
        // Explicit, because the omission is what caused the bug: Parse applies
        // a server default of 100 when no limit is set, so this renamed 100
        // records and reported success for all of them.
        q.limit(RENAME_PAGE_SIZE);
        // A failed query throws. Read as "no records left", it ended the loop
        // and the group vanished as though every record were renamed.
        // eslint-disable-next-line no-await-in-loop
        const recs = await q.find();
        if (!recs.length) break;
        // eslint-disable-next-line no-await-in-loop
        await Promise.all(recs.map((r) => {
          r.set('communityname', target);
          return r.save();
        }));
        // A short page means the last one; a full page means there may be
        // more behind it.
        if (recs.length < RENAME_PAGE_SIZE) break;
      }
    }));
  }));
}
