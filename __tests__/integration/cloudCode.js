/**
 * Server-side cloud functions for integration tests.
 *
 * These mirror the production cloud functions from puente-node-cloudcode,
 * adapted to run in the test environment with useMasterKey and plain JSON
 * return values (so tests can access objectId/username directly on the result).
 *
 * RULE: only define a cloud function here if it has a corresponding
 * implementation in the real puente-node-cloudcode server.
 * Cloud functions with external service dependencies (SMS, email, roles, ACLs)
 * cannot be mirrored here and are excluded.
 *
 * Covered functions: postObjectsToClass, updateObject (CRUD),
 *   signup, retrieveUserByObjectId, updateUser, queryUser, deleteUser (User).
 */

module.exports = function defineCloudFunctions(Parse) {
  /**
   * postObjectsToClass
   * Mirrors: crud.definer.js — Parse.Cloud.define('postObjectsToClass', ...)
   *
   * Saves a new object to the given parseClass, setting all localObject fields.
   */
  Parse.Cloud.define('postObjectsToClass', async (request) => {
    const { parseClass, localObject } = request.params;
    const Cls = Parse.Object.extend(parseClass);
    const obj = new Cls();
    Object.entries(localObject).forEach(([k, v]) => obj.set(k, v));
    const saved = await obj.save(null, { useMasterKey: true });
    return { objectId: saved.id, createdAt: saved.createdAt };
  });

  /**
   * updateObject
   * Mirrors: crud.definer.js — Parse.Cloud.define('updateObject', ...)
   *
   * Fetches an existing object by parseClass + parseClassID and patches it
   * with the fields in localObject.
   */
  Parse.Cloud.define('updateObject', async (request) => {
    const { parseClass, parseClassID, localObject } = request.params;
    const Cls = Parse.Object.extend(parseClass);
    const query = new Parse.Query(Cls);
    const obj = await query.get(parseClassID, { useMasterKey: true });
    Object.entries(localObject).forEach(([k, v]) => obj.set(k, v));
    const saved = await obj.save(null, { useMasterKey: true });
    return { objectId: saved.id, updatedAt: saved.updatedAt };
  });

  /**
   * signup
   * Mirrors: auth.definer.js — Parse.Cloud.define('signup', ...)
   *
   * Takes the register page's fields (firstname, lastname, email, phonenumber,
   * password, organization) as the real function does: username is the email
   * when there is one, else the phone number, and every field is stored as a
   * String. Leaves out what needs other services: resolving the organization
   * to a canonical record, roles, and the confirmation email or SMS.
   *
   * It used to read `username` and `name`, which the real function never has,
   * so a contract test against it proved nothing.
   */
  Parse.Cloud.define('signup', async (request) => {
    const {
      firstname, lastname, password, email, phonenumber, organization,
    } = request.params;
    const user = new Parse.User();
    user.set('firstname', String(firstname));
    user.set('lastname', String(lastname));
    user.set('password', String(password));
    if (email && String(email) !== '') user.set('email', String(email));
    user.set('phonenumber', String(phonenumber));
    if (email) user.set('username', String(email));
    else if (phonenumber) user.set('username', String(phonenumber));
    if (organization !== undefined) user.set('organization', String(organization));
    const saved = await user.save(null, { useMasterKey: true });
    return saved.toJSON();
  });

  /**
   * setUserActive
   * Mirrors: auth.definer.js — Parse.Cloud.define('setUserActive', ...)
   *
   * Sets `deactivated` and, on deactivation, ends the account's sessions.
   * Leaves out the organization-admin authorization and the last-admin guard,
   * which need roles this harness doesn't seed; cloudcode tests those.
   */
  Parse.Cloud.define('setUserActive', async (request) => {
    const { userId, active } = request.params;
    const target = await new Parse.Query(Parse.User).get(String(userId), { useMasterKey: true });
    target.set('deactivated', active === false);
    await target.save(null, { useMasterKey: true });
    let destroyed = 0;
    if (active === false) {
      const sessions = await new Parse.Query(Parse.Session).equalTo('user', target).find({ useMasterKey: true });
      await Parse.Object.destroyAll(sessions, { useMasterKey: true });
      destroyed = sessions.length;
    }
    return { objectId: target.id, deactivated: active === false, sessionsDestroyed: destroyed };
  });

  /**
   * retrieveUserByObjectId
   * Mirrors: user.definer.js — Parse.Cloud.define('retrieveUserByObjectId', ...)
   *
   * Fetches a single user by their objectId and returns their JSON.
   */
  Parse.Cloud.define('retrieveUserByObjectId', async (request) => {
    const { objectId } = request.params;
    const query = new Parse.Query(Parse.User);
    const user = await query.get(objectId, { useMasterKey: true });
    return user.toJSON();
  });

  /**
   * updateUser
   * Mirrors: user.definer.js — Parse.Cloud.define('updateUser', ...)
   *
   * Patches fields on an existing user and returns the updated user as JSON.
   */
  Parse.Cloud.define('updateUser', async (request) => {
    const { objectId, userObject } = request.params;
    const query = new Parse.Query(Parse.User);
    const user = await query.get(objectId, { useMasterKey: true });
    Object.entries(userObject).forEach(([k, v]) => user.set(k, v));
    const saved = await user.save(null, { useMasterKey: true });
    return saved.toJSON();
  });

  /**
   * queryUser
   * Mirrors: user.definer.js — Parse.Cloud.define('queryUser', ...)
   *
   * Finds the first user matching the given username, or null if none found.
   */
  Parse.Cloud.define('queryUser', async (request) => {
    const { username } = request.params;
    const query = new Parse.Query(Parse.User);
    query.equalTo('username', username);
    const user = await query.first({ useMasterKey: true });
    return user ? user.toJSON() : null;
  });

  /**
   * deleteUser
   * Mirrors: user.definer.js — Parse.Cloud.define('deleteUser', ...)
   *
   * Destroys a user record by objectId and confirms deletion.
   */
  Parse.Cloud.define('deleteUser', async (request) => {
    const { objectId } = request.params;
    const query = new Parse.Query(Parse.User);
    const user = await query.get(objectId, { useMasterKey: true });
    await user.destroy({ useMasterKey: true });
    return { deleted: true, objectId };
  });
};
