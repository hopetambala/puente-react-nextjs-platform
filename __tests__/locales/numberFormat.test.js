/**
 * `{{count, number}}` has to group digits in the app as configured, not only in
 * tests that stand in for i18next. next-i18next 9 ships a default formatter
 * that ignores "number", so every total in Manage read "12345".
 */
const i18next = require('i18next');
const { createConfig } = require('next-i18next/dist/commonjs/config/createConfig');
const userConfig = require('../../next-i18next.config');

const tFor = async (lng) => {
  const config = createConfig({ ...userConfig, lng });
  const instance = i18next.createInstance();
  await instance.init({
    lng, interpolation: config.interpolation, resources: { [lng]: { common: { n: '{{value, number}}', name: '{{name}}' } } }, defaultNS: 'common',
  });
  return instance.t.bind(instance);
};

describe('numbers in translated strings', () => {
  it('groups digits the way each language does', async () => {
    expect((await tFor('eng'))('n', { value: 12345 })).toBe('12,345');
    expect((await tFor('spa'))('n', { value: 12345 })).toBe('12.345');
  });

  it('leaves names as typed: React does the escaping', async () => {
    expect((await tFor('eng'))('name', { name: "Ana & Luis's" })).toBe("Ana & Luis's");
  });
});
