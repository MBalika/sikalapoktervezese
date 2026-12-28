/* ===== 3D: szerkezeti méretezés – talpfeszültség-test a merev sávalap és a lemez alatt, magassági méretezés ===== */
(function szerk3D() {
  if (typeof SZS === 'undefined') return;
  const sec = document.getElementById('szerk'); if (!sec) return;
  const KCOL = () => new THREE.Color(cssv('--k', sec) || '#8b46b3');
  // hasáb két törtvonal (felső és alsó) között, a z irányban kihúzva; col: csúcsonkénti szín (0..1 érték a magasság szerint)
  function prism(xs, yTop, yBot, z0, z1, mat, shade) {
    const n = xs.length, pos = [], colr = [], idx = [], c0 = new THREE.Color(), base = shade ? shade.base : null;
    const push = (x, y, z, t) => { pos.push(x, y, z); if (base) { c0.copy(base).lerp(shade.to, t); colr.push(c0.r, c0.g, c0.b); } };
    const tOf = i => shade ? clamp((yTop[i] - yBot[i]) / shade.max, 0, 1) : 0;
    for (let i = 0; i < n; i++) { push(xs[i], yTop[i], z0, 0.15); push(xs[i], yBot[i], z0, tOf(i)); push(xs[i], yTop[i], z1, 0.15); push(xs[i], yBot[i], z1, tOf(i)); }
    for (let i = 0; i < n - 1; i++) { const a = i * 4, b = a + 4;
      idx.push(a, a + 1, b + 1, a, b + 1, b);             // elöl
      idx.push(a + 2, b + 3, a + 3, a + 2, b + 2, b + 3); // hátul
      idx.push(a + 1, a + 3, b + 3, a + 1, b + 3, b + 1); // alul
      idx.push(a, b + 2, a + 2, a, b, b + 2);             // felül
    }
    idx.push(0, 2, 3, 0, 3, 1); const e = (n - 1) * 4; idx.push(e, e + 1, e + 3, e, e + 3, e + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (base) g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = false; m.receiveShadow = false; return m;
  }
  const outline = (xs, ys, z, color, dashed) => { const pts = xs.map((x, i) => new THREE.Vector3(x, ys[i], z)); const g = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.Line(g, dashed ? new THREE.LineDashedMaterial({ color, dashSize: 0.12, gapSize: 0.09 }) : new THREE.LineBasicMaterial({ color })); if (dashed) l.computeLineDistances(); return l; };
  const pressMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, transparent: true, opacity: 0.93, side: THREE.DoubleSide, emissive: KCOL(), emissiveIntensity: 0.12 });
  const shadeOf = max => { const k = KCOL(); return { base: k.clone().lerp(new THREE.Color(0xffffff), 0.55), to: k.clone().multiplyScalar(0.85), max }; };
  const concMat = (rx, ry) => stdMat(0xffffff, { map: matTex('beton', [rx || 2, ry || 1]) });
  const brickMat = (rx, ry) => stdMat(0xffffff, { map: matTex('tegla', [Math.max(1, Math.round(rx)), Math.max(1, Math.round(ry))]) });

  function mount(lab, opt, buildStatic, buildDyn, keyOf) {
    const el = document.getElementById(lab + '3d'), host = document.getElementById('lab-' + opt.host); if (!el || !host) return;
    let st = null, stat = null, dyn = null, key = '', raf = 0, dead = false;
    function ensure() {
      if (st || dead) return !!st;
      try { el.style.display = ''; st = makeStage(el, Object.assign({ shadows: false, minDist: 2, maxDist: 60, maxPolar: Math.PI * 0.6, fitAspect: 1.35 }, opt.stage)); }
      catch (e) { dead = true; el.style.display = 'none'; return false; }
      stat = new THREE.Group(); dyn = new THREE.Group(); st.scene.add(stat, dyn); st.L = {};
      if (typeof window.SZVIEW === 'function') window.SZVIEW(lab, '3d');
      return true;
    }
    function build() {
      raf = 0; const S = SZS[lab]; if (!S || !st || el.style.display === 'none') return;
      const k = keyOf(S) + '|' + (isDark() ? 'd' : 'l');
      if (k !== key) { key = k; disposeGroup(stat); buildStatic(S, stat, st); }
      disposeGroup(dyn); buildDyn(S, dyn, st); st.kick(); st.renderer.render(st.scene, st.camera);
    }
    const req = () => { if (!raf) raf = requestAnimationFrame(build); };
    onVisible(host, () => { if (ensure()) req(); }, '500px');
    window.addEventListener('szerk', e => { if (e.detail && e.detail.lab === lab && st) req(); });
    window.addEventListener('themechange', () => { if (st) req(); });
  }
  const lbl = (st, id, text, cls, x, y, z) => { const L = st.L[id] || (st.L[id] = st.label(text, cls, [x, y, z])); L.set(text); L.pos.set(x, y, z); L.show = true; return L; };
  const hide = (st, ids) => ids.forEach(id => { if (st.L[id]) st.L[id].show = false; });

  /* ---- merev sávalap ---- */
  mount('rg', { host: 'talp', stage: { pos: [5.6, 2.3, 8.2], target: [0, -1.1, -1.6] } },
    (S, g) => {
      const P = S.P, W = 3.4, Hd = Math.max(3.3, P.t + 2.3), Lz = 3.6, kind = P.soil === 'k' ? 'agyag' : 'homok';
      g.add(soilBlock([{ kind, top: 0, bot: -Hd, topColor: 1 }], -W, W, -Lz, 0, { opacity: 0.5 }));
      const hf = 0.5, yB = -P.t, fb = boxAt(P.B, hf, Lz + 0.04, 0, yB + hf / 2, -Lz / 2, concMat(2, 1)); edges(fb, 0x1b221e, 0.4); g.add(fb);
      const wh = 1.25 - (yB + hf), wl = boxAt(0.38, wh, Lz + 0.04, 0, yB + hf + wh / 2, -Lz / 2, brickMat(Lz / 0.9, wh / 0.45)); edges(wl, 0x1b221e, 0.35); g.add(wl);
    },
    (S, g, st) => {
      const P = S.P, Lz = 3.6, yB = -P.t, hmax = 1.9 - 0.3 * Math.max(0, P.t - 1), ks = hmax / Math.max(...S.lim, ...S.res.p), n = S.x.length, hw = S.dx / 2;
      const xs = [-P.B / 2], pp = [S.res.p[0]]; for (let i = 0; i < n; i++) { xs.push(S.x[i]); pp.push(S.res.p[i]); } xs.push(P.B / 2); pp.push(S.res.p[n - 1]);
      const top = xs.map(() => yB - 0.004), bot = pp.map(v => yB - 0.004 - v * ks);
      g.add(prism(xs, top, bot, 0.02, -Lz, pressMat(), shadeOf(hmax)));
      g.add(outline(xs, bot, 0.03, 0x1b221e));
      g.add(outline(S.x, S.lim.map(v => yB - Math.min(v * ks, hmax + 0.05)), 0.035, isDark() ? 0xd0d6d0 : 0x47524b, true));
      // megfolyt szakaszok a talp élén
      const red = new THREE.MeshBasicMaterial({ color: 0xd23f2a });
      for (let i = 0; i < n; i++) if (S.res.st[i] === 1) { const m = new THREE.Mesh(new THREE.BoxGeometry(S.dx, 0.05, 0.08), red); m.position.set(S.x[i], yB - 0.02, 0.06); g.add(m); }
      const len = 0.6 + 0.9 * P.lam, ar = arrow3(len, 0xd23f2a, 0.07); ar.position.set(S.e, 1.3, -Lz / 2); g.add(ar);
      lbl(st, 'v', `V = ${fmt(S.V, 0)} kN/m`, 'bad', S.e + 0.9, 1.45 + len * 0.5, -Lz / 2);
      const im = S.res.p.indexOf(Math.max(...S.res.p));
      lbl(st, 'p', `talpfeszültség: legfeljebb ${fmt(S.res.p[im], 0)} kPa`, 'k', S.x[im], yB - S.res.p[im] * ks - 0.25, 0.1);
    },
    S => `${S.P.soil}|${S.P.B}|${S.P.t}`);

  /* ---- hajlékony lemez ---- */
  mount('pl', { host: 'lemez2', stage: { pos: [8.5, 5.2, 14.5], target: [0, -0.9, -2.6], fitAspect: 1.5 } },
    (S, g) => { g.add(soilBlock([{ kind: 'agyag', top: -0.02, bot: -4.6, topColor: 1 }], -7.6, 7.6, -5.2, 0, { opacity: 0.5 })); },
    (S, g, st) => {
      const P = S.P, R = S.res, sc = 12.4 / P.L, Lz = 5.2, n = R.x.length, th = Math.max(0.08, P.h * sc);
      const wmin = Math.min(...R.w), dwm = Math.max(...R.w) - wmin, kk = 0.55 / Math.max(dwm, 0.025);
      const xs = [], yb = [];
      for (let i = 0; i < n; i++) { const x = (R.x[i] + (i === 0 ? -R.dx / 2 : i === n - 1 ? R.dx / 2 : 0)) * sc; xs.push(x); yb.push(-0.02 - (R.w[i] - wmin) * kk); }
      const slab = prism(xs, yb.map(v => v + th), yb, 0.03, -Lz - 0.03, concMat(6, 2)); g.add(slab);
      g.add(outline(xs, yb.map(v => v + th), 0.04, 0x1b221e)); g.add(outline(xs, yb, 0.04, 0x1b221e));
      const kp = Math.min(1.7 / 260, 3.2 / Math.max(...R.p)), bot = yb.map((v, i) => v - 0.006 - R.p[i] * kp);
      g.add(prism(xs, yb.map(v => v - 0.006), bot, 0.02, -Lz, pressMat(), shadeOf(1.7)));
      g.add(outline(xs, bot, 0.03, 0x1b221e));
      g.add(outline([xs[0], xs[n - 1]], [yb[0] - 0.006 - 100 * kp, yb[n - 1] - 0.006 - 100 * kp], 0.05, isDark() ? 0xd0d6d0 : 0x47524b, true));
      const yAt = xx => { const f = (xx + P.L / 2) / R.dx - 0.5, i0 = clamp(Math.floor(f), 0, n - 2), t = clamp(f - i0, 0, 1); return yb[i0] * (1 - t) + yb[i0 + 1] * t + th; };
      const cols = S.ld.P, wh = 2.3;
      if (S.ld.q) { const m = new THREE.Mesh(new THREE.BoxGeometry(P.L * sc, 0.16, Lz), new THREE.MeshStandardMaterial({ color: 0xd23f2a, transparent: true, opacity: 0.35 })); m.position.set(0, th + 0.75, -Lz / 2); g.add(m); for (let k = 0; k <= 8; k++) { const a = arrow3(0.62, 0xd23f2a, 0.04); a.position.set((-0.5 + k / 8) * P.L * sc * 0.96, th + 0.03, -0.25); g.add(a); } }
      cols.forEach((c, i) => { const x = c.x * sc, y0 = yAt(c.x), wl = boxAt(0.3, wh, Lz, x, y0 + wh / 2, -Lz / 2, brickMat(Lz / 0.9, wh / 0.45)); edges(wl, 0x1b221e, 0.3); g.add(wl);
        const Pv = R.Pc[i], len = clamp(0.5 + 1.0 * Pv / (S.tot / cols.length), 0.35, 2.4); if (Pv > 1) { const a = arrow3(len, 0xd23f2a, 0.06 + 0.03 * Pv / (S.tot / cols.length)); a.position.set(x, y0 + wh + (S.rb ? 0.36 : 0.05), -Lz / 2); g.add(a); } });
      if (S.rb && cols.length > 1) {                    // merev épület: födémek és véglapok kötik össze a falakat
        const xa = cols[0].x * sc - 0.15, xb = cols[cols.length - 1].x * sc + 0.15, y0 = Math.max(...cols.map(c => yAt(c.x))), cm = stdMat(KCOL().getHex(), { transparent: true, opacity: 0.42, roughness: 0.6 });
        [wh, wh * 0.5].forEach(yy => { const f = boxAt(xb - xa, 0.14, Lz, (xa + xb) / 2, y0 + yy, -Lz / 2, stdMat(KCOL().getHex(), { roughness: 0.6 })); g.add(f); });
        const back = boxAt(xb - xa, wh, 0.1, (xa + xb) / 2, y0 + wh / 2, -Lz + 0.05, cm); g.add(back);
        lbl(st, 'b', 'merev épület', 'k', 0, y0 + wh + 0.55, -Lz / 2 - 1.2);
      } else hide(st, ['b']);
      const im = R.p.indexOf(Math.max(...R.p));
      lbl(st, 'p', `talpfeszültség: ${fmt(Math.min(...R.p), 0)}–${fmt(R.p[im], 0)} kPa`, 'k', xs[Math.round(n * 0.3)], bot[Math.round(n * 0.3)] - 0.3, 0.1);
    },
    S => 'pl');

  /* ---- a k : h arány öt esete egymás mellett (magyarázó ábra a táblázathoz) ---- */
  (function khFigure() {
    const el = document.getElementById('kh3d'), host = document.getElementById('lab-khfig'); if (!el || !host) return;
    let st = null, grp = null, dead = false, key = '';
    const CASES = [
      { r: 2, soil: 'kavics', p: 0.78, rc: 0, kh: '1 : 2', hl: 'h ≥ 2 · k', cap: 'tömör vagy kemény talaj' },
      { r: 1.5, soil: 'homok', p: 0.58, rc: 0, kh: '1 : 1,5', hl: 'h ≥ 1,5 · k', cap: 'közepes talaj' },
      { r: 1, soil: 'iszap', p: 0.38, rc: 0, kh: '1 : 1', hl: 'h ≥ k', cap: 'kis teherbírású talaj' },
      { r: 0.75, soil: 'homok', p: 0.58, rc: 1, kh: 'közbenső', hl: '', cap: 'pecsétnyomásra vasalva' },
      { r: 0.5, soil: 'homok', p: 0.58, rc: 2, kh: '2 : 1', hl: 'h ≈ k / 2', cap: 'hajlított vasbeton' }
    ];
    const dcx = t => EN ? t.replace(/(\d),(\d)/g, '$1.$2') : t;
    function build() {
      const k2 = (isDark() ? 'd' : 'l') + (el.clientWidth < 620 ? 'n' : 'w'); if (k2 === key) return; key = k2;
      disposeGroup(grp); Object.values(st.L).forEach(L => { L.show = false; });
      const nar = el.clientWidth < 620, k = 0.66, b = 0.62, B = b + 2 * k, Lz = 1.7, step = nar ? 2.12 : 2.75, yT = -0.1, Hd = 2 * k + 1.25, wh = 1.15, kc = KCOL().getHex();
      const steel = new THREE.MeshStandardMaterial({ color: 0x2a2f2c, metalness: 0.6, roughness: 0.4 }), red = new THREE.MeshBasicMaterial({ color: 0xd23f2a }), ink = new THREE.MeshBasicMaterial({ color: isDark() ? 0xe6ebe6 : 0x1b221e });
      CASES.forEach((c, i) => {
        const x0 = (i - 2) * step, h = c.r * k, yB = yT - h, W = step / 2 - 0.06, g = new THREE.Group(); g.position.x = x0; grp.add(g);
        g.add(soilBlock([{ kind: c.soil, top: 0, bot: -Hd, topColor: 1 }], -W, -B / 2, -Lz, 0)); g.add(soilBlock([{ kind: c.soil, top: 0, bot: -Hd, topColor: 1 }], B / 2, W, -Lz, 0));
        g.add(soilBlock([{ kind: c.soil, top: yB, bot: -Hd }], -B / 2, B / 2, -Lz, 0));
        const fb = boxAt(B, h, Lz + 0.06, 0, yT - h / 2, -Lz / 2 + 0.03, concMat(2, 1)); edges(fb, 0x1b221e, 0.45); g.add(fb);
        const wl = boxAt(b, wh, Lz + 0.06, 0, yT + wh / 2, -Lz / 2 + 0.03, brickMat(Lz / 0.9, wh / 0.45)); edges(wl, 0x1b221e, 0.35); g.add(wl);
        if (c.rc) { const nb = c.rc === 2 ? 7 : 4; for (let j = 0; j < nb; j++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12), steel); r.rotation.x = Math.PI / 2; r.position.set(-B / 2 + 0.12 + (B - 0.24) * j / (nb - 1), yB + 0.09, 0.075); g.add(r); } g.add(boxAt(B - 0.16, 0.03, 0.03, 0, yB + 0.14, 0.075, steel)); }
        // talpfeszültség alulról: a nyíl hossza a megengedett talpfeszültséggel arányos
        const na = 5; for (let j = 0; j < na; j++) { const a = arrow3(c.p, kc, 0.035); a.rotation.z = Math.PI; a.position.set(-B / 2 + 0.1 + (B - 0.2) * j / (na - 1), yB - 0.02, 0.12); g.add(a); }
        g.add(boxAt(B, 0.028, 0.028, 0, yB - c.p - 0.04, 0.12, new THREE.MeshBasicMaterial({ color: kc })));
        // méretvonalak: k a kinyúlás fölött, h az alaptest jobb oldalán
        g.add(boxAt(k, 0.03, 0.03, b / 2 + k / 2, yT + 0.16, 0.1, red)); [b / 2, B / 2].forEach(xx => g.add(boxAt(0.03, 0.16, 0.03, xx, yT + 0.16, 0.1, red)));
        g.add(boxAt(0.03, h, 0.03, B / 2 + 0.16, yT - h / 2, 0.1, ink)); [yT, yB].forEach(yy => g.add(boxAt(0.16, 0.03, 0.03, B / 2 + 0.16, yy, 0.1, ink)));
        lbl(st, 'r' + i, c.rc === 1 ? (nar ? 'köztes' : c.kh) : nar ? dcx(c.kh) : `k : h = ${dcx(c.kh)}`, 'k', x0, yT + wh + 0.34, -Lz / 2);
        if (!nar || !i) lbl(st, 'k' + i, 'k', 'bad', x0 + b / 2 + k / 2, yT + 0.4, 0.12);
        if (nar) lbl(st, 'h' + i, c.rc === 1 ? 'h' : dcx(c.hl).replace(/ /g, ''), '', x0, yB - c.p - 0.38, 0.14); else lbl(st, 'h' + i, c.rc === 1 ? 'h' : dcx(c.hl), '', x0 + B / 2 + 0.62, yT - h / 2, 0.12);
        if (!nar) lbl(st, 'c' + i, c.cap, '', x0, -Hd - 0.3, 0.1);
      });
      st.kick(); st.renderer.render(st.scene, st.camera);
    }
    function ensure() {
      if (st || dead) return !!st;
      try { st = makeStage(el, Object.assign({ shadows: false, minDist: 3, maxDist: 60, maxPolar: Math.PI * 0.6 }, el.clientWidth < 620 ? { pos: [0.9, 2.2, 7.3], target: [0, -0.8, -0.6], fitAspect: 2.5, fitPow: 1 } : { pos: [1.5, 2.7, 9.4], target: [0, -0.7, -0.6], fitAspect: 2.5, fitPow: 1 })); }
      catch (e) { dead = true; host.style.display = 'none'; return false; }
      grp = new THREE.Group(); st.scene.add(grp); st.L = {}; return true;
    }
    onVisible(host, () => { if (ensure()) requestAnimationFrame(build); }, '500px');
    window.addEventListener('themechange', () => { if (st) requestAnimationFrame(build); });
    let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (st) build(); }, 200); });
  })();

  /* ---- magassági méretezés ---- */
  mount('mg', { host: 'magassag', stage: { pos: [4.6, 2.5, 6.4], target: [0, -0.35, -1.2], fitAspect: 1.3 } },
    (S, g, st) => {
      const z = 2.2, B = S.B * z, b = S.b * z, h = S.h * z, k = S.k * z, Lz = 3.2, W = Math.max(2.6, B / 2 + 1.1), yT = -0.12, yB = yT - h, Hd = h + 1.5;
      const kind = { kavics: 'kavics', homok: 'homok', iszap: 'iszap' }[S.K.soil] || 'homok';
      // talaj két oldalt és az alap alatt (az alaptest helye kimarad, hogy a metszet tiszta legyen)
      g.add(soilBlock([{ kind, top: 0, bot: -Hd, topColor: 1 }], -W, -B / 2, -Lz, 0)); g.add(soilBlock([{ kind, top: 0, bot: -Hd, topColor: 1 }], B / 2, W, -Lz, 0));
      g.add(soilBlock([{ kind, top: yB, bot: -Hd }], -B / 2, B / 2, -Lz, 0));
      const fb = boxAt(B, h, Lz + 0.06, 0, yT - h / 2, -Lz / 2 + 0.03, concMat(2, 1)); edges(fb, 0x1b221e, 0.45); g.add(fb);
      const wh = 2.0, wl = boxAt(b, wh, Lz + 0.06, 0, yT + wh / 2, -Lz / 2 + 0.03, brickMat(Lz / 0.9, wh / 0.45)); edges(wl, 0x1b221e, 0.35); g.add(wl);
      if (S.K.rc) { const steel = new THREE.MeshStandardMaterial({ color: 0x2a2f2c, metalness: 0.6, roughness: 0.4 }); const nb = Math.max(4, Math.round(B / 0.35)); for (let i = 0; i < nb; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), steel); r.rotation.x = Math.PI / 2; r.position.set(-B / 2 + 0.14 + (B - 0.28) * i / (nb - 1), yB + 0.12, 0.075); g.add(r); } const bar = boxAt(B - 0.2, 0.035, 0.03, 0, yB + 0.17, 0.075, steel); g.add(bar); }
      // mértékadó keresztmetszet a fal síkjában
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(Lz * 0.9, h + 0.5), new THREE.MeshBasicMaterial({ color: 0xd23f2a, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })); pl.rotation.y = Math.PI / 2; pl.position.set(b / 2 + 0.004, yT - h / 2, -Lz * 0.45 + 0.1); g.add(pl);
      // talpfeszültség alulról (a metszet síkja előtt)
      const kc = KCOL().getHex(), na = Math.max(5, Math.round(B / 0.42)); for (let i = 0; i < na; i++) { const a = arrow3(0.62, kc, 0.035); a.rotation.z = Math.PI; a.position.set(-B / 2 + 0.1 + (B - 0.2) * i / (na - 1), yB - 0.02, 0.12); g.add(a); }
      const bar2 = boxAt(B, 0.03, 0.03, 0, yB - 0.66, 0.12, new THREE.MeshBasicMaterial({ color: kc })); g.add(bar2);
      lbl(st, 'k', `k = ${fmt(S.k * 100, 0)} cm`, 'bad', (b / 2 + B / 2) / 2, yT + 0.22, 0.1);
      lbl(st, 'h', `h = ${fmt(S.h * 100, 0)} cm`, '', B / 2 + 0.35, yT - h / 2, 0.1);
      lbl(st, 'B', `B = ${fmt(S.B * 100, 0)} cm`, '', 0, yB - 0.95, 0.15);
      lbl(st, 'b', `b = ${fmt(S.b * 100, 0)} cm`, '', 0, yT + wh + 0.2, 0.1);
      lbl(st, 's', 'talpfeszültség', 'k', -B / 2 - 0.5, yB - 0.4, 0.15);
      lbl(st, 'm', 'mértékadó keresztmetszet', 'bad', b / 2 + 0.05, yT - h - 0.38, -Lz * 0.55);
    },
    () => {},
    S => `${S.K.v}|${S.B}|${S.b}|${S.h}`);
})();
