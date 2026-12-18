/* Mission-control home page: project display, clocks, globe, windows. */
(() => {
  'use strict';
  const V = '20261218c';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const getJSON = (url, fallback) => fetch(`${url}?v=${V}`).then((r) => (r.ok ? r.json() : fallback)).catch(() => fallback);
  const safeUrl = (u) => (/^(https?:\/\/|\/)/.test(u || '') ? u : '');

  /* ------------------------------------------------------------ clocks */
  const t0 = Date.now();
  const fmt = (tz) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const fUtc = fmt('UTC'), fWib = fmt('Asia/Jakarta');
  const fDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric' });
  const tick = () => {
    const now = new Date();
    $('#clk-utc').textContent = fUtc.format(now);
    $('#clk-wib').textContent = fWib.format(now);
    $('#clk-date').textContent = fDate.format(now).toUpperCase();
    const s = Math.floor((Date.now() - t0) / 1000);
    $('#clk-up').textContent = `T+${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  };
  tick(); setInterval(tick, 1000);

  /* ------------------------------------------------------------ projects */
  let projects = [], cur = 0, auto = null;
  const show = (i, user) => {
    if (!projects.length) return;
    cur = (i + projects.length) % projects.length;
    const p = projects[cur];
    const url = p.offline ? '' : safeUrl(p.url), repo = safeUrl(p.repo);
    $('#pl-count').textContent = `${pad(cur + 1)} / ${pad(projects.length)}`;
    $('#pl-kind').textContent = p.offline ? 'In the hangar · offline' : (p.kind || (url ? 'Live' : 'Archive'));
    $('#pl-kind').style.color = url ? '' : 'var(--dim)';
    $('#pl-name').textContent = p.name;
    $('#pl-host').textContent = p.host || (url ? new URL(url, location.href).host : 'no public link');
    $('#pl-desc').textContent = p.desc || '';
    $('#pl-tech').innerHTML = String(p.tech || '').split(' · ').filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join('');
    const shot = $('#pl-shot');
    if (url) shot.href = url; else shot.removeAttribute('href');
    shot.setAttribute('aria-label', url ? `Open ${p.name}` : p.name);
    $('#pl-view').innerHTML = p.shot
      ? `<img src="${esc(p.shot)}" alt="Screenshot of ${esc(p.name)}" width="1280" height="800" decoding="async">`
      : `<span class="shot__ph"><span><b>${esc(p.name)}</b><span>${url ? 'Open to view' : 'No public build · details on the right'}</span></span></span>`;
    $('#pl-cta').innerHTML = (url ? `<a class="btn btn--hot" href="${esc(url)}" target="_blank" rel="noopener">Launch ↗</a>` : '')
      + (repo ? `<a class="btn" href="${esc(repo)}" target="_blank" rel="noopener">Source</a>` : '');
    document.querySelectorAll('#bay button').forEach((b, k) => {
      b.setAttribute('aria-current', k === cur ? 'true' : 'false');
      if (k === cur && user !== false) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    if (user) stopAuto();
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
  const closeWin = (w) => { w.hidden = true; open = open.filter((x) => x !== w); dockBtn(w.id.slice(4))?.setAttribute('aria-pressed', 'false'); };
  const openWin = (id) => {
    const w = $(`#win-${id}`); if (!w) return;
    if (!w.hidden) { closeWin(w); return; }
    const n = open.length;
    w.style.transform = `translate(calc(-50% + ${n * 26}px), calc(-50% + ${n * 22}px))`;
    w.dataset.dx = n * 26; w.dataset.dy = n * 22;
    w.hidden = false; front(w); dockBtn(id)?.setAttribute('aria-pressed', 'true');
    $('.win__x', w).focus({ preventScroll: true });
  };
  document.querySelectorAll('.dock [data-win]').forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => openWin(b.dataset.win)); });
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
      auto = setInterval(() => { if (!document.hidden && !open.length) show((cur + 1) % liveN, false); }, 7000);
      $('.main').addEventListener('pointerenter', stopAuto, { once: true });
    }

    const total = tools.reduce((n, g) => n + g.items.length, 0), max = Math.max(1, ...tools.map((g) => g.items.length));
    $('#sys-n').textContent = `${total} tools`;
    const sysHtml = tools.map((g) => `<li><div class="sys__t"><span>${esc(g.group)}</span><span>${pad(g.items.length)}</span></div><div class="sys__bar"><i style="width:${Math.round(g.items.length / max * 100)}%"></i></div><p class="sys__i">${g.items.map((t) => esc(t.name)).join(' · ')}</p></li>`).join('');
    $('#sys').innerHTML = sysHtml;
    $('#win-about .win__b').insertAdjacentHTML('beforeend', `<h3 class="sub">Systems</h3><ul class="sys rows">${sysHtml}</ul>`);

    $('#log').innerHTML = miles.slice().reverse().map((m) => `<li><b>${esc(m.year)}</b><div>${esc(m.title)}<span>${esc(m.tag)}</span></div></li>`).join('');
    $('#w-exp').innerHTML = exp.map((j) => `<article class="job"><h3>${esc(j.role)} · ${esc(j.company)}</h3><p>${esc(j.dates)} · ${esc(j.location)}</p><ul>${(j.wins || []).map((w) => `<li>${esc(w)}</li>`).join('')}</ul></article>`).join('')
      + `<h3 class="sub">Flight log</h3><ul class="rows">${miles.slice().reverse().map((m) => `<li>${esc(m.year)} · ${esc(m.title)}<span>${esc(m.body)}</span></li>`).join('')}</ul>`;
    const rows = (a) => `<ul class="rows">${(a || []).map((x) => `<li>${esc(x.title)}<span>${esc(x.meta)}</span></li>`).join('')}</ul>`;
    $('#w-awd').innerHTML = `<h3 class="grp">Competitions</h3>${rows(awd.competitions)}<h3 class="grp">Papers &amp; talks</h3>${rows(awd.presentations)}`;
    $('#w-wrt').innerHTML = `<ul class="rows">${posts.map((p) => `<li><a href="/blog/${encodeURIComponent(p.slug)}/">${esc(p.title)}</a><span>${esc(p.date)} · ${esc((p.tags || []).join(' · '))}</span><span>${esc(p.excerpt)}</span></li>`).join('')}</ul>`;
    hashWin();
  });
  addEventListener('hashchange', hashWin);

  /* ------------------------------------------------------------ globe */
  const cv = $('#globe');
  if (cv && cv.getContext) {
    const g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = 320, H = 200;
    cv.width = W * dpr; cv.height = H * dpr; g.scale(dpr, dpr);
    const R = 78, cx = W / 2, cy = H / 2 + 2, tilt = 0.38, rad = Math.PI / 180;
    const proj3 = (lat, lon, rot, r = R) => {
      const la = lat * rad, lo = lon * rad + rot;
      const x = Math.cos(la) * Math.sin(lo), y0 = Math.sin(la), z0 = Math.cos(la) * Math.cos(lo);
      return [cx + r * x, cy - r * (y0 * Math.cos(tilt) - z0 * Math.sin(tilt)), y0 * Math.sin(tilt) + z0 * Math.cos(tilt)];
    };
    const line = (pts, style, w = 1) => {
      g.strokeStyle = style; g.lineWidth = w; g.beginPath(); let pen = false;
      for (const [x, y, zz] of pts) { if (zz < 0) { pen = false; continue; } if (pen) g.lineTo(x, y); else g.moveTo(x, y); pen = true; }
      g.stroke();
    };
    const draw = (t) => {
      const rot = t * 0.00012;
      g.clearRect(0, 0, W, H);
      g.strokeStyle = 'rgba(95,212,255,.5)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
      for (let lat = -60; lat <= 60; lat += 30) { const p = []; for (let lon = 0; lon <= 360; lon += 6) p.push(proj3(lat, lon, rot)); line(p, 'rgba(95,212,255,.22)'); }
      for (let lon = 0; lon < 360; lon += 30) { const p = []; for (let lat = -90; lat <= 90; lat += 6) p.push(proj3(lat, lon, rot)); line(p, 'rgba(95,212,255,.22)'); }
      // orbit ring and a satellite on it
      const orb = []; for (let a = 0; a <= 360; a += 4) orb.push(proj3(Math.sin(a * rad) * 52, a, rot * 0.3, R * 1.32));
      g.setLineDash([3, 4]); g.strokeStyle = 'rgba(255,106,61,.55)'; g.beginPath(); orb.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.setLineDash([]);
      const a = (t * 0.02) % 360, s = proj3(Math.sin(a * rad) * 52, a, rot * 0.3, R * 1.32);
      g.fillStyle = '#ff6a3d'; g.fillRect(s[0] - 3, s[1] - 3, 6, 6);
      // the ground station: Surabaya
      const [x, y, zz] = proj3(-7.2575, 112.7521, rot);
      if (zz > 0) {
        const pulse = (t * 0.002) % 1;
        g.strokeStyle = `rgba(88,230,164,${1 - pulse})`; g.beginPath(); g.arc(x, y, 3 + pulse * 12, 0, 7); g.stroke();
        g.fillStyle = '#58e6a4'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
        g.font = '10px "Geist Mono", monospace'; g.fillText('SUB', x + 8, y + 3);
      }
    };
    if (still) draw(2.2e7); else { const loop = (t) => { if (!document.hidden && cv.offsetParent) draw(t + 2.2e7); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  }
})();
