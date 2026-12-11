/* ==========================================================================
   SASCAB · «Obra viva» — script.js
   JS nativo, sin librerías. Todo es mejora progresiva: sin JS la página se ve completa.
   ========================================================================== */

/* Número de WhatsApp (10 dígitos, sin +52). Vacío = se ocultan CTA, botón flotante y envío. */
const WHATSAPP_NUMERO = "5637436415";

(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = mqReduced.matches;
  const mqDesk = window.matchMedia('(min-width:900px)');
  const canHover = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  const vh = () => window.innerHeight || document.documentElement.clientHeight;
  const vw = () => window.innerWidth || document.documentElement.clientWidth;

  /* SMIL en pausa con movimiento reducido */
  if (reduced) $$('svg').forEach(s => { try { s.pauseAnimations && s.pauseAnimations(); } catch (e) {} });

  /* ---------------------------------------------------------------- WhatsApp */
  const waNum = String(WHATSAPP_NUMERO || '').replace(/\D/g, '');
  const waUrl = msg => 'https://wa.me/52' + waNum + '?text=' + encodeURIComponent(msg);
  if (!waNum) {
    root.classList.add('no-wa');
    const soon = $('#formSoon'); if (soon) soon.hidden = false;
  } else {
    $$('[data-wa]').forEach(a => {
      a.href = waUrl(a.getAttribute('data-wa'));
      a.target = '_blank'; a.rel = 'noopener';
    });
  }

  /* ---------------------------------------------------------------- Cargador */
  (function loader() {
    const ld = $('#loader'), num = $('#ldNum');
    if (!ld) return;
    const t0 = performance.now(), dur = 1400;
    (function tick(now) {
      const p = clamp((now - t0) / dur);
      const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      if (num) num.textContent = Math.round(e * 100);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    setTimeout(() => root.classList.add('loaded'), 1500);
    setTimeout(() => { ld.remove(); }, 2400);
  })();

  /* ---------------------------------------------------------------- Revelados */
  const rvAll = $$('.rv');
  function markIn(el) {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    const c = el.querySelector('[data-count]') || (el.hasAttribute('data-count') ? el : null);
    if (c) countUp(c);
  }
  /* contadores: arrancan en 0 solo con JS; el valor final ya está en el HTML */
  $$('[data-count]').forEach(c => { if (!reduced) c.textContent = '0'; });
  function countUp(el) {
    const to = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (reduced) { el.textContent = to; return; }
    const t0 = performance.now(), d = 1600;
    (function tick(now) {
      const p = clamp((now - t0) / d), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e);
      if (p < 1) requestAnimationFrame(tick); else el.textContent = to;
    })(t0);
  }
  if (reduced) { rvAll.forEach(markIn); }
  else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { markIn(en.target); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    rvAll.forEach(el => io.observe(el));
  }
  function revealGeo(range) {
    const h = vh(), m = (range || 0) * h;
    rvAll.forEach(el => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.bottom > -m && r.top < h + m) markIn(el);
    });
  }
  let geoQueued = false;
  function queueGeo() { if (geoQueued) return; geoQueued = true; requestAnimationFrame(() => { geoQueued = false; revealGeo(0); }); }
  window.addEventListener('scroll', queueGeo, { passive: true });
  window.addEventListener('resize', queueGeo);
  window.addEventListener('load', () => {
    setTimeout(() => revealGeo(0), 2000);
    setTimeout(() => revealGeo(1), 4000);
  });
  setTimeout(() => revealGeo(0), 2600);
  setTimeout(() => revealGeo(1), 5000);

  /* ---------------------------------------------------------------- Header, menú, progreso */
  const hdr = $('#hdr'), prog = $('#prog'), burger = $('#burger'), menu = $('#menu');
  const themed = $$('[data-theme]');
  const navLinks = $$('.nav a');
  const navSecs = navLinks.map(a => $(a.getAttribute('href')));
  let lastY = window.scrollY;

  function headerState() {
    const y = window.scrollY;
    hdr.classList.toggle('sc', y > 40);
    let th = 'dark';
    for (const s of themed) {
      const r = s.getBoundingClientRect();
      if (r.top <= 40 && r.bottom > 40) { th = s.getAttribute('data-theme'); break; }
    }
    hdr.classList.toggle('th-dark', th === 'dark');
    hdr.classList.toggle('th-light', th === 'light');
    const menuOpen = menu && !menu.hidden;
    if (!menuOpen) {
      if (y > 200 && y > lastY + 4) hdr.classList.add('hide');
      else if (y < lastY - 4 || y <= 200) hdr.classList.remove('hide');
    }
    lastY = y;
    navSecs.forEach((s, i) => {
      if (!s) return;
      const r = s.getBoundingClientRect();
      navLinks[i].classList.toggle('on', r.top < vh() * .4 && r.bottom > vh() * .4);
    });
  }

  function trapFocus(container, e) {
    if (e.key !== 'Tab') return;
    const f = $$('a[href],button:not([disabled]),input,select,textarea', container).filter(x => x.offsetParent !== null || x === document.activeElement);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function setMenu(open) {
    if (!menu) return;
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    hdr.classList.toggle('menu-open', open);
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('open')));
      document.body.style.overflow = 'hidden';
      const f = $('a', menu); f && f.focus();
    } else {
      menu.classList.remove('open');
      document.body.style.overflow = '';
      setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true; }, 400);
      burger.focus();
    }
  }
  if (burger) {
    burger.addEventListener('click', () => setMenu(menu.hidden));
    $$('a', menu).forEach(a => a.addEventListener('click', () => { if (!menu.hidden) { menu.classList.remove('open'); document.body.style.overflow = ''; hdr.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); setTimeout(() => menu.hidden = true, 400); } }));
    document.addEventListener('keydown', e => {
      if (menu.hidden) return;
      if (e.key === 'Escape') setMenu(false);
      trapFocus(menu, e);
    });
    mqDesk.addEventListener && mqDesk.addEventListener('change', () => { if (mqDesk.matches && !menu.hidden) { menu.hidden = true; menu.classList.remove('open'); document.body.style.overflow = ''; hdr.classList.remove('menu-open'); } });
  }

  /* ---------------------------------------------------------------- Hero: fondos en ciclo */
  (function heroBg() {
    const bgs = $$('.hero__bg'); if (bgs.length < 2 || reduced) return;
    let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      bgs[i].classList.remove('on'); i = (i + 1) % bgs.length; bgs[i].classList.add('on');
    }, 6500);
  })();

  /* ---------------------------------------------------------------- Hero: canvas «nave que se suelda» */
  (function heroCanvas() {
    const cv = $('#heroCanvas'); if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const hero = $('#inicio'), hud = $('#hud');

    const Z = k => (k - 2.5) * 3.2;
    const P = [[-4, 0], [-4, 3.6], [-2, 4.8], [0, 6], [2, 4.8], [4, 3.6], [4, 0]];
    const B = [[-2, 3.6], [0, 3.6], [2, 3.6]];
    const pt = (i, k) => [P[i][0], P[i][1], Z(k)];
    const bt = (i, k) => [B[i][0], B[i][1], Z(k)];
    const edges = [], nodeMap = new Map();
    const nodeId = p => { const key = p.join(','); if (!nodeMap.has(key)) nodeMap.set(key, nodeMap.size); return nodeMap.get(key); };
    const add = (a, b, c) => edges.push({ a, b, c, na: nodeId(a), nb: nodeId(b) });
    for (let k = 0; k < 6; k++) {
      add(pt(0, k), pt(1, k), 'w'); add(pt(5, k), pt(6, k), 'w');
      add(pt(1, k), pt(2, k), 'o'); add(pt(2, k), pt(3, k), 'o'); add(pt(3, k), pt(4, k), 'o'); add(pt(4, k), pt(5, k), 'o');
      add(pt(1, k), bt(0, k), 'o'); add(bt(0, k), bt(1, k), 'o'); add(bt(1, k), bt(2, k), 'o'); add(bt(2, k), pt(5, k), 'o');
      add(bt(0, k), pt(2, k), 'o'); add(pt(2, k), bt(1, k), 'o'); add(bt(1, k), pt(4, k), 'o'); add(pt(4, k), bt(2, k), 'o');
      add(bt(1, k), pt(3, k), 'o');
    }
    for (let k = 0; k < 5; k++) {
      for (let i = 1; i <= 5; i++) add(pt(i, k), pt(i, k + 1), 'w');
      add(pt(0, k), pt(1, k + 1), 'w'); add(pt(1, k), pt(0, k + 1), 'w');
    }
    const seen = new Set(), reach = [];
    edges.forEach(e => { seen.add(e.na); seen.add(e.nb); reach.push(seen.size); });
    const TOTAL_NODES = nodeMap.size;
    const PER = 0.085, BUILD = edges.length * PER, HOLD = 3, FADE = 1.5, CYCLE = BUILD + HOLD + FADE;

    let W = 0, H = 0, dpr = 1, desk = true;
    function resize() {
      const r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      desk = W >= 900;
      if (reduced) draw(CYCLE - FADE - .01, 0);
    }

    const PITCH = .42, cp = Math.cos(PITCH), sp = Math.sin(PITCH);
    let yaw = .6, f = 800, cx = 0, cy = 0;
    function proj(p) {
      const cYaw = Math.cos(yaw), sYaw = Math.sin(yaw);
      const x = p[0], y = p[1] - 3, z = p[2];
      const x1 = x * cYaw - z * sYaw, z1 = x * sYaw + z * cYaw;
      const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp + 26;
      return [cx + f * x1 / z2, cy - f * y1 / z2, z2];
    }

    const sparks = [];
    const MAXS = 320;
    function spawn(x, y, n, spread) {
      for (let i = 0; i < n && sparks.length < MAXS; i++) {
        const life = .5 + Math.random() * .4;
        sparks.push({ x, y, vx: -(30 + Math.random() * 150) * (spread || 1) + (Math.random() - .5) * 60, vy: -(60 + Math.random() * 190), life, max: life });
      }
    }

    let time = 0, fallY = 0, pYaw = 0, tYaw = 0;
    function draw(ct, dt) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      f = desk ? Math.min(W, H) * 1.05 : W * .9;
      cx = desk ? W * .68 : W * .5; cy = desk ? H * .52 : H * .70;
      const building = ct < BUILD;
      const ga = ct > BUILD + HOLD ? clamp(1 - (ct - BUILD - HOLD) / FADE) : 1;
      const breath = building ? 1 : .88 + .12 * Math.sin(time * 3);
      const curI = Math.floor(ct / PER);

      /* piso */
      ctx.strokeStyle = 'rgba(237,239,241,.07)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let g = -10; g <= 10; g += 2) {
        let a = proj([g, 0, -10]), b = proj([g, 0, 10]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
        a = proj([-10, 0, g]); b = proj([10, 0, g]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      }
      ctx.stroke();

      let tip = null;
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const fr = clamp((ct - i * PER) / PER);
        if (fr <= 0) break;
        const A = proj(e.a);
        const bb = [e.a[0] + (e.b[0] - e.a[0]) * fr, e.a[1] + (e.b[1] - e.a[1]) * fr, e.a[2] + (e.b[2] - e.a[2]) * fr];
        const Bp = proj(bb);
        const depth = clamp(1.25 - (A[2] - 18) / 22, .3, 1);
        const al = depth * ga * breath;
        ctx.save();
        if (fr < 1) { ctx.shadowColor = '#FF5B1F'; ctx.shadowBlur = 14; }
        else if (e.c === 'o') { ctx.shadowColor = 'rgba(255,91,31,.55)'; ctx.shadowBlur = building ? 0 : 6 * breath; }
        ctx.strokeStyle = e.c === 'o' ? `rgba(255,91,31,${.9 * al})` : `rgba(237,239,241,${.5 * al})`;
        ctx.lineWidth = e.c === 'o' ? 1.6 : 1.2;
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(Bp[0], Bp[1]); ctx.stroke();
        ctx.restore();
        if (fr >= 1) { ctx.fillStyle = `rgba(237,239,241,${.8 * al})`; ctx.fillRect(Bp[0] - 1, Bp[1] - 1, 2, 2); }
        else tip = Bp;
      }
      if (tip && building && !reduced) {
        spawn(tip[0], tip[1], desk ? 3 + Math.floor(Math.random() * 3) : 2, 1);
        ctx.save(); ctx.fillStyle = '#FFE9B0'; ctx.shadowColor = '#FF5B1F'; ctx.shadowBlur = 22;
        ctx.beginPath(); ctx.arc(tip[0], tip[1], 3, 0, 6.283); ctx.fill(); ctx.restore();
      }

      /* chispas */
      if (sparks.length) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.life -= dt; if (s.life <= 0) { sparks.splice(i, 1); continue; }
          s.vy += 380 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
          const k = s.life / s.max;
          ctx.strokeStyle = k > .5 ? `rgba(255,194,26,${k})` : `rgba(255,91,31,${k * 1.6})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .03, s.y - s.vy * .03); ctx.stroke();
        }
        ctx.restore();
      }
      return curI;
    }

    let running = false, last = 0, hudT = 0, raf = 0, heroVisible = true;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, .05); last = now;
      time += dt;
      pYaw += (tYaw - pYaw) * .05;
      yaw = .6 + time * .12 + pYaw;
      const ct = time % CYCLE;
      const cur = draw(ct, dt);
      hudT += dt;
      if (hud && hudT > .12) {
        hudT = 0;
        const deg = Math.round(((yaw * 180 / Math.PI) % 360 + 360) % 360);
        const n = ct >= BUILD ? TOTAL_NODES : reach[clamp(cur, 0, edges.length - 1)];
        hud.textContent = `VISTA 3D · ROT ${String(deg).padStart(3, '0')}° · SOLDANDO NODO ${n}/${TOTAL_NODES}`;
      }
    }
    function start() { if (running || reduced) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    function sync() { if (heroVisible && !document.hidden) start(); else stop(); }

    resize();
    window.addEventListener('resize', resize);
    if (reduced) {
      if (hud) hud.textContent = `VISTA 3D · ROT 034° · SOLDANDO NODO ${TOTAL_NODES}/${TOTAL_NODES}`;
      return;
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { heroVisible = es[0].isIntersecting; sync(); }, { threshold: 0 }).observe(hero);
    }
    document.addEventListener('visibilitychange', sync);
    if (canHover) {
      hero.addEventListener('pointermove', e => {
        const r = hero.getBoundingClientRect();
        tYaw = ((e.clientX - r.left) / r.width - .5) * 2 * .25;
        if (desk) spawn(e.clientX - r.left, e.clientY - r.top, 2, .8);
      });
      hero.addEventListener('pointerleave', () => { tYaw = 0; });
    }
    sync();
  })();

  /* ---------------------------------------------------------------- Manifiesto: palabras */
  const maniText = $('#maniText');
  const words = [], hls = [];
  if (maniText && !reduced) {
    const wrapWords = (node) => {
      Array.from(node.childNodes).forEach(ch => {
        if (ch.nodeType === 3) {
          const parts = ch.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = p; words.push(s); frag.appendChild(s); }
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1) {
          if (ch.classList.contains('hl')) hls.push(ch);
          wrapWords(ch);
        }
      });
    };
    wrapWords(maniText);
  }

  /* ---------------------------------------------------------------- Bucle de scroll (lerp) */
  const S = {
    mani: { cur: 0, tgt: 0 }, zoom: { cur: 0, tgt: 0 }, proc: { cur: 0, tgt: 0 }, meter: { cur: 0, tgt: 0 }, rail: { cur: 0, tgt: 0 }
  };
  const zoomWrap = $('#montaje'), zoomFrame = $('#zoomFrame'), zoomImg = $('#zoomImg'), zoomTxt = $('#zoomTxt'), zoomElev = $('#zoomElev');
  const chipz = $$('.chipz');
  const procWrap = $('#procWrap'), procTrack = $('#procTrack'), steps = $$('.step');
  const galGrid = $('#galGrid'), galCols = $$('.gal__col');
  const galState = galCols.map(() => ({ cur: 0, tgt: 0 }));
  const svcs = $$('.svc');
  const meterMark = $('#meterMark'), meterTxt = $('#meterTxt');
  let wasHoriz = false, galReset = true;
  const LERP = .085;

  function step(o) { o.cur += (o.tgt - o.cur) * LERP; if (Math.abs(o.tgt - o.cur) < .0004) o.cur = o.tgt; return Math.abs(o.tgt - o.cur) > .0004; }

  let scrollDirty = true, looping = false;
  function kick() { scrollDirty = true; if (!looping) { looping = true; requestAnimationFrame(loop); } }
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);

  function loop() {
    const H = vh(), W = vw();
    let moving = scrollDirty;
    scrollDirty = false;
    headerState();

    /* barra de progreso y medidor */
    const doc = document.documentElement;
    const maxS = Math.max(1, doc.scrollHeight - H);
    const sp = clamp(window.scrollY / maxS);
    prog.style.transform = 'scaleX(' + sp + ')';
    S.meter.tgt = sp;
    if (step(S.meter)) moving = true;
    if (meterMark) {
      meterMark.style.bottom = (S.meter.cur * 100) + '%';
      meterTxt.textContent = 'NPT +' + (S.meter.cur * 24).toFixed(2).padStart(5, '0') + ' m';
    }

    /* manifiesto */
    if (maniText && words.length) {
      const r = maniText.getBoundingClientRect();
      S.mani.tgt = clamp((H * .8 - r.top) / (r.height * .9));
      if (step(S.mani)) moving = true;
      const n = words.length, v = S.mani.cur * (n + 3);
      for (let i = 0; i < n; i++) {
        const o = clamp(v - i);
        const w = words[i];
        if (w._o === o) continue;
        w._o = o;
        w.style.opacity = (.16 + .84 * o).toFixed(3);
        w.style.color = 'rgb(' + Math.round(154 - 136 * o) + ',' + Math.round(165 - 143 * o) + ',' + Math.round(174 - 148 * o) + ')';
      }
      hls.forEach(h => { const ws = $$('.w', h); h.classList.toggle('lit', ws.length && ws[ws.length - 1]._o >= .999); });
    }

    /* servicios apilados */
    if (mqDesk.matches && !reduced) {
      for (let i = 0; i < svcs.length; i++) {
        const el = svcs[i], nx = svcs[i + 1];
        if (!nx) { el.style.setProperty('--p', 0); continue; }
        const a = el.getBoundingClientRect(), b = nx.getBoundingClientRect();
        const p = clamp(1 - (b.top - a.top - 16) / Math.max(1, a.height));
        el.style.setProperty('--p', p.toFixed(3));
      }
    } else svcs.forEach(el => el.style.removeProperty('--p'));

    /* montaje (zoom) */
    if (zoomWrap) {
      const r = zoomWrap.getBoundingClientRect();
      S.zoom.tgt = reduced ? 1 : clamp(-r.top / Math.max(1, r.height - H));
      if (step(S.zoom)) moving = true;
      const p = S.zoom.cur, e = clamp(p / .6);
      const sx = W < 700 ? 8 : 22;
      zoomFrame.style.setProperty('--zy', (16 * (1 - e)).toFixed(2) + '%');
      zoomFrame.style.setProperty('--zx', (sx * (1 - e)).toFixed(2) + '%');
      zoomFrame.style.setProperty('--zr', (28 * (1 - e)).toFixed(1) + 'px');
      zoomImg.style.setProperty('--zs', (1.25 - .25 * e).toFixed(4));
      zoomTxt.classList.toggle('show', p > .55 || reduced);
      [.62, .74, .86].forEach((t, i) => chipz[i] && chipz[i].classList.toggle('on', p > t || reduced));
      if (zoomElev) zoomElev.textContent = '+' + (p * 18).toFixed(1).padStart(4, '0');
    }

    /* proceso */
    if (procWrap) {
      const horiz = mqDesk.matches && !reduced;
      if (horiz !== wasHoriz) { wasHoriz = horiz; procTrack.style.transform = ''; procTrack.style.removeProperty('--rail'); procTrack.parentElement.parentElement.style.removeProperty('--pp'); }
      if (horiz) {
        const r = procWrap.getBoundingClientRect();
        S.proc.tgt = clamp(-r.top / Math.max(1, r.height - H));
        if (step(S.proc)) moving = true;
        const maxX = Math.max(0, procTrack.scrollWidth - W + W * .08);
        procTrack.style.transform = 'translate3d(' + (-S.proc.cur * maxX).toFixed(1) + 'px,0,0)';
        procWrap.style.setProperty('--pp', S.proc.cur.toFixed(4));
        $('.proc__stage').style.setProperty('--pp', S.proc.cur.toFixed(4));
        steps.forEach(s => {
          const sr = s.getBoundingClientRect();
          s.classList.toggle('on', sr.left + sr.width / 2 < W * .68 && sr.right > 0);
        });
      } else {
        const r = procTrack.getBoundingClientRect();
        S.rail.tgt = clamp((H * .6 - r.top) / Math.max(1, r.height));
        if (step(S.rail)) moving = true;
        procTrack.style.setProperty('--rail', S.rail.cur.toFixed(4));
        steps.forEach(s => { const sr = s.getBoundingClientRect(); s.classList.toggle('on', reduced || sr.top < H * .7); });
      }
    }

    /* galería parallax */
    if (galGrid) {
      if (mqDesk.matches && !reduced) {
        galReset = false;
        const r = galGrid.getBoundingClientRect();
        const d = (r.top + r.height / 2) - H / 2;
        galCols.forEach((c, i) => {
          galState[i].tgt = d * parseFloat(c.getAttribute('data-sp') || 0);
          const s = galState[i];
          s.cur += (s.tgt - s.cur) * LERP;
          if (Math.abs(s.tgt - s.cur) > .1) moving = true;
          c.style.transform = 'translate3d(0,' + s.cur.toFixed(1) + 'px,0)';
        });
      } else if (!galReset) { galReset = true; galCols.forEach(c => c.style.transform = ''); }
    }

    if (moving) requestAnimationFrame(loop); else looping = false;
  }
  kick();
  /* respaldo: si el bucle se detuvo con valores sin converger, un último pase */
  window.addEventListener('load', () => { kick(); setTimeout(kick, 1200); });

  /* ---------------------------------------------------------------- Efectos de puntero */
  if (canHover && !reduced) {
    /* cursor */
    const cur = $('#cursor');
    let tx = -100, ty = -100, cx = -100, cy = -100, curRun = false;
    const curLoop = () => {
      cx += (tx - cx) * .22; cy += (ty - cy) * .22;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      if (Math.abs(tx - cx) > .1 || Math.abs(ty - cy) > .1) requestAnimationFrame(curLoop); else curRun = false;
    };
    window.addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY; cur.classList.add('on');
      if (!curRun) { curRun = true; requestAnimationFrame(curLoop); }
    });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
    document.addEventListener('pointerover', e => { cur.classList.toggle('big', !!(e.target.closest && e.target.closest('[data-cursor]'))); });

    /* botones magnéticos */
    $$('.btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        b.style.setProperty('--mx', clamp(dx * 8, -8, 8).toFixed(1) + 'px');
        b.style.setProperty('--my', clamp(dy * 8, -8, 8).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });

    /* tilt 3D */
    $$('.tilt').forEach(t => {
      const max = t.classList.contains('tile-b') ? 3 : 6;
      t.addEventListener('pointermove', e => {
        const r = t.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        t.style.setProperty('--ry', ((px - .5) * 2 * max).toFixed(2) + 'deg');
        t.style.setProperty('--rx', ((.5 - py) * 2 * max).toFixed(2) + 'deg');
        t.style.setProperty('--gx', (px * r.width).toFixed(0) + 'px');
        t.style.setProperty('--gy', (py * r.height).toFixed(0) + 'px');
      });
      t.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------------------------------------------------------------- FAQ animado */
  $$('.faq details').forEach(d => {
    const s = $('summary', d);
    s.addEventListener('click', e => {
      if (reduced) return;
      e.preventDefault();
      if (d.open) {
        d.classList.remove('o');
        setTimeout(() => { if (!d.classList.contains('o')) d.open = false; }, 560);
      } else {
        d.open = true;
        requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('o')));
      }
    });
  });

  /* ---------------------------------------------------------------- Lightbox */
  (function lightbox() {
    const lb = $('#lightbox'), img = $('#lbImg'), count = $('#lbCount');
    const tiles = $$('.tile'); if (!lb || !tiles.length) return;
    let idx = 0, opener = null, busy = false;
    const pad = n => String(n).padStart(2, '0');
    const srcOf = i => $('img', tiles[i]);
    function setImg(i) {
      const t = srcOf(i);
      img.src = t.currentSrc || t.src; img.alt = t.alt; idx = i;
      count.textContent = pad(i + 1) + ' / ' + pad(tiles.length);
    }
    function open(i, from) {
      opener = from; lb.hidden = false; document.body.style.overflow = 'hidden';
      setImg(i);
      requestAnimationFrame(() => {
        lb.classList.add('open');
        const go = () => {
          if (reduced || !img.animate) return;
          const a = $('img', from).getBoundingClientRect(), b = img.getBoundingClientRect();
          if (!b.width || !b.height) return;
          img.animate([
            { transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + (a.width / b.width) + ',' + (a.height / b.height) + ')', opacity: .6 },
            { transform: 'none', opacity: 1 }
          ], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' });
        };
        if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
        $('#lbClose').focus();
      });
    }
    function close() {
      lb.classList.remove('open'); document.body.style.overflow = '';
      setTimeout(() => { lb.hidden = true; }, 350);
      tiles[idx].focus({ preventScroll: true });
    }
    function go(dir) {
      if (busy) return; busy = true;
      img.classList.add('sw');
      setTimeout(() => { setImg((idx + dir + tiles.length) % tiles.length); img.classList.remove('sw'); busy = false; }, 220);
    }
    tiles.forEach((t, i) => t.addEventListener('click', () => open(i, t)));
    $('#lbClose').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', () => go(-1));
    $('#lbNext').addEventListener('click', () => go(1));
    $('#lbCta').addEventListener('click', () => { lb.classList.remove('open'); lb.hidden = true; document.body.style.overflow = ''; });
    lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb__fig')) close(); });
    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
      else trapFocus(lb, e);
    });
    let sx = 0;
    lb.addEventListener('touchstart', e => { sx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }, { passive: true });
  })();

  /* ---------------------------------------------------------------- Formulario → WhatsApp */
  (function form() {
    const f = $('#form'); if (!f) return;
    const nombre = $('#f-nombre'), serv = $('#f-serv'), det = $('#f-det'), err = $('#formErr'), ok = $('#formOk');
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!waNum) return;
      const n = nombre.value.trim();
      if (!n) {
        err.hidden = false; nombre.classList.add('bad'); nombre.focus(); return;
      }
      err.hidden = true; nombre.classList.remove('bad');
      const d = det.value.trim() || 'Les doy más detalles por aquí.';
      const msg = 'Hola Sascab, soy ' + n + '. Me interesa: ' + serv.value + '. Mi obra: ' + d + '. Los encontré en su página web.';
      ok.hidden = false;
      const w = window.open(waUrl(msg), '_blank', 'noopener');
      if (!w) window.location.href = waUrl(msg);
    });
    nombre.addEventListener('input', () => { if (nombre.value.trim()) { err.hidden = true; nombre.classList.remove('bad'); } });
  })();

  /* ---------------------------------------------------------------- Burbuja de WhatsApp y volver arriba */
  (function floating() {
    const bub = $('#wafBubble'), x = $('#wafX');
    if (bub && waNum) {
      const y0 = window.scrollY;
      const t = setTimeout(() => { bub.hidden = false; }, 4000);
      const hide = () => { bub.hidden = true; clearTimeout(t); window.removeEventListener('scroll', onS); };
      const onS = () => { if (Math.abs(window.scrollY - y0) > 400) hide(); };
      window.addEventListener('scroll', onS, { passive: true });
      x && x.addEventListener('click', hide);
      setTimeout(() => { if (!bub.hidden) bub.hidden = true; }, 12000);
    }
    const top = $('#toTop');
    top && top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
  })();
})();
