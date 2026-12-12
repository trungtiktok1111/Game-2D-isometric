// Ngọc khảm chỉ là huy hiệu nhỏ ở góc ô đồ, không phủ kín ô che món trang bị (lỗi: tranh vẽ icon đặt .painted-icon cỡ 100% cho cả ngọc).
const { test, assert } = require('./harness');
const css = require('fs').readFileSync(__dirname + '/../css/ui.css', 'utf8');
test('gem on an item cell is a small corner badge that wins over the full-size painted-icon rule', () => {
  const full = css.indexOf('.cell>span.painted-icon{'), gem = css.indexOf('.cell>span.gm.painted-icon{');
  assert.ok(full >= 0 && gem > full, 'gem rule must come after the generic one');
  const rule = css.slice(gem, css.indexOf('}', gem)); assert.ok(/position:absolute/.test(rule) && /width:1[0-9]px/.test(rule) && /height:1[0-9]px/.test(rule), rule);
});
