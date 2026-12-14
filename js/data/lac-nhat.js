(function () {
  // Lạc Nhật Thôn 272×272 — thôn ốc đảo giữa sa mạc, phía tây nam Đế Đô. Hồ nước tròn ở giữa, hàng dừa quanh hồ, đường vòng trong ven hồ,
  // nhà vòng quanh hồ: mặt tây quay vào đường vòng trong, mặt đông quay ra đường vòng ngoài, mặt bắc và nam xếp dọc ngõ nối hai vòng (camera chỉ thấy cửa hướng +x/+y).
  // Chợ đón đoàn buôn ở cổng đông trên đường về Đế Đô. Ngoài thôn là cồn cát, bãi cỏ khô, giếng nước nhỏ có dừa, xa hơn là thạch mạc.
  // Chỉ dùng chòi mái lá (m17), nhà và sạp đất nung mái tranh (m20); cây là dừa, cỏ khô, đá sa mạc: không cây, nhà vùng khác.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data, Maps = D.Maps;
  if (!K || !Maps.lang_oc_dao) return;
  const M = PL.MAT, ok = K.ok, N = 272, CX = 120, CY = 136, ID = 'lang_oc_dao', old = Maps[ID];
  const p = new PL.Place({ id: ID, name: old.name, w: N, h: N, kind: 'thon', theme: 'sand', seed: 7405, base: M.grass }), rs = PL.rngf(7405 + 7919);
  const SAFE = { x0: CX - 44, y0: CY - 44, x1: CX + 76, y1: CY + 44 }, MK = { x0: CX + 44, y0: CY - 18, x1: CX + 76, y1: CY + 18 }, RD = [CY - 2, CY + 2], RX = [CX - 2, CX + 2];   // hồ lệch tây để chợ đông vẫn chừa vành bãi săn đủ rộng
  const cheb = (x, y) => Math.max(Math.abs(x - CX), Math.abs(y - CY));
  const ZN = { A: 'Bãi cỏ khô', B: 'Đồi cát nam', C: 'Cồn cát tây', D: 'Đường lạc đà', E: 'Thạch mạc bắc', F: 'Thạch mạc nam', G: 'Biển cát tây', H: 'Gò gió đông' };
  const zoneOf = (x, y) => {
    if (x >= SAFE.x0 && x <= SAFE.x1 && y >= SAFE.y0 && y <= SAFE.y1) return 'c';
    const dx = Math.max(SAFE.x0 - x, x - SAFE.x1, 0), dy = Math.max(SAFE.y0 - y, y - SAFE.y1, 0), d = Math.max(dx, dy);
    if (dy >= dx) return y < SAFE.y0 ? (d > 40 ? 'E' : 'A') : (d > 40 ? 'F' : 'B'); return x < SAFE.x0 ? (d > 40 ? 'G' : 'C') : (d > 24 ? 'H' : 'D');
  };
  const P = K.plan(N, zoneOf), { fill, road, at } = P;
  for (let y = CY - 16; y <= CY + 16; y++) for (let x = CX - 16; x <= CX + 16; x++) if ((x - CX) ** 2 + (y - CY) ** 2 <= 225) P.C[y][x] = 'w';   // hồ ốc đảo
  // giếng nước nhỏ ngoài sa mạc (ao 5–8 ô) cho đoàn buôn dừng chân
  const pools = []; for (let t = 0; t < 500 && pools.length < 7; t++) { const w = 5 + Math.floor(rs() * 4), h = 5 + Math.floor(rs() * 3), x0 = 14 + Math.floor(rs() * (N - 28 - w)), y0 = 14 + Math.floor(rs() * (N - 28 - h)), z = at(x0, y0);
    if (!'EFGH'.includes(z)) continue; let clear = true; for (let y = y0 - 6; y <= y0 + h + 5 && clear; y++) for (let x = x0 - 6; x <= x0 + w + 5; x++) if (at(x, y) !== z) { clear = false; break; }
    if (clear) { fill(x0, y0, x0 + w - 1, y0 + h - 1, 'w'); pools.push([x0, y0, w, h]); } }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = cheb(x, y); if ((d >= 20 && d <= 22) || (d >= 40 && d <= 42) || (d >= 84 && d <= 86)) if (P.C[y][x] !== 'w') P.C[y][x] = 'r'; }   // vòng trong, vòng ngoài, vòng bãi săn
  road(0, RD[0], CX - 20, RD[1]); road(CX + 20, RD[0], N - 1, RD[1]); road(RX[0], CY - 86, RX[1], CY - 20); road(RX[0], CY + 20, RX[1], CY + 86);   // đường cái tây–đông, lối bắc/nam ra bãi săn
  P.stone(MK.x0, MK.y0, MK.x1, MK.y1); road(MK.x0, RD[0], N - 1, RD[1]);
  K.paint(p, P);
  // --- nhà vòng quanh hồ: dải 17 ô giữa hai đường vòng, chia đôi bởi đường cái và lối bắc/nam
  const HUT = ok(['m17_choi_mai_la']), SIDE = [
    { box: [CX - 39, CY - 22, CX - 23, RD[0] - 1], f: 'R', rows: [ok(['m17_choi_mai_la']), ok(['m17_choi_mai_la', 'm20_kho_dat_soi'])] },     // tây, cửa nhìn vào hồ
    { box: [CX - 39, RD[1] + 1, CX - 23, CY + 22], f: 'R', rows: [ok(['m17_choi_mai_la']), ok(['m20_kho_dat_soi', 'm17_choi_mai_la'])] },
    { box: [CX - 22, CY - 39, RX[0] - 1, CY - 23], f: 'R', lanes: true, rows: [ok(['m17_choi_mai_la', 'm20_kho_dat_soi'])] },                       // bắc: ngõ dọc nối hai vòng
    { box: [RX[1] + 1, CY - 39, CX + 22, CY - 23], f: 'R', lanes: true, rows: [ok(['m17_choi_mai_la'])] },
    { box: [CX + 23, CY - 22, CX + 39, RD[0] - 1], f: 'R', rows: [ok(['m17_choi_mai_la']), ok(['m17_choi_mai_la', 'm20_nha_tho_gom'])] },       // đông, cửa nhìn ra vòng ngoài
    { box: [CX + 23, RD[1] + 1, CX + 39, CY + 22], f: 'R', rows: [ok(['m17_choi_mai_la']), ok(['m20_nha_tho_gom', 'm17_choi_mai_la'])] },
    { box: [CX - 22, CY + 23, RX[0] - 1, CY + 39], f: 'R', lanes: true, rows: [ok(['m17_choi_mai_la', 'm20_nha_tho_gom'])] },                       // nam: ngõ dọc nối hai vòng
    { box: [RX[1] + 1, CY + 23, CX + 22, CY + 39], f: 'L', rows: [ok(['m20_nha_phoi_gom'])] },                                                 // xưởng phơi gốm
    { box: [CX + 23, CY - 39, CX + 39, CY - 23], f: 'R', rows: [ok(['m20_lo_gom', 'm20_kho_dat_soi']), HUT] },                                   // góc đông bắc: lò rèn
    { box: [CX + 23, CY + 23, CX + 39, CY + 39], f: 'L', rows: [ok(['m20_quan_com'])] },                                                        // góc đông nam: quán trọ
    { box: [CX - 39, CY + 23, CX - 23, CY + 39], f: 'L', rows: [ok(['m20_nha_phoi_gom'])] },                                              // góc tây nam
  ];
  for (const s of SIDE) K.block(p, s.box, s.f, { rows: s.rows, edge: !s.lanes });
  // góc tây bắc: giếng đá và vườn dừa
  for (let y = CY - 39; y <= CY - 23; y++) for (let x = CX - 39; x <= CX - 23; x++) p.occ[y][x] = 0;
  K.spot(p, 'kt1_gieng_da', CX - 31, CY - 31);
  // --- hàng dừa và khóm hoa quanh hồ (giữa bờ hồ và đường vòng trong)
  const PALM = ok(['m17_cum_co'])[0], FLOW = ok(['m17_cum_hoa_duong'])[0];
  for (let y = CY - 19; y <= CY + 19; y++) for (let x = CX - 19; x <= CX + 19; x++) { const r2 = (x - CX) ** 2 + (y - CY) ** 2; if (r2 > 272 && p.occ[y][x] === 0 && (x + 2 * y) % 3 === 0 && !P.near(x, y, 1, c => c === 'r')) p.put(rs() < 0.75 ? PALM : FLOW, x, y, rs() < 0.5); }
  // --- chợ đoàn buôn: ba cột sạp quay quầy về đông, hàng hóa chất cạnh
  const SK = ok(['m20_sap_do_an', 'm20_sap_bat_dia', 'm20_sap_tra_kho']);
  for (const [e, a] of [[MK.x0 + 6, 0], [MK.x0 + 17, 1], [MK.x0 + 28, 2]]) { const ks = SK.slice(a).concat(SK.slice(0, a)); K.stalls(p, ks, e, MK.y0 + 2, RD[0] - 2); K.stalls(p, ks.slice().reverse(), e, RD[1] + 2, MK.y1 - 2); }
  for (const [x, y] of [[MK.x0 + 9, MK.y0 + 2], [MK.x0 + 20, MK.y1 - 3], [MK.x0 + 31, MK.y0 + 4]]) K.spot(p, rs() < 0.5 ? 'm17_hang_hoa' : 'kt1_thung_va_bao_hang', x, y);
  p.npc('chuong_quay', MK.x0 + 9, RD[1] + 4); p.npc('thuong_nhan', MK.x0 + 9, RD[0] - 4); p.npc('tho_ren', CX + 41, CY - 30); p.npc('ruong_chua_do', CX - 6, CY - 21);
  // --- vùng săn
  const DRY = ok(['dq_cum_lau_say']), ROCK = ok(['m17_cum_da_ngam']);
  const ZONE = {
    A: { lv: [1, 2], trees: DRY, dens: 0.012 }, B: { lv: [2, 3], trees: DRY.concat(ok(['m17_cum_co'])), dens: 0.008 }, C: { lv: [3, 4], trees: DRY, dens: 0.006 }, D: { lv: [3, 4], trees: DRY.concat(ok(['m17_cum_co'])), dens: 0.01 },
    E: { lv: [7, 8], trees: ROCK.concat(DRY), dens: 0.02 }, F: { lv: [8, 9], trees: ROCK.concat(DRY), dens: 0.025 }, G: { lv: [6, 7], trees: DRY, dens: 0.006 }, H: { lv: [5, 6], trees: ROCK.concat(DRY), dens: 0.012 },
  };
  const groups = K.lattice(p, P, ZONE, [], { step: 18, clear: () => 4 });
  for (const [x0, y0, w, h] of pools) for (let x = x0 - 2; x <= x0 + w + 1; x++) for (const y of [y0 - 2, y0 + h + 1]) if (rs() < 0.35 && p.occ[y][x] === 0) p.put(PALM, x, y, rs() < 0.5);   // dừa quanh giếng sa mạc
  K.plant(p, P, ZONE, { buf: ROCK.concat(DRY, DRY), bufDens: 0.3 });
  K.edge(p);
  const back = to => old.portals.find(q => q.to === to) || {};
  p.portal(3, CY, 'sa_mac', back('sa_mac').toX ?? 8, back('sa_mac').toY ?? 6);
  p.portal(N - 4, CY, 'duongchau', back('duongchau').toX ?? 6, back('duongchau').toY ?? 39);
  p.spawn = { x: CX - 8, y: CY - 21 };
  const m = p.finish({ safe: false, town: true, safeZone: SAFE, monsterSpawns: K.spawns(groups, ZONE, SAFE, rs), spawn: p.spawn, wildRing: 84, plan: 'lac-nhat-20261214', layout: 'oc-dao',
    zones: K.zones(P, ZONE, ZN), plaza: MK, market: MK, oasis: { x: CX, y: CY } });
  K.retarget(m, { sa_mac: [8, CY], duongchau: [N - 9, CY] });
})();
