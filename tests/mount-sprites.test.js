const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const code = fs.readFileSync(require('node:path').join(__dirname, '../js/mount-sprites.js'), 'utf8');
const events = [];
const context = {
  Game: {
    Sprites: {
      pose: () => ({ state: 'idle', frame: 0 }),
      draw: () => events.push(['rider']),
    },
    Figure: { human: (_ctx, look) => events.push(['human', look.mounted, look.weapon]) },
  },
};
vm.runInNewContext(code, context);
const mount = context.Game.MountSprites;
mount._inject('ngua_xich_tho', { id: 'red' });
mount._inject('ngua_bach_long', { id: 'white' });

function canvas() {
  return {
    save() {}, restore() {}, translate() {}, scale() {}, beginPath() {},
    moveTo() {}, lineTo() {}, stroke() {}, ellipse() {}, fill() {}, rect() {},
    clip() {}, drawImage(...args) { events.push(['horse', ...args]); },
  };
}

test('mounted rider and horse use the same eight directions and four distinct gallop frames', () => {
  const e = { isPlayer: true, equipment: { mount: 'ngua_xich_tho' }, path: [{ x: 1 }] };
  const look = { robe: '#543', boots: '#321' };
  for (let dir = 0; dir < 8; dir++) {
    for (let frame = 0; frame < 4; frame++) {
      events.length = 0;
      assert.equal(mount.draw(canvas(), e, 'caibang_nam', look, dir,
        { name: 'walk' }, frame / 11 + .001, { flip: 1 }), true);
      const horse = events.find(x => x[0] === 'horse');
      assert.equal(horse[1].id, 'red');
      assert.equal(horse[2], frame * 192);
      assert.equal(horse[3], dir * 192);
      assert.equal(horse[6], -96 * .43);
      assert.equal(horse[7], -178 * .43);
      assert.equal(events.some(x => x[0] === 'rider'), true);
    }
  }
});

test('Bạch Long variant and procedural outfit keep the rider seated', () => {
  events.length = 0;
  const e = { isPlayer: true, equipment: { mount: 'ngua_bach_long' }, path: [] };
  assert.equal(mount.draw(canvas(), e, null, { robe: '#abc', boots: '#123' }, 6,
    { name: 'idle' }, 0, { flip: -1 }), true);
  assert.equal(events.find(x => x[0] === 'horse')[1].id, 'white');
  assert.deepEqual(events.find(x => x[0] === 'human'), ['human', true, 'none']);
});

test('painted Cái Bang rider uses eight independent phases in every direction', () => {
  mount._injectSeated('rust', { id: 'painted-rust' });
  mount._injectSeated('green', { id: 'painted-green' });
  for (const variant of ['rust', 'green']) {
    const e = { isPlayer: true, look: { mountedOutfit: variant }, equipment: { mount: 'ngua_xich_tho' }, path: [{ x: 1 }] };
    for (let dir = 0; dir < 8; dir++) for (let frame = 0; frame < 8; frame++) {
      events.length = 0;
      assert.equal(mount.draw(canvas(), e, 'caibang_nam', {}, dir,
        { name: 'walk' }, frame / 14 + .001, { flip: 1 }), true);
      const art = events.filter(x => x[0] === 'horse');
      assert.equal(art.length, 1);
      assert.equal(art[0][1].id, `painted-${variant}`);
      assert.equal(art[0][2], frame * 192);
      assert.equal(art[0][3], dir * 192);
      assert.equal(art[0][6], -96 * .43);
      assert.equal(art[0][7], -178 * .43);
      assert.equal(events.some(x => x[0] === 'rider' || x[0] === 'human'), false);
    }
  }
});
