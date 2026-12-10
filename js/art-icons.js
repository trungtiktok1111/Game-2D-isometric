(function () {
  const G = globalThis.Game;
  const A = G.ArtIcons = {};
  const file = (id) => `assets/ui/items/${id}.webp`;
  const exact = {
    mu_vai: file('mu_vai'), ao_vai: file('ao_vai'), giay_co: file('giay_co'),
    quyen_0: file('quyen_0'),
    kiem_go: file('kiem_go'), kiem_kim: file('kiem_kim'),
    dao_moc: file('dao_moc'), kiem_thuy: file('kiem_thuy'),
    con_hoa: file('con_hoa'), dao_tho: file('dao_tho'),
    kiem_thai_cuc: file('kiem_thai_cuc'), dao_tuyet_phach: file('dao_tuyet_phach'),
    con_cuu_thien: file('con_cuu_thien'), kiem_do_long: file('kiem_do_long')
  };
  // Existing hand-painted UI atlas. These are category illustrations, not item-specific art.
  const atlas = {
    hp_potion: [3, 0], mp_potion: [0, 1],
    ngua_xich_tho: [2, 0], ngua_bach_long: [2, 0]
  };
  A.source = entry => entry && (exact[entry.id] || (atlas[entry.id] && 'atlas:' + atlas[entry.id].join(',')));
  A.apply = (node, entry) => {
    const source = A.source(entry);
    if (!source) return node;
    node.textContent = '';
    node.classList.add('painted-icon');
    if (source.startsWith('atlas:')) {
      const [x, y] = source.slice(6).split(',').map(Number);
      node.style.backgroundImage = 'url("assets/ui/menu-icons.webp")';
      node.style.backgroundSize = '400% 400%';
      node.style.backgroundPosition = `${x * 100 / 3}% ${y * 100 / 3}%`;
    } else {
      node.style.backgroundImage = `url("${source}")`;
      node.style.backgroundSize = 'contain';
      node.style.backgroundPosition = 'center';
    }
    return node;
  };
  const cache = {};
  A.draw = (ctx, entry, x, y, size) => {
    const source = A.source(entry); if (!source) return false;
    const path = source.startsWith('atlas:') ? 'assets/ui/menu-icons.webp' : source;
    const image = cache[path] || (cache[path] = new Image());
    if (!image.src) image.src = path;
    if (!image.complete || !image.naturalWidth) return false;
    if (source.startsWith('atlas:')) {
      const [col, row] = source.slice(6).split(',').map(Number);
      ctx.drawImage(image, col * image.width / 4, row * image.height / 4,
        image.width / 4, image.height / 4, x - size / 2, y - size / 2, size, size);
    } else ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
    return true;
  };
})();
