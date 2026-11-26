require('@testing-library/jest-dom');
const { TextEncoder, TextDecoder } = require('node:util');
Object.assign(global, { TextEncoder, TextDecoder });
const { resetMockDb } = require('../../src/apis/mock/mockDb');
HTMLDialogElement.prototype.showModal = function () { this.open = true; };
HTMLDialogElement.prototype.close = function () { this.open = false; };
beforeEach(() => { localStorage.clear(); resetMockDb(); });
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });
