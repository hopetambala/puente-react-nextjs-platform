import { isArray } from 'underscore';

/**
 * The forms Form Manager lists, grouped by workflow. A removed form (Form
 * Manager's delete sets `active: 'false'`, a string) is left out; forms with no
 * workflow go in `noWorkflow`, and the Puente workflow isn't listed.
 *
 * Out of the component so the delete can be tested end to end against a real
 * Parse Server (__tests__/app/epics/FormManager/formManagerDelete.integration.test.js).
 *
 * @param {Array<object>} records FormSpecificationsV2 rows as JSON
 * @returns {{ byWorkflow: Record<string, object[]>, noWorkflow: object[] | undefined }}
 */
export default function groupFormsByWorkflow(records) {
  const groups = {};
  const append = (key, record) => {
    groups[key] = key in groups ? groups[key].concat([record]) : [record];
  };
  records.forEach((record) => {
    if (record.active === 'false') return;
    if (!isArray(record.workflows) || record.workflows.length < 1) {
      append('No Workflow Assigned', record);
    } else {
      record.workflows.forEach((workflow) => append(workflow, record));
    }
  });
  const noWorkflow = groups['No Workflow Assigned'];
  delete groups['No Workflow Assigned'];
  delete groups.Puente;
  return { byWorkflow: groups, noWorkflow };
}
