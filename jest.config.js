/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/__tests__/testUtils.tsx'],
  setupFiles: ['<rootDir>/jest.setup.js'],
  // transformIgnorePatterns intentionally omitted — jest-expo's preset already ships a pattern
  // that correctly transforms expo-*/@react-native packages that publish untranspiled ESM.
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/app/**'],
};
