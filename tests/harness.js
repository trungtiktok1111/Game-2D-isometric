const assert = require('assert/strict');
const tests = [];
function test(name, fn) { tests.push({ name, fn }); }
module.exports = { test, assert, tests };
