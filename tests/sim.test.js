const { test, assert } = require('./harness');
const { execFileSync } = require('child_process');
const path = require('path');
const run = () => JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'sim', 'check.js')], { encoding: 'utf8', timeout: 120000 }).trim().split('\n').pop());
let result = null; const get = () => result || (result = run());
test('sim: a scripted player reaches level 10 and finishes the first four quests within 25 minutes, without dying over and over', () => {
  const e = get().early; assert.ok(e.level >= 10, 'level ' + e.level); assert.deepEqual(e.quests, ['q01', 'q02', 'q03', 'q04']); assert.ok(e.deaths <= 5, 'deaths ' + e.deaths);
});
test('sim: a level-24 character clears the dungeon (3 waves and the boss) inside the 10-minute limit', () => {
  const d = get().dungeon; assert.equal(d.phase, 'clear', JSON.stringify(d)); assert.ok(d.sec < 600);
});
