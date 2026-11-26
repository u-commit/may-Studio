module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/src/**/__tests__/**/*.test.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/customer/setup.cjs'],
  transform: { '^.+\\.[jt]sx?$': ['babel-jest', { presets: [['@babel/preset-env', { targets: { node: 'current' } }], ['@babel/preset-react', { runtime: 'automatic' }]] }] },
  moduleNameMapper: { '\\.(scss|css|png|jpg|svg)$': '<rootDir>/tests/customer/asset.cjs', '^@/(.*)$': '<rootDir>/src/$1', '^@components/(.*)$': '<rootDir>/src/components/$1', '^@icons/(.*)$': '<rootDir>/src/assets/icons/$1' },
  globals: { __CUSTOMER_USE_MOCK__: true, __CUSTOMER_API_URL__: '' },
  collectCoverageFrom: ['src/utils/customerValidation.js','src/apis/customerService.js','src/apis/mock/*.js','src/components/CustomerProfile/hooks/*.js'],
  coverageThreshold: { global: { statements: 80, functions: 80, lines: 80, branches: 80 } },
};
