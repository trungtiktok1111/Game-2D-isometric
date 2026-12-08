# Game 2D Isometric Kiếm Hiệp Demo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng demo game single-player isometric kiếm hiệp chạy được trong trình duyệt, tái hiện đủ 14 hạng mục UI/hệ thống trong design doc.

**Architecture:** Vanilla JS, `<script>` thường (không ES module, không build). Mọi file gắn vào namespace chung `Game` (`const G = globalThis.Game = globalThis.Game || {}`), nên logic thuần chạy được cả trong Node để test. Canvas vẽ bản đồ/thực thể/VFX; DOM overlay cho mọi panel UI. Tách module logic (testable bằng Node) khỏi module DOM (kiểm bằng Playwright).

**Tech Stack:** HTML5 Canvas, DOM/CSS, Node 22 (`assert`) cho test logic, Playwright (đã cài sẵn, `require('playwright')`) cho smoke test.

**Spec:** `docs/superpowers/specs/2026-12-08-game-2d-isometric-design.md`

## Global Constraints

- Không ES module, không bundler, không CDN/ngoại lai; chạy được qua `file://`, GitHub Pages và Claude Artifact (nhiều file tĩnh).
- Mỗi file JS bọc IIFE, gắn `Game.<Module>`; **không** chạm `window`/`document` ở top-level của module logic (chỉ trong hàm DOM) để `require()` được từ Node.
- Mượt 60fps với 22 bot cùng lúc.
- Đồ họa placeholder tự vẽ (canvas primitives/SVG/emoji); không dùng asset bản quyền của game gốc; tên skill/item/quái/map tự đặt.
- UI tiếng Việt, nhãn bám ảnh gốc: "Trợ Thủ Kiếm Hiệp", "Kỹ Năng", "Bản đồ đề xuất", "Nhiệm vụ theo dấu", kênh chat `Tổng Hợp / Mật / Tên / Bang hội / Môn phái / Khác`.
- Chỉ lưu `localStorage` trạng thái người chơi, khóa `vltk_demo_save_v1`, trường `v:1`; thế giới/bot/chợ khởi tạo lại mỗi lần tải.
- Điều khiển: click di chuyển (A* trên lưới), skill phím `1`–`9` hoặc click skill bar, `H` bật/tắt auto-combat, `Alt+Space` bật/tắt auto-nhặt.
- Hằng số chốt (mọi task dùng chung):
  - Tile iso 2:1: `TILE_W=64`, `TILE_H=32`.
  - Ngũ hành `kim|moc|thuy|hoa|tho`; khắc: kim→moc→tho→thuy→hoa→kim; đánh khắc ×1.3, bị khắc ×0.7, còn lại ×1.0.
  - Ô trang bị: `weapon, helmet, armor, boots, necklace, ring1, ring2, mount`. Túi 36 ô, stack tối đa 99.
  - Tiền tệ: `luong` (Ngân lượng), `xu`, `kimBinh`; khởi đầu `luong=58130, xu=17, kimBinh=40`.
  - `expToNext(level) = Math.round(100 * level ** 1.5)`; mỗi lần lên cấp +1 điểm kỹ năng (khởi đầu 1); trần cấp 99.
  - `maxHp = 100+20*(lv-1)+bonus`, `maxMp = 50+10*(lv-1)+bonus`, thể lực tối đa 100.
  - Chết: hồi sinh ở thành với 50% HP/MP, mất 10% exp hiện tại (không âm).
  - Chat: 6 kênh `tonghop, mat, ten, banghoi, monphai, khac`, tối đa 200 tin/kênh.
  - Phe PvP: `Tong`, `Kim`. Bot mặc định: 22.
  - Auto-farm: tối đa 5 waypoint `{x,y}`, `range=500`, `retargetSec=3`.

## Review Focus

1. Click vào ô tường/ngoài bản đồ/không với tới được → không crash, đi tới ô đi được gần nhất hoặc bỏ qua (Task 3).
2. Túi đầy khi nhặt/mua/nhận thưởng → vật phẩm không biến mất âm thầm; báo "Túi đầy" trong chat, mua bị từ chối (Task 7, 8, 11).
3. `localStorage` hỏng/khác phiên bản/bị chặn (sandbox artifact ném `SecurityError`) → khởi động mới, không crash (Task 9).
4. Người chơi chết khi đang auto-combat → hồi sinh đúng luật, auto không kẹt/loop (Task 5).
5. Đổi kích thước cửa sổ → canvas co giãn, panel không tràn ngoài viewport (Task 14, 17).
6. Bấm học skill khi 0 điểm / chưa đủ cấp / spam bấm skill đang hồi → không trừ gì, không âm (Task 6).

---

## File Structure

```
index.html                 khung DOM + nạp script theo thứ tự phụ thuộc
css/ui.css                 style toàn bộ HUD/panel
js/core.js                 Game, Events, Util
js/data/{items,skills,monsters,maps}.js   dữ liệu tĩnh (+ LevelGuide, Shops, Npcs)
js/map.js                  tile iso, camera, A*, minimap vẽ
js/entities.js             Player, Monster, Bot (state + AI, không vẽ)
js/combat.js               damage, ngũ hành, auto-target/attack/loot, chết/hồi sinh, auto-farm
js/skills.js               skill bar, cooldown, skill tree logic
js/inventory.js            túi, trang bị, chỉ số, tooltip, mount
js/economy.js              ví 3 tiền tệ, shop NPC, chợ giao dịch (bot đăng/mua)
js/save.js                 serialize/load/autosave
js/chat.js                 kênh chat + bot chatter
js/guild.js                chức danh bang, sinh bot bang
js/dialogue.js             hội thoại phân nhánh + thưởng mốc cấp
js/bossfight.js            boss thế giới
js/pvp.js                  công thành 2 phe
js/render.js               vẽ thực thể, nameplate, VFX, số sát thương (DOM-free logic của layout nameplate test được)
js/hud.js                  HUD, minimap DOM, skill bar, party list, quest tracker, boss bar
js/panels.js               panel: túi/trang bị/skill tree/shop/chợ/dialogue/level guide/Trợ Thủ
js/main.js                 vòng lặp, input, nối mọi module, debug
tests/{harness,load,run}.js, tests/*.test.js, tests/e2e/smoke.js
README.md, .gitignore
```

Thứ tự `<script>`: core → data/* → map → entities → combat → skills → inventory → economy → save → chat → guild → dialogue → bossfight → pvp → render → hud → panels → main.

---

### Task 1: Scaffold, namespace, test harness

**Files:**
- Create: `index.html`, `css/ui.css`, `js/core.js`, `tests/harness.js`, `tests/load.js`, `tests/run.js`, `tests/core.test.js`, `.gitignore`

**Interfaces:**
- Produces: `Game.Events.on(name, fn)`, `Game.Events.off(name, fn)`, `Game.Events.emit(name, payload)`; `Game.Util.clamp(v, min, max)`, `Game.Util.randInt(min, max)` (inclusive), `Game.Util.pick(arr)`, `Game.Util.chance(p)`, `Game.Util.seed(n)` (đặt PRNG tất định cho test; mặc định `Math.random`); `tests/harness.js` xuất `test(name, fn)`, `assert` (Node `assert/strict`); `tests/load.js` xuất `loadGame(upTo?)` nạp module logic theo thứ tự rồi trả `Game`.

- [ ] **Step 1: Test** `tests/core.test.js`: `clamp(5,0,3)===3`, `clamp(-1,0,3)===0`; sau `Util.seed(1)` hai lần gọi `randInt(1,100)` ra cùng chuỗi khi seed lại; `Events.emit` gọi đúng số listener và `off` gỡ được.
- [ ] **Step 2: Run** `node tests/run.js` → FAIL (`Game` chưa định nghĩa).
- [ ] **Step 3: Implement** `js/core.js` (IIFE, `globalThis.Game`), `tests/harness.js`, `tests/load.js`, `tests/run.js` (require mọi `tests/*.test.js`, in pass/fail, `process.exit(1)` nếu có fail). `index.html`: một `<canvas id="game">` toàn màn hình + các container rỗng có id cố định: `#hud`, `#chat`, `#minimap`, `#skillbar`, `#party`, `#quest`, `#bossbar`, `#panels`, `#toasts`; nạp `css/ui.css` và script theo thứ tự trên (file chưa có thì thêm dần ở các task sau — **không** để thẻ script trỏ file không tồn tại; thêm thẻ khi tạo file). `.gitignore`: `node_modules/`, `*.log`.
- [ ] **Step 4: Run** `node tests/run.js` → PASS.
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat: scaffold, core namespace, test harness"`

---

### Task 2: Dữ liệu tĩnh

**Files:**
- Create: `js/data/items.js`, `js/data/skills.js`, `js/data/monsters.js`, `js/data/maps.js`, `tests/data.test.js`

**Interfaces:**
- Produces:
  - `Game.Data.Items[id]` = `{id, name, type:'weapon'|'helmet'|'armor'|'boots'|'necklace'|'ring'|'mount'|'potion'|'material'|'chest', element:'kim'|…|null, dmgMin?, dmgMax?, def?, hpBonus?, mpBonus?, accuracy?, durability?, reqLevel?, reqStrength?, reqInternal?, stun?, price, stack, icon(emoji), desc}`; có ≥ 25 item gồm: vũ khí đủ 5 ngũ hành, ≥1 mount, `hp_potion`, `mp_potion`, ≥2 `chest`.
  - `Game.Data.Skills[id]` = `{id, name, weapon:'quyen'|'con'|'dao'|'chung', tier: 0|10|20|30|40|50|60 (cấp yêu cầu), maxRank, mpCost, cooldown(s), dmgMult, element, range, icon}`; ≥ 4 skill mỗi cột vũ khí, phủ đủ các tier.
  - `Game.Data.Monsters[id]` = `{id, name, level, element, hp, dmg, exp, luong, aggroRange, speed, drops:[{item, rate}]}`; ≥ 6 loại phủ lv 1–40; `Game.Data.Boss` = `{id, name, level, element, hp, dmg, drops}`.
  - `Game.Data.Maps[id]` = `{id, name, w, h, tiles: number[][] (0 cỏ,1 đất,2 đá lát,3 nước/tường chặn,4 cầu), spawn:{x,y}, safe:boolean, monsterSpawns:[{monster, x, y, count}], portals:[{x,y,to,toX,toY}], npcs:[{id,x,y}]}`; 3 map: `duongchau` (thành, safe), `huongthuy` (lv1–25), `bacthaonguyen` (lv20–45, có boss).
  - `Game.Data.Shops[id]`, `Game.Data.Npcs[id]` = `{id, name, shop?, dialogue}`, `Game.Data.LevelGuide` = mảng `{from, to, maps:[tên]}` theo mốc 10 cấp (10–20 … 60–70).
- Consumes: `Game.Util`.

- [ ] **Step 1: Test** `tests/data.test.js`: mọi `drops[].item` tồn tại trong `Items`; mọi `Skills[*].tier` ∈ tập tier; `tiles.length===h` và mỗi hàng dài `w`; `spawn` đi được (tile ≠ 3); mọi `portals[].to` là map tồn tại và ô đích đi được; mọi `monsterSpawns[].monster` tồn tại; mọi `npcs[].id` có trong `Npcs`; `Items.hp_potion.type==='potion'`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** 4 file data (+ Shops/Npcs/LevelGuide trong `maps.js`). Map thành có đủ NPC: chưởng quầy (shop), lễ quan (thưởng mốc), sứ giả chiến trường (PvP), thương nhân chợ.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: static game data`

---

### Task 3: Bản đồ isometric, camera, A*

**Files:**
- Create: `js/map.js`, `tests/map.test.js`

**Interfaces:**
- Consumes: `Game.Data.Maps`, `Game.Util`.
- Produces: `Game.Map.load(mapId)`; `Game.Map.current` (map data); `Game.Map.isWalkable(tx, ty): boolean` (ngoài biên → false); `Game.Map.toScreen(tx, ty, cam): {x, y}` và `Game.Map.toTile(sx, sy, cam): {x, y}` (làm tròn xuống, ngược nhau); `Game.Map.findPath(from:{x,y}, to:{x,y}): {x,y}[]` (A* 8 hướng, không cắt góc tường; đích bị chặn/ngoài biên → đường tới ô đi được gần nhất, rỗng nếu đã ở đó hoặc không có đường); `Game.Camera = {x, y, w, h, follow(entityTile), resize(w,h)}` (tâm camera mượt bằng lerp); `Game.Map.draw(ctx, cam)` vẽ tile theo thứ tự hậu→tiền; `Game.Map.drawMinimap(ctx, w, h, markers)`.

- [ ] **Step 1: Test** `tests/map.test.js` (load map `huongthuy`): `toTile(toScreen(7,9,cam).x, …y)` ≈ (7,9) với `cam` bất kỳ; `findPath` từ spawn tới ô đi được trả đường mà mọi ô `isWalkable` và hai ô liên tiếp kề nhau (≤1 theo mỗi trục); tới ô tường (3) trả đường kết thúc ở ô đi được kề tường đó; tới tọa độ `(-5,-5)` và `(9999,9999)` không ném lỗi và trả mảng; `findPath(a,a)` trả `[]`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `js/map.js` (A* với heap nhị phân; công thức iso `sx=(tx-ty)*TILE_W/2 - cam.x + cam.w/2`, `sy=(tx+ty)*TILE_H/2 - cam.y + cam.h/2`). `draw` chỉ vẽ tile trong viewport; tile vẽ bằng màu + họa tiết nhẹ (đá lát có vân, cỏ có chấm), tile nước animate nhẹ theo thời gian.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: isometric map, camera, pathfinding`

---

### Task 4: Thực thể (Player, Monster, Bot)

**Files:**
- Create: `js/entities.js`, `tests/entities.test.js`

**Interfaces:**
- Consumes: `Game.Data.*`, `Game.Map`, `Game.Util`, `Game.Events`.
- Produces:
  - `Game.Entities.expToNext(level): number`.
  - `new Game.Entities.Player(save?)` với: `name, level, exp, hp, mp, stamina, tile:{x,y}, path:[], speed, skillPoints, learnedSkills:{id:rank}, skillBar:(string|null)[9], inventory:(Slot|null)[36], equipment:{slot:itemId|null}, wallet:{luong,xu,kimBinh}, guild, faction, buffs:[{id,icon,remaining}], mounted:boolean, milestonesClaimed:number[], pk:0`; `p.maxHp()`, `p.maxMp()` (gồm bonus trang bị qua `Game.Inventory.bonus` nếu có, mặc định 0); `p.gainExp(n): number` (trả số cấp tăng; phát `Events 'levelup' {level}`; +1 điểm kỹ năng/cấp; hồi đầy HP/MP khi lên cấp; chặn ở cấp 99); `p.setPath(path)`; `p.step(dt)` đi dọc `path`.
  - `new Game.Entities.Monster(def, x, y)`: `state: 'idle'|'wander'|'chase'|'attack'|'dead'`, `update(dt, playerTile)` (aggro trong `aggroRange` → chase → attack khi kề; bị đánh cũng aggro), `takeDamage(n): boolean` (true nếu chết), chết → `respawnIn=15s` rồi hồi sinh tại spawn gốc, `state` về `idle` với đủ HP.
  - `new Game.Entities.Bot(opts)`: `{name, level, faction, guild?, rank?, tile, mood}`; `update(dt)` lang thang/đứng/ngồi/đánh quái gần theo xác suất; đi bằng `Map.findPath`.

- [ ] **Step 1: Test**: `expToNext(1)===100`, `expToNext(4)===800`; `gainExp(100)` ở cấp 1 → level 2, `skillPoints` +1, `hp===maxHp()`; `gainExp(1e9)` dừng ở level 99 (không vượt); Monster: đặt player trong `aggroRange` → sau vài `update` `state==='chase'`, kề → `'attack'`; `takeDamage(hp)` trả true, `state==='dead'`; sau `update(16)` hồi sinh `hp===max`, `state==='idle'`; Bot `update` 1000 lần không ném lỗi và `tile` luôn `isWalkable`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `js/entities.js` theo chữ ký trên (không vẽ gì).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: entities and AI`

---

### Task 5: Chiến đấu, ngũ hành, auto-combat/farm, chết

**Files:**
- Create: `js/combat.js`, `tests/combat.test.js`

**Interfaces:**
- Consumes: `Entities`, `Map`, `Data`, `Util`, `Events`; (tùy chọn) `Game.Inventory.add`, `Game.Chat.post` — gọi qua `Game.X && Game.X.fn` để test độc lập.
- Produces:
  - `Game.Combat.elementMultiplier(att, def): 1.3|0.7|1` (null → 1).
  - `Game.Combat.calcDamage(attacker, defender, skill?): {hit:boolean, crit:boolean, amount:number}` — `amount = round(rand(dmgMin,dmgMax) * (skill?.dmgMult||1) * elementMultiplier * (crit?1.5:1))`, tối thiểu 1 khi `hit`; tỉ lệ trúng = `clamp(0.75 + accuracyBonus - 0, 0.3, 1)`; crit 10%.
  - `Game.Combat.state` = `{auto:boolean, autoLoot:boolean, waypoints:{x,y}[], wpIndex, range:500, retargetSec:3, randomTarget:boolean, returnToTownOnDeath:boolean, target:Monster|null}`.
  - `Game.Combat.pickTarget(player, monsters): Monster|null` (gần nhất còn sống trong `range` px quy đổi tile; `randomTarget` → ngẫu nhiên trong tầm).
  - `Game.Combat.tick(dt, ctx:{player, monsters, drops}): void` — nếu `auto`: chọn mục tiêu → đi tới → đánh bằng skill khả dụng đầu tiên trên bar (qua `Game.Skills.autoUse` nếu có, không thì đánh thường); hết quái trong tầm → đi waypoint kế (vòng tròn); nếu `autoLoot` nhặt drop trong 2 tile.
  - `Game.Combat.killMonster(ctx, monster): void` — cộng exp/luong, sinh drop theo `drops[].rate`, phát `Events 'monsterKilled'`.
  - `Game.Combat.onPlayerDeath(ctx): void` — luật chết trong Global Constraints; tắt `target`, dừng path; nếu `auto` vẫn bật thì tiếp tục sau hồi sinh nhưng **không** loop chết liên tục: sau hồi sinh bỏ `target` và chờ 2 s.

- [ ] **Step 1: Test**: `elementMultiplier('kim','moc')===1.3`, `('moc','kim')===0.7`, `('kim','kim')===1`, `(null,'hoa')===1`; seed cố định: `calcDamage` với `{dmgMin:10,dmgMax:10}` vs monster cùng hệ cho `amount` ∈ {10,15}; hệ khắc → `≥13` khi không crit; `pickTarget` bỏ qua quái `dead`, chọn quái gần nhất; `onPlayerDeath` → tile về `spawn` thành, `hp===round(maxHp/2)`, exp giảm đúng 10% và không âm khi exp=0; auto-combat với player+1 quái yếu: lặp `tick(0.1)` 200 lần → quái chết, `player.exp>0`; hết quái → player tiến tới waypoint kế; `autoLoot` nhặt drop gần.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `js/combat.js` theo chữ ký trên.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: combat, five elements, auto-combat and auto-farm`

---

### Task 6: Skill bar, cooldown, skill tree

**Files:**
- Create: `js/skills.js`, `tests/skills.test.js`

**Interfaces:**
- Consumes: `Data.Skills`, `Entities.Player`, `Combat.calcDamage`, `Util`.
- Produces: `Game.Skills.canLearn(player, skillId): {ok:boolean, reason?:'noPoints'|'level'|'maxRank'|'unknown'}`; `Game.Skills.learn(player, skillId): boolean` (trừ 1 điểm, tăng rank; auto gán vào ô trống đầu tiên của `skillBar` nếu lần đầu học); `Game.Skills.assign(player, slot, skillId|null)`; `Game.Skills.use(player, slot, target): {ok, reason?:'cooldown'|'mp'|'empty'|'range', damage?}` (trừ MP, đặt cooldown, gọi `Combat.calcDamage` với `skill`, tăng sát thương +10%/rank); `Game.Skills.tick(dt)`; `Game.Skills.cooldownLeft(slot): number`; `Game.Skills.autoUse(player, target)` (skill khả dụng đầu tiên theo thứ tự ô).

- [ ] **Step 1: Test**: `skillPoints=0` → `canLearn` `{ok:false, reason:'noPoints'}` và `learn` false, không đổi trạng thái; skill tier 20 ở lv10 → `'level'`; học tới `maxRank` rồi học tiếp → `'maxRank'`; `use` lần 2 ngay sau lần 1 → `'cooldown'`, MP không bị trừ lần 2; `tick(cooldown)` xong dùng lại được; MP < `mpCost` → `'mp'`; ô trống → `'empty'`; spam `use` 100 lần liên tiếp MP không âm.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `js/skills.js`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: skills, cooldowns, skill tree logic`

---

### Task 7: Túi đồ, trang bị, chỉ số, tooltip, mount

**Files:**
- Create: `js/inventory.js`, `tests/inventory.test.js`

**Interfaces:**
- Consumes: `Data.Items`, `Entities.Player`, `Events`.
- Produces: `Game.Inventory.add(player, itemId, qty=1): boolean` (xếp chồng tới `stack`; túi đầy → trả false **không** mất đồ; nếu false phát `Events 'bagFull'`); `Game.Inventory.remove(player, index, qty=1): boolean`; `Game.Inventory.equip(player, index): {ok, reason?:'level'|'strength'|'internal'|'type'}` (hoán đổi với đồ đang mặc, ô `ring` tự chọn `ring1`/`ring2`); `Game.Inventory.unequip(player, slot): boolean` (túi đầy → false); `Game.Inventory.bonus(player): {dmgMin, dmgMax, def, hp, mp, accuracy, stun, element}` (cộng mọi trang bị, `element` lấy từ vũ khí); `Game.Inventory.tooltip(item): {title, lines:string[]}` (đủ dòng: Thuộc tính ngũ hành, Sát thương nhỏ/lớn nhất, Tỉ lệ công kích chính xác, Độ bền `cur/max`, Yêu cầu cấp/sức mạnh/nội lực, Thời gian choáng, mô tả); `Game.Inventory.useItem(player, index)` (thuốc hồi HP/MP, mở rương → `Game.Economy`/loot bảng); `Game.Mount.toggle(player): boolean` (cần `equipment.mount`), `Game.Mount.speedMultiplier(player): 1|1.6`.

- [ ] **Step 1: Test**: `add` 120 thuốc → 2 ô (99 + 21); đầy 36 ô khác loại → `add` trả false và túi không đổi; `equip` vũ khí `reqLevel` cao hơn level → `{ok:false, reason:'level'}` và đồ vẫn trong túi; `equip` hoán đổi: đồ cũ về túi; `bonus` sau khi mặc kiếm hệ `thuy` có `element==='thuy'`; `tooltip(item).lines` chứa chuỗi bắt đầu bằng `Độ bền` và `Yêu cầu cấp`; `unequip` khi túi đầy → false, vẫn đang mặc; `Mount.toggle` không có mount → false; có mount → `speedMultiplier===1.6`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `js/inventory.js` (Slot = `{id, qty, dur}`; durability giảm khi `Combat` trúng — `Inventory.wear(player)` gọi từ combat, hỏng khi 0 thì không tính bonus).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: inventory, equipment, tooltips, mount`

---

### Task 8: Kinh tế (3 tiền tệ, shop NPC, chợ)

**Files:**
- Create: `js/economy.js`, `tests/economy.test.js`

**Interfaces:**
- Consumes: `Inventory.add/remove`, `Data.Shops/Items`, `Util`, `Events`.
- Produces: `Game.Economy.balance(player, cur): number`; `Game.Economy.earn(player, cur, n): void`; `Game.Economy.spend(player, cur, n): boolean` (không đủ → false, số dư không đổi; `n<=0` → false); `Game.Economy.buy(player, shopId, itemId, qty=1): {ok, reason?:'funds'|'bagFull'|'unknown'}` (hoàn tiền nếu `Inventory.add` thất bại); `Game.Economy.sell(player, index, qty=1): {ok, gained}` (giá bán = 25% `price`, tiền `luong`); `Game.Economy.Market = {listings:[], list(player, index, price, cur): {ok, id?}, buy(player, id): {ok, reason?}, appraise(item): number, tickBots(dt)}` — bot thỉnh thoảng đăng/mua listing, phát `Events 'marketChanged'`; mua listing của chính mình bị từ chối.

- [ ] **Step 1: Test**: `spend` quá số dư → false và không đổi; `spend(-5)` false; `buy` khi `kimBinh` thiếu → `'funds'`; túi đầy → `'bagFull'` và ví **không bị trừ**; `sell` cộng đúng 25%; `Market.list` bỏ item vào listing (rời túi), `buy` bởi người khác chuyển item + tiền đúng; mua đồ của chính mình bị từ chối; `tickBots` lặp nhiều lần không ném lỗi và số listing ≤ 30.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `js/economy.js`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: economy, shop, market`

---

### Task 9: Lưu/đọc

**Files:**
- Create: `js/save.js`, `tests/save.test.js`

**Interfaces:**
- Consumes: `Entities.Player`.
- Produces: `Game.Save.serialize(player): string` (JSON, `v:1`, chỉ trạng thái người chơi); `Game.Save.load(storage?): Player|null` (JSON hỏng, thiếu `v`, `v!==1`, hoặc `storage` ném lỗi → `null`, không ném); `Game.Save.save(player, storage?): boolean` (lỗi `QuotaExceeded/SecurityError` → false); `Game.Save.clear(storage?)`; `Game.Save.startAutosave(getPlayer, everySec=10)`.

- [ ] **Step 1: Test** (storage giả): khứ hồi `serialize→load` giữ `level, exp, wallet, inventory, equipment, learnedSkills, milestonesClaimed`; chuỗi `'{bad json'` → `null`; `{"v":999}` → `null`; storage mà `getItem` ném `SecurityError` → `load` trả `null`; `setItem` ném → `save` trả `false`; `serialize` **không** chứa khóa `bots`, `monsters`, `listings`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `js/save.js` (mặc định `storage = globalThis.localStorage` bọc try/catch).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: save and load with safe fallbacks`

---

### Task 10: Chat đa kênh + bang hội/bot

**Files:**
- Create: `js/chat.js`, `js/guild.js`, `tests/chat.test.js`, `tests/guild.test.js`

**Interfaces:**
- Consumes: `Entities.Bot`, `Map`, `Util`, `Events`.
- Produces: `Game.Chat.CHANNELS` (6 kênh + nhãn); `Game.Chat.post(channel, sender, text, opts?:{color, system})`; `Game.Chat.system(text, color?)` (vào `tonghop`, màu đỏ mặc định cho thông báo); `Game.Chat.get(channel): Msg[]` (≤200, cũ nhất bị bỏ trước); `Game.Chat.tick(dt)` — bot rao bán/rủ party/hô bang theo mẫu câu (có kiểu "Thông báo: … đã kích hoạt Thẻ Thăng…", rao "LEN MAN BAC THAO NGUYEN" cho kênh bang), phát `Events 'chat'`; kênh `tonghop` nhận mọi tin công khai, `banghoi` chỉ tin cùng bang.
  `Game.Guild.RANKS = ['Chủ Bang','Phó Bang','Trưởng Lão','Đường Chủ','Bang Chúng']`; `Game.Guild.titleFor(entity): string` (`''` nếu không bang); `Game.Guild.spawnBots(n=22, mapId): Bot[]` (chia 3 bang + người tự do, 2 phe, cấp quanh level map; mỗi bang đúng 1 Chủ Bang); `Game.Guild.party(player): Bot[]` (≤5 thành viên cho khung party).

- [ ] **Step 1: Test**: đăng 250 tin vào `tonghop` → `get` còn 200 và tin đầu là tin #51; tin kênh `banghoi` không xuất hiện ở `tonghop`; `Chat.tick(60)` lặp không ném lỗi và sinh ≥ 1 tin; `spawnBots(22,'duongchau')` trả 22 bot, mỗi bang ≤ 1 Chủ Bang, mọi `tile` đi được; `titleFor` bot không bang → `''`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** hai file.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: chat channels, guild and bots`

---

### Task 11: Hội thoại, thưởng mốc, lộ trình cấp

**Files:**
- Create: `js/dialogue.js`, `tests/dialogue.test.js`

**Interfaces:**
- Consumes: `Data.Npcs`, `Data.LevelGuide`, `Economy`, `Inventory.add`, `Chat.system`.
- Produces: `Game.Dialogue.open(npcId): Node` (`Node = {npc, text, options:[{label, action?, next?}]}`); `Game.Dialogue.choose(npcId, nodeId, optionIndex, player): Node|null` (`null` = kết thúc; `action` ∈ `'openShop'|'openMarket'|'startSiege'|'claim:<level>'|'travel:<mapId>'`); `Game.Dialogue.claimMilestone(player, level): {ok, reason?:'level'|'claimed'|'bagFull', reward?}` (mốc 10,20,30,40,50,60,80,89; mỗi mốc 1 lần; ghi `milestonesClaimed`; túi đầy → không ghi nhận đã nhận); `Game.Dialogue.guideFor(level): {from,to,maps}`.

- [ ] **Step 1: Test**: nhận mốc 60 ở lv 59 → `'level'`; ở lv 60 → ok và `luong` tăng; nhận lại → `'claimed'`; túi đầy với mốc cho item → `'bagFull'` và vẫn nhận lại được sau khi dọn túi; `choose` option cuối → `null`; `guideFor(25)` trả dải `20–30`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `js/dialogue.js`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: dialogue and milestone rewards`

---

### Task 12: Boss thế giới

**Files:**
- Create: `js/bossfight.js`, `tests/boss.test.js`

**Interfaces:**
- Consumes: `Data.Boss`, `Entities.Monster`, `Combat.killMonster`, `Chat.system`, `Events`.
- Produces: `Game.Boss.spawn(mapId): void`; `Game.Boss.state = {active, name, level, hp, maxHp, contributions:{name:dmg}, respawnIn}`; `Game.Boss.hit(attackerName, dmg): void` (cộng `contributions`; hết HP → `Events 'bossKilled'`, thưởng theo đóng góp, `respawnIn=120s`); `Game.Boss.tick(dt, bots)` — bot trong tầm đánh boss định kỳ, boss có chiêu AoE định kỳ gây sát thương người chơi trong tầm; thông báo spawn/chết qua `Chat.system`.

- [ ] **Step 1: Test**: `hit` cộng dồn `contributions`; tổng hit ≥ `maxHp` → `active===false`, phát `bossKilled` đúng 1 lần dù `hit` thêm sau đó; `tick(130)` sau khi chết → boss hồi sinh `hp===maxHp`; `spawn` ở map không có boss → `active===false`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `js/bossfight.js`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: world boss`

---

### Task 13: PvP công thành

**Files:**
- Create: `js/pvp.js`, `tests/pvp.test.js`

**Interfaces:**
- Consumes: `Entities.Bot`, `Combat.calcDamage`, `Chat.system`, `Events`.
- Produces: `Game.PvP.state = {active, timeLeft, score:{Tong, Kim}, banners:[{faction,x,y}], playerFaction}`; `Game.PvP.start(player): void` (chia bot 2 phe, đặt banner, 180 s); `Game.PvP.tick(dt, bots, player): void` (bot khác phe giao tranh, hạ gục → +1 điểm phe; người chơi hạ bot khác phe → +1 điểm và +PK exp); `Game.PvP.stop(): {winner:'Tong'|'Kim'|'draw', reward}` (hết giờ tự gọi; phát `Events 'siegeEnded'`).

- [ ] **Step 1: Test**: `start` → hai phe đều có bot, `active===true`; `tick(200)` lặp → `active===false`, `stop` trả `winner` đúng phe điểm cao hơn, hòa → `'draw'`; `start` lần 2 khi đang chạy bị bỏ qua.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `js/pvp.js`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: siege PvP`

---

### Task 14: Render thực thể + HUD + skill bar + khung phụ

**Files:**
- Create: `js/render.js`, `js/hud.js`, `tests/render.test.js`; Modify: `css/ui.css`, `index.html` (thêm thẻ script)

**Interfaces:**
- Consumes: mọi module logic.
- Produces: `Game.Render.drawEntity(ctx, entity, cam, opts)` (sprite placeholder: thân + áo màu theo môn phái/bang, ngựa khi `mounted`, quầng sáng dưới chân khi buff/ cưỡi, cờ phe); `Game.Render.nameplate(entity): {text, sub, color, hpRatio}` (thuần, test được: xanh lá = đồng minh/trung lập, đỏ = phe địch trong siege, tím = người chơi; dòng phụ = chức danh bang + `Lv`); `Game.Render.floatText(x, y, text, color)` + `Game.Render.drawFx(ctx, dt)` (số sát thương nổi, vòng sáng, tia/điểm sáng skill, đốm cánh hoa rơi); `Game.HUD.init()` dựng DOM: thanh HP/MP/thể lực/EXP (số `cur/max` trên thanh, màu theo ảnh gốc: HP xanh lá, nội lực đỏ, thể lực xanh dương), dải buff icon, minimap (+ tọa độ `x/y`, tên map), skill bar 9 ô (cooldown overlay, số phím), hotbar vật phẩm, khung party (tối đa 5, mini HP), quest tracker "Nhiệm vụ theo dấu", thanh máu boss lớn (tên, cấp, `cur/max`), khung chat 6 tab (màu theo loại tin), cột icon chức năng dọc bên phải, đèn lồng đỏ cố định trên HUD, thanh tiến trình "Đang chuyển bản đồ…"; `Game.HUD.update(player, dt)`.

- [ ] **Step 1: Test** `tests/render.test.js` (phần thuần): `nameplate` của bot cùng phe trả `color` xanh lá; bot phe địch khi `PvP.active` trả đỏ; bot có `rank:'Chủ Bang'` → `sub` chứa `Chủ Bang`; `hpRatio` trong [0,1] kể cả khi `hp>maxHp` hoặc `hp<0`.
- [ ] **Step 2: Run** `node tests/run.js` → FAIL.
- [ ] **Step 3: Implement** `render.js`, `hud.js`, CSS (khung viền đồng-vàng cách điệu, panel nền tối bán trong suốt, font nhỏ mật độ cao như ảnh gốc; layout dùng `position:fixed`, `max-width/height` theo viewport để panel không tràn).
- [ ] **Step 4: Run** `node tests/run.js` → PASS; mở `index.html` bằng Playwright, chụp ảnh `deviceScaleFactor:1`, xác nhận HUD hiển thị đủ các khung ở 1280×720 **và** 800×600 (không panel nào vượt viewport — kiểm bằng `getBoundingClientRect` trong smoke test).
- [ ] **Step 5: Commit** `feat: rendering and HUD`

---

### Task 15: Panel (túi, trang bị, skill tree, tooltip)

**Files:**
- Create: `js/panels.js`; Modify: `css/ui.css`, `index.html`

**Interfaces:**
- Consumes: `Inventory`, `Skills`, `Data`, `Economy`.
- Produces: `Game.Panels.toggle(name)` với `name ∈ 'inventory'|'character'|'skills'|'shop'|'market'|'dialogue'|'guide'|'assist'`; `Game.Panels.closeAll()`; panel kéo thả được theo thanh tiêu đề, có nút ✕, ESC đóng panel trên cùng; **Túi**: lưới 6×6, click dùng/mặc, chuột phải bán/vứt khi mở shop, tooltip khi hover (`Inventory.tooltip`), hiển thị 3 tiền tệ `Ng.lượng/Xu/Kim Bính`; **Nhân vật** (`character`): tab Thuộc Tính/Trang Bị, paper-doll 8 ô quanh hình người, tên + điểm PK, tooltip ngũ hành; **Kỹ năng**: lưới cột theo vũ khí × hàng theo tier (`Sơ Cấp, Cao, Nhập môn, Lv10…Lv60`), dấu `+` ở skill học được, đếm "Điểm kỹ năng còn: N", kéo skill vào skill bar.

- [ ] **Step 1: Implement** theo chữ ký; nút học `+` chỉ bật khi `Skills.canLearn(...).ok`.
- [ ] **Step 2: Verify** Playwright: mở từng panel bằng `Game.Panels.toggle`, xác nhận phần tử tồn tại, bấm `+` ở skill đủ điều kiện làm `skillPoints` giảm 1, bấm lại khi 0 điểm không đổi; ESC đóng panel; mở nhiều panel không panel nào vượt viewport.
- [ ] **Step 3: Commit** `feat: inventory, character and skill panels`

---

### Task 16: Panel (Trợ Thủ, shop, chợ, dialogue, lộ trình)

**Files:**
- Modify: `js/panels.js`, `css/ui.css`

**Interfaces:**
- Consumes: `Combat.state`, `Economy`, `Dialogue`, `Data.LevelGuide`.
- Produces (trong `Game.Panels`): **Trợ Thủ Kiếm Hiệp** — 4 tab `Cơ bản / Kỹ Năng / Treo máy / Khác`; mục *Tự đánh* (tự động chiến đấu `H`, ngẫu nhiên chọn mục tiêu, về thành tự động chiến đấu), *Tự nhặt* (nhặt tự động `Alt+Space`, không nhặt vật phẩm người khác, về thành tự rã/lọc), *Kỹ năng hỗ trợ* (tự dùng phụ trợ), và bảng **auto-farm theo tọa độ**: 5 hàng `X/Y` kèm nút "lấy vị trí hiện tại" và "xóa", ô *Khoảng cách*, *Đối mục tiêu (giây)*, tên map — mọi ô ghi thẳng vào `Combat.state`; **Cửa hàng** — tab `Tiện ích / Quý Hiếm / Thú Cưỡi / Quà Tặng / Đề Cử`, lưới thẻ 3 cột (icon, tên, giá gốc/giá bán, nút "Mua"), phân trang `Trước 1/2 Trang kế`, hiển thị số `Kim Đỉnh`/`Kim Bính`; **Chợ giao dịch** — danh sách listing + nút `Rao Bán / Đánh Giá / Giao Dịch`; **Hội thoại NPC** — khung chữ + danh sách lựa chọn (mục đang chọn tô nổi), render từ `Dialogue.Node`; **Bản đồ đề xuất** — bảng theo mốc 10 cấp, tô nổi dải cấp hiện tại.

- [ ] **Step 1: Implement** theo chữ ký.
- [ ] **Step 2: Verify** Playwright: tick checkbox "tự động chiến đấu" ⇒ `Game.Combat.state.auto===true`; nhập waypoint `(10,12)` ⇒ `waypoints[0]` đúng; mua một món đủ tiền ⇒ ví giảm đúng giá và túi có món; mua khi thiếu tiền ⇒ toast báo thiếu và ví không đổi; mở hội thoại lễ quan, nhận mốc ở cấp chưa đủ ⇒ toast từ chối.
- [ ] **Step 3: Commit** `feat: assist, shop, market, dialogue and guide panels`

---

### Task 17: Vòng lặp chính, input, tích hợp, debug

**Files:**
- Create: `js/main.js`, `tests/e2e/smoke.js`; Modify: `index.html`

**Interfaces:**
- Consumes: tất cả module.
- Produces: `Game.Main.start()` (tự chạy khi `DOMContentLoaded`); `Game.Main.state = {player, monsters, bots, drops, mapId}`; vòng `requestAnimationFrame` (`dt` giới hạn ≤ 0.1 s); `resize` → canvas theo `devicePixelRatio`, `Camera.resize`; click trái → `Map.toTile` → `Map.findPath` → `player.setPath` (click NPC → mở hội thoại; click quái → đặt target), chuột phải/ phím `Esc` hủy; phím `1`–`9`, `H`, `Alt+Space`, `I`(túi), `C`(nhân vật), `K`(kỹ năng), `M`(bản đồ đề xuất), `A`(Trợ Thủ), `Z`(cưỡi ngựa); chuyển map qua portal kèm thanh tiến trình; tải `Save.load()` hoặc tạo người chơi mới (có kiếm gỗ, 5 thuốc, 22 bot); autosave 10 s + `beforeunload`; **Debug** (nút "DEV" nhỏ ở góc + `Game.Debug`): `setLevel(n)`, `addMoney(cur,n)`, `spawnBoss()`, `startSiege()`, `giveItem(id,qty)`, `teleport(mapId)`, `reset()` — để người xem thấy đủ hệ thống nhanh.

- [ ] **Step 1: Implement** `main.js` nối module; thứ tự update mỗi frame: input → Combat.tick → entities → Boss/PvP.tick → Chat/Economy.tick → Skills.tick → HUD.update → render.
- [ ] **Step 2: Smoke test** `tests/e2e/smoke.js` (Playwright, `file://…/index.html`): không có `console.error`/`pageerror`; canvas không toàn một màu (lấy mẫu pixel); click xa trên bản đồ ⇒ `player.tile` thay đổi sau 2 s; click vào ô tường không crash; bật auto (`H`) ở `huongthuy` ⇒ trong 30 s `player.exp>0`; `Debug.setLevel(60)` ⇒ mở lễ quan nhận mốc 60 thành công; `Debug.startSiege()` ⇒ HUD hiện banner/điểm hai phe; `Debug.spawnBoss()` ⇒ `#bossbar` hiển thị `cur/max`; xóa localStorage + nạp dữ liệu hỏng (`localStorage.setItem(key,'{x')`) rồi reload ⇒ vẫn khởi động; đổi viewport 800×600 ⇒ không panel vượt viewport; FPS trung bình ≥ 30 (đo bằng số frame trong 3 s) với 22 bot.
- [ ] **Step 3: Run** `node tests/run.js && node tests/e2e/smoke.js` → PASS; chụp ảnh các cảnh chính (thành, đồng cỏ + auto-farm, boss, công thành, Trợ Thủ, skill tree, shop) vào `docs/screenshots/` để so với ảnh tham chiếu.
- [ ] **Step 4: Commit** `feat: main loop, input and integration`

---

### Task 18: Phát hành

**Files:**
- Create: `README.md`

- [ ] **Step 1:** `README.md` (tiếng Việt): mô tả, cách chạy (`mở index.html` hoặc `python3 -m http.server`), phím tắt, danh sách 14 hệ thống, cấu trúc thư mục, cách bật debug, lưu ý "đồ họa placeholder, không dùng asset gốc".
- [ ] **Step 2:** Đọc `guide` chủ đề `pages` của claude-artifacts (bắt buộc trước lần publish đầu), sau đó `publish_files` toàn bộ `index.html`, `css/`, `js/` (đường dẫn tuyệt đối, `as` giữ nguyên cấu trúc, `title` "Võ Lâm Demo — Isometric Kiếm Hiệp"); mở bản publish xác nhận chạy được trong sandbox (nếu `localStorage` bị chặn, game vẫn chạy nhờ Task 9).
- [ ] **Step 3:** Thử `add_repo` cho `trungtiktok1111/Game-2D-isometric` (access `push`); nếu đã có quyền: `git remote add origin … && git push -u origin master`. Nếu chưa: gửi người dùng đúng các lệnh `git remote add origin https://github.com/trungtiktok1111/Game-2D-isometric.git && git branch -M main && git push -u origin main` và hướng dẫn tạo repo trống + kết nối GitHub (đã nêu trong design doc).
- [ ] **Step 4: Commit** `docs: README`

---

## Self-Review

**Spec coverage** (14 mục design doc → task): 1 map/camera/minimap → T3, T14; 2 HUD → T14; 3 chat → T10, T14; 4 skill bar/tree → T6, T14, T15; 5 auto-combat/farm → T5, T16; 6 AI quái → T4; 7 trang bị/tooltip/ngũ hành → T5, T7, T15; 8 lộ trình cấp → T2, T11, T16; 9 dialogue/mốc → T11, T16; 10 boss → T12, T14; 11 chợ/đa tiền tệ → T8, T16; 12 bang hội/chức danh → T10, T14; 13 PvP công thành → T13; 14 cưỡi ngựa → T7, T14, T17; localStorage → T9; bot đông người → T4, T10; điều khiển/hotkey → T17; GitHub/artifact → T18.

**Ghi chú quyết định của builder** (ngoài design doc, theo mục "để builder quyết"): thêm `render.js` và `panels.js` (tách DOM/vẽ khỏi logic); mount nằm trong `inventory.js`; có Debug panel để xem nhanh mọi hệ thống; số liệu khởi đầu ví lấy nhại theo ảnh tham chiếu.

**Type consistency:** `Combat.state` (T5) được `Panels` (T16) ghi trực tiếp; `Inventory.add` trả boolean dùng nhất quán ở T7/T8/T11; `Skills.autoUse` (T6) được `Combat.tick` (T5) gọi qua kiểm tra tồn tại.
