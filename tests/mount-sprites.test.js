const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const code = fs.readFileSync(path.join(__dirname, '../js/mount-sprites.js'), 'utf8');
const events = [];
const context = { Game: {
  Sprites: { pose: () => ({}), draw: () => events.push('standing-rider') },
  Figure: { human: () => events.push('procedural-rider') },
} };
vm.runInNewContext(code, context);
const mount = context.Game.MountSprites;
const skins = [
  'thieulam', 'vodang_nam', 'vodang_nu', 'caibang_nam', 'caibang_nu',
  'duongmon_nam', 'duongmon_nu', 'ngudoc_nam', 'ngudoc_nu',
  'minhgiao_nam', 'minhgiao_nu', 'conlon_nam', 'conlon_nu',
  'hoason_nam', 'hoason_nu', 'ngamy_nu', 'como_nu',
];
const canvas = { drawImage(...args) { events.push(args); } };

test('all 17 skins use exactly one complete mounted frame in each of eight directions and phases', () => {
  for (const skin of skins) {
    const art = { id: skin };
    mount._injectIntegrated(skin, 'ngua_xich_tho', art);
    const e = { isPlayer: true, equipment: { mount: 'ngua_xich_tho' }, path: [{ x: 1 }] };
    for (let direction = 0; direction < 8; direction++) {
      for (let phase = 0; phase < 8; phase++) {
        events.length = 0;
        assert.equal(mount.draw(canvas, e, skin, {}, direction, { name: 'walk' },
          phase / 14 + .001, { flip: 1 }), true);
        assert.equal(events.length, 1);
        assert.equal(events[0][0], art);
        assert.equal(events[0][1], phase * 192);
        assert.equal(events[0][2], direction * 192);
        assert.equal(events[0][5], -96 * .43);
        assert.equal(events[0][6], -178 * .43);
      }
    }
  }
});

test('white horse and green outfit select their own complete paintings', () => {
  const white = { id: 'whole-white-idle' }, green = { id: 'whole-green' };
  mount._injectIdle('ngamy_nu', 'ngua_bach_long', white);
  mount._injectIntegrated('caibang_nam_green', 'ngua_xich_tho', green);
  events.length = 0;
  mount.draw(canvas, { isPlayer: true, equipment: { mount: 'ngua_bach_long' }, path: [] },
    'ngamy_nu', {}, 6, { name: 'idle' }, 0, { flip: -1 });
  assert.equal(events.length, 1);
  assert.equal(events[0][0], white);
  assert.equal(events[0][1], 0);
  events.length = 0;
  mount.draw(canvas, { isPlayer: true, equipment: { mount: 'ngua_xich_tho' },
    look: { mountedOutfit: 'green' }, path: [{ x: 1 }] }, 'caibang_nam',
  {}, 0, { name: 'walk' }, 0, { flip: 1 });
  assert.equal(events.length, 1);
  assert.equal(events[0][0], green);
});

test('all 17 mounted idle paintings are grounded, individually selected by direction', () => {
  for (const skin of skins) {
    const idle = { id: `${skin}-idle` };
    const gallop = { id: `${skin}-gallop` };
    mount._injectIdle(skin, 'ngua_xich_tho', idle);
    mount._injectIntegrated(skin, 'ngua_xich_tho', gallop);
    for (let d = 0; d < 8; d++) {
      events.length = 0;
      mount.draw(canvas, { isPlayer: true, equipment: { mount: 'ngua_xich_tho' },
        path: [] }, skin, {}, d, { name: 'idle' }, 100, { flip: 1 });
      assert.equal(events.length, 1);
      assert.equal(events[0][0], idle);
      assert.equal(events[0][1], 0);
      assert.equal(events[0][2], d * 192);
      assert.equal(events[0][5], -96 * .43);
      assert.equal(events[0][6], -178 * .43);
    }
  }
});

test('loading does not briefly show a standing figure on a separate horse', () => {
  events.length = 0;
  assert.equal(mount.draw(canvas, { isPlayer: true, equipment: { mount: 'ngua_bach_long' },
    path: [] }, 'como_nu', {}, 0, { name: 'idle' }, 0, { flip: 1 }), true);
  assert.equal(events.length, 0);
});

test('custom character and unnamed NPC also render a whole mounted frame', () => {
  const art = { id: 'complete-rider-and-horse' };
  mount._injectIntegrated('caibang_nam', 'ngua_xich_tho', art);
  events.length = 0;
  assert.equal(mount.draw(canvas, { isPlayer: true, look: { outfit: 'basic' },
    equipment: { mount: 'ngua_xich_tho' }, path: [1] }, null,
  {}, 2, { name: 'walk' }, 1 / 14, { flip: 1 }), true);
  assert.equal(events.length, 1);
  assert.equal(events[0][0], art);
});
