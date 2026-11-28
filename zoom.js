/* Paparan zoom halaman: cubit / ketik dua kali / roda tetikus untuk zoom, seret untuk alih, leret untuk tukar muka. */
(function () {
  const MAX = 5, PW = 794, PH = 1123;
  const css = `
#hz{position:fixed;inset:0;z-index:60;background:#0B0D14;display:flex;flex-direction:column;color:#F4F5F8;font:15px/1.5 Inter,system-ui,sans-serif}
#hz[hidden]{display:none}
#hz .zb{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.08)}
#hz .zl{font:600 14px Inter,sans-serif;color:#A9ADBD;font-variant-numeric:tabular-nums;padding-left:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#hz .zg{display:flex;gap:8px;align-items:center;flex:none}
#hz button{appearance:none;border:1px solid rgba(255,255,255,.18);background:#1E2233;color:#F4F5F8;height:44px;min-width:44px;padding:0 12px;border-radius:22px;font:600 14px Inter,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;-webkit-tap-highlight-color:transparent}
#hz button:hover{border-color:rgba(255,255,255,.4)}
#hz button:focus-visible{outline:2px solid #F2C84B;outline-offset:2px}
#hz button:disabled{opacity:.35;cursor:default}
#hz button svg{width:20px;height:20px;flex:none}
#hz .zc{background:#F2C84B;border-color:#F2C84B;color:#151825}
#hz .zpct{min-width:52px;text-align:center;font:600 13px Inter,sans-serif;color:#A9ADBD;font-variant-numeric:tabular-nums}
#hz .zs{flex:1;min-height:0;position:relative;overflow:hidden;touch-action:none;cursor:zoom-in;user-select:none;-webkit-user-select:none}
#hz .zs.on{cursor:grab}
#hz .zs.drag{cursor:grabbing}
#hz .zs img{position:absolute;left:50%;top:50%;transform-origin:50% 50%;max-width:none;background:#fff;box-shadow:0 10px 40px rgba(0,0,0,.6);user-select:none;-webkit-user-drag:none;pointer-events:none}
#hz .zn{position:absolute;top:50%;z-index:2;margin-top:-22px;background:rgba(30,34,51,.88)}
#hz .zp{left:10px}#hz .zx{right:10px}
#hz .zh{flex:none;text-align:center;font-size:12.5px;color:#A9ADBD;padding:8px 12px 12px}
@media(max-width:600px){#hz .zpct{display:none}#hz .zc span{display:none}#hz .zn{top:auto;bottom:10px;margin-top:0}}
@media(prefers-reduced-motion:reduce){#hz .zs img{transition:none!important}}`;
  const I = {
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>'
  };
  let o = null, el, st, im, lbl, pct, bPrev, bNext, lastFocus = null;
  let i = 0, s = 1, tx = 0, ty = 0, bw = 0, bh = 0, sw = 0, sh = 0;

  function mount() {
    const sty = document.createElement('style'); sty.textContent = css; document.head.appendChild(sty);
    el = document.createElement('div'); el.id = 'hz'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Zoom halaman');
    el.innerHTML = `<div class="zb"><div class="zl" id="hzl"></div><div class="zg">
<button type="button" id="hzo" aria-label="Zoom keluar">${I.minus}</button><span class="zpct" id="hzp">100%</span>
<button type="button" id="hzi" aria-label="Zoom masuk">${I.plus}</button>
<button type="button" id="hzc" class="zc" aria-label="Tutup zoom">${I.x}<span>Tutup</span></button></div></div>
<div class="zs" id="hzs"><img id="hzm" alt="" draggable="false">
<button type="button" class="zn zp" id="hzprev" aria-label="Muka sebelum">${I.l}</button>
<button type="button" class="zn zx" id="hznext" aria-label="Muka seterusnya">${I.r}</button></div>
<div class="zh">Cubit atau ketik dua kali untuk zoom · seret untuk alih · leret untuk tukar muka</div>`;
    document.body.appendChild(el);
    const q = id => el.querySelector('#' + id);
    st = q('hzs'); im = q('hzm'); lbl = q('hzl'); pct = q('hzp'); bPrev = q('hzprev'); bNext = q('hznext');
    q('hzc').addEventListener('click', close);
    q('hzi').addEventListener('click', () => zoomAt(s * 1.6, 0, 0, true));
    q('hzo').addEventListener('click', () => zoomAt(s / 1.6, 0, 0, true));
    bPrev.addEventListener('click', () => show(i - 1));
    bNext.addEventListener('click', () => show(i + 1));
    gestures();
    window.addEventListener('resize', () => { if (!el.hidden) { fit(); apply(false); } });
    window.addEventListener('keydown', e => {
      if (el.hidden) return;
      const k = e.key; let used = true;
      if (k === 'Escape') close();
      else if (k === 'ArrowRight' && s <= 1.01) show(i + 1);
      else if (k === 'ArrowLeft' && s <= 1.01) show(i - 1);
      else if (k === '+' || k === '=') zoomAt(s * 1.6, 0, 0, true);
      else if (k === '-' || k === '_') zoomAt(s / 1.6, 0, 0, true);
      else if (k === '0') zoomAt(1, 0, 0, true);
      else used = false;
      if (used || k.startsWith('Arrow')) { e.stopPropagation(); if (used) e.preventDefault(); }
    }, true);
  }
  function fit() {
    const r = st.getBoundingClientRect(); sw = r.width; sh = r.height;
    const pad = sw < 600 ? 10 : 24, k = Math.min((sw - pad * 2) / PW, (sh - pad * 2) / PH);
    bw = PW * k; bh = PH * k; im.style.width = bw + 'px'; im.style.height = bh + 'px';
  }
  function clamp() {
    const mx = Math.max(0, (bw * s - sw) / 2 + 12), my = Math.max(0, (bh * s - sh) / 2 + 12);
    if (s <= 1.001) { tx = 0; ty = 0; return; }
    tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
  }
  function apply(anim, raw) {
    if (!raw) clamp();
    im.style.transition = anim ? 'transform .24s cubic-bezier(.2,.7,.3,1)' : 'none';
    im.style.transform = `translate(${tx - bw / 2}px,${ty - bh / 2}px) scale(${s})`;
    pct.textContent = Math.round(s * 100) + '%';
    st.classList.toggle('on', s > 1.01);
  }
  function zoomAt(ns, px, py, anim) {
    ns = Math.max(1, Math.min(MAX, ns));
    tx = px - (px - tx) * ns / s; ty = py - (py - ty) * ns / s; s = ns; apply(anim);
  }
  function rel(x, y) { const r = st.getBoundingClientRect(); return { x: x - r.left - r.width / 2, y: y - r.top - r.height / 2 }; }
  function show(n) {
    if (n < 0 || n >= o.count) return;
    i = n; s = 1; tx = 0; ty = 0;
    im.src = o.img(i); im.alt = o.label(i);
    lbl.textContent = o.label(i);
    bPrev.disabled = i === 0; bNext.disabled = i === o.count - 1;
    fit(); apply(false);
    const want = i, hi = new Image();
    hi.onload = () => { if (want === i && !el.hidden) im.src = hi.src; };
    hi.src = o.hi(i);
    if (i + 1 < o.count) { const nx = new Image(); nx.src = o.img(i + 1); }
  }
  function open(n) {
    if (!el) mount();
    lastFocus = document.activeElement; el.hidden = false; show(n);
    setTimeout(() => el.querySelector('#hzc').focus({ preventScroll: true }), 30);
  }
  function close() {
    if (!el || el.hidden) return;
    el.hidden = true; if (o.onClose) o.onClose(i);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function gestures() {
    const pts = new Map(); let last = null, pinch = null, moved = false, swipe = 0, tapT = 0, tapX = 0, tapY = 0;
    const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, c: rel((a.x + b.x) / 2, (a.y + b.y) / 2) }; };
    st.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      try { st.setPointerCapture(e.pointerId); } catch (_) {}
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) { moved = false; swipe = 0; last = { x: e.clientX, y: e.clientY }; }
      if (pts.size === 2) { const t = two(); pinch = { d: t.d, c: t.c, s, tx, ty }; moved = true; swipe = 0; }
    });
    st.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size >= 2 && pinch) {
        const t = two(), ns = Math.max(1, Math.min(MAX, pinch.s * t.d / pinch.d));
        tx = t.c.x - (pinch.c.x - pinch.tx) * ns / pinch.s; ty = t.c.y - (pinch.c.y - pinch.ty) * ns / pinch.s; s = ns; apply(false);
      } else if (pts.size === 1 && last) {
        const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
        if (Math.abs(dx) + Math.abs(dy) > 1) moved = true;
        if (s > 1.01) { tx += dx; ty += dy; st.classList.add('drag'); apply(false); }
        else { swipe += dx; tx = swipe * 0.6; apply(false, true); }
      }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return;
      const p = pts.get(e.pointerId); pts.delete(e.pointerId); st.classList.remove('drag');
      if (pts.size === 1) { pinch = null; const q = [...pts.values()][0]; last = { x: q.x, y: q.y }; return; }
      if (pts.size > 0) return;
      pinch = null; last = null;
      if (s <= 1.01 && Math.abs(swipe) > 60) { const d = swipe < 0 ? 1 : -1; swipe = 0; if (i + d >= 0 && i + d < o.count) { show(i + d); return; } tx = 0; apply(true); return; }
      if (s <= 1.01 && swipe) { swipe = 0; tx = 0; apply(true); }
      if (!moved && e.type === 'pointerup') {
        const now = Date.now();
        if (now - tapT < 330 && Math.hypot(p.x - tapX, p.y - tapY) < 30) {
          tapT = 0; const c = rel(p.x, p.y);
          if (s > 1.01) { s = 1; tx = 0; ty = 0; apply(true); } else zoomAt(2.5, c.x, c.y, true);
        } else { tapT = now; tapX = p.x; tapY = p.y; }
      }
    };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('wheel', e => {
      e.preventDefault(); const c = rel(e.clientX, e.clientY);
      zoomAt(s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018)), c.x, c.y, false);
    }, { passive: false });
    st.addEventListener('dblclick', e => e.preventDefault());
  }
  window.HZoom = {
    init(opts) { o = opts; },
    open(n) { if (o) open(n); },
    isOpen() { return !!el && !el.hidden; }
  };
})();
