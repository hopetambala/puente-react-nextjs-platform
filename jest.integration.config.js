const nextJest = require('next/jest');

// next/jest gives integration tests the same transform as the unit suite, so
// they can import the app's own ES modules (recordSearch, authErrors,
// loadOrganizations...) and run them against the real Parse Server, instead of
// re-writing each query inline.
const createJestConfig = nextJest({ dir: './' });

/** @type {import('jest').Config} */
module.exports = createJestConfig({
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.integration.test.js'],
  moduleDirectories: ['node_modules', '<rootDir>'],
  // The app imports `{ Parse } from 'parse'`, the browser build. Point it at
  // parse/node, the same instance initParse() configures, so the app's own
  // service modules (updateObject, retrieveCustomData...) reach the test server.
  moduleNameMapper: { '^parse$': '<rootDir>/node_modules/parse/node.js' },
  globalSetup: './__tests__/integration/globalSetup.js',
  globalTeardown: './__tests__/integration/globalTeardown.js',
  testTimeout: 30000,
  verbose: true,
  forceExit: true,
  // Integration tests share one Parse Server instance, so files must run
  // sequentially to avoid data races between concurrent test suites.
  maxWorkers: 1,
  // Agent worktrees inside the repo carry their own copies of these tests.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/.claude/'],
  modulePathIgnorePatterns: ['<rootDir>/.claude/'],
});
