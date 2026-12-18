/* Mission-control home page: project display, clocks, globe, windows. */
(() => {
  'use strict';
  const V = '20261218m';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const getJSON = (url, fallback) => fetch(`${url}?v=${V}`).then((r) => (r.ok ? r.json() : fallback)).catch(() => fallback);
  const safeUrl = (u) => (/^(https?:\/\/|\/)/.test(u || '') ? u : '');

  /* ------------------------------------------------------------ clock */
  const fWib = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false });
  const tick = () => { const t = fWib.format(new Date()); $('#clk-wib').textContent = t; const b = $('#clk-wib2'); if (b) b.textContent = t; };
  tick(); setInterval(tick, 15000);

  /* ------------------------------------------------------------ icons */
  const ICO = {
    pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.800-7 11-7 11z M12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
    cap: 'M2 9l10-5 10 5-10 5-10-5z M6 11.500V16c0 1.500 3 3 6 3s6-1.500 6-3v-4.500 M22 9v6',
    globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c2.500 2.500 3.800 5.500 3.800 9s-1.300 6.500-3.800 9c-2.500-2.500-3.800-5.500-3.800-9S9.500 5.500 12 3z',
    spark: 'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800L12 3z M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z',
    trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M8 20h8 M9.500 17h5',
    rocket: 'M12 3c3 2 5 5.500 5 9.500L15 16H9l-2-3.500C7 8.500 9 5 12 3z M12 10.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z M9 16l-2 4 3-1.500 M15 16l2 4-3-1.500',
    gauge: 'M4 16a8 8 0 1 1 16 0 M12 16l4-6 M3 20h18',
    radio: 'M12 13a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z M8.500 15a5 5 0 0 1 0-7 M15.500 8a5 5 0 0 1 0 7 M5.500 18a9 9 0 0 1 0-13 M18.500 5a9 9 0 0 1 0 13 M12 13v8',
    doc: 'M7 3h7l4 4v14H7V3z M14 3v4h4 M10 12h5 M10 16h5',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
    mail: 'M3 6h18v12H3V6z M3 7l9 7 9-7',
    cal: 'M4 6h16v14H4V6z M4 10h16 M8 3v4 M16 3v4',
    app: 'M7 2h10v20H7V2z M11 18h2',
    chip: 'M7 7h10v10H7V7z M10 3v4 M14 3v4 M10 17v4 M14 17v4 M3 10h4 M3 14h4 M17 10h4 M17 14h4',
    refresh: 'M4 12a8 8 0 0 1 14-5l2 2 M20 4v5h-5 M20 12a8 8 0 0 1-14 5l-2-2 M4 20v-5h5',
    bolt: 'M13 2L5 13h6l-1 9 8-11h-6l1-9z',
    code: 'M8 8l-4 4 4 4 M16 8l4 4-4 4 M13 6l-2 12',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 3.500-6 8-6s8 2 8 6',
    mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M6 11a6 6 0 0 0 12 0 M12 17v4',
    arrow: 'M5 12h14 M13 6l6 6-6 6',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4',
    play: 'M7 4l12 8-12 8V4z',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.500 1.500 M17.500 17.500L19 19 M19 5l-1.500 1.500 M6.500 17.500L5 19',
  };
  const ico = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICO[n] || ICO.spark}"/></svg>`;
  const hydrate = (root) => root.querySelectorAll('[data-ico]').forEach((e) => { e.innerHTML = ico(e.dataset.ico); e.classList.add('ico'); });
  hydrate(document);
  const numbers = (t) => esc(t).replace(/(\d+(?:[.,]\d+)?(?:%|\+|×| ms\b| min\b| km\b| s\b))/g, '<b>$1</b>');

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
    front(w); dockBtn(id)?.setAttribute('aria-pressed', 'true'); shade.classList.add('is-on'); openedAt = performance.now();
    $('.win__x', w).focus({ preventScroll: true });
    tell();
  };
  let openedAt = 0;
  shade.addEventListener('click', () => { if (performance.now() - openedAt > 450) open.slice().forEach(closeWin); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (!b) return; const r = b.getBoundingClientRect(); openWin(b.dataset.open, true, { x: r.left + r.width / 2, y: r.top }); });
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
  /* ------------------------------------------------------------ search everything (⌘K) */
  const pal = $('#pal'), palQ = $('#pal-q'), palList = $('#pal-list');
  let palItems = [], palShown = [], palAt = 0;
  const WINS = [['projects', 'Projects', 'app', 'work portfolio apps'], ['about', 'About me', 'user', 'bio who'], ['toolbox', 'Toolbox', 'code', 'skills stack tech'], ['services', 'Services', 'chip', 'hire offer'], ['pricing', 'Pricing', 'doc', 'price cost rates'], ['experience', 'Experience', 'pin', 'jobs work history cv'], ['awards', 'Awards & talks', 'trophy', 'competitions papers'], ['writing', 'Writing', 'doc', 'blog posts'], ['faq', 'Questions people ask', 'spark', 'faq'], ['contact', 'Contact', 'mail', 'email call hire']];
  const palDraw = () => {
    const q = palQ.value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
    palShown = palItems.filter((it) => words.every((w) => it.hay.includes(w))).slice(0, q ? 40 : 14);
    palAt = Math.min(palAt, Math.max(0, palShown.length - 1));
    palList.innerHTML = palShown.map((it, i) => `<li role="option" data-i="${i}" class="${i === palAt ? 'is-on' : ''}" aria-selected="${i === palAt}"><i class="ico">${ico(it.icon)}</i><span><b>${esc(it.name)}</b>${it.sub ? `<em>${esc(it.sub)}</em>` : ''}</span><small>${esc(it.kind)}</small></li>`).join('') || '<li class="pal__none">Nothing matches. Try “flutter”, “rocket” or “pricing”.</li>';
    $('#pal-n').textContent = `${palShown.length} of ${palItems.length}`;
    palList.querySelector('.is-on')?.scrollIntoView({ block: 'nearest' });
  };
  const palOpen = () => { tourEnd(); pal.hidden = false; palQ.value = ''; palAt = 0; palDraw(); palQ.focus(); };
  const palClose = () => { pal.hidden = true; };
  const palRun = (it) => { if (!it) return; palClose(); it.run(); };
  $('#pal-open').addEventListener('click', palOpen);
  pal.addEventListener('pointerdown', (e) => { if (e.target === pal) palClose(); });
  palQ.addEventListener('input', () => { palAt = 0; palDraw(); });
  palList.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) palRun(palShown[+li.dataset.i]); });
  palList.addEventListener('pointermove', (e) => { const li = e.target.closest('li[data-i]'); if (li && +li.dataset.i !== palAt) { palAt = +li.dataset.i; palList.querySelectorAll('li').forEach((x, i) => x.classList.toggle('is-on', i === palAt)); } });
  addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); pal.hidden ? palOpen() : palClose(); return; }
    if (!pal.hidden) {
      if (e.key === 'Escape') { e.stopImmediatePropagation(); palClose(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); palAt = (palAt + (e.key === 'ArrowDown' ? 1 : -1) + palShown.length) % Math.max(1, palShown.length); palDraw(); }
      else if (e.key === 'Enter') { e.preventDefault(); palRun(palShown[palAt]); }
      return;
    }
    if (typing) return;
    if (!tourEl.hidden) { if (e.key === 'ArrowRight') tourStep(1); else if (e.key === 'ArrowLeft') tourStep(-1); else if (e.key === 'Escape') tourEnd(); else if (e.key === 'Enter') $('#tour-go').click(); return; }
    if (!$('#win-projects').hidden && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) show(cur + (e.key === 'ArrowRight' ? 1 : -1), true);
  }, true);

  /* ------------------------------------------------------------ guided tour: the camera visits each thing on the desk */
  const tourEl = $('#tour');
  let TOUR = [], tourAt = 0, tourT = null;
  const TOUR_MS = 7000;
  const tourShow = () => {
    const st = TOUR[tourAt]; if (!st) return;
    $('#tour-n').textContent = `Stop ${pad(tourAt + 1)} / ${pad(TOUR.length)} · ${st.from}`; $('#tour-t').textContent = st.title; $('#tour-d').textContent = st.text;
    const bar = $('#tour-bar'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = still ? 'none' : `tour-bar ${TOUR_MS}ms linear forwards`;
    dispatchEvent(new CustomEvent('deck:focus', { detail: { id: st.id } }));
    clearTimeout(tourT); if (!still) tourT = setTimeout(() => (tourAt < TOUR.length - 1 ? tourStep(1) : tourEnd()), TOUR_MS);
  };
  const tourStep = (d) => { tourAt = (tourAt + d + TOUR.length) % TOUR.length; tourShow(); };
  function tourEnd() { if (tourEl.hidden) return; clearTimeout(tourT); tourEl.hidden = true; document.documentElement.classList.remove('is-tour'); dispatchEvent(new CustomEvent('deck:focus', { detail: { id: null } })); }
  const tourStart = () => { if (!TOUR.length) return; open.slice().forEach(closeWin); palClose(); tourAt = 0; tourEl.hidden = false; document.documentElement.classList.add('is-tour'); tourShow(); };
  $('#tour-open').addEventListener('click', () => (tourEl.hidden ? tourStart() : tourEnd()));
  $('#tour-next').addEventListener('click', () => tourStep(1)); $('#tour-prev').addEventListener('click', () => tourStep(-1)); $('#tour-x').addEventListener('click', tourEnd);
  $('#tour-go').addEventListener('click', () => { const st = TOUR[tourAt]; tourEnd(); openWin(st.id, true); });
  addEventListener('deck:open', tourEnd);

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

    /* toolbox: every tool with its own mark, grouped by where it sits in a product */
    const ROLE = { 'Languages': 'What I write in', 'Embedded & edge': 'Where it touches hardware', 'AI & vision': 'What makes it smart', 'Apps & UI': 'What people see and use', 'Backend & data': 'What it runs on', 'Cloud & DevOps': 'How it ships and stays up' };
    const GICO = { 'Languages': 'code', 'Embedded & edge': 'chip', 'AI & vision': 'spark', 'Apps & UI': 'app', 'Backend & data': 'doc', 'Cloud & DevOps': 'globe' };
    const total = tools.reduce((n, g) => n + g.items.length, 0);
    const hex = (v) => (/^[0-9a-f]{6}$/i.test(v || '') ? `#${v}` : '#1f1611');
    const slug = (v) => (/^[a-z0-9]+$/.test(v || '') ? v : '');
    $('#w-tools').innerHTML = `<p class="lead">${total} tools I have shipped with, from the firmware up to the cloud.</p>`
      + tools.map((g) => `<section class="tgroup"><header><i class="badge ico">${ico(GICO[g.group] || 'spark')}</i><div><h3>${esc(g.group)}</h3><p>${esc(ROLE[g.group] || '')}</p></div><span>${pad(g.items.length)}</span></header>
        <ul class="tools">${g.items.map((t) => `<li>${slug(t.icon) ? `<i class="tool__i" style="--c:${hex(t.hex)};--m:url(/assets/icons/tools/${slug(t.icon)}.svg)"></i>` : `<i class="tool__i tool__i--txt">${esc(t.short || t.name.slice(0, 2))}</i>`}<span>${esc(t.name)}</span></li>`).join('')}</ul></section>`).join('');

    /* experience: a timeline, numbers picked out */
    $('#w-exp').innerHTML = `<ol class="tl">${exp.map((j) => {
      const now = /present/i.test(j.dates), wins = j.wins || [];
      return `<li class="${now ? 'is-now' : ''}"><div class="tl__when"><b>${esc(j.dates)}</b>${now ? '<em>Now</em>' : ''}</div>
        <div class="tl__what"><h3>${esc(j.role)}</h3><p class="tl__co"><i class="ico">${ico('pin')}</i>${esc(j.company)} · ${esc(j.location)}</p>
        <ul class="ticks">${wins.slice(0, 3).map((w) => `<li>${numbers(w)}</li>`).join('')}</ul>
        ${wins.length > 3 ? `<details><summary>${wins.length - 3} more</summary><ul class="ticks">${wins.slice(3).map((w) => `<li>${numbers(w)}</li>`).join('')}</ul></details>` : ''}</div></li>`;
    }).join('')}</ol>
      <h3 class="sub">How I got here</h3><ol class="years">${miles.map((m) => `<li><b>${esc(m.year)}</b><em>${esc(m.tag)}</em><span>${esc(m.title)}</span></li>`).join('')}</ol>`;

    /* awards: a count up top, then year by year */
    const comp = awd.competitions || [], talks = awd.presentations || [];
    const yearOf = (x) => (`${x.title} ${x.meta}`.match(/20\d\d/) || ['—'])[0];
    const all = comp.map((x) => ({ ...x, kind: 'comp' })).concat(talks.map((x) => ({ ...x, kind: 'talk' })));
    const years = [...new Set(all.map(yearOf))].sort().reverse();
    const count = (re) => comp.filter((x) => re.test(x.title)).length;
    const tile = (n, label, icon) => `<li><i class="ico">${ico(icon)}</i><b>${n}</b><span>${label}</span></li>`;
    const award = (x) => { const [rank, ...rest] = x.title.split(' — '); const what = rest.join(' — ');
      return `<li class="aw aw--${x.kind}"><i class="aw__m" aria-hidden="true">${esc(x.medal || '★')}</i><div><b>${esc(what ? rank : x.title)}</b>${what ? `<span>${esc(what)}</span>` : ''}<em><i class="ico">${ico(x.kind === 'talk' ? 'mic' : 'pin')}</i>${esc(x.meta)}</em></div></li>`; };
    $('#w-awd').innerHTML = `<ul class="stats stats--ico stats--4">${tile(count(/^(1st|2nd|3rd) Place/), 'podium finishes', 'trophy')}${tile(count(/^Best /), 'special awards', 'rocket')}${tile(count(/Finalist|^Top /), 'finals reached', 'spark')}${tile(talks.length, 'papers & talks', 'mic')}</ul>
      <ol class="tl tl--years">${years.map((y) => `<li><div class="tl__when"><b>${esc(y)}</b></div><ul class="aws">${all.filter((x) => yearOf(x) === y).map(award).join('')}</ul></li>`).join('')}</ol>`;

    /* writing */
    const fDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    $('#w-wrt').innerHTML = `<div class="posts">${posts.map((p) => `<a class="post" href="/blog/${encodeURIComponent(p.slug)}/"><p class="post__d">${esc(fDay.format(new Date(p.date)))}</p><h3>${esc(p.title)}</h3><p>${esc(p.excerpt)}</p><ul class="chips">${(p.tags || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul><span class="post__go">Read <i class="ico">${ico('arrow')}</i></span></a>`).join('')}</div>
      <p class="note"><i class="ico">${ico('doc')}</i><span>Field notes from building things that fly. More on the <a href="/me/#writing">long profile</a>.</span></p>`;
    /* everything searchable */
    const goWin = (id) => () => openWin(id, true);
    const podium = count(/^(1st|2nd|3rd) Place/);
    palItems = [
      ...WINS.map(([id, name, icon, kw]) => ({ name, kind: 'Page', icon, hay: `${name} ${kw}`.toLowerCase(), run: goWin(id) })),
      { name: 'Take the tour', sub: 'The camera visits everything on the desk', kind: 'Action', icon: 'play', hay: 'take the tour guide walkthrough', run: tourStart },
      { name: 'Switch the lights', sub: 'Day or night', kind: 'Action', icon: 'sun', hay: 'switch the lights day night dark mode lamp', run: () => dispatchEvent(new CustomEvent('deck:lights')) },
      { name: 'Book a free intro call', sub: '30 minutes', kind: 'Action', icon: 'cal', hay: 'book a free intro call meeting hire', run: () => window.open('https://cal.com/tsaqif-mukhayyar/30min', '_blank', 'noopener') },
      ...projects.map((p, i) => ({ name: p.name, sub: p.kind || p.tech, kind: 'Project', icon: p.url ? 'globe' : p.repo ? 'code' : 'app', hay: `${p.name} ${p.kind || ''} ${p.tech || ''} ${p.desc || ''}`.toLowerCase(), run: () => { show(i, true); openWin('projects', true); } })),
      ...tools.flatMap((g) => g.items.map((t) => ({ name: t.name, sub: g.group, kind: 'Tool', icon: GICO[g.group] || 'code', hay: `${t.name} ${g.group}`.toLowerCase(), run: goWin('toolbox') }))),
      ...all.map((x) => ({ name: x.title, sub: x.meta, kind: x.kind === 'talk' ? 'Paper / talk' : 'Award', icon: x.kind === 'talk' ? 'mic' : 'trophy', hay: `${x.title} ${x.meta} award`.toLowerCase(), run: goWin('awards') })),
      ...exp.map((j) => ({ name: j.role, sub: `${j.company} · ${j.dates}`, kind: 'Role', icon: 'pin', hay: `${j.role} ${j.company} ${j.location}`.toLowerCase(), run: goWin('experience') })),
      ...posts.map((p) => ({ name: p.title, sub: 'Article', kind: 'Writing', icon: 'doc', hay: `${p.title} ${(p.tags || []).join(' ')} ${p.excerpt || ''}`.toLowerCase(), run: () => { location.href = `/blog/${encodeURIComponent(p.slug)}/`; } })),
    ];
    const live = projects.filter((p) => p.url && !p.offline).length;
    TOUR = [
      { id: 'projects', from: 'the monitor', title: `${projects.length} projects, ${live} you can open right now`, text: 'Products I run, client systems in production and open source. The monitor cycles through the live ones.' },
      { id: 'awards', from: 'the rocket', title: `${podium} podium finishes`, text: 'CanSat and rocket competitions in the USA and Turkey, plus papers at IEEE GCCE and IES.' },
      { id: 'experience', from: 'the CanSat', title: `${exp.length} roles, from flight software to edge devices`, text: 'Remote deployment for device fleets, defense-app rebuilds, research in Japan.' },
      { id: 'services', from: 'the circuit board', title: 'Three things I build for clients', text: 'Web and mobile apps, AI features, and modernising old systems. Firmware too, when it touches hardware.' },
      { id: 'toolbox', from: 'the keyboard', title: `${total} tools, firmware to cloud`, text: 'Grouped by where each one sits in a product, with its real mark.' },
      { id: 'pricing', from: 'the price card', title: 'Prices up front', text: 'From a $100 consult call to an MVP in 4–8 weeks. Every project starts with a free intro call.' },
      { id: 'contact', from: 'the phone', title: 'One call away', text: 'Book 30 minutes, or email. I reply within a day from Surabaya (UTC+7).' },
    ];
    /* a fact under each label in the scene */
    const FACT = { 'Projects': `${projects.length} projects · ${live} live`, 'Awards': `${podium} podiums · ${talks.length} papers & talks`, 'Experience': `${exp.length} roles`, 'Toolbox': `${total} tools`, 'Writing': `${posts.length} articles`, 'Services': 'Apps · AI · modernise', 'Pricing': 'from $100', 'FAQ': `${document.querySelectorAll('#win-faq details').length} answers`, 'About me': 'Surabaya · UTC+7', 'Contact': 'reply within a day', 'Light switch': 'day / night' };
    const facts = () => document.querySelectorAll('.tag').forEach((t) => { const b = t.querySelector('b'); if (!b || t.querySelector('em')) return; const f = FACT[b.textContent]; if (f) b.insertAdjacentHTML('afterend', `<em>${esc(f)}</em>`); });
    facts(); setTimeout(facts, 1500); setTimeout(facts, 5000);
    dispatchEvent(new CustomEvent('deck:ready', { detail: { projects } }));
    window.DECK = { projects, get index() { return cur; } };
    hashWin();
  });
  addEventListener('hashchange', hashWin);

})();
