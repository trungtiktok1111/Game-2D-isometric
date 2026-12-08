(function () {
  const G = globalThis.Game;
  const T = G.Touch = { active: false };
  let v = { x: 0, y: 0 }, base = null, knob = null, pid = null;
  T.vec = () => v;
  T.supported = () => typeof window !== 'undefined' && (('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && matchMedia('(pointer: coarse)').matches));
  T.init = function () {
    if (T.active || typeof document === 'undefined' || !T.supported()) return; T.active = true;
    document.body.classList.add('touch');
    base = document.createElement('div'); base.id = 'joy'; knob = document.createElement('div'); knob.id = 'joyk'; base.appendChild(knob); document.body.appendChild(base);
    const R = () => base.getBoundingClientRect().width / 2;
    const move = e => {
      if (e.pointerId !== pid) return; const r = base.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      v = G.Input.stickVec(e.clientX - cx, e.clientY - cy, R()); knob.style.transform = `translate(${v.x * R() * 0.6}px,${v.y * R() * 0.6}px)`; e.preventDefault();
    };
    const end = e => { if (e.pointerId !== pid) return; pid = null; v = { x: 0, y: 0 }; knob.style.transform = ''; };
    base.addEventListener('pointerdown', e => { pid = e.pointerId; try { base.setPointerCapture(pid); } catch (x) { /* bỏ qua */ } move(e); e.preventDefault(); });
    base.addEventListener('pointermove', move); base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
  };
})();
