const base = require('../../jest.config.cjs');
module.exports = {
  ...base, rootDir: '../..',
  testEnvironment: '<rootDir>/tests/customer/contractEnvironment.cjs',
  testMatch: ['<rootDir>/tests/customer/contract.test.js'],
  globals: { __CUSTOMER_USE_MOCK__: process.env.VITE_USE_MOCK !== 'false', __CUSTOMER_API_URL__: process.env.VITE_API_URL || '' },
};
