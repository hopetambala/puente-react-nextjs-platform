/**
 * Form Manager delete on a real Parse Server (the earmark in
 * docs/responsive-a11y-overhaul.md): the Table's updateObject payload, then the
 * page's own reload (retrieveCustomData → groupFormsByWorkflow), no longer
 * lists the form. Every step is the app's code; `parse` is mapped to the test
 * server in jest.integration.config.js.
 *
 * The announcement is the unit tests' part (Table's role="alert", the page's
 * status line); this is the server half they mock.
 *
 * Run with: yarn test:integration
 */

const { initParse, Parse } = require('../../../integration/parseClient');
const { retrieveCustomData, updateObject } = require('../../../../app/modules/cloud-code');
const groupFormsByWorkflow = require('../../../../app/epics/FormManager/groupForms').default;

const ORG = 'Example Health Trust';
let household;

const listed = async () => {
  const { byWorkflow, noWorkflow } = groupFormsByWorkflow(await retrieveCustomData(ORG));
  return [...(noWorkflow || []), ...Object.values(byWorkflow).flat()].map((f) => f.name).sort();
};

beforeAll(async () => {
  initParse();
  const Spec = Parse.Object.extend('FormSpecificationsV2');
  [household] = await Parse.Object.saveAll([
    new Spec().set({ name: 'Household visit', organizations: [ORG], workflows: ['Visits'], active: 'true' }),
    new Spec().set({ name: 'Water check', organizations: [ORG], workflows: [] }),
    new Spec().set({ name: 'Other org form', organizations: ['Other Org'] }),
  ], { useMasterKey: true });
});

afterAll(async () => {
  const rows = await new Parse.Query('FormSpecificationsV2').find({ useMasterKey: true });
  await Parse.Object.destroyAll(rows, { useMasterKey: true });
});

describe('Form Manager delete', () => {
  it("lists the organization's forms before", async () => {
    expect(await listed()).toEqual(['Household visit', 'Water check']);
  });

  it('no longer lists the form after the Table removes it', async () => {
    await updateObject({
      parseClass: 'FormSpecificationsV2',
      parseClassID: household.id,
      localObject: { active: 'false' },
    });
    expect(await listed()).toEqual(['Water check']);
    // Removed, not destroyed: its records still point at it.
    const kept = await new Parse.Query('FormSpecificationsV2').get(household.id, { useMasterKey: true });
    expect(kept.get('active')).toBe('false');
  });
});
