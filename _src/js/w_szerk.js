/* ===== 07 – Szerkezeti méretezés: laborok (2D rajzok, vezérlés); a 3D nézetek az s3d_szerk.js-ben ===== */
const SZS = { rg: null, pl: null, mg: null };      // a laborok pillanatnyi állapota a 3D nézetekhez
onReady(function szerkUI() {
  const sec = $('#szerk'); if (!sec) return;
  const emit = lab => window.dispatchEvent(new CustomEvent('szerk', { detail: { lab } }));
  const setH = (el, html) => { if (!el || el.__h === html) return; el.__h = html; el.innerHTML = html; };
  const setT = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  const dc = s => EN ? s.replace(/(\d),(\d)/g, '$1.$2') : s;
  const C = () => ({ k: cssv('--k', sec), ks: cssv('--ks', sec), ink: cssv('--ink'), ink2: cssv('--ink-2'), ink3: cssv('--ink-3'), card: cssv('--card'), card2: cssv('--card-2'), line: cssv('--line'), ok: cssv('--ok'), bad: cssv('--bad'), warn: cssv('--warn'), lime: cssv('--lime-ink') || cssv('--lime'), water: cssv('--water') });
  const F = (wgt, px, mono) => `${wgt} ${px}px ${mono ? '"IBM Plex Mono", monospace' : '"IBM Plex Sans", sans-serif'}`;
  function prep(cv, ratio, minH, maxH) {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const w = Math.max(200, Math.round(cv.clientWidth || cv.parentNode.clientWidth || 360)), h = Math.round(clamp(w * ratio, minH, maxH));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; }
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }
  // szöveg valódi alsó indexszel („σ_1”, „p_{átl}”), világos udvarral; align: 'l' | 'r' | 'c'
  function txt(ctx, str, x, y, col, align, noHalo) {
    const parts = []; const re = /_(\{[^}]*\}|[A-Za-z0-9])/g; let last = 0, mm;
    while ((mm = re.exec(str))) { if (mm.index > last) parts.push([str.slice(last, mm.index), 0]); parts.push([mm[1].replace(/[{}]/g, ''), 1]); last = re.lastIndex; }
    if (last < str.length) parts.push([str.slice(last), 0]);
    const base = ctx.font, px = parseFloat((base.match(/([\d.]+)px/) || [0, 12])[1]), small = base.replace(/[\d.]+px/, (px * 0.72).toFixed(1) + 'px');
    let tw = 0; parts.forEach(q => { ctx.font = q[1] ? small : base; q[2] = ctx.measureText(q[0]).width; tw += q[2]; });
    const x0 = align === 'r' ? x - tw : align === 'c' ? x - tw / 2 : x;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineWidth = 3.4; ctx.strokeStyle = cssv('--card');
    for (let pass = noHalo ? 1 : 0; pass < 2; pass++) { let cx = x0; parts.forEach(q => { ctx.font = q[1] ? small : base; const yy = y + (q[1] ? px * 0.28 : 0); if (pass) { ctx.fillStyle = col; ctx.fillText(q[0], cx, yy); } else ctx.strokeText(q[0], cx, yy); cx += q[2]; }); }
    ctx.restore(); ctx.font = base; return tw;
  }
  // talajkitöltés: finom, eljárásos mintázat (homok: pöttyök, agyag: hullámok)
  const PAT = {};
  function soilPat(ctx, kind) {
    const dark = isDark(), key = kind + (dark ? 'd' : 'l'); if (PAT[key]) return PAT[key];
    const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d');
    const base = kind === 's' ? (dark ? '#5f4f30' : '#e6cf9a') : kind === 'k' ? (dark ? '#573f2c' : '#cfa57d') : (dark ? '#4a4338' : '#c9bda3');
    const ink = kind === 's' ? (dark ? '#8f7a4c' : '#b49257') : kind === 'k' ? (dark ? '#7b5a3f' : '#a27a55') : (dark ? '#6c6252' : '#a2957a');
    g.fillStyle = base; g.fillRect(0, 0, 48, 48); g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 1;
    let s = 7; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    if (kind === 'k') for (let y = 6; y < 48; y += 12) { g.beginPath(); for (let x = -6; x <= 54; x += 12) { g.moveTo(x + (y % 24 ? 6 : 0), y); g.quadraticCurveTo(x + 3 + (y % 24 ? 6 : 0), y - 2.2, x + 7 + (y % 24 ? 6 : 0), y); } g.globalAlpha = 0.55; g.stroke(); }
    else for (let i = 0; i < 26; i++) { g.globalAlpha = 0.35 + 0.4 * r(); g.beginPath(); g.arc(r() * 48, r() * 48, 0.6 + r() * 0.9, 0, 7); g.fill(); }
    return (PAT[key] = ctx.createPattern(c, 'repeat'));
  }
  function arrow(ctx, x1, y1, x2, y2, col, lw) {
    const a = Math.atan2(y2 - y1, x2 - x1), hl = Math.max(6, (lw || 2) * 3.2);
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw || 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * hl * 0.7, y2 - Math.sin(a) * hl * 0.7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - Math.cos(a - 0.42) * hl, y2 - Math.sin(a - 0.42) * hl); ctx.lineTo(x2 - Math.cos(a + 0.42) * hl, y2 - Math.sin(a + 0.42) * hl); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function dim(ctx, x1, y1, x2, y2, label, col, side) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    [[x1, y1], [x2, y2]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x - 4, y + 4); ctx.lineTo(x + 4, y - 4); ctx.lineWidth = 1.4; ctx.stroke(); });
    ctx.font = F(600, 11.5, 1); const vert = Math.abs(x2 - x1) < Math.abs(y2 - y1);
    if (vert) txt(ctx, label, (x1 + x2) / 2 + (side < 0 ? -11 : 11), (y1 + y2) / 2 + 4, col, side < 0 ? 'r' : 'l'); else txt(ctx, label, (x1 + x2) / 2, (y1 + y2) / 2 + (side < 0 ? -6 : 15), col, 'c');
    ctx.restore();
  }
  const concrete = ctx => { const d = isDark(); return { fill: d ? '#8d918c' : '#c3c5c0', edge: d ? '#d5d9d3' : '#4b524d' }; };
  const brick = (ctx, x, y, w, h) => {              // falazat: téglasorok
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = isDark() ? '#8a4a36' : '#b9593f'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = isDark() ? '#c9b7a6' : '#ead9c8'; ctx.lineWidth = 1; const rh = 7;
    for (let r = 0, yy = y + h; yy > y - rh; yy -= rh, r++) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); for (let xx = x + (r % 2 ? 8 : 0); xx < x + w; xx += 16) { ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy - rh); ctx.stroke(); } }
    ctx.restore(); ctx.strokeStyle = cssv('--ink-2'); ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, h);
  };

  /* ================= merev sávalap ================= */
  const SOIL = { k: { c: 80, phi: 0, gamma: 19 }, s: { c: 0, phi: 32, gamma: 19 } };
  const RG = { soil: 'k', B: 2, t: 1, lam: 0.2, eB: 0, th: true, lin: true };
  const cache = {};
  function rigidState(P, n) {
    n = n || 61; const soil = SOIL[P.soil], e = P.eB * P.B;
    const g = SZ.grid(P.B, n), lim = SZ.plimOf(soil, P.B, P.t, g.x);
    const fk = `F${P.soil}|${P.B}|${P.t}|${n}`, Fm = cache[fk] || (cache[fk] = SZ.flexSoil(g.x, g.dx, P.B, lim, P.soil === 's'));
    const f0 = `F0|${P.B}|${n}`, F0 = cache[f0] || (cache[f0] = SZ.flexSoil(g.x, g.dx, P.B, lim, false));
    const rk = `R${P.soil}|${P.B}|${P.t}|${P.eB}|${n}`; const R = cache[rk] || (cache[rk] = SZ.Rmax(soil, P.B, P.t, e, Fm, n));
    const V = P.lam * R;
    const res = SZ.rigid({ B: P.B, n, F: Fm, plim: lim, V, e });
    const th = SZ.rigid({ B: P.B, n, F: F0, V, e, free: true });
    return { P, soil, e, R, V, lim, res, th, lin: SZ.linear(V, P.B, e), x: g.x, dx: g.dx, pavg: V / P.B };
  }
  function drawRigid(cv, S, o) {
    o = o || {}; const mini = !!o.mini, P = S.P, col = C();
    const { ctx, w, h } = mini ? prep(cv, 0.72, 150, 210) : prep(cv, 0.6, 300, 460);
    const pxm = (mini ? 0.62 : 0.52) * w / (mini ? P.B : 3), cx = w / 2, vs = Math.min(pxm, mini ? 30 : 44);
    const yG = mini ? h * 0.2 : h * 0.19, yB = yG + P.t * vs, hf = 0.55 * vs, x0 = cx - P.B / 2 * pxm, x1 = cx + P.B / 2 * pxm;
    const X = xx => cx + xx * pxm;
    // talaj
    ctx.fillStyle = soilPat(ctx, P.soil); ctx.fillRect(0, yG, w, h - yG);
    ctx.fillStyle = col.card; ctx.globalAlpha = 0.55; ctx.fillRect(0, yB, w, h - yB); ctx.globalAlpha = 1;       // a diagram mögött halványabb
    ctx.strokeStyle = isDark() ? '#7fae4a' : '#3d5a1f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, yG); ctx.lineTo(x0 - 2, yG); ctx.moveTo(x1 + 2, yG); ctx.lineTo(w, yG); ctx.stroke();
    // alaptest (téglalap, vízszintes tetővel) és fal
    const cc = concrete(ctx), wallW = Math.max(10, 0.38 * pxm), top = yB - hf;
    ctx.fillStyle = cc.fill; ctx.fillRect(x0, top, x1 - x0, hf); ctx.strokeStyle = cc.edge; ctx.lineWidth = 1.5; ctx.strokeRect(x0, top, x1 - x0, hf);
    brick(ctx, cx - wallW / 2, mini ? 6 : 12, wallW, top - (mini ? 6 : 12));
    // diagram
    const dTop = yB + 1, dH = h - dTop - (mini ? 10 : 34), pS = dH / (Math.max(...S.lim) * 1.06), Yp = p => dTop + Math.min(p * pS, dH + 6);
    // a talaj helyi teherbírása (burkoló)
    if (!mini) { ctx.save(); ctx.setLineDash([2, 4]); ctx.strokeStyle = col.ink3; ctx.lineWidth = 1.3; ctx.beginPath(); S.x.forEach((xx, i) => { const y = Yp(S.lim[i]); i ? ctx.lineTo(X(xx), y) : ctx.moveTo(X(xx), y); }); ctx.stroke(); ctx.restore(); }
    // valódi (gyakorlati) eloszlás
    const p = S.res.p, n = p.length, hw = S.dx / 2 * pxm;
    ctx.beginPath(); ctx.moveTo(x0, dTop);
    for (let i = 0; i < n; i++) { const y = Yp(p[i]); ctx.lineTo(X(S.x[i]) - (i ? 0 : hw), y); if (i === n - 1) ctx.lineTo(x1, y); }
    ctx.lineTo(x1, dTop); ctx.closePath();
    const gr = ctx.createLinearGradient(0, dTop, 0, dTop + dH); gr.addColorStop(0, col.k + '55'); gr.addColorStop(1, col.k + 'cc'); ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = col.k; ctx.lineWidth = 2.2; ctx.stroke();
    // feszültségnyilak a talp alatt
    ctx.globalAlpha = 0.75; for (let i = 2; i < n - 1; i += mini ? 5 : 4) { const y = Yp(p[i]); if (y - dTop > 14) arrow(ctx, X(S.x[i]), y - 3, X(S.x[i]), dTop + 3, col.k, 1.3); } ctx.globalAlpha = 1;
    // megfolyt és elvált szakaszok a talp vonalán
    for (let i = 0; i < n; i++) { const st = S.res.st[i]; if (!st) continue; ctx.strokeStyle = st === 1 ? col.bad : col.ink3; ctx.lineWidth = st === 1 ? 4 : 2; if (st === 2) ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(S.x[i]) - hw, dTop + 1); ctx.lineTo(X(S.x[i]) + hw, dTop + 1); ctx.stroke(); ctx.setLineDash([]); }
    // elméleti (rugalmas) eloszlás
    if (P.th && !mini || o.th) {
      ctx.save(); ctx.beginPath(); ctx.rect(x0 - 2, dTop, x1 - x0 + 4, dH + 8); ctx.clip(); ctx.setLineDash([6, 4]); ctx.strokeStyle = col.ink2; ctx.lineWidth = 1.5; ctx.beginPath();
      S.th.p.forEach((v, i) => { const y = dTop + Math.max(0, v) * pS; i ? ctx.lineTo(X(S.x[i]), y) : ctx.moveTo(X(S.x[i]), y); }); ctx.stroke(); ctx.restore();
    }
    // egyszerűsített, lineáris eloszlás
    if (P.lin && !mini) {
      const L = S.lin, sgn = S.e >= 0 ? 1 : -1; ctx.save(); ctx.setLineDash([9, 5]); ctx.strokeStyle = col.lime; ctx.lineWidth = 2.2; ctx.beginPath();
      const xa = sgn > 0 ? x1 : x0, xb = sgn > 0 ? x1 - L.len * pxm : x0 + L.len * pxm;   // σ1 a teher felőli szélen
      ctx.moveTo(xa, dTop); ctx.lineTo(xa, Yp(L.s1)); ctx.lineTo(xb, Yp(L.s2)); ctx.lineTo(xb, dTop); ctx.stroke(); ctx.restore();
      ctx.font = F(600, 11.5, 1);
      txt(ctx, `σ_1 = ${fmt(L.s1, 0)} kPa`, xa + (sgn > 0 ? 8 : -8), Math.min(Yp(L.s1), dTop + dH) + 4, col.lime, sgn > 0 ? 'l' : 'r');
      if (L.kind !== 'egy') txt(ctx, L.s2 > 0.5 ? `σ_2 = ${fmt(L.s2, 0)} kPa` : 'σ_2 = 0', xb + (sgn > 0 ? -8 : 8), Math.max(Yp(L.s2), dTop + 12) + 4, col.lime, sgn > 0 ? 'r' : 'l');
    }
    if (mini) return;
    // teher
    const xe = X(S.e), aTop = 4, vLen = clamp(24 + 46 * P.lam, 26, 70);
    arrow(ctx, xe, aTop, xe, aTop + vLen, col.bad, 3.2);
    ctx.font = F(700, 13, 1); txt(ctx, `V = ${fmt(S.V, 0)} kN/m`, xe + (S.e > 0.02 ? 10 : wallW / 2 + 10), aTop + 14, col.bad, 'l');
    if (S.e > 0.004) { ctx.strokeStyle = col.ink3; ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, aTop + 2); ctx.lineTo(cx, top); ctx.stroke(); ctx.setLineDash([]); dim(ctx, cx, aTop + vLen + 10, xe, aTop + vLen + 10, `e = ${fmt(S.e, 2)} m`, col.ink2, -1); }
    // méretek
    dim(ctx, x0, h - 12, x1, h - 12, `B = ${fmt(P.B, 2)} m`, col.ink2, -1);
    if (P.t > 0.04) dim(ctx, x1 + 26, yG, x1 + 26, yB, `t = ${fmt(P.t, 2)} m`, col.ink2, 1);
    ctx.font = F(500, 11, 0); txt(ctx, P.soil === 'k' ? 'kötött talaj' : 'szemcsés talaj', 10, yG + 16, col.ink2, 'l');
    txt(ctx, 'a talaj helyi teherbírása', w - 10, Yp(S.lim[0]) < dTop + 20 ? dTop + dH - 4 : Yp(S.lim[0]) - 6, col.ink3, 'r');
  }
  function rgCaption(S) {
    const p = S.res.p, n = p.length, mid = p[(n - 1) / 2] / S.pavg, yl = S.res.st.filter(v => v === 1).length / n, lift = S.res.st.filter(v => v === 2).length / n;
    const edge = Math.max(p[0], p[n - 1]) / S.pavg, lam = S.P.lam;
    let ph, cls, t;
    if (S.P.eB > 0.004 && lift > 0.02) { ph = 'a talp egy része elvált'; cls = 'warn'; t = `A nagy külpontosság miatt az alapsík ${fmt(lift * 100, 0)} %-a nem dolgozik: ott a talaj nem tud húzást felvenni.`; }
    else if (S.P.soil === 's' && S.P.t < 0.06) { ph = lam > 0.8 ? 'törés közelében: parabola' : 'parabola alak'; cls = lam > 0.8 ? 'bad' : 'ok'; t = `A térszínen a szélek alatt semmi nem támasztja meg a szemcséket: ott a feszültség zérus. A csúcs középen van, az átlag ${fmt(Math.max(...p) / S.pavg, 2)}-szorosa.`; }
    else if (yl < 0.12 && edge > 1.3) { ph = 'kis teher: nyereg alak'; cls = 'ok'; t = `Középen az átlag ${fmt(mid, 2)}-szorosa, a szélek felé nő. A szélek alatt már megfolyt a talaj (piros szakasz), ezért a csúcs véges.`; }
    else if (lam < 0.8) { ph = 'növekvő teher: kiegyenlítődés'; cls = 'warn'; t = `A talp ${fmt(yl * 100, 0)} %-a alatt megfolyt a talaj: a csúcsok ellaposodnak, a teher befelé rendeződik át. Középen már az átlag ${fmt(mid, 2)}-szorosa hat.`; }
    else { ph = 'törés közelében'; cls = 'bad'; t = S.P.soil === 'k' ? 'A talp szinte teljes szélességében megfolyt a talaj: az eloszlás közel egyenletes, tartalék már csak középen van.' : `A feszültség a közép felé húzódott: az eloszlás domború, a csúcs az átlag ${fmt(Math.max(...p) / S.pavg, 2)}-szorosa.`; }
    return { ph, cls, t };
  }
  function rgOut() {
    const S = rigidState(RG); SZS.rg = S;
    setT($('#rgLamO'), `${fmt(RG.lam * 100, 0)} %`); setT($('#rgEO'), RG.eB < 0.0025 ? '0 (központos)' : `${fmt(RG.eB, 3)} · ${RG.eB < 1 / 6 ? 'e < B/6' : 'e ≥ B/6'}`);
    setT($('#rgBO'), `${fmt(RG.B, 2)} m`); setT($('#rgTO'), `${fmt(RG.t, 2)} m`);
    const L = S.lin, cap = rgCaption(S), pv = $('#rgPhase'); const cn = 'verdict ' + cap.cls; if (pv.className !== cn) pv.className = cn; setT(pv, cap.ph); setH($('#rgCap'), cap.t);
    const kind = { egy: 'egyenletes', trap: 'trapéz', har: 'háromszög' }[L.kind];
    setH($('#rgKpi'), `<div><small>Teher és ellenállás</small><b>${fmt(S.V, 0)} / ${fmt(S.R, 0)} kN/m</b></div><div><small>Átlagos talpfeszültség</small><b>${fmt(S.pavg, 0)} kPa</b></div><div><small>Legnagyobb valódi érték</small><b>${fmt(Math.max(...S.res.p), 0)} kPa</b></div><div><small>Egyszerűsített: ${kind}</small><b>${fmt(L.s1, 0)} / ${fmt(L.s2, 0)} kPa</b></div>`);
    if ($('#rgCv').offsetParent) drawRigid($('#rgCv'), S); emit('rg');
  }
  (function rgInit() {
    if (!$('#rgCv')) return;
    const c = C();
    $('#rgLeg').innerHTML = `<span><i style="background:${'var(--k)'}"></i>valódi talpfeszültség</span><span><i style="background:var(--bad)"></i>megfolyt talaj a talp alatt</span><span><i style="background:repeating-linear-gradient(90deg,var(--ink-2) 0 5px,transparent 5px 8px)"></i>elméleti (rugalmas)</span><span><i style="background:repeating-linear-gradient(90deg,var(--lime-ink,var(--lime)) 0 6px,transparent 6px 9px)"></i>egyszerűsített</span>`;
    bindSeg($('#rgSoil'), v => { RG.soil = v; rgOut(); });
    const bind = (id, key, f) => { const el = $(id); el.addEventListener('input', () => { RG[key] = f ? f(el) : +el.value; rangeFill(el); stop(); rgOut(); }); };
    bind('#rgLam', 'lam'); bind('#rgE', 'eB'); bind('#rgB', 'B'); bind('#rgT', 't');
    $('#rgTh').addEventListener('change', e => { RG.th = e.target.checked; rgOut(); });
    $('#rgLin').addEventListener('change', e => { RG.lin = e.target.checked; rgOut(); });
    let raf = 0, t0 = 0; const btn = $('#rgPlay');
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; setT(btn, '▶ Terhelés a törésig'); } }
    function step(now) { if (!t0) t0 = now; const u = (now - t0) / 16000; RG.lam = 0.05 + 0.93 * Math.min(1, u); const el = $('#rgLam'); el.value = RG.lam; rangeFill(el); rgOut(); if (u >= 1) { raf = 0; setT(btn, '▶ Terhelés a törésig'); return; } raf = requestAnimationFrame(step); }
    btn.addEventListener('click', () => { if (raf) { stop(); return; } t0 = 0; if (RG.lam > 0.95) RG.lam = 0.05; else t0 = performance.now() - (RG.lam - 0.05) / 0.93 * 16000; setT(btn, '❚❚ Szünet'); raf = requestAnimationFrame(step); });
    $('#rgReset').addEventListener('click', () => { stop(); RG.lam = 0.05; const el = $('#rgLam'); el.value = 0.05; rangeFill(el); rgOut(); });
    onVisible($('#lab-talp'), rgOut, '600px');
    window.addEventListener('themechange', () => { if (SZS.rg) rgOut(); });
  })();

  /* ================= hajlékony lemezsáv ================= */
  const PL = { load: 'p5', h: 0.3, L: 20, Eoed: 60, rigidB: false };
  const QAVG = 100;                                   // az átlagos talpfeszültség minden teheresetben 100 kPa
  function plateLoads(P) {
    const tot = QAVG * P.L, L = P.L;
    if (P.load === 'q') return { q: QAVG, P: [] };
    if (P.load === 'p1') return { P: [{ x: 0, P: tot }] };
    if (P.load === 'p2') return { P: [{ x: -L / 4, P: tot / 2 }, { x: L / 4, P: tot / 2 }] };
    return { P: [-0.4, -0.2, 0, 0.2, 0.4].map((f, i) => ({ x: f * L, P: tot * [0.15, 0.225, 0.25, 0.225, 0.15][i] })) };
  }
  function plateState(P, n) {
    const ld = plateLoads(P), rb = P.rigidB && ld.P.length > 1;
    const res = SZ.plate({ L: P.L, h: P.h, Eoed: P.Eoed * 1000, q: ld.q, P: ld.P, rigidB: rb, cap: 2.5 * QAVG, n: n || 81 });
    const Ks = SZ.Ks(P.h, P.L, P.Eoed * 1000);
    return { P, ld, rb, res, Ks, cls: SZ.KsClass(Ks), tot: QAVG * P.L };
  }
  function drawPlate(cv, S, o) {
    o = o || {}; const mini = !!o.mini, P = S.P, R = S.res, col = C();
    const { ctx, w, h } = mini ? prep(cv, 0.7, 150, 220) : prep(cv, 0.72, 340, 520);
    const mL = mini ? 10 : 16, pw = w - 2 * mL, pxm = pw / P.L, X = xx => w / 2 + xx * pxm, n = R.x.length;
    const yG = mini ? h * 0.36 : h * 0.26, th = clamp(P.h * (mini ? 9 : 14), 4, mini ? 26 : 44);
    // lehajlás (nagyítva): a legkisebb süllyedéshez képest
    const wmin = Math.min(...R.w), dwm = Math.max(...R.w) - wmin, kk = (mini ? 16 : 26) / Math.max(dwm, 0.025), dy = R.w.map(v => (v - wmin) * kk);
    // talaj a lemez alatt, a lemez alakját követve
    const yBase = i => yG + th + dy[i];
    ctx.beginPath(); ctx.moveTo(0, yG + th * 0.5); ctx.lineTo(X(R.x[0]) - R.dx / 2 * pxm, yG + th * 0.5);
    for (let i = 0; i < n; i++) ctx.lineTo(X(R.x[i]), yBase(i));
    ctx.lineTo(X(R.x[n - 1]) + R.dx / 2 * pxm, yG + th * 0.5); ctx.lineTo(w, yG + th * 0.5); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fillStyle = soilPat(ctx, 'k'); ctx.fill();
    ctx.fillStyle = col.card; ctx.globalAlpha = 0.62; ctx.fillRect(0, yG + th + Math.max(...dy) + 6, w, h); ctx.globalAlpha = 1;   // a diagramok mögött halványabb
    // lemez
    const cc = concrete(ctx); ctx.beginPath();
    for (let i = 0; i < n; i++) { const x = X(R.x[i]) + (i === 0 ? -R.dx / 2 * pxm : i === n - 1 ? R.dx / 2 * pxm : 0); i ? ctx.lineTo(x, yBase(i)) : ctx.moveTo(x, yBase(i)); }
    for (let i = n - 1; i >= 0; i--) { const x = X(R.x[i]) + (i === 0 ? -R.dx / 2 * pxm : i === n - 1 ? R.dx / 2 * pxm : 0); ctx.lineTo(x, yBase(i) - th); }
    ctx.closePath(); ctx.fillStyle = cc.fill; ctx.fill(); ctx.strokeStyle = cc.edge; ctx.lineWidth = 1.4; ctx.stroke();
    const yTopAt = xx => { const f = (xx + P.L / 2) / R.dx - 0.5, i0 = clamp(Math.floor(f), 0, n - 2), t = clamp(f - i0, 0, 1); return yBase(i0) * (1 - t) + yBase(i0 + 1) * t - th; };
    // terhek, falak, épület
    const cols = S.ld.P, aTop = mini ? 4 : 8;
    if (S.ld.q) { ctx.fillStyle = col.bad + '33'; ctx.strokeStyle = col.bad; ctx.lineWidth = 1.2; const y0 = yG - (mini ? 26 : 44); ctx.fillRect(X(-P.L / 2), y0, pw, 8); ctx.strokeRect(X(-P.L / 2), y0, pw, 8); for (let k = 0; k <= 12; k++) { const xx = -P.L / 2 + P.L * k / 12; arrow(ctx, X(xx), y0 + 8, X(xx), yTopAt(clamp(xx, -P.L / 2 + 0.01, P.L / 2 - 0.01)) - 2, col.bad, 1.4); } if (!mini) { ctx.font = F(700, 12, 1); txt(ctx, `q = ${fmt(QAVG, 0)} kPa`, w / 2, y0 - 6, col.bad, 'c'); } }
    else {
      const wallW = Math.max(6, 0.35 * pxm), yRoof = aTop + (mini ? 12 : 30);
      if (S.rb) {                                     // merev épület: egybefüggő, merevített doboz
        const xa = X(cols[0].x) - wallW / 2, xb = X(cols[cols.length - 1].x) + wallW / 2, yb = Math.min(...cols.map(c => yTopAt(c.x)));
        ctx.fillStyle = col.k + '22'; ctx.strokeStyle = col.k; ctx.lineWidth = 2; ctx.fillRect(xa, yRoof, xb - xa, yb - yRoof - 2); ctx.strokeRect(xa, yRoof, xb - xa, yb - yRoof - 2);
        ctx.save(); ctx.beginPath(); ctx.rect(xa, yRoof, xb - xa, yb - yRoof - 2); ctx.clip(); ctx.strokeStyle = col.k + '66'; ctx.lineWidth = 1; for (let xx = xa - 200; xx < xb; xx += 14) { ctx.beginPath(); ctx.moveTo(xx, yb); ctx.lineTo(xx + (yb - yRoof), yRoof); ctx.stroke(); } ctx.restore();
        if (!mini) { ctx.font = F(600, 12, 0); txt(ctx, 'merev épület', (xa + xb) / 2, yRoof + 16, col.k, 'c'); }
      }
      cols.forEach((c, i) => { const xw = X(c.x), yb = yTopAt(c.x); if (!S.rb) { brick(ctx, xw - wallW / 2, yRoof + 8, wallW, yb - yRoof - 8); } else { ctx.fillStyle = col.k; ctx.fillRect(xw - wallW / 2, yb - 8, wallW, 8); }
        const Pv = R.Pc[i], len = clamp(10 + 30 * Pv / (S.tot / cols.length), 8, mini ? 20 : 44); if (Pv > 1) arrow(ctx, xw, yRoof - len + 6, xw, yRoof + 6, col.bad, clamp(1.2 + 2.2 * Pv / (S.tot / cols.length), 1.4, 4.6));
        if (!mini) { ctx.font = F(600, 10.5, 1); txt(ctx, `${fmt(Pv, 0)} kN/m`, clamp(xw, mL + 30, w - mL - 30), aTop + 2, col.bad, 'c'); } });
    }
    // talpfeszültség-sáv
    const b2 = yG + th + (mini ? 22 : 34), band2 = mini ? h - b2 - 8 : (h - b2) * 0.5 - 16, pS = band2 / (2.6 * QAVG);
    ctx.beginPath(); ctx.moveTo(X(-P.L / 2), b2); for (let i = 0; i < n; i++) ctx.lineTo(X(R.x[i]) + (i === 0 ? -R.dx / 2 * pxm : i === n - 1 ? R.dx / 2 * pxm : 0), b2 + R.p[i] * pS); ctx.lineTo(X(P.L / 2), b2); ctx.closePath();
    const gr = ctx.createLinearGradient(0, b2, 0, b2 + band2); gr.addColorStop(0, col.k + '55'); gr.addColorStop(1, col.k + 'cc'); ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = col.k; ctx.lineWidth = 2; ctx.stroke();
    ctx.setLineDash([6, 4]); ctx.strokeStyle = col.ink2; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X(-P.L / 2), b2 + QAVG * pS); ctx.lineTo(X(P.L / 2), b2 + QAVG * pS); ctx.stroke(); ctx.setLineDash([]);
    if (mini) return;
    ctx.font = F(600, 11.5, 0); txt(ctx, 'talpfeszültség', mL, b2 - 6, col.k, 'l');
    ctx.font = F(600, 11, 1); txt(ctx, `p_{átl} = ${QAVG} kPa`, w - mL, b2 + QAVG * pS - 5, col.ink2, 'r');
    const im = R.p.indexOf(Math.max(...R.p)); txt(ctx, `${fmt(R.p[im], 0)} kPa`, clamp(X(R.x[im]), mL + 30, w - mL - 30), b2 + R.p[im] * pS + 14, col.k, 'c');
    // nyomatéki ábra (a húzott oldalra rajzolva: pozitív nyomaték alul húz)
    const b3 = b2 + band2 + 40, band3 = h - b3 - 12, Mref = 0.11 * S.tot * P.L, mS = band3 / Mref;
    ctx.strokeStyle = col.ink3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(-P.L / 2), b3); ctx.lineTo(X(P.L / 2), b3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(R.x[0]), b3); for (let i = 0; i < n; i++) ctx.lineTo(X(R.x[i]), b3 + clamp(R.M[i] * mS, -18, band3)); ctx.lineTo(X(R.x[n - 1]), b3); ctx.closePath();
    ctx.fillStyle = col.warn + '44'; ctx.fill(); ctx.strokeStyle = col.warn; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = F(600, 11.5, 0); txt(ctx, 'hajlítónyomaték a lemezben', mL, b3 - 8, col.warn, 'l');
    const iM = R.M.indexOf(Math.max(...R.M)); ctx.font = F(600, 11, 1); txt(ctx, `M_{max} = ${fmt(R.M[iM], 0)} kNm/m`, clamp(X(R.x[iM]), mL + 70, w - mL - 70), b3 + clamp(R.M[iM] * mS, 0, band3) + 14 > h - 4 ? h - 6 : b3 + R.M[iM] * mS + 14, col.warn, 'c');
  }
  const KSN = ['biztosan merev', 'merevnek vehető', 'átmeneti', 'hajlékonynak tekintendő', 'bizonyosan hajlékony'];
  function plOut() {
    const S = plateState(PL); SZS.pl = S;
    setT($('#plHO'), `${fmt(PL.h, 2)} m`); setT($('#plLO'), `${fmt(PL.L, 1)} m`); setT($('#plEO'), `${fmt(PL.Eoed, 0)} MPa`);
    const R = S.res, dw = (Math.max(...R.w) - Math.min(...R.w)) * 1000, pm = Math.max(...R.p), pn = Math.min(...R.p);
    const kv = S.Ks >= 0.01 ? fmt(S.Ks, S.Ks >= 1 ? 1 : 3) : fmt(S.Ks, 4);
    setH($('#plKpi'), `<div><small>Merevségi viszonyszám</small><b>K<sub>s</sub> = ${kv}</b></div><div><small>Talpfeszültség (legkisebb–legnagyobb)</small><b>${fmt(pn, 0)}–${fmt(pm, 0)} kPa</b></div><div><small>Süllyedéskülönbség a lemezen</small><b>${fmt(dw, 1)} mm</b></div><div><small>Legnagyobb nyomaték</small><b>${fmt(Math.max(...R.M), 0)} kNm/m</b></div>`);
    const v = $('#plVerd'), cn = 'verdict ' + (S.cls <= 1 ? 'ok' : S.cls === 2 ? 'warn' : 'bad'); if (v.className !== cn) v.className = cn; setT(v, KSN[S.cls]);
    // skála: 10⁻⁴ … 10 (logaritmikus)
    const pos = clamp((Math.log10(S.Ks) + 4) / 5, 0, 1) * 100; const ptr = $('#plKs .ptr'); if (ptr && ptr.__p !== pos) { ptr.__p = pos; ptr.style.left = pos.toFixed(2) + '%'; }
    $$('#plKs .z').forEach((z, i) => z.classList.toggle('on', 4 - i === S.cls));
    const bld = $('#plBld'); const dis = S.ld.P.length < 2; $$('button', bld).forEach(b => { if (b.disabled !== dis) b.disabled = dis; });
    if ($('#plCv').offsetParent) drawPlate($('#plCv'), S); emit('pl');
  }
  (function plInit() {
    if (!$('#plCv')) return;
    const ks = $('#plKs');
    ks.innerHTML = '<div class="bar">' + [['&lt; 0,001', 'bizonyosan hajlékony'], ['0,001–0,01', 'hajlékony'], ['0,01–0,1', 'átmeneti'], ['0,1–0,5', 'merevnek vehető'], ['&gt; 0,5', 'biztosan merev']].map((z, i) => `<span class="z z${i}" style="flex:${[1, 1, 1, 0.699, 1.301][i]}"><b>${dc(z[0]).replace('–', '–</span><span>').replace(/^/, '<span>') + '</span>'}</b><small>${z[1]}</small></span>`).join('') + '<i class="ptr"></i></div>';
    $('#plLeg').innerHTML = '<span><i style="background:var(--k)"></i>talpfeszültség</span><span><i style="background:var(--warn)"></i>hajlítónyomaték</span><span><i style="background:var(--bad)"></i>teher</span>';
    bindSeg($('#plBld'), v => { PL.rigidB = v === '1'; stop(); plOut(); });
    bindSeg($('#plLoad'), v => { PL.load = v; stop(); plOut(); });
    const bind = (id, key) => { const el = $(id); el.addEventListener('input', () => { PL[key] = +el.value; rangeFill(el); stop(); plOut(); }); };
    bind('#plH', 'h'); bind('#plL', 'L'); bind('#plE', 'Eoed');
    let raf = 0, t0 = 0; const btn = $('#plPlay');
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; setT(btn, '▶ A lemez elvékonyodik'); } }
    function step(now) { if (!t0) t0 = now; const u = Math.min(1, (now - t0) / 14000); PL.h = Math.round(3 * Math.pow(0.2 / 3, smooth(u)) * 50) / 50; const el = $('#plH'); el.value = PL.h; rangeFill(el); plOut(); if (u >= 1) { raf = 0; setT(btn, '▶ A lemez elvékonyodik'); return; } raf = requestAnimationFrame(step); }
    btn.addEventListener('click', () => { if (raf) { stop(); return; } t0 = 0; setT(btn, '❚❚ Szünet'); raf = requestAnimationFrame(step); });
    onVisible($('#lab-lemez2'), plOut, '600px');
    window.addEventListener('themechange', () => { if (SZS.pl) plOut(); });
  })();

  /* ================= kis ábrák (ábrasorozatok) ================= */
  function mini1(cv) {
      if (!cv.clientWidth) return; cv.__on = 1;
      if (cv.id === 'szMiniR') return drawPlate(cv, plateState({ load: 'p2', h: 2.6, L: 12, Eoed: 20, rigidB: false }, 61), { mini: 1 });
      if (cv.id === 'szMiniF') return drawPlate(cv, plateState({ load: 'p2', h: 0.25, L: 12, Eoed: 60, rigidB: false }, 61), { mini: 1 });
      if (cv.dataset.rig) { const a = cv.dataset.rig.split(','); return drawRigid(cv, rigidState({ soil: a[0], B: 2, t: +a[1], lam: +a[2], eB: 0, th: false, lin: false }, 41), { mini: 1, th: a[0] === 'k' && +a[2] < 0.5 }); }
      if (cv.dataset.pl) { const a = cv.dataset.pl.split(','); return drawPlate(cv, plateState({ load: 'p5', h: +a[0], L: 20, Eoed: 80, rigidB: a[1] === '1' }, 61), { mini: 1 }); }
  }
  const minis = () => $$('canvas.szmini', sec).forEach(cv => { if (cv.__on) mini1(cv); });
  $$('canvas.szmini', sec).forEach(cv => onVisible(cv, () => mini1(cv), '500px'));
  window.addEventListener('themechange', minis);

  /* ================= egyszerűsített eloszlások (három eset) ================= */
  $$('#szLin svg[data-lin]').forEach(svg => {
    const kind = +svg.dataset.lin, { f } = soilDefs(svg), g = S('g', {}, svg), x0 = 60, x1 = 240, B = x1 - x0, cx = 150, yT = 74, yB = 104;
    S('rect', { x: 0, y: 60, width: 300, height: 150, fill: f(kind === 0 ? 'homok' : 'agyag'), opacity: 0.4 }, g);
    S('rect', { x: x0, y: yT, width: B, height: yB - yT, fill: f('beton'), style: 'stroke:var(--ink);stroke-width:1.5' }, g);
    S('rect', { x: cx - 16, y: 30, width: 32, height: yT - 30, fill: f('tegla'), style: 'stroke:var(--ink-2);stroke-width:1.2' }, g);
    const e = [0, B * 0.1, B * 0.27][kind], xe = cx + e, c = x1 - xe, s1 = [34, 54, 78][kind], s2 = [34, 14, 0][kind], len = kind === 2 ? 3 * c : B, xb = x1 - len;
    S('path', { d: `M${x1} ${yB}V${yB + s1}L${xb} ${yB + s2}V${yB}Z`, style: 'fill:color-mix(in srgb,var(--k) 38%,transparent);stroke:var(--k);stroke-width:2' }, g);
    for (let k = 0; k < 7; k++) { const xx = x1 - 6 - (len - 12) * k / 6, hh = s1 + (s2 - s1) * (x1 - xx) / len; if (hh > 12) S('line', { x1: xx, y1: yB + hh - 3, x2: xx, y2: yB + 5, style: 'stroke:var(--k);stroke-width:1.3', 'marker-end': f('arrk') }, g); }
    S('line', { x1: xe, y1: 6, x2: xe, y2: yT - 34 + 26, style: 'stroke:var(--bad);stroke-width:3', 'marker-end': f('arrbad') }, g);
    S('text', { x: xe + 8, y: 18, class: 't-b t-m', style: 'fill:var(--bad)', text: 'F' }, g);
    if (kind) { S('line', { x1: cx, y1: 10, x2: cx, y2: yB, style: 'stroke:var(--ink-3);stroke-width:1;stroke-dasharray:3 3' }, g); dimLine(g, cx, 26, xe, 26, 'e', { dy: -5 }); }
    S('text', { x: x1 + 6, y: yB + s1, class: 't-s t-m t-halo t-hb', style: 'fill:var(--k)' }, g).innerHTML = 'σ<tspan dy="3" font-size="8">1</tspan>';
    S('text', { x: xb - 6, y: yB + Math.max(s2, 10), 'text-anchor': 'end', class: 't-s t-m t-halo t-hb', style: 'fill:var(--k)' }, g).innerHTML = kind === 2 ? 'σ<tspan dy="3" font-size="8">2</tspan><tspan dy="-3"> = 0</tspan>' : 'σ<tspan dy="3" font-size="8">2</tspan>';
    dimLine(g, x0, 196, x1, 196, 'B', { dy: -5 });
    if (kind === 2) { dimLine(g, xb, 176, x1, 176, '3c', { dy: -5 }); dimLine(g, xe, 52, x1, 52, 'c', { dy: -5 }); }
  });

  /* ================= Winkler-rugók és valódi talaj ================= */
  const WK = { q: 150, c: 10, b: 4 };
  function wkOut() {
    setT($('#wkQO'), `${fmt(WK.q, 0)} kPa`); setT($('#wkCO'), `${fmt(WK.c, 1)} MN/m³`); setT($('#wkWO'), `${fmt(WK.b, 2)} m`);
    const e = WK.q / (WK.c * 1000), col = C(), cv = $('#wkCv'), { ctx, w, h } = prep(cv, 0.74, (cv.clientWidth || 600) < 460 ? 400 : 340, 520), nar = w < 460;
    const view = nar ? 12 : 16, pxm = w / view, X = xx => w / 2 + xx * pxm, a = WK.b / 2;
    // a féltér felszínének süllyedése egyenletes sávteherre; középen a rugómodellel egyező értékre skálázva
    const g = x => -((x + a) * Math.log(Math.abs(x + a) || 1e-9) - (x - a) * Math.log(Math.abs(x - a) || 1e-9)), gr = g(13), sHS = x => e * (g(x) - gr) / (g(0) - gr);
    const ex = Math.min(46, 46 * e / 0.03) / Math.max(e, 1e-9);     // px/m nagyítás: 30 mm → 46 px
    const out1 = sHS(a + 1) * 1000;
    const panel = (y0, ph, title, mode) => {
      const yS = y0 + (nar ? 96 : 78), yBase = y0 + ph - 12;
      ctx.font = F(700, 13, 0); txt(ctx, title, 12, y0 + 16, col.ink, 'l', 1);
      const sAt = x => mode ? sHS(x) : (Math.abs(x) <= a ? e : 0);
      if (mode) { ctx.beginPath(); ctx.moveTo(0, yS + sAt(-view / 2) * ex); for (let i = 0; i <= 160; i++) { const x = -view / 2 + view * i / 160; ctx.lineTo(X(x), yS + sAt(x) * ex); } ctx.lineTo(w, yBase + 12); ctx.lineTo(0, yBase + 12); ctx.closePath(); ctx.fillStyle = soilPat(ctx, 'k'); ctx.fill(); ctx.strokeStyle = isDark() ? '#7fae4a' : '#3d5a1f'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= 160; i++) { const x = -view / 2 + view * i / 160; i ? ctx.lineTo(X(x), yS + sAt(x) * ex) : ctx.moveTo(X(x), yS + sAt(x) * ex); } ctx.stroke(); }
      else {
        ctx.fillStyle = col.ink3; ctx.fillRect(0, yBase, w, 4);
        const ns = Math.round(view / 0.55); for (let k = 0; k < ns; k++) { const x = -view / 2 + (k + 0.5) * view / ns, yt = yS + sAt(x) * ex, on = Math.abs(x) <= a; ctx.strokeStyle = on ? col.k : col.ink3; ctx.lineWidth = on ? 1.8 : 1.3; ctx.beginPath(); ctx.moveTo(X(x), yt); const m = 9, zz = (yBase - yt - 8) / m; ctx.lineTo(X(x), yt + 4); for (let j = 0; j < m; j++) ctx.lineTo(X(x) + (j % 2 ? -5 : 5), yt + 4 + zz * (j + 0.5)); ctx.lineTo(X(x), yBase - 4); ctx.lineTo(X(x), yBase); ctx.stroke(); ctx.fillStyle = on ? col.k : col.ink3; ctx.fillRect(X(x) - view / ns * pxm * 0.42, yt - 3, view / ns * pxm * 0.84, 3); }
      }
      // eredeti felszín, teher
      ctx.setLineDash([4, 4]); ctx.strokeStyle = col.ink3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, yS); ctx.lineTo(w, yS); ctx.stroke(); ctx.setLineDash([]);
      const yq = yS + e * ex - (mode ? 0 : 3), hq = 14; ctx.fillStyle = col.bad + '33'; ctx.strokeStyle = col.bad; ctx.lineWidth = 1.2;
      if (mode) { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const x = -a + WK.b * i / 40; i ? ctx.lineTo(X(x), yS + sAt(x) * ex) : ctx.moveTo(X(x), yS + sAt(x) * ex); } for (let i = 40; i >= 0; i--) { const x = -a + WK.b * i / 40; ctx.lineTo(X(x), yS + sAt(x) * ex - hq); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else { ctx.fillRect(X(-a), yq - hq, WK.b * pxm, hq); ctx.strokeRect(X(-a), yq - hq, WK.b * pxm, hq); }
      for (let k = 0; k <= 6; k++) { const x = -a + WK.b * k / 6, yt = yS + sAt(x * 0.999) * ex - hq - (mode ? 0 : 3); arrow(ctx, X(x), y0 + (nar ? 48 : 30), X(x), yt - 1, col.bad, 1.5); }
      ctx.font = F(700, 12, 1); txt(ctx, `σ = ${fmt(WK.q, 0)} kPa`, X(0), y0 + (nar ? 42 : 26), col.bad, 'c');
      // süllyedés méretvonala középen és a sávon kívül
      ctx.font = F(600, 11.5, 1);
      const pill = (t, x, y, c) => { if (!mode) { const tw = ctx.measureText(t).width + 12; ctx.fillStyle = col.card; ctx.globalAlpha = 0.93; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 12, tw, 17, 6); ctx.fill(); ctx.globalAlpha = 1; } txt(ctx, t, x, y, c, 'c'); };
      pill(`e = ${fmt(e * 1000, 1)} mm`, X(0), yS + e * ex + 20, col.k);
      const xo = a + 1; if (X(xo) < w - 40) pill(mode ? `${fmt(out1, 1)} mm` : '0 mm', X(xo), yS + sAt(xo) * ex + 20, col.ink2);
    };
    const ph = (h - 8) / 2; panel(0, ph, 'Winkler-féle rugómodell', 0);
    ctx.strokeStyle = col.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, ph + 4); ctx.lineTo(w, ph + 4); ctx.stroke();
    panel(ph + 8, ph, 'Valódi talaj (rugalmas féltér)', 1);
    setH($('#wkKpi'), `<div><small>Süllyedés a teher alatt</small><b>e = σ / c = ${fmt(e * 1000, 1)} mm</b></div><div><small>A sáv mellett 1 m‑rel: rugók</small><b>0 mm</b></div><div><small>A sáv mellett 1 m‑rel: valódi talaj</small><b>${fmt(out1, 1)} mm</b></div>`);
    setH($('#wkNote'), 'A rugók csak a teher alatt nyomódnak össze, a sáv mellett a felszín a helyén marad. A valódi talaj a teher mellett is lehajlik, és a sáv közepe jobban süllyed, mint a széle. A két képen a középső süllyedés azonos: a rugóállandót ehhez igazítottuk.');
  }
  (function wkInit() {
    if (!$('#wkCv')) return;
    [['#wkQ', 'q'], ['#wkC', 'c'], ['#wkW', 'b']].forEach(([id, key]) => { const el = $(id); el.addEventListener('input', () => { WK[key] = +el.value; rangeFill(el); wkOut(); }); });
    onVisible($('#lab-winkler'), wkOut, '600px'); window.addEventListener('themechange', () => { if ($('#wkCv').width > 300 || $('#wkKpi').__h) wkOut(); });
  })();

  /* ================= ágyazási tényező ================= */
  const BD = { u: 0.33, q: 150, Eoed: 12, imp: false };
  const Bof = u => Math.round(0.5 * Math.pow(60, u) * 20) / 20, Bsm = u => 0.5 * Math.pow(60, u);
  function bdOut() {
    const B = Bof(BD.u), o = { B, q: BD.q, Eoed: BD.Eoed * 1000 }, r0 = SZ.bedding(o), r = BD.imp ? SZ.bedding(Object.assign({ impr: { depth: 2, fac: 4 } }, o)) : r0, col = C();
    setT($('#bdBO'), `${fmt(B, 2)} m`); setT($('#bdQO'), `${fmt(BD.q, 0)} kPa`); setT($('#bdEO'), `${fmt(BD.Eoed, 0)} MPa`);
    const cv = $('#bdCv'), nar = (cv.clientWidth || 600) < 460, { ctx, w, h } = prep(cv, nar ? 1.6 : 0.66, nar ? 470 : 330, nar ? 600 : 500), hS = nar ? Math.round(h * 0.56) : h;
    // bal: metszet a határmélységgel és a feszültségek mélység szerinti ábrájával
    const sw = nar ? w : w * 0.6, D = 1, zMax = Math.max(8, r.m0 * 1.22 + D), Wv = Math.max(8, 2.3 * B), sc = Math.min((sw - 24) / Wv, (hS - 44) / zMax), cx = sw * 0.42, yG = 30, Y = z => yG + (D + z) * sc;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, sw, hS); ctx.clip();
    ctx.fillStyle = soilPat(ctx, 'k'); ctx.fillRect(0, yG, sw, hS - yG); ctx.fillStyle = col.card; ctx.globalAlpha = 0.45; ctx.fillRect(0, yG, sw, hS - yG); ctx.globalAlpha = 1;
    if (BD.imp) { ctx.fillStyle = soilPat(ctx, 's'); const xa = cx - B / 2 * sc - 0.6 * sc, xb = cx + B / 2 * sc + 0.6 * sc; ctx.fillRect(xa, Y(0), xb - xa, 2 * sc); ctx.strokeStyle = col.ok; ctx.lineWidth = 1.5; ctx.strokeRect(xa, Y(0), xb - xa, 2 * sc); }
    // az összenyomódó zóna a határmélységig
    ctx.fillStyle = col.k + '2e'; ctx.fillRect(cx - B / 2 * sc, Y(0), B * sc, r.m0 * sc);
    ctx.strokeStyle = isDark() ? '#7fae4a' : '#3d5a1f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, yG); ctx.lineTo(sw, yG); ctx.stroke();
    const cc = concrete(ctx), hf = Math.max(5, 0.5 * sc); ctx.fillStyle = cc.fill; ctx.fillRect(cx - B / 2 * sc, Y(0) - hf, B * sc, hf); ctx.strokeStyle = cc.edge; ctx.lineWidth = 1.4; ctx.strokeRect(cx - B / 2 * sc, Y(0) - hf, B * sc, hf);
    for (let k = 0; k <= 4; k++) { const xx = cx - B / 2 * sc + B * sc * k / 4; arrow(ctx, xx, 6, xx, Y(0) - hf - 1, col.bad, 1.4); }
    // határmélység
    ctx.setLineDash([8, 5]); ctx.strokeStyle = col.k; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(6, Y(r.m0)); ctx.lineTo(sw - 6, Y(r.m0)); ctx.stroke(); ctx.setLineDash([]);
    // feszültségek a tengelyben: Δσ_z (teher) és 0,2·σ_0 (az önsúlyfeszültség ötöde)
    const xs = cx + B / 2 * sc + 14, sS = Math.min(sw - xs - 10, 150) / BD.q;
    ctx.strokeStyle = col.ink3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(xs, Y(0)); ctx.lineTo(xs, Y(zMax - D)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xs, Y(0)); ctx.lineTo(xs + BD.q * sS, Y(0)); for (let z = 0.05; z < zMax; z += 0.1) ctx.lineTo(xs + r.sz(z) * sS, Y(z)); ctx.lineTo(xs, Y(zMax)); ctx.closePath(); ctx.fillStyle = col.bad + '26'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(xs + BD.q * sS, Y(0)); for (let z = 0.05; z < zMax; z += 0.1) ctx.lineTo(xs + r.sz(z) * sS, Y(z)); ctx.strokeStyle = col.bad; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xs + 0.2 * 19 * D * sS, Y(0)); ctx.lineTo(xs + 0.2 * 19 * zMax * sS, Y(zMax - D)); ctx.strokeStyle = col.ink2; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(xs + r.sz(r.m0) * sS, Y(r.m0), 4.5, 0, 7); ctx.fillStyle = col.k; ctx.fill();
    ctx.restore();
    ctx.font = F(600, 11.5, 1); txt(ctx, `határmélység: m_0 = ${fmt(r.m0, 1)} m`, 10, Y(r.m0) - 7, col.k, 'l');
    txt(ctx, 'Δσ_z', Math.min(xs + BD.q * sS + 6, sw - 36), Y(0) + 14, col.bad, 'l'); txt(ctx, dc('0,2·σ_0'), Math.min(xs + 0.2 * 19 * zMax * sS + 4, sw - 50), Y(zMax - D) - 6, col.ink2, 'l');
    ctx.font = F(600, 11.5, 1); txt(ctx, `B = ${fmt(B, 2)} m`, clamp(cx, 46, sw - 46), Y(0) + 16, col.ink, 'c');
    // jobb: c az alapszélesség függvényében (logaritmikus B-tengely)
    const gx0 = nar ? 46 : sw + 46, gx1 = w - 12, gy0 = nar ? hS + 34 : 26, gy1 = h - 34, cu = u => { const bb = Bsm(u), o2 = { B: bb, q: BD.q, Eoed: BD.Eoed * 1000 }; return [SZ.bedding(o2).c / 1000, SZ.bedding(Object.assign({ impr: { depth: 2, fac: 4 } }, o2)).c / 1000]; };
    const key = `${BD.q}|${BD.Eoed}`; if (bdOut.key !== key) { bdOut.key = key; bdOut.curve = []; for (let i = 0; i <= 40; i++) bdOut.curve.push(cu(i / 40)); }
    const cmax = Math.max(...bdOut.curve.map(v => BD.imp ? v[1] : v[0])) * 1.08, GX = u => gx0 + (gx1 - gx0) * u, GY = c => gy1 - (gy1 - gy0) * Math.min(1, c / cmax);
    ctx.strokeStyle = col.ink3; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
    ctx.font = F(500, 10.5, 1); [0.5, 1, 2, 5, 10, 30].forEach(bb => { const u = Math.log(bb / 0.5) / Math.log(60); ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(GX(u), gy1); ctx.lineTo(GX(u), gy1 + 4); ctx.stroke(); txt(ctx, String(bb).replace('.', EN ? '.' : ','), GX(u), gy1 + 16, col.ink3, 'c', 1); });
    [0, 0.5, 1].forEach(fr => { const cvv = cmax * fr / 1.08; txt(ctx, fmt(cvv, cvv < 10 ? 1 : 0), gx0 - 6, GY(cvv) + 4, col.ink3, 'r', 1); });
    const line = (ix, c2, dash) => { ctx.beginPath(); bdOut.curve.forEach((v, i) => { i ? ctx.lineTo(GX(i / 40), GY(v[ix])) : ctx.moveTo(GX(i / 40), GY(v[ix])); }); ctx.strokeStyle = c2; ctx.lineWidth = 2.2; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]); };
    if (BD.imp) { line(0, col.ink3, [5, 4]); line(1, col.ok); } else line(0, col.k);
    ctx.beginPath(); ctx.arc(GX(BD.u), GY(r.c / 1000), 6, 0, 7); ctx.fillStyle = BD.imp ? col.ok : col.k; ctx.fill(); ctx.strokeStyle = col.card; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = F(600, 11.5, 0); txt(ctx, 'c, MN/m³', gx0 - 34, gy0 - 10, col.ink2, 'l'); txt(ctx, 'B, m →', gx1, gy1 + 30, col.ink2, 'r');
    ctx.font = F(700, 12, 1); txt(ctx, `${fmt(r.c / 1000, r.c < 1e4 ? 2 : 1)}`, clamp(GX(BD.u) + 10, gx0 + 20, gx1 - 30), GY(r.c / 1000) - 10, BD.imp ? col.ok : col.k, 'l');
    setH($('#bdKpi'), `<div><small>Határmélység</small><b>m<sub>0</sub> = ${fmt(r.m0, 1)} m</b></div><div><small>Süllyedés</small><b>s = ${fmt(r.s * 1000, 0)} mm</b></div><div><small>Ágyazási tényező</small><b>c = σ / s = ${fmt(r.c / 1000, r.c < 1e4 ? 2 : 1)} MN/m³</b></div>`);
    setH($('#bdNote'), BD.imp ? `A felső 2 m cseréje az ágyazási tényezőt ${fmt(r.c / r0.c, 2)}-szorosára növeli. ${r.c / r0.c > 1.5 ? 'Keskeny alapnál a határmélység nagy része a javított zónába esik, ezért sokat számít.' : 'Széles alapnál a süllyedés nagy részét a mélyebb, érintetlen rétegek adják, ezért alig számít.'}` : 'A határmélység ott van, ahol a teherből származó Δσ<sub>z</sub> feszültség az önsúlyfeszültség ötödére csökken. A süllyedést eddig a mélységig összegezzük; az ágyazási tényező a talpfeszültség és a süllyedés hányadosa.');
  }
  (function bdInit() {
    if (!$('#bdCv')) return;
    [['#bdB', 'u'], ['#bdQ', 'q'], ['#bdE', 'Eoed']].forEach(([id, key]) => { const el = $(id); el.addEventListener('input', () => { BD[key] = +el.value; rangeFill(el); bdOut(); }); });
    $('#bdImp').addEventListener('change', e => { BD.imp = e.target.checked; bdOut(); });
    onVisible($('#lab-agyazas'), bdOut, '600px'); window.addEventListener('themechange', () => { if ($('#bdKpi').__h) bdOut(); });
  })();

  /* ================= magasságtervező ================= */
  const MGC = [
    { v: 'a', t: 'Beton, tömör szemcsés vagy kemény kötött talaj', r: 2, kh: '1 : 2', soil: 'kavics', rc: 0 },
    { v: 'b', t: 'Beton, szemcsés vagy gyúrható kötött talaj', r: 1.5, kh: '1 : 1,5', soil: 'homok', rc: 0 },
    { v: 'c', t: 'Beton, kis teherbírású talaj', r: 1, kh: '1 : 1', soil: 'iszap', rc: 0 },
    { v: 'd', t: 'Vasalt beton, pecsétnyomásra vasalva', r: 0.75, kh: 'közbenső', soil: 'homok', rc: 1 },
    { v: 'e', t: 'Hajlított vasbeton alaptest', r: 0.5, kh: '2 : 1', soil: 'homok', rc: 2 }
  ];
  const MG = { c: 'a', B: 1.2, b: 0.38 };
  function mgOut() {
    const K = MGC.find(x => x.v === MG.c), k = Math.max(0, (MG.B - MG.b) / 2), up5 = v => Math.ceil(v * 20 - 1e-9) / 20;
    let hh = up5(K.r * k), note = ''; const minH = K.rc === 2 ? Math.max(0.3, up5(MG.B / 10)) : 0.5;
    if (hh < minH) { hh = minH; note = K.rc === 2 ? 'itt a szerkesztési legkisebb magasság a mértékadó' : 'itt a legkisebb alapmagasság (50 cm) a mértékadó'; }
    SZS.mg = { K, k, h: hh, B: MG.B, b: MG.b };
    setT($('#mgBO'), `${fmt(MG.B * 100, 0)} cm`); setT($('#mgbO'), `${fmt(MG.b * 100, 0)} cm`);
    setH($('#mgKpi'), `<div><small>Kinyúlás</small><b>k = (B − b) / 2 = ${fmt(k * 100, 0)} cm</b></div><div><small>Arány</small><b>k : h = ${dc(K.kh)}</b></div><div><small>Alapmagasság</small><b>h ${K.rc ? '≈' : '≥'} ${fmt(hh * 100, 0)} cm</b></div><div><small>Beton</small><b>legalább ${K.rc ? 'C16/20' : 'C12/15'}</b></div>`);
    const v = $('#mgVerd'), cn = 'verdict ' + (K.rc ? 'warn' : 'ok'); if (v.className !== cn) v.className = cn;
    setH(v, `<span>${K.rc === 2 ? 'Kiinduló érték: a végleges magasságot és a vasalást hajlításra és nyírásra kell méretezni.' : K.rc === 1 ? 'A vasalatlan és a hajlított vasbeton alap közötti magasság; a vasalás a pecsétnyomásból számítható.' : `Vasalatlan beton: h = ${fmt(K.r, K.r % 1 ? 1 : 0)} · k.`}${note ? ' Megjegyzés: ' + note + '.' : ''}</span>`);
    // rajz
    const svg = $('#mgSvg'); svg.innerHTML = ''; const { f } = soilDefs(svg), g = S('g', {}, svg), W = 720, cx = 330, yG = 120;
    const sc = Math.min(230, 520 / MG.B, 230 / hh), Bp = MG.B * sc, bp = MG.b * sc, hp = hh * sc, kp = k * sc, yT = yG + 26, yB = yT + hp, x0 = cx - Bp / 2, x1 = cx + Bp / 2;
    S('rect', { x: 0, y: yG, width: W, height: 440 - yG, fill: f(K.soil), opacity: 0.5 }, g);
    S('line', { x1: 0, y1: yG, x2: W, y2: yG, stroke: '#3d5a1f', 'stroke-width': 3 }, g);
    S('rect', { x: cx - bp / 2, y: 30, width: bp, height: yT - 30, fill: f('tegla'), style: 'stroke:var(--ink);stroke-width:1.5' }, g);
    S('rect', { x: x0, y: yT, width: Bp, height: hp, fill: f('beton'), style: 'stroke:var(--ink);stroke-width:2' }, g);
    if (K.rc) { for (let i = 0; i < Math.max(4, Math.round(Bp / 34)); i++) S('circle', { cx: x0 + 14 + (Bp - 28) * i / (Math.max(4, Math.round(Bp / 34)) - 1), cy: yB - 12, r: 3.2, style: 'fill:var(--ink)' }, g); S('line', { x1: x0 + 8, y1: yB - 18, x2: x1 - 8, y2: yB - 18, style: 'stroke:var(--ink);stroke-width:2.4' }, g); }
    // mértékadó keresztmetszet a fal síkjában
    S('line', { x1: cx + bp / 2, y1: yT - 16, x2: cx + bp / 2, y2: yB + 16, style: 'stroke:var(--bad);stroke-width:1.6;stroke-dasharray:7 4' }, g);
    S('text', { x: cx + bp / 2 + 8, y: yT + 18, class: 't-s t-halo t-hb', style: 'fill:var(--bad)', text: 'mértékadó keresztmetszet' }, g);
    // talpfeszültség alulról
    const nA = Math.max(5, Math.round(Bp / 46)); for (let i = 0; i < nA; i++) { const xx = x0 + 10 + (Bp - 20) * i / (nA - 1); S('line', { x1: xx, y1: yB + 44, x2: xx, y2: yB + 6, style: 'stroke:var(--k);stroke-width:1.6', 'marker-end': f('arrk') }, g); }
    S('line', { x1: x0, y1: yB + 44, x2: x1, y2: yB + 44, style: 'stroke:var(--k);stroke-width:1.6' }, g);
    S('text', { x: x0 - 8, y: yB + 34, 'text-anchor': 'end', class: 't-s t-halo t-hb', style: 'fill:var(--k)', text: 'talpfeszültség' }, g);
    dimLine(g, x0, yB + 70, x1, yB + 70, `B = ${fmt(MG.B * 100, 0)} cm`, { dy: 16 });
    if (kp > 26) dimLine(g, cx + bp / 2, yT - 40, x1, yT - 40, `k = ${fmt(k * 100, 0)} cm`, { dy: -6 });
    dimLine(g, cx - bp / 2, 20, cx + bp / 2, 20, `b = ${fmt(MG.b * 100, 0)} cm`, { dy: -6 });
    dimLine(g, x1 + 30, yT, x1 + 30, yB, `h = ${fmt(hh * 100, 0)} cm`, { dx: 9 });
    emit('mg');
  }
  (function mgInit() {
    if (!$('#mgSvg')) return;
    const box = $('#mgCase'); MGC.forEach(c => { const b = H('button', { type: 'button', text: c.t }, box); b.dataset.v = c.v; if (c.v === MG.c) b.classList.add('on'); });
    bindSeg(box, v => { MG.c = v; mgOut(); });
    [['#mgB', 'B'], ['#mgb', 'b']].forEach(([id, key]) => { const el = $(id); el.addEventListener('input', () => { MG[key] = +el.value; rangeFill(el); mgOut(); }); });
    mgOut();
  })();

  // nézetváltó: 3D modell vagy 2D metszet (a 3D nézetet az s3d_szerk.js kapcsolja be, ha a WebGL elérhető)
  function setView(lab, v) {
    const d3 = $('#' + lab + '3d'), d2 = $('#' + lab + '2dWrap'); if (!d3 || !d2) return;
    d3.style.display = v === '3d' ? '' : 'none'; d2.style.display = v === '2d' ? '' : 'none'; setSeg($('#' + lab + 'View'), v);
    if (v === '2d') ({ rg: rgOut, pl: plOut, mg: mgOut })[lab](); else emit(lab);
  }
  window.SZVIEW = setView;
  $$('.szview', sec).forEach(seg => bindSeg(seg, v => setView(seg.dataset.lab, v)));
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (SZS.rg) rgOut(); if (SZS.pl) plOut(); if ($('#wkKpi').__h) wkOut(); if ($('#bdKpi').__h) bdOut(); minis(); }, 150); });
});
onReady(() => renderQuiz($('#quiz7'), QUIZ.q7));
