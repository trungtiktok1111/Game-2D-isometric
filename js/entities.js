(function () {
  const G = globalThis.Game;
  const U = G.Util;
  const E = G.Entities = {};
  E.expToNext = lv => G.Balance.expToNext(lv);
  const SLOTS = ['weapon', 'helmet', 'armor', 'belt', 'boots', 'bracer', 'necklace', 'pendant', 'ring1', 'ring2', 'mount'];   // 10 ô trang bị + ngựa
  E.SLOTS = SLOTS;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  class Entity {
    constructor(tile) { this.tile = { x: tile.x, y: tile.y }; this.pos = { x: tile.x, y: tile.y }; this.path = []; this.speed = 4; this.facing = 0; }
    // đường theo ô → theo vi ô quanh vật (goal: điểm bấm chính xác). Đường dài tính vi ô từng đoạn (người chơi 40 ô, bot / quái 12 ô), đi hết đoạn thì tính tiếp
    setPath(p, goal) {
      const R = G.Map && G.Map.refinePath, lim = this.isPlayer ? 40 : 12, rest = R && p.length > lim ? p.slice(lim) : null;
      this.path = R ? R(this.pos, rest ? p.slice(0, lim) : p, rest ? null : goal).slice() : p.slice(); this._rest = rest && this.path.length ? { arr: this.path, rest, goal } : null; this._moveGoal = goal || p[p.length-1];
    }
    step(dt) {
      if (this.leap) return false;   // đang phi thân: vị trí do G.Move điều khiển
      let budget = this.speed * (this.speedMul ? this.speedMul() : 1) * dt;
      while (budget > 0) {
        if (!this.path.length) { const r = this._rest; if (!r || r.arr !== this.path) break; this.setPath(r.rest, r.goal); if (!this.path.length) break; }   // hết đoạn: tính vi ô cho đoạn kế (đường bị hủy thì thôi)
        const n = this.path[0], dx = n.x - this.pos.x, dy = n.y - this.pos.y, d = Math.hypot(dx, dy);
        const next = d <= budget ? n : {x:this.pos.x+dx/d*budget,y:this.pos.y+dy/d*budget};
        if (G.Map.current && !G.Map.segmentFree(this.pos,next)) {
          const goal=this._moveGoal; this.path=[];this._rest=null;this._moveGoal=null;this.tile={x:Math.round(this.pos.x),y:Math.round(this.pos.y)};
          if(goal && this._retryGoal!==goal){this._retryGoal=goal;this.setPath(G.Map.findPath(this.tile,{x:Math.round(goal.x),y:Math.round(goal.y)}),goal);this._moveGoal=goal;}
          break;
        }
        if (d <= budget) { this.pos.x = n.x; this.pos.y = n.y; this.tile = { x: Math.round(n.x), y: Math.round(n.y) }; this.path.shift(); budget -= d; }
        else { this.pos.x += dx / d * budget; this.pos.y += dy / d * budget; budget = 0; }
        if (dx || dy) this.facing = Math.atan2(dy, dx);
      }
      if (!this.path.length && this._rest && this._rest.arr === this.path) this.setPath(this._rest.rest, this._rest.goal);
      return this.path.length > 0;
    }
    teleport(t) { this.tile = { x: t.x, y: t.y }; this.pos = { x: t.x, y: t.y }; this.path = []; this._rest=null;this._moveGoal=null; }
  }
  E.Entity = Entity;

  class Player extends Entity {
    constructor(s) {
      super((s && s.tile) || G.Data.Maps.duongchau.spawn);
      Object.assign(this, {
        isPlayer: true, name: 'HiệpKhách', level: 1, exp: 0, stamina: 100, skillPoints: 1, potential: 5, pstats: { str: 0, agi: 0, vit: 0, spi: 0 }, learnedSkills: { quyen_0: 1, con_0: 1, dao_0: 1, chung_0: 1 }, skillBar: ['quyen_0', 'con_0', 'dao_0', 'chung_0', null, null, null, null, null],
        inventory: Array(G.Const.BAG).fill(null), chest: Array(G.Const.CHEST).fill(null), lastTown: 'duongchau', equipment: Object.fromEntries(SLOTS.map(k => [k, null])),
        wallet: { luong: 58130, xu: 17, kimBinh: 40 }, guild: null, rank: null, guildContrib: 0, guildPaid: '', autoCfg: null, party: null, faction: 'Tong', buffs: [], mounted: false, milestonesClaimed: [], sect: null, pet: null, look: null, created: false, dungeon: null, stats: null, ach: {}, quests: { done: [], active: {}, daily: {} }, pk: 0, mapId: 'duongchau', dead: false,
      }, s || {});
      if (s && s.tile) this.teleport(s.tile);
      this.hp = s && s.hp != null ? s.hp : this.maxHp(); this.mp = s && s.mp != null ? s.mp : this.maxMp();
    }
    bonus() { return (G.Inventory && G.Inventory.bonus) ? G.Inventory.bonus(this) : { hp: 0, mp: 0 }; }
    maxHp() { return Math.round((100 + 20 * (this.level - 1) + (this.bonus().hp || 0) + (G.Stats ? G.Stats.bonus(this).hp : 0)) * (1 + this.sectPassive().hpPct + this.petBonus().hpPct)); }
    maxMp() { return Math.round((50 + 10 * (this.level - 1) + (this.bonus().mp || 0) + (G.Stats ? G.Stats.bonus(this).mp : 0)) * (1 + this.sectPassive().mpPct)); }
    petBonus() { return G.Pets ? G.Pets.bonus(this) : { dmgPct: 0, hpPct: 0 }; }
    sectPassive() { return G.Sects ? G.Sects.passive(this) : { hpPct: 0, mpPct: 0, dmgPct: 0 }; }
    step(dt) { if (G.Status && G.Status.cantMove(this)) { this.path = []; return false; } return super.step(dt); }
    speedMul() { return (G.Status ? G.Status.speedMul(this) : 1) * ((G.Mount && G.Mount.speedMultiplier) ? G.Mount.speedMultiplier(this) : 1) * (this.sprint ? G.Move.SPRINT_MUL : 1); }
    gainExp(n) {
      if (this.level >= G.Const.MAXLV) { this.exp = 0; return 0; }
      n = Math.round(n * (G.Guild && G.Guild.expMult ? G.Guild.expMult(this) : 1)); this.exp += n; let gained = 0;
      while (this.level < G.Const.MAXLV && this.exp >= E.expToNext(this.level)) { this.exp -= E.expToNext(this.level); this.level++; this.skillPoints++; this.potential = (this.potential || 0) + (G.Stats ? G.Stats.PER_LEVEL : 5); gained++; }
      if (this.level >= G.Const.MAXLV) this.exp = 0;
      if (gained) { this.hp = this.maxHp(); this.mp = this.maxMp(); G.Events.emit('levelup', { level: this.level }); }
      return gained;
    }
    regen(dt) {
      if (this.dead) return;
      this.hp = Math.min(this.maxHp(), this.hp + this.maxHp() * 0.004 * dt);
      this.mp = Math.min(this.maxMp(), this.mp + this.maxMp() * 0.01 * dt);
    }
  }
  E.Player = Player;

  class Monster extends Entity {
    constructor(def, x, y) {
      super({ x, y }); this.def = def; this.name = def.name; this.level = def.level; this.element = def.element; this.maxHp = def.hp; this.hp = def.hp;
      this.spawn = { x, y }; this.state = 'idle'; this.speed = def.speed; this.timer = U.rand() * 2; this.atkCd = 0; this.respawnIn = 0; this.provoked = false; this.repath = 0; this.isMonster = true;
    }
    speedMul() { return (G.Status ? G.Status.speedMul(this) : 1) * (this.enraged ? 1.2 : 1); }
    takeDamage(n) {
      if (this.state === 'dead') return false;
      this.hp -= n; this.provoked = true;
      if (this.hp <= 0) { this.hp = 0; this.state = 'dead'; this.respawnIn = this.respawnSec || G.Balance.RESPAWN_MOB; this.path = []; return true; }
      return false;
    }
    update(dt, playerTile) {
      this.atkCd -= dt;
      if (this.state === 'dead') { if (this.noRespawn) return null; this.respawnIn -= dt; if (this.respawnIn <= 0) { this.hp = this.maxHp; this.state = 'idle'; this.provoked = false; this.poison = null; this.stunned = 0; this.st = {}; this.teleport(this.spawn); } return null; }
      if (this.stunned > 0) { this.stunned -= dt; this.path = []; return null; } // bị choáng: đứng yên, không đánh
      const d = playerTile ? dist(this.tile, playerTile) : Infinity;
      const far = dist(this.tile, this.spawn) > 14;
      if (far) { this.provoked = false; this.state = 'idle'; this.setPath(G.Map.findPath(this.tile, this.spawn)); this.hp = this.maxHp; }
      const wantsFight = !far && (d <= this.def.aggroRange || (this.provoked && d <= 12));
      if (wantsFight) {
        if (Math.max(Math.abs(this.tile.x - playerTile.x), Math.abs(this.tile.y - playerTile.y)) <= 1) {
          this.state = 'attack'; this.path = []; this.facing = Math.atan2(playerTile.y - this.tile.y, playerTile.x - this.tile.x);
          if (this.atkCd <= 0) { this.atkCd = 1.2 / (G.Status ? G.Status.speedMul(this) : 1); return { attack: this.def.dmg * (this.enraged ? 1.25 : 1) }; }
          return null;
        }
        if (G.Status && G.Status.has(this, 'root')) { this.path = []; this.state = 'chase'; return null; }   // bị trói chân: đứng yên, chưa tới tầm thì không đánh được
        this.state = 'chase'; this.repath -= dt;
        if (this.repath <= 0 || !this.path.length) { this.repath = 0.5; const p = G.Map.findPath(this.tile, playerTile); this.setPath(p.slice(0, p.length > 1 ? p.length - 1 : 1)); }
        this.step(dt); return null;
      }
      if (this.state === 'chase' || this.state === 'attack') this.state = 'idle';
      if (this.state === 'idle' || this.state === 'wander') {
        if (this.path.length && G.Status && G.Status.has(this, 'root')) this.path = [];
        if (this.path.length) { this.state = 'wander'; this.step(dt); if (!this.path.length) this.state = 'idle'; }
        else { this.state = 'idle'; this.timer -= dt; if (this.timer <= 0) { this.timer = 0.6 + U.rand() * 2.4; const tx = this.spawn.x + U.randInt(-7, 7), ty = this.spawn.y + U.randInt(-7, 7); if (G.Map.isWalkable(tx, ty)) this.setPath(G.Map.findPath(this.tile, { x: tx, y: ty })); } }
      }
      return null;
    }
  }
  E.Monster = Monster;

  class Bot extends Entity {
    constructor(o) {
      super(o.tile); Object.assign(this, { name: 'Bot', level: 1, faction: 'Tong', guild: null, rank: null, hp: 100, maxHp: 100 }, o);
      this.isBot = true; this.state = 'stand'; this.timer = U.rand() * 3; this.mounted = U.chance(0.3); this.speed = 3 + U.rand(); this.hp = this.maxHp = 100 + this.level * 20; this.fx = 0;
    }
    update(dt) {
      this.fx = Math.max(0, this.fx - dt);
      if (this.path.length) { this.step(dt); if (!this.path.length) this.state = 'stand'; return; }
      this.timer -= dt; if (this.timer > 0) return;
      this.timer = 1 + U.rand() * 5; const r = U.rand();
      if (r < 0.6) {
        const t = { x: this.tile.x + U.randInt(-8, 8), y: this.tile.y + U.randInt(-8, 8) };
        if (G.Map.isWalkable(t.x, t.y)) { const p = G.Map.findPath(this.tile, t); if (p.length) { this.setPath(p); this.state = 'walk'; } }
      } else if (r < 0.8) this.state = 'sit'; else if (r < 0.92) { this.state = 'fight'; this.fx = 1.2; } else this.state = 'stand';
    }
  }
  E.Bot = Bot;
})();
