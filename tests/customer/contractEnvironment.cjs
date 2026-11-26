const { TestEnvironment } = require('jest-environment-jsdom');
// Expose Node's HTTP client so the same contract suite can call a test backend.
module.exports = class ContractEnvironment extends TestEnvironment {
  async setup() {
    await super.setup();
    Object.assign(this.global, { fetch, FormData, File, Blob });
  }
};
