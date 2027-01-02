import {
  loadOrganizationDashboard, loadRepeatedPeople,
} from 'app/modules/cloud-code/organization-dashboard';

const parseWith = (run) => ({ Cloud: { run: jest.fn(run) } });

describe('organization dashboard Cloud functions', () => {
  it('asks for the signed-in organization without naming one', async () => {
    const Parse = parseWith(() => Promise.resolve({ organization: 'Puente' }));

    await expect(loadOrganizationDashboard({ Parse })).resolves.toEqual({ organization: 'Puente' });
    // The server takes the organization from the account. A name sent from here
    // would look like the caller gets to choose.
    expect(Parse.Cloud.run).toHaveBeenCalledWith('organizationDashboard', {});
  });

  it('lists the people registered more than once', async () => {
    const Parse = parseWith(() => Promise.resolve({ ids: ['a', 'b'], truncated: false }));

    await expect(loadRepeatedPeople({ Parse })).resolves.toEqual({ ids: ['a', 'b'], truncated: false });
    expect(Parse.Cloud.run).toHaveBeenCalledWith('organizationRepeatedPeople', {});
  });

  it('lets a failure through, so the page can say so', async () => {
    const Parse = parseWith(() => Promise.reject(new Error('down')));
    await expect(loadOrganizationDashboard({ Parse })).rejects.toThrow('down');
  });
});
