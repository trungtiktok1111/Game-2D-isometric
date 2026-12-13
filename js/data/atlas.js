(function () {
  // Tọa độ trên địa đồ gốc 1536×1388. ID game không đổi để bản lưu và nhiệm vụ vẫn dùng được.
  // Chỉ một cạnh có hai cổng thật mới được tô là đường đã mở.
  const G = globalThis.Game, Maps = G.Data.Maps;
  const nodes = [
    { id: 'duongchau', x: 771, y: 702, kind: 'capital' },
    { id: 'lang_hoa_binh', x: 649, y: 583, road: 'D01' },
    { id: 'lang_oc_dao', x: 627, y: 799, road: 'D02' },
    { id: 'cuu_long', name: 'Cửu Long Trấn', x: 750, y: 889, road: 'D03' },
    { id: 'lang_truc_lam', x: 919, y: 527, road: 'D04' },
    { id: 'lang_tuyet_linh', x: 770, y: 524, road: 'D05' },
    { id: 'lang_ngu_ben', x: 978, y: 799, road: 'D06' },
    { id: 'phuong_tuong', x: 521, y: 582, road: 'D07' },
    { id: 'bien_kinh', x: 779, y: 433, road: 'D08' },
    { id: 'thanh_long', name: 'Thanh Long Thành', x: 1013, y: 640, road: 'D09' },
    { id: 'lam_an', x: 875, y: 960, road: 'D10' },
    { id: 'thanh_do', x: 492, y: 943, road: 'D11' },
    { id: 'son_mon_vo_dang', x: 648, y: 405, kind: 'sect', anchor: 'bien_kinh' },
    { id: 'son_mon_con_lon', x: 468, y: 513, kind: 'sect', anchor: 'phuong_tuong' },
    { id: 'son_mon_co_mo', x: 260, y: 960, kind: 'sect', anchor: 'phuong_tuong' },
    { id: 'son_mon_minh_giao', x: 446, y: 796, kind: 'sect', anchor: 'thanh_do' },
    { id: 'son_mon_hoa_son', x: 387, y: 944, kind: 'sect', anchor: 'thanh_do' },
    { id: 'son_mon_ngu_doc', x: 546, y: 1019, kind: 'sect', anchor: 'thanh_do' },
    { id: 'son_mon_nga_mi', x: 1056, y: 509, kind: 'sect', anchor: 'lang_truc_lam' },
    { id: 'son_mon_duong_mon', x: 1070, y: 798, kind: 'sect', anchor: 'lang_ngu_ben' },
    { id: 'son_mon_thieu_lam', x: 1021, y: 940, kind: 'sect', anchor: 'lam_an' },
    { id: 'son_mon_cai_bang', x: 1027, y: 1032, kind: 'sect', anchor: 'lam_an' },
  ];
  const node = Object.fromEntries(nodes.map(n => [n.id, n]));
  const edges = [
    ...nodes.filter(n => n.road).map(n => ({ a: 'duongchau', b: n.id, type: 'capital', road: n.road })),
    ...nodes.filter(n => n.kind === 'sect').map(n => ({ a: n.anchor, b: n.id, type: 'local' })),
    { a: 'phuong_tuong', b: 'thanh_do', type: 'local' },
  ];
  const linked = (a, b) => !!(Maps[a] && Maps[b] &&
    Maps[a].portals.some(p => p.to === b) && Maps[b].portals.some(p => p.to === a));
  G.Data.Atlas = { nodes, node, edges, linked, name: n => Maps[n.id] ? Maps[n.id].name : n.name,
    active: n => !!Maps[n.id], width: 1536, height: 1388 };
})();
