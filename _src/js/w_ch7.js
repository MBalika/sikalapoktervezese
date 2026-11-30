/* ===== 07 – Teszt és fogalomtár: rendező játék, 40 igaz/hamis állítás, fogalomtár ===== */
const shuffleArr = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- rendező játék: síkalap vagy mélyalap? ---------- */
onReady(function sorter() {
  const host = $('#srtGame'); if (!host) return;
  const ITEMS = SRT_ITEMS;
  const bar = H('div', { cls: 'srt-bar' }, host);
  const score = H('span', { cls: 'srt-score' }, bar);
  H('span', { cls: 'srt-sp' }, bar);
  const bSol = H('button', { cls: 'pbtn', type: 'button', text: 'Megoldás' }, bar);
  const bRe = H('button', { cls: 'pbtn', type: 'button', text: 'Újrakezdés' }, bar);
  const pool = H('div', { cls: 'srt-pool', 'aria-label': 'Besorolásra váró helyzetek' }, host);
  const bins = H('div', { cls: 'srt-bins' }, host);
  const bin = (k, t, sub) => { const b = H('div', { cls: 'srt-bin', role: 'button', tabindex: '0' }, bins); b.dataset.k = k; H('div', { cls: 'srt-bin-h', html: `<b>${t}</b><small>${sub}</small>` }, b); H('div', { cls: 'srt-bin-l' }, b); return b; };
  const binS = bin('s', 'Síkalap', 'a teherbíró réteg a felszín közelében'), binM = bin('m', 'Mélyalap', 'teherközvetítő elem kell');
  const fb = H('div', { cls: 'srt-fb', 'aria-live': 'polite' }, host);
  let st, sel = null;
  const upd = () => { score.innerHTML = `Besorolva: <b>${st.done}/${ITEMS.length}</b> · elsőre jó: <b>${st.first}</b>`; };
  const select = (i) => { sel = i; $$('.srt-chip', pool).forEach(c => c.classList.toggle('sel', +c.dataset.i === i)); [binS, binM].forEach(b => b.classList.toggle('armed', i !== null)); };
  const binAt = (x, y) => [binS, binM].find(b => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) || null;
  function place(i, k, quiet) {
    const it = ITEMS[i], c = $(`.srt-chip[data-i="${i}"]`, host); if (!c || c.classList.contains('placed')) return;
    if (it.k === k) {
      if (!st.tried.has(i) && !quiet) st.first++;
      st.done++; c.classList.remove('sel'); c.classList.add('placed');
      $('.srt-bin-l', k === 's' ? binS : binM).appendChild(c);
      if (!quiet) { fb.dataset.s = 'ok'; fb.innerHTML = `<b>✓ ${it.t}</b>${it.e}`; }
    } else {
      st.tried.add(i); c.classList.remove('bad'); void c.offsetWidth; c.classList.add('bad');
      fb.dataset.s = 'bad'; fb.innerHTML = `<b>✗ Nem egészen – ${it.t}</b>${it.e}`;
    }
    select(null); upd();
    if (st.done === ITEMS.length && !quiet) {
      fb.dataset.s = 'done'; fb.innerHTML = `<b>Kész!</b>Mind a ${ITEMS.length} helyzetet besoroltad, ebből ${st.first} elsőre sikerült.`;
      SCORE.set('s7', st.first, ITEMS.length);
    }
  }
  function chip(i) {
    const c = H('button', { cls: 'srt-chip', type: 'button', text: ITEMS[i].t }); c.dataset.i = i;
    let drag = null;
    c.addEventListener('pointerdown', (e) => { if (c.classList.contains('placed')) return; drag = { x: e.clientX, y: e.clientY, on: false }; try { c.setPointerCapture(e.pointerId); } catch (x) {} });
    c.addEventListener('pointermove', (e) => {
      if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on && Math.hypot(dx, dy) > 6) { drag.on = true; c.classList.add('drag'); select(null); }
      if (drag.on) { c.style.transform = `translate(${dx}px, ${dy}px)`; const b = binAt(e.clientX, e.clientY); [binS, binM].forEach(x => x.classList.toggle('hover', x === b)); }
    });
    c.addEventListener('pointerup', (e) => {
      if (!drag) return; const was = drag.on; drag = null; c.classList.remove('drag'); c.style.transform = ''; [binS, binM].forEach(x => x.classList.remove('hover'));
      if (c.classList.contains('placed')) return;
      if (was) { const b = binAt(e.clientX, e.clientY); if (b) place(i, b.dataset.k); } else select(sel === i ? null : i);
    });
    c.addEventListener('pointercancel', () => { drag = null; c.classList.remove('drag'); c.style.transform = ''; });
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!c.classList.contains('placed')) select(sel === i ? null : i); } });
    return c;
  }
  [binS, binM].forEach(b => {
    const go = () => { if (sel !== null) place(sel, b.dataset.k); };
    b.addEventListener('click', go);
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  function reset() {
    st = { first: 0, done: 0, tried: new Set() }; sel = null;
    pool.innerHTML = ''; [binS, binM].forEach(b => { $('.srt-bin-l', b).innerHTML = ''; b.classList.remove('armed'); });
    shuffleArr(ITEMS.map((x, i) => i)).forEach(i => pool.appendChild(chip(i)));
    fb.dataset.s = ''; fb.innerHTML = '<b>Kezdd el!</b>Húzd a kártyákat a megfelelő dobozba – vagy koppints egy kártyára, majd a dobozra.';
    upd();
  }
  bRe.addEventListener('click', reset);
  bSol.addEventListener('click', () => {
    ITEMS.forEach((it, i) => place(i, it.k, true));
    fb.dataset.s = 'done'; fb.innerHTML = '<b>Megoldás</b>Minden helyzet a helyére került. Az Újrakezdés gombbal újra próbálhatod.';
  });
  reset();
});

/* ---------- 40 igaz/hamis állítás, egy listában, ragadós eredménysávval ---------- */
onReady(function tfList() {
  const host = $('#tf'); if (!host) return;
  const list = H('div', { cls: 'tf2-list' }, host);
  const score = H('div', { cls: 'tf2-score' }, host);
  let ans;
  const upd = () => {
    const done = ans.filter(a => a !== null).length, ok = ans.filter(a => a === true).length;
    const verdict = done < TF_ITEMS.length ? '' : ok >= TF_ITEMS.length * 0.9 ? 'Kiváló!' : ok >= TF_ITEMS.length * 0.7 ? 'Jó eredmény!' : 'Érdemes ismételni.';
    score.innerHTML = `<span>Megválaszolva: <b>${done}/${TF_ITEMS.length}</b></span><span>Helyes: <b>${ok}</b></span>` + (verdict ? `<span>${verdict}</span>` : '');
    H('button', { type: 'button', text: 'Újrakezdés', onclick: build }, score);
    if (done === TF_ITEMS.length) SCORE.set('tf', ok, TF_ITEMS.length);
  };
  function build() {
    ans = TF_ITEMS.map(() => null); list.innerHTML = '';
    TF_ITEMS.forEach((it, k) => {
      const row = H('div', { cls: 'tf2-item' }, list);
      H('span', { cls: 'n', text: String(k + 1).padStart(2, '0') }, row);
      H('p', { cls: 's', html: it.s }, row);
      const btns = H('span', { cls: 'tf2-btns' }, row);
      const e = H('p', { cls: 'e' }, row); e.hidden = true;
      const pick = (val, b) => {
        if (ans[k] !== null) return;
        ans[k] = val === it.a; b.classList.add(ans[k] ? 'right' : 'wrong'); $$('button', btns).forEach(x => x.disabled = true);
        row.classList.add(ans[k] ? 'ok' : 'bad');
        e.innerHTML = `<b>${it.a ? 'Igaz.' : 'Hamis.'}</b> ${it.e}`; e.hidden = false; upd();
      };
      const bt = H('button', { type: 'button', text: 'Igaz' }, btns), bf = H('button', { type: 'button', text: 'Hamis' }, btns);
      bt.addEventListener('click', () => pick(true, bt)); bf.addEventListener('click', () => pick(false, bf));
    });
    upd();
  }
  build();
});

/* ---------- fogalomtár: keresés, szűrés fejezetre, ugrás a fejezethez ---------- */
onReady(function glossary() {
  const host = $('#gloss'); if (!host) return;
  const norm = (x) => x.replace(/<[^>]+>/g, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const TN = Object.fromEntries(GL_TOPICS);
  const barEl = H('div', { cls: 'gl-bar' }, host);
  const inp = H('input', { type: 'search', cls: 'gl-in', placeholder: 'Keresés a fogalmak között… (pl. fagyhatár, lemez, GEO)', 'aria-label': 'Keresés a fogalomtárban' }, barEl);
  const cnt = H('span', { cls: 'gl-cnt' }, barEl);
  const chips = H('div', { cls: 'gl-chips', role: 'group', 'aria-label': 'Szűrés fejezetre' }, host);
  const list = H('dl', { cls: 'gl-list' }, host);
  let topic = 'all';
  const chip = (k, t) => H('button', { type: 'button', cls: k === topic ? 'on' : '', text: t, onclick: (ev) => { topic = k; $$('button', chips).forEach(x => x.classList.toggle('on', x === ev.currentTarget)); render(); } }, chips);
  chip('all', 'Mind'); GL_TOPICS.forEach(([k, t]) => chip(k, t));
  function render() {
    const q = norm(inp.value.trim()); list.innerHTML = ''; let n = 0;
    for (const [term, def, go, tp] of GLOSSARY) {
      if (topic !== 'all' && tp !== topic) continue;
      if (q && !norm(term + ' ' + def).includes(q)) continue;
      n++;
      const it = H('div', { cls: 'gl-i' }, list); it.dataset.t = tp;
      H('span', { cls: 'gl-tp', text: TN[tp] }, it);
      H('dt', { html: term }, it);
      const dd = H('dd', {}, it); H('p', { html: def }, dd); H('a', { href: '#' + go, text: 'Ugrás a fejezethez →' }, dd);
    }
    cnt.textContent = `${n} / ${GLOSSARY.length} fogalom`;
    if (!n) H('p', { cls: 'gl-none', text: 'Nincs találat – próbálj rövidebb szórészletet.' }, list);
  }
  inp.addEventListener('input', render);
  render();
});
