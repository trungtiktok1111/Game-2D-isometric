(function () {
  // Lạc Nhật Thôn 272×272 — thôn ốc đảo giữa sa mạc, phía tây nam Đế Đô. Hồ nước tròn ở giữa, hàng dừa quanh hồ, đường vòng trong ven hồ,
  // nhà vòng quanh hồ: mặt tây quay vào đường vòng trong, mặt đông quay ra đường vòng ngoài, mặt bắc và nam xếp dọc ngõ nối hai vòng (camera chỉ thấy cửa hướng +x/+y).
  // Chợ đón đoàn buôn ở cổng đông trên đường về Đế Đô. Ngoài thôn là cồn cát, bãi cỏ khô, giếng nước nhỏ có dừa, xa hơn là thạch mạc.
  // Chỉ dùng chòi mái lá (m17), nhà và sạp đất nung mái tranh (m20); cây là dừa, cỏ khô, đá sa mạc: không cây, nhà vùng khác.
  const G = globalThis.Game, PL = G.Places, K = PL && PL.Kit, D = G.Data, Maps = D.Maps;
  if (!K || !Maps.lang_oc_dao) return;
  const M = PL.MAT, ok = K.ok, N = 300, CX = 150, CY = 150, ID = 'lang_oc_dao', old = Maps[ID];
  const p = new PL.Place({ id: ID, name: old.name, w: N, h: N, kind: 'thon', theme: 'sand', seed: 7405, base: M.grass }), rs = PL.rngf(7405 + 7919);
  const SAFE = { x0: CX - 44, y0: CY - 44, x1: CX + 76, y1: CY + 44 }, MK = { x0: CX + 44, y0: CY - 18, x1: CX + 76, y1: CY + 18 }, RD = [CY - 2, CY + 2], RX = [CX - 2, CX + 2];
  const cheb = (x, y) => Math.max(Math.abs(x - CX), Math.abs(y - CY));
  // tám hẻm đá tỏa ra từ ốc đảo như hình sao, mỗi hẻm uốn một khúc rồi mở ra một lòng chảo cát; giữa các hẻm là vực (không có đất)
  const ARMS = [
    { n: 'Biển cát tây', from: [CX - 46, CY], via: [72, 136], to: [40, CY], r: 30, exit: [10, CY] },
    { n: 'Thạch mạc tây bắc', from: [CX - 40, CY - 40], via: [82, 84], to: [56, 54], r: 31 },
    { n: 'Gò gió bắc', from: [CX + 4, CY - 46], via: [138, 66], to: [162, 34], r: 27 },
    { n: 'Hẻm đá đông bắc', from: [CX + 60, CY - 46], via: [232, 78], to: [252, 48], r: 29 },
    { n: 'Đường lạc đà đông', from: [CX + 78, CY], via: [250, 166], to: [270, CY], r: 24, exit: [290, CY] },
    { n: 'Đồi cát đông nam', from: [CX + 60, CY + 46], via: [236, 226], to: [254, 256], r: 28 },
    { n: 'Lòng chảo nam', from: [CX + 4, CY + 46], via: [164, 238], to: [148, 268], r: 28 },
    { n: 'Hẻm khô tây nam', from: [CX - 40, CY + 40], via: [80, 224], to: [52, 252], r: 30 },
  ];
  const zoneOf = (x, y) => (x >= SAFE.x0 && x <= SAFE.x1 && y >= SAFE.y0 && y <= SAFE.y1 ? 'c' : 'A');
  const P = K.plan(N, zoneOf, 0), { fill, road, at } = P;
  const parts = [{ c: [CX - 30, CY, CX + 62, CY, 66] }];
  for (const a of ARMS) { parts.push({ c: [...a.from, ...a.via, 15] }, { c: [...a.via, ...a.to, 14] }, { e: [...a.to, a.r, a.r * 0.85] }); if (a.exit) parts.push({ c: [...a.to, ...a.exit, 9] }); }
  K.shape(P, parts, { seed: 7405, amp: 7, q: 4 });
  for (let y = CY - 16; y <= CY + 16; y++) for (let x = CX - 16; x <= CX + 16; x++) if ((x - CX) ** 2 + (y - CY) ** 2 <= 225) P.C[y][x] = 'w';   // hồ ốc đảo
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = cheb(x, y); if ((d >= 20 && d <= 22) || (d >= 40 && d <= 42)) if (P.C[y][x] !== 'w') P.C[y][x] = 'r'; }   // vòng trong ven hồ, vòng ngoài
  road(CX - 42, RD[0], CX - 20, RD[1]); road(CX + 20, RD[0], CX + 42, RD[1]); road(RX[0], CY - 42, RX[1], CY - 20); road(RX[0], CY + 20, RX[1], CY + 42);   // đường cái và lối bắc/nam nối hai vòng
  P.stone(MK.x0, MK.y0, MK.x1, MK.y1); road(CX + 42, RD[0], MK.x0, RD[1]);
  // đường mòn cát theo lòng mỗi hẻm tới giữa lòng chảo (và ra cổng ở hẻm tây, hẻm đông)
  for (const [i, a] of ARMS.entries()) K.path(P, [a.from, a.via, a.to].concat(a.exit ? [a.exit] : []), 3, { wob: 5, seed: 40 + i });
  // giếng nước giữa mỗi lòng chảo, lệch khỏi đường mòn
  const pools = ARMS.map((a, i) => { const x0 = a.to[0] + (i % 2 ? 8 : -14), y0 = a.to[1] + (i % 3 ? -12 : 7), w = 6 + (i % 3), h = 5 + (i % 2); fill(x0, y0, x0 + w - 1, y0 + h - 1, 'w'); return [x0, y0, w, h]; });
  K.wild(P, { chars: 'A', th: 0.66, sc: 9, seed: 7405, clear: 3 });   // gò đá, bụi khô rải trong lòng chảo
  K.rim(P, 3, 'R');                                                 // vách đá men mép vực
  K.paint(p, P); K.paintWild(p, P);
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
  // --- cổng, lối đi, bãi quái
  const back = to => old.portals.find(q => q.to === to) || {};
  p.portal(10, CY, 'sa_mac', back('sa_mac').toX ?? 8, back('sa_mac').toY ?? 6);
  p.portal(290, CY, 'duongchau', back('duongchau').toX ?? 6, back('duongchau').toY ?? 39);
  p.spawn = { x: CX - 8, y: CY - 21 };
  const reach = K.prune(p, P, p.spawn, SAFE), DRY = ok(['dq_cum_lau_say']), ROCK = ok(['m17_cum_da_ngam']);
  const spawns = K.packs(p, P, { safe: SAFE, reach, chars: 'Aqr', sp: 11, clear: 3, gap: 12, rs, count: [5, 8] });
  const region = (x, y) => { const a = Math.atan2(y - CY, x - CX), i = Math.round(((a + Math.PI) / (2 * Math.PI)) * 8) % 8; return ['Biển cát tây', 'Thạch mạc tây bắc', 'Gò gió bắc', 'Hẻm đá đông bắc', 'Đường lạc đà đông', 'Đồi cát đông nam', 'Lòng chảo nam', 'Hẻm khô tây nam'][i]; };
  for (const [x0, y0, w, h] of pools) for (let x = x0 - 2; x <= x0 + w + 1; x++) for (const y of [y0 - 2, y0 + h + 1]) if (rs() < 0.45 && p.occ[y][x] === 0) p.put(PALM, x, y, rs() < 0.5);   // dừa quanh giếng
  K.dress(p, P, c => (c === 'R' ? ROCK.concat(ROCK, DRY) : DRY.concat(ROCK)), { edge: 0.75, core: 0.4 });
  K.scatter(p, P, 'A', 0.012, () => DRY);
  const m = p.finish({ safe: false, town: true, organic: true, safeZone: SAFE, monsterSpawns: spawns, spawn: p.spawn, plan: 'lac-nhat-20261215', layout: 'sao-hem-da',
    zones: K.named(spawns, region), plaza: MK, market: MK, oasis: { x: CX, y: CY } });
  K.retarget(m, { sa_mac: [15, CY], duongchau: [285, CY] });
})();
