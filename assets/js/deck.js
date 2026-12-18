/* Mission-control home page: project display, clocks, globe, windows. */
(() => {
  'use strict';
  const V = '20261218f';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const getJSON = (url, fallback) => fetch(`${url}?v=${V}`).then((r) => (r.ok ? r.json() : fallback)).catch(() => fallback);
  const safeUrl = (u) => (/^(https?:\/\/|\/)/.test(u || '') ? u : '');

  /* ------------------------------------------------------------ clock */
  const fWib = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false });
  const tick = () => { $('#clk-wib').textContent = fWib.format(new Date()); };
  tick(); setInterval(tick, 15000);

  /* ------------------------------------------------------------ projects */
  let projects = [], cur = 0, auto = null;
  const show = (i, user) => {
    if (!projects.length) return;
    cur = (i + projects.length) % projects.length;
    const p = projects[cur];
    const url = p.offline ? '' : safeUrl(p.url), repo = safeUrl(p.repo);
    $('#pl-count').textContent = `${pad(cur + 1)} / ${pad(projects.length)}`;
    $('#pl-kind').textContent = p.offline ? 'In the hangar · offline' : (p.kind || (url ? 'Live' : 'Archive'));
    $('#pl-kind').style.color = url || p.kind ? '' : 'var(--dim)';
    $('#pl-name').textContent = p.name;
    $('#pl-host').textContent = p.host || (url ? new URL(url, location.href).host : 'no public link');
    $('#pl-desc').textContent = p.desc || '';
    $('#pl-tech').innerHTML = String(p.tech || '').split(' · ').filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join('');
    const shot = $('#pl-shot');
    if (url) shot.href = url; else shot.removeAttribute('href');
    shot.setAttribute('aria-label', url ? `Open ${p.name}` : p.name);
    $('#pl-view').innerHTML = p.shot
      ? `<img src="${esc(p.shot)}" alt="Screenshot of ${esc(p.name)}" width="1280" height="800" decoding="async">`
      : `<span class="shot__ph"><span><b>${esc(p.name)}</b><span>${url ? 'Open to view' : 'No public build'}</span></span></span>`;
    $('#pl-cta').innerHTML = (url ? `<a class="btn btn--hot" href="${esc(url)}" target="_blank" rel="noopener">Launch ↗</a>` : '')
      + (repo ? `<a class="btn" href="${esc(repo)}" target="_blank" rel="noopener">Source</a>` : '');
    document.querySelectorAll('#bay button').forEach((b, k) => {
      b.setAttribute('aria-current', k === cur ? 'true' : 'false');
      if (k === cur && user !== false) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    if (user) stopAuto();
    dispatchEvent(new CustomEvent('deck:project', { detail: { project: p, index: cur } }));
  };
  const stopAuto = () => { clearInterval(auto); auto = null; };
  $('#pl-prev').addEventListener('click', () => show(cur - 1, true));
  $('#pl-next').addEventListener('click', () => show(cur + 1, true));
  addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, .win')) return;
    if (e.key === 'ArrowRight') show(cur + 1, true);
    if (e.key === 'ArrowLeft') show(cur - 1, true);
  });

  /* ------------------------------------------------------------ windows */
  let z = 30, open = [];
  const dockBtn = (id) => $(`.dock [data-win="${id}"]`);
  const front = (w) => { w.style.zIndex = ++z; open = open.filter((x) => x !== w).concat(w); };
  const tell = () => dispatchEvent(new CustomEvent('deck:wins', { detail: { open: open.map((w) => w.id.slice(4)) } }));
  const shade = $('#shade');
  const closeWin = (w) => {
    if (w.hidden || w.classList.contains('is-closing')) return;
    open = open.filter((x) => x !== w); dockBtn(w.id.slice(4))?.setAttribute('aria-pressed', 'false');
    shade.classList.toggle('is-on', open.length > 0);
    w.classList.add('is-closing');
    setTimeout(() => { w.hidden = true; w.classList.remove('is-closing'); }, still ? 0 : 190);
    tell();
  };
  // one sheet at a time; it flies out of the thing that was clicked (origin, in screen pixels)
  const openWin = (id, keep, origin) => {
    const w = $(`#win-${id}`); if (!w) return;
    if (!w.hidden && !w.classList.contains('is-closing')) { if (!keep) closeWin(w); return; }
    open.slice().forEach(closeWin);
    w.classList.remove('is-closing');
    const o = origin || { x: innerWidth / 2, y: innerHeight * 0.8 };
    w.style.setProperty('--ox', `${Math.round(o.x - innerWidth / 2)}px`); w.style.setProperty('--oy', `${Math.round(o.y - innerHeight * 0.47)}px`);
    w.style.transform = ''; w.dataset.dx = 0; w.dataset.dy = 0;
    w.hidden = true; void w.offsetWidth; w.hidden = false; // restart the entrance
    $('.win__b', w).scrollTop = 0;
    front(w); dockBtn(id)?.setAttribute('aria-pressed', 'true'); shade.classList.add('is-on');
    $('.win__x', w).focus({ preventScroll: true });
    tell();
  };
  shade.addEventListener('click', () => open.slice().forEach(closeWin));
  // the 3D scene asks for windows and projects through these
  addEventListener('deck:open', (e) => { if (e.detail.project != null) show(e.detail.project, true); openWin(e.detail.id, true, e.detail.origin); });
  document.querySelectorAll('.dock [data-win]').forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { const r = b.getBoundingClientRect(); openWin(b.dataset.win, false, { x: r.left + r.width / 2, y: r.top }); }); });
  document.querySelectorAll('.win').forEach((w) => {
    $('.win__x', w).addEventListener('click', () => { closeWin(w); dockBtn(w.id.slice(4))?.focus(); });
    w.addEventListener('pointerdown', () => front(w));
    const h = $('.win__h', w);
    h.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.win__x') || matchMedia('(max-width: 820px)').matches) return;
      e.preventDefault();
      const sx = e.clientX - (+w.dataset.dx || 0), sy = e.clientY - (+w.dataset.dy || 0);
      try { h.setPointerCapture(e.pointerId); } catch {}
      w.classList.add('is-drag');
      const move = (m) => { w.dataset.dx = m.clientX - sx; w.dataset.dy = m.clientY - sy; w.style.transform = `translate(calc(-50% + ${w.dataset.dx}px), calc(-50% + ${w.dataset.dy}px))`; };
      const up = () => { w.classList.remove('is-drag'); h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); };
      h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    });
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open.length) { const w = open[open.length - 1]; closeWin(w); dockBtn(w.id.slice(4))?.focus(); } });
  const hashWin = () => { const id = location.hash.slice(1); if (id && $(`#win-${id}`)?.hidden) openWin(id); };

  /* ------------------------------------------------------------ data */
  Promise.all([
    getJSON('/data/projects.json', []), getJSON('/data/toolbox.json', []), getJSON('/data/milestones.json', []),
    getJSON('/data/experience.json', []), getJSON('/data/achievements.json', {}), getJSON('/blog/posts.json', []),
  ]).then(([proj, tools, miles, exp, awd, posts]) => {
    // live ones first, then everything else
    projects = proj.filter((p) => p.shot).concat(proj.filter((p) => !p.shot));
    $('#bay').innerHTML = projects.map((p, i) => `<li><button type="button" data-i="${i}" class="${p.shot ? 'live' : ''}" title="${esc(p.name)}"><i></i><span>${esc(p.name)}</span></button></li>`).join('');
    $('#bay').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(+b.dataset.i, true); });
    show(0, false);
    if (!still && projects.length > 1) {
      const liveN = projects.filter((p) => p.shot).length || projects.length;
      auto = setInterval(() => { if (!document.hidden && !open.length) show((cur + 1) % liveN, false); }, 6000);
      $('#win-projects').addEventListener('pointerdown', stopAuto, { once: true });
    }

    const max = Math.max(1, ...tools.map((g) => g.items.length));
    const sysHtml = tools.map((g) => `<li><div class="sys__t"><span>${esc(g.group)}</span><span>${pad(g.items.length)}</span></div><div class="sys__bar"><i style="width:${Math.round(g.items.length / max * 100)}%"></i></div><p class="sys__i">${g.items.map((t) => esc(t.name)).join(' · ')}</p></li>`).join('');
    $('#win-about .win__b').insertAdjacentHTML('beforeend', `<h3 class="sub">Systems</h3><ul class="sys rows">${sysHtml}</ul>`);
    $('#w-exp').innerHTML = exp.map((j) => `<article class="job"><h3>${esc(j.role)} · ${esc(j.company)}</h3><p>${esc(j.dates)} · ${esc(j.location)}</p><ul>${(j.wins || []).map((w) => `<li>${esc(w)}</li>`).join('')}</ul></article>`).join('')
      + `<h3 class="sub">Flight log</h3><ul class="rows">${miles.slice().reverse().map((m) => `<li>${esc(m.year)} · ${esc(m.title)}<span>${esc(m.body)}</span></li>`).join('')}</ul>`;
    const rows = (a) => `<ul class="rows">${(a || []).map((x) => `<li>${esc(x.title)}<span>${esc(x.meta)}</span></li>`).join('')}</ul>`;
    $('#w-awd').innerHTML = `<h3 class="grp">Competitions</h3>${rows(awd.competitions)}<h3 class="grp">Papers &amp; talks</h3>${rows(awd.presentations)}`;
    $('#w-wrt').innerHTML = `<ul class="rows">${posts.map((p) => `<li><a href="/blog/${encodeURIComponent(p.slug)}/">${esc(p.title)}</a><span>${esc(p.date)} · ${esc((p.tags || []).join(' · '))}</span><span>${esc(p.excerpt)}</span></li>`).join('')}</ul>`;
    dispatchEvent(new CustomEvent('deck:ready', { detail: { projects } }));
    window.DECK = { projects, get index() { return cur; } };
    hashWin();
  });
  addEventListener('hashchange', hashWin);

})();
