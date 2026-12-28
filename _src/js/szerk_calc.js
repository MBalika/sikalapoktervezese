/* ===== 07 – Szerkezeti méretezés: számítómag (talpfeszültség, merevség, ágyazás) =====
   Síkbeli alakváltozás, 1 m hosszú sáv. A talaj rugalmas féltér (a felszín süllyedése a sávterhek hatásából),
   a szélek alatt a talaj helyi teherbírása korlátoz (képlékeny megfolyás), húzás az alapsíkon nincs.
   Mértékegységek: m, kN, kPa. */
const SZ = (() => {
  const NU = 0.3, EB = 30e6;                     // talaj Poisson-tényezője; beton rugalmassági modulusa (kPa)
  const fromOed = Eo => Eo * (1 + NU) * (1 - 2 * NU) / (1 - NU);
  // sűrű egyenletrendszer – Gauss-kiküszöbölés részleges főelemkiválasztással
  function solve(A, b) {
    const n = b.length;
    for (let c = 0; c < n; c++) {
      let p = c, mx = Math.abs(A[c][c]);
      for (let r = c + 1; r < n; r++) { const v = Math.abs(A[r][c]); if (v > mx) { mx = v; p = r; } }
      if (mx < 1e-14) return null;
      if (p !== c) { const t = A[p]; A[p] = A[c]; A[c] = t; const tb = b[p]; b[p] = b[c]; b[c] = tb; }
      const Ac = A[c], d = Ac[c];
      for (let r = c + 1; r < n; r++) {
        const Ar = A[r], f = Ar[c] / d; if (!f) continue;
        for (let k = c; k < n; k++) Ar[k] -= f * Ac[k];
        b[r] -= f * b[c];
      }
    }
    const x = new Array(n);
    for (let r = n - 1; r >= 0; r--) { let s = b[r]; const Ar = A[r]; for (let k = r + 1; k < n; k++) s -= Ar[k] * x[k]; x[r] = s / Ar[r]; }
    return x;
  }
  const grid = (L, n) => { const dx = L / n, x = []; for (let i = 0; i < n; i++) x.push(-L / 2 + (i + 0.5) * dx); return { x, dx }; };
  // a féltér hajlékonysági mátrixa: s_i = Σ F_ij·p_j (+ tetszőleges állandó)
  function flexHalf(x, dx, E) {
    const k = 2 * (1 - NU * NU) / (Math.PI * E), a = dx / 2, n = x.length;
    const g = u => { const p = u + a, m = u - a; return -((p ? p * Math.log(Math.abs(p)) : 0) - (m ? m * Math.log(Math.abs(m)) : 0)); };
    const F = [];
    for (let i = 0; i < n; i++) { const r = new Array(n); for (let j = 0; j < n; j++) r[j] = k * g(x[i] - x[j]); F.push(r); }
    return F;
  }
  // Winkler-ágyazás: s_i = p_i / c
  function flexWinkler(n, c) { const F = []; for (let i = 0; i < n; i++) { const r = new Array(n).fill(0); r[i] = 1 / c; F.push(r); } return F; }
  // szabad végű gerenda merevségi mátrixa (véges differencia): K·w = csomóponti erők
  function beamK(n, dx, EI) {
    const K = []; for (let i = 0; i < n; i++) K.push(new Array(n).fill(0));
    const f = EI / (dx * dx * dx), s = [1, -2, 1];
    for (let r = 0; r < n - 2; r++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) K[r + a][r + b] += f * s[a] * s[b];
    return K;
  }
  const matVec = (M, v) => M.map(r => { let s = 0; for (let j = 0; j < v.length; j++) s += r[j] * v[j]; return s; });

  /* ---- teherbírási tényezők és a talaj helyi teherbírása a merev sáv alatt ---- */
  function Nfac(phiDeg) {
    const ph = phiDeg * Math.PI / 180;
    if (phiDeg < 0.01) return { Nq: 1, Nc: Math.PI + 2, Ng: 0 };
    const Nq = Math.exp(Math.PI * Math.tan(ph)) * Math.pow(Math.tan(Math.PI / 4 + ph / 2), 2);
    return { Nq, Nc: (Nq - 1) / Math.tan(ph), Ng: 2 * (Nq - 1) * Math.tan(ph) };
  }
  // p_lim(x) = c·N_c + q·N_q + (a szélességi tag harang alakban elosztva); a szélesség mentén összegezve éppen R.
  // A szélességi tag a széleken zérus (ott semmi nem támasztja meg a szemcséket), középen az átlagának kétszerese.
  const BELL = 2.4, BELLAVG = 0.4986;               // ∫₀¹ (1 − u²)^2,4 du
  function plimOf(soil, B, t, x) {
    const N = Nfac(soil.phi), q = soil.gamma * t, a = 0.5 * soil.gamma * B * N.Ng / BELLAVG;
    return x.map(xi => soil.c * N.Nc + q * N.Nq + a * Math.pow(Math.max(0, 1 - Math.pow(2 * xi / B, 2)), BELL));
  }
  // a talaj hajlékonysága a merev sáv alatt: szemcsés talajban a merevség a megtámasztással (a helyi teherbírással) nő,
  // ezért a szélek alatt lágyabb, középen merevebb; kötött talajban egyenletes
  function flexSoil(x, dx, B, lim, granular) {
    const k = 2 * (1 - NU * NU) / (Math.PI * 2e4), a = dx / 2, n = x.length;
    const g = u => { const p = u + a, m = u - a; return -((p ? p * Math.log(Math.abs(p)) : 0) - (m ? m * Math.log(Math.abs(m)) : 0)); };
    const gr = g(3 * B), mx = Math.max(...lim), kap = lim.map(v => granular ? Math.max(0.03, Math.sqrt(v / mx)) : 1), F = [];
    for (let i = 0; i < n; i++) { const r = new Array(n); for (let j = 0; j < n; j++) r[j] = k * (g(x[i] - x[j]) - gr) / Math.sqrt(kap[i] * kap[j]); F.push(r); }
    return F;
  }
  const Rcentral = (soil, B, t) => { const N = Nfac(soil.phi); return B * (soil.c * N.Nc + soil.gamma * t * N.Nq + 0.5 * soil.gamma * B * N.Ng); };

  /* ---- merev sávalap: talpfeszültség adott V teherre és e külpontosságra ----
     állapotok csomópontonként: 0 rugalmas érintkezés (p ismeretlen), 1 megfolyt (p = p_lim, többletsüllyedés ismeretlen),
     2 elvált (p = 0, hézag ismeretlen) */
  function rigid(o) {
    const n = o.n || 61, { x, dx } = grid(o.B, n), F = o.F || flexHalf(x, dx, o.E || 2e4);
    const lim = o.plim || x.map(() => Infinity), free = !!o.free;      // free: korlát nélküli (elméleti) megoldás
    const st = new Array(n).fill(0);
    let u = null, ok = false, it = 0;
    for (; it < 90; it++) {
      const N = n + 2, A = [], b = [];
      for (let i = 0; i < n; i++) {
        const r = new Array(N).fill(0); let rhs = 0;
        for (let j = 0; j < n; j++) { if (st[j] === 0) r[j] += F[i][j]; else if (st[j] === 1) rhs -= F[i][j] * lim[j]; }
        if (st[i] === 1) r[i] += 1; else if (st[i] === 2) r[i] -= 1;
        r[n] = -1; r[n + 1] = -x[i];
        A.push(r); b.push(rhs);
      }
      const r1 = new Array(N).fill(0), r2 = new Array(N).fill(0); let b1 = o.V, b2 = o.V * (o.e || 0);
      for (let j = 0; j < n; j++) { if (st[j] === 0) { r1[j] = dx; r2[j] = dx * x[j]; } else if (st[j] === 1) { b1 -= lim[j] * dx; b2 -= lim[j] * dx * x[j]; } }
      A.push(r1, r2); b.push(b1, b2);
      // sorok skálázása (a hajlékonyság nagyságrendje ~1e-5)
      const sc = 1 / Math.abs(F[0][0] || 1); for (let i = 0; i < n; i++) { for (let k = 0; k < N; k++) A[i][k] *= sc; b[i] *= sc; }
      u = solve(A, b); if (!u) break;
      if (free) { ok = true; break; }
      let ch = 0;
      for (let i = 0; i < n; i++) {
        if (st[i] === 0) { if (u[i] > lim[i] * (1 + 1e-9) + 1e-9) { st[i] = 1; ch++; } else if (u[i] < -1e-9) { st[i] = 2; ch++; } }
        else if (u[i] < -1e-10) { st[i] = 0; ch++; }
      }
      if (!ch) { ok = true; break; }
    }
    if (!u) return { ok: false, x, dx, p: lim.map(v => (isFinite(v) ? v : 0)), st };
    const p = x.map((_, i) => st[i] === 0 ? u[i] : st[i] === 1 ? lim[i] : 0);
    const nfree = st.filter(s => s === 0).length;
    return { ok: ok && nfree >= 2, x, dx, p, st, a: u[n], b: u[n + 1], it };
  }
  // a legnagyobb teher, amelyet a helyi teherbírás az adott külpontossággal még egyensúlyoz (felezéssel)
  function Rmax(soil, B, t, e, F, n) {
    n = n || 61; const { x } = grid(B, n), lim = plimOf(soil, B, t, x);
    let lo = 0, hi = Math.min(Rcentral(soil, B, t), lim.reduce((s, v) => s + v, 0) * B / n);
    if (!e) return hi;
    for (let k = 0; k < 22; k++) { const mid = (lo + hi) / 2, r = rigid({ B, n, F, plim: lim, V: mid, e }); if (r.ok) lo = mid; else hi = mid; }
    return lo;
  }
  // egyszerűsített (lineáris) talpfeszültség: egyenletes, trapéz vagy háromszög
  function linear(V, B, e) {
    e = Math.abs(e || 0);
    if (e < 1e-9) return { kind: 'egy', s1: V / B, s2: V / B, len: B };
    if (e < B / 6 - 1e-9) return { kind: 'trap', s1: V / B * (1 + 6 * e / B), s2: V / B * (1 - 6 * e / B), len: B };
    const c = B / 2 - e; return { kind: 'har', s1: 2 * V / (3 * c), s2: 0, len: Math.min(B, 3 * c) };
  }

  /* ---- hajlékony lemezsáv rugalmas ágyazáson ----
     o: L, h, Eoed (féltér) vagy cW (Winkler, kN/m³), q (kN/m² egyenletes), P: [{x, P}] (kN/m),
     rigidB: merev épület (a pillérpontok egy egyenesen süllyednek, a pillérerők átrendeződnek) */
  function plate(o) {
    const n = o.n || 81, { x, dx } = grid(o.L, n);
    const F = o.cW ? flexWinkler(n, o.cW) : flexHalf(x, dx, fromOed(o.Eoed));
    const EI = EB * Math.pow(o.h, 3) / 12, K = beamK(n, dx, EI);
    const cols = (o.P || []).map(c => { const f = (c.x + o.L / 2) / dx - 0.5, i0 = clamp(Math.floor(f), 0, n - 2), t = clamp(f - i0, 0, 1); return { i0, t, P: c.P, x: c.x }; });
    const m = o.rigidB ? cols.length : 0, N = n + (m ? m + 2 : 0);
    const st = new Array(n).fill(0);              // 0 érintkezik, 1 megfolyt (p = cap), 2 elvált
    const cap = o.cap || Infinity;
    const KF = K.map(r => { const out = new Array(n).fill(0); for (let k = 0; k < n; k++) { const v = r[k]; if (!v) continue; const Fk = F[k]; for (let j = 0; j < n; j++) out[j] += v * Fk[j]; } return out; });
    const sc = EI / (dx * dx * dx) * Math.abs(F[0][0]) + dx;
    let u = null;
    for (let it = 0; it < 40; it++) {
      const A = [], b = [];
      for (let i = 0; i < n; i++) {
        const r = new Array(N).fill(0);
        let rhs = (o.q || 0) * dx;
        for (let j = 0; j < n; j++) {
          if (st[j] === 0) r[j] = KF[i][j] + (i === j ? dx : 0);
          else { r[j] = K[i][j]; if (st[j] === 1) rhs -= (KF[i][j] + (i === j ? dx : 0)) * cap; }
        }
        if (!m) cols.forEach(c => { if (i === c.i0) rhs += c.P * (1 - c.t); if (i === c.i0 + 1) rhs += c.P * c.t; });
        else cols.forEach((c, k) => { if (i === c.i0) r[n + k] -= (1 - c.t); if (i === c.i0 + 1) r[n + k] -= c.t; });
        A.push(r); b.push(rhs);
      }
      if (m) {
        const Pt = cols.reduce((s, c) => s + c.P, 0), Mt = cols.reduce((s, c) => s + c.P * c.x, 0);
        cols.forEach((c, k) => {                 // w(x_k) − a − b·x_k = 0
          const r = new Array(N).fill(0);
          let rhs = 0;
          [[c.i0, 1 - c.t], [c.i0 + 1, c.t]].forEach(([i, wt]) => { for (let j = 0; j < n; j++) { if (st[j] === 0) r[j] += wt * F[i][j]; else { if (i === j) r[j] += wt; if (st[j] === 1) rhs -= wt * F[i][j] * cap; } } });
          r[n + m] = -1; r[n + m + 1] = -c.x;
          const s2 = sc / Math.abs(F[0][0]); for (let j = 0; j < N; j++) r[j] *= s2;
          A.push(r); b.push(rhs * s2);
        });
        const r1 = new Array(N).fill(0), r2 = new Array(N).fill(0);
        cols.forEach((c, k) => { r1[n + k] = 1; r2[n + k] = c.x; });
        A.push(r1, r2); b.push(Pt, Mt);
      }
      u = solve(A, b); if (!u) return null;
      let ch = 0;
      for (let i = 0; i < n; i++) {
        if (st[i] === 0) { if (u[i] < -1e-7) { st[i] = 2; ch++; } else if (u[i] > cap * (1 + 1e-9)) { st[i] = 1; ch++; } }
        else if (u[i] < -1e-12) { st[i] = 0; ch++; }
      }
      if (!ch) break;
    }
    // megfolyt és elvált csomópontban az ismeretlen a lemez és a rugalmas talajfelszín közti különbség
    const p = x.map((_, i) => st[i] === 0 ? u[i] : st[i] === 1 ? cap : 0), gap = x.map((_, i) => st[i] === 0 ? 0 : u[i]);
    const w = matVec(F, p).map((v, i) => v + gap[i]);
    const M = x.map((_, i) => (i === 0 || i === n - 1) ? 0 : -EI * (w[i - 1] - 2 * w[i] + w[i + 1]) / (dx * dx));
    const Pc = m ? cols.map((c, k) => u[n + k]) : cols.map(c => c.P);
    const tot = (o.q || 0) * o.L + cols.reduce((s, c) => s + c.P, 0);
    return { x, dx, p, w, M, st, Pc, pavg: tot / o.L, EI };
  }
  // merevségi viszonyszám (DIN 4018): K_s = (1/12)·(E_b/E_oed)·(h/L)³
  const Ks = (h, L, Eoed) => EB / Eoed * Math.pow(h / L, 3) / 12;
  function KsClass(k) { return k > 0.5 ? 0 : k > 0.1 ? 1 : k > 0.01 ? 2 : k > 0.001 ? 3 : 4; }

  /* ---- ágyazási tényező: c = q / s; a süllyedés a határmélységig (σ_z = 0,2·σ_0) összegezve, a sáv tengelyében ---- */
  function bedding(o) {
    const B = o.B, q = o.q, gam = o.gamma || 19, D = o.D || 1, dz = Math.min(0.05, B / 60);
    const sz = z => { const a = 2 * Math.atan(B / (2 * z)); return q / Math.PI * (a + Math.sin(a)); };
    let s = 0, m0 = 0; const prof = [];
    for (let z = dz / 2; z < 80; z += dz) {
      const v = sz(z), s0 = gam * (D + z);
      if (v < 0.2 * s0) { m0 = z - dz / 2; break; }
      const E = (o.impr && z < o.impr.depth) ? o.Eoed * o.impr.fac : o.Eoed;
      s += v / E * dz; if (prof.length < 2000) prof.push([z, v, s0]);
      m0 = z;
    }
    return { s, m0, c: q / s, prof, sz };
  }
  return { NU, EB, fromOed, solve, grid, flexSoil, flexHalf, flexWinkler, beamK, Nfac, plimOf, Rcentral, rigid, Rmax, linear, plate, Ks, KsClass, bedding };
})();
