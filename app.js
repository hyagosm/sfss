/* ══════════════════════════════════════════════════════════
   THE TOMATOES WILL NOT WAIT
   Progressive enhancement. Every module is isolated: if one
   fails, the rest of the essay and all of its text survive.
   Append ?debug to the URL to surface anything swallowed.
   ══════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  document.documentElement.classList.add('js');

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HAS_IO = typeof IntersectionObserver === 'function';
  const DEBUG = /[?&]debug\b/.test(location.search);
  const safe = (fn) => { try { fn(); } catch (e) { if (DEBUG) console.warn('[twnw]', e); } };

  /* ── ENTRY GATE ──────────────────────────────────────────
     The gate is hidden in the markup and only revealed once
     JS is confirmed alive, so it can never trap a reader
     whose JavaScript failed to load.                        */
  safe(() => {
    const gate = $('#entryGate');
    if (!gate) return;
    const enterSound = $('#enterSound');
    const enterSilent = $('#enterSilent');

    gate.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    setTimeout(() => { try { enterSound.focus(); } catch (e) {} }, 60);

    const dismiss = () => {
      gate.classList.add('closed');
      document.body.style.overflow = '';
      setTimeout(() => gate.setAttribute('hidden', ''), 700);
      const main = $('#top');
      if (main) { main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true }); main.removeAttribute('tabindex'); }
    };

    enterSound.addEventListener('click', () => { window.__twnwSound(true); dismiss(); });
    enterSilent.addEventListener('click', () => { window.__twnwSound(false); dismiss(); });

    // keep focus inside the gate while it is up
    gate.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = [enterSound, enterSilent];
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    });
  });

  /* ── SOUNDTRACK ──────────────────────────────────────────
     A local, replaceable slot: assets/audio/opening_music.mp3
     If the file is absent the control never appears, so there
     is no dead sound button and no console noise.            */
  const SOUND = (() => {
    const audio = $('#soundtrack');
    const toggle = $('#soundToggle');
    const SRC = audio.dataset.src || 'assets/audio/opening_music.mp3';
    // Set data-available="true" on #soundtrack once a real file is in place.
    // While it is "false" the site never requests it, so there is no dead
    // control and no failed request for an asset that is optional by design.
    const DECLARED = audio.dataset.available === 'true';
    const film = $('#fieldFilm');
    let available = false, wanted = false, fader = null;

    const setUI = (on) => {
      toggle.textContent = on ? 'sound on' : 'sound off';
      toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    const fadeTo = (target, done) => {
      if (fader) clearInterval(fader);
      fader = setInterval(() => {
        const step = 0.04;
        if (Math.abs(audio.volume - target) <= step) {
          audio.volume = target; clearInterval(fader); fader = null; if (done) done(); return;
        }
        audio.volume = Math.max(0, Math.min(1, audio.volume + (target > audio.volume ? step : -step)));
      }, 45);
    };

    const tryPlay = () => new Promise((resolve, reject) => {
      if (!DECLARED) { reject(); return; }
      let settled = false;
      const fail = () => { if (!settled) { settled = true; reject(); } };
      audio.addEventListener('error', fail, { once: true });
      if (!audio.src) audio.src = SRC;
      audio.volume = 0;
      const p = audio.play();
      if (p && p.then) p.then(() => { if (!settled) { settled = true; resolve(); } }).catch(fail);
      else setTimeout(() => { if (!settled) { settled = true; resolve(); } }, 400);
    });

    const start = () => tryPlay().then(() => {
      available = true; toggle.hidden = false; setUI(true); fadeTo(0.3);
    }).catch(() => { available = false; toggle.hidden = true; });

    const stop = () => { fadeTo(0, () => audio.pause()); setUI(false); };

    if (toggle) {
      toggle.addEventListener('click', () => {
        if (!audio.paused) { wanted = false; stop(); return; }
        wanted = true; start();
      });
    }

    // The film owns the audio while it plays. One soundtrack, never two.
    if (film) {
      film.addEventListener('play', () => { if (!audio.paused) stop(); });
      film.addEventListener('pause', () => { if (wanted && available) setTimeout(start, 250); });
      film.addEventListener('ended', () => { if (wanted && available) setTimeout(start, 250); });
    }

    // Probe quietly so the control only appears if a file really exists.
    window.__twnwSound = (withSound) => {
      wanted = !!withSound;
      if (!DECLARED) return;                 // silent, and no network request
      if (withSound) { start(); return; }
      available = true; toggle.hidden = false; setUI(false);
    };
    return { start, stop };
  })();
  void SOUND;

  /* ── NAV ─────────────────────────────────────────────────*/
  safe(() => {
    const nav = $('#siteNav');
    const hero = $('.hero');
    if (!nav) return;
    if (HAS_IO && hero) {
      new IntersectionObserver(([entry]) => {
        nav.classList.toggle('visible', !entry.isIntersecting);
      }, { threshold: .05 }).observe(hero);
    } else { nav.classList.add('visible'); }
  });

  /* ── FILM GRAMMAR ────────────────────────────────────────
     Different sections arrive differently: a cut, a dissolve,
     a page turn, a map opening, a note landing, a held still. */
  safe(() => {
    const marks = $$('[data-tr], [data-words]');
    if (!HAS_IO || REDUCED) { marks.forEach(el => el.classList.add('shown')); return; }

    const reveal = (el) => {
      el.classList.add('shown');
      if (el.hasAttribute('data-words')) {
        $$('span', el).forEach((s, i) => { s.style.transitionDelay = (i * 90) + 'ms'; });
      }
    };

    // threshold 0 so a section taller than the viewport still reveals, and a
    // top margin so nothing is still clipped by the time it can be clicked
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        reveal(e.target);
        io.unobserve(e.target);
      });
    }, { rootMargin: '120px 0px -8% 0px', threshold: 0 });
    marks.forEach(el => io.observe(el));

    // Safety net: anything already scrolled past must never stay hidden,
    // because a clipped panel would also be an unclickable one.
    const sweep = () => marks.forEach(el => {
      if (el.classList.contains('shown')) return;
      if (el.getBoundingClientRect().top < window.innerHeight) { reveal(el); io.unobserve(el); }
    });
    window.addEventListener('load', sweep);
    setTimeout(sweep, 1200);
  });

  /* ── TOMATO: perishability, transport, storage, alternatives ── */
  safe(() => {
    const sticky = $('.tomato-sticky');
    const question = $('#tomatoQuestion');
    const read = $('#tomatoRead');
    const clock = $('[data-clock]');
    if (!sticky) return;

    const COPY = {
      time:  { q: 'You can say no. But can you wait?', r: 'Perishability is the only clock running. Every day that passes closes an option.', c: 'day 3' },
      move:  { q: 'Can you move the crop?',            r: 'With transport, another market stops being hypothetical. It still has a cost, a route and an owner.', c: 'day 3' },
      store: { q: 'Can you buy time?',                 r: 'Stored, the clock slows down. Waiting becomes a decision instead of a loss.', c: 'day 1' },
      buyer: { q: 'Is there somewhere else to go?',    r: 'A second buyer is what makes refusing this one cost the buyer something too.', c: 'day 1' }
    };

    if (!HAS_IO) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const state = e.target.dataset.state;
        const c = COPY[state];
        if (!c) return;
        sticky.dataset.state = state;
        if (question) question.textContent = c.q;
        if (read) read.textContent = c.r;
        if (clock) clock.textContent = c.c;
      });
    }, { rootMargin: '-35% 0px -45% 0px', threshold: 0 });
    $$('.t-step').forEach(el => io.observe(el));
  });

  /* ── COFFEE MAP ──────────────────────────────────────────
     Real region geometry. Three layers that are never allowed
     to be read as one another, and never as an intensity.     */
  const PRODUCTION = {
    arabica: ['Kilimanjaro', 'Arusha', 'Mbeya', 'Ruvuma'],
    robusta: ['Kagera']
  };
  const ZONES = [
    { id: 'moshi',  label: 'Moshi',  regions: ['Kilimanjaro', 'Arusha', 'Manyara', 'Tanga'],        node: { lat: -3.35, lon: 37.34 } },
    { id: 'mbozi',  label: 'Mbozi',  regions: ['Mbeya', 'Katavi'],                                  node: { lat: -9.0,  lon: 32.8 } },
    { id: 'bukoba', label: 'Bukoba', regions: ['Kagera', 'Mara', 'Kigoma', 'Mwanza'],               node: { lat: -1.33, lon: 31.81 } },
    { id: 'mbinga', label: 'Mbinga', regions: ['Iringa', 'Njombe', 'Ruvuma'],                       node: { lat: -10.94, lon: 35.02 } }
  ];
  const FIELD_WINDOW = { lat: -3.37, lon: 36.68, label: 'Msumbi · Koffeekat' };

  const MAP_COPY = {
    production: {
      q: 'Where is coffee produced?',
      d: 'Official TCB material identifies major Arabica geography in the north and the southern highlands, and western Robusta geography around Kagera. This is categorical. No regional production intensity is implied.',
      p: 'Region boundaries: geoBoundaries (gbOpen) Tanzania ADM1, generalised for display. This vintage predates the 2016 creation of Songwe Region, so Songwe is drawn inside Mbeya rather than separately.'
    },
    auction: {
      q: 'Through which institutions does coffee enter the formal market?',
      d: 'TCB organizes auction geography through the Moshi, Mbozi, Bukoba and Mbinga zones. This is institutional geography. It is not production intensity and it is not bargaining power.',
      p: 'Zones are drawn as outlines over their member regions, never as a filled quantity.'
    },
    field: {
      q: 'Where was I actually standing?',
      d: 'Only the Arusha coffee encounters appear here. They are field windows: illustrative, memorable, and explicitly not representative of Arusha or of Tanzania.',
      p: 'Northern Uganda is not on this map. Placing it here would invent a relationship the fieldwork never observed.'
    }
  };

  safe(() => {
    const host = $('#coffeeMap');
    if (!host || typeof fetch !== 'function') return;

    fetch('assets/data/tanzania_regions.geojson')
      .then(r => { if (!r.ok) throw new Error('geo'); return r.json(); })
      .then(geo => buildMap(host, geo))
      .catch(() => { if (DEBUG) console.warn('[twnw] map data unavailable'); });
  });

  function buildMap(host, geo) {
    const NS = 'http://www.w3.org/2000/svg';
    const W = 720, PAD = 28;
    let minX = 999, maxX = -999, minY = 999, maxY = -999;
    geo.features.forEach(f => f.geometry.coordinates.forEach(poly => poly.forEach(ring => ring.forEach(p => {
      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
    }))));
    const scale = (W - PAD * 2) / (maxX - minX);
    const H = (maxY - minY) * scale + PAD * 2;
    const px = lon => PAD + (lon - minX) * scale;
    const py = lat => PAD + (maxY - lat) * scale;

    const pathFor = (f) => {
      let d = '';
      f.geometry.coordinates.forEach(poly => poly.forEach(ring => {
        ring.forEach((p, i) => { d += (i ? 'L' : 'M') + px(p[0]).toFixed(1) + ' ' + py(p[1]).toFixed(1); });
        d += 'Z';
      }));
      return d;
    };

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Math.round(H));
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('role', 'presentation');

    const byName = {};
    const gRegions = document.createElementNS(NS, 'g');
    geo.features.forEach(f => {
      const name = f.properties.name;
      byName[name] = f;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', pathFor(f));
      p.setAttribute('class', 'tz-region');
      p.setAttribute('data-region', name);
      const t = document.createElementNS(NS, 'title');
      t.textContent = name;
      p.appendChild(t);
      gRegions.appendChild(p);
    });
    svg.appendChild(gRegions);

    const gZones = document.createElementNS(NS, 'g');
    const gNodes = document.createElementNS(NS, 'g');
    ZONES.forEach(z => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'tz-zone');
      z.regions.forEach(rn => {
        if (!byName[rn]) return;
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', pathFor(byName[rn]));
        g.appendChild(p);
      });
      gZones.appendChild(g);

      const n = document.createElementNS(NS, 'g');
      n.setAttribute('class', 'tz-node');
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', px(z.node.lon).toFixed(1));
      c.setAttribute('cy', py(z.node.lat).toFixed(1));
      c.setAttribute('r', '4');
      const tx = document.createElementNS(NS, 'text');
      tx.setAttribute('x', (px(z.node.lon) + 8).toFixed(1));
      tx.setAttribute('y', (py(z.node.lat) + 3.5).toFixed(1));
      tx.textContent = z.label;
      n.appendChild(c); n.appendChild(tx);
      gNodes.appendChild(n);
    });
    svg.appendChild(gZones);
    svg.appendChild(gNodes);

    const fw = document.createElementNS(NS, 'g');
    fw.setAttribute('class', 'tz-fw');
    const halo = document.createElementNS(NS, 'circle');
    halo.setAttribute('class', 'halo');
    halo.setAttribute('cx', px(FIELD_WINDOW.lon).toFixed(1));
    halo.setAttribute('cy', py(FIELD_WINDOW.lat).toFixed(1));
    halo.setAttribute('r', '12');
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('class', 'dot');
    dot.setAttribute('cx', px(FIELD_WINDOW.lon).toFixed(1));
    dot.setAttribute('cy', py(FIELD_WINDOW.lat).toFixed(1));
    dot.setAttribute('r', '3.5');
    const ftx = document.createElementNS(NS, 'text');
    ftx.setAttribute('x', (px(FIELD_WINDOW.lon) - 16).toFixed(1));
    ftx.setAttribute('y', (py(FIELD_WINDOW.lat) - 17).toFixed(1));
    ftx.setAttribute('text-anchor', 'end');
    ftx.textContent = FIELD_WINDOW.label;
    fw.appendChild(halo); fw.appendChild(dot); fw.appendChild(ftx);
    svg.appendChild(fw);

    host.replaceChildren(svg);

    const stage = $('.coffee-map-stage');
    const question = $('#coffeeMapQuestion');
    const desc = $('#coffeeMapDesc');
    const prov = $('#mapProv');
    const zoneList = $('[data-zones]');

    function apply(layer) {
      const showProduction = layer === 'production';
      $$('.tz-region', svg).forEach(p => {
        const n = p.getAttribute('data-region');
        p.classList.toggle('arabica', showProduction && PRODUCTION.arabica.indexOf(n) > -1);
        p.classList.toggle('robusta', showProduction && PRODUCTION.robusta.indexOf(n) > -1);
      });
      $$('.tz-zone', svg).forEach(g => g.classList.toggle('on', layer === 'auction'));
      $$('.tz-node', svg).forEach(g => g.classList.toggle('on', layer === 'auction'));
      fw.classList.toggle('on', layer === 'field');
      if (zoneList) zoneList.hidden = layer !== 'auction';
      if (stage) stage.dataset.layer = layer;
      const c = MAP_COPY[layer];
      if (c) {
        if (question) question.textContent = c.q;
        if (desc) desc.textContent = c.d;
        if (prov) prov.textContent = c.p;
      }
      $$('.map-btn').forEach(b => b.classList.toggle('active', b.dataset.layer === layer));
    }

    $$('.map-btn').forEach(b => b.addEventListener('click', () => apply(b.dataset.layer)));
    apply('production');
  }

  /* ── COFFEE FUNCTIONS ────────────────────────────────────
     Progressive disclosure: one gate at a time, and the value
     split stays marked unknown because it was never measured. */
  const GATES = [
    { t: 'Cup',            fn: 'Retail and taste. The only price in the sequence that is openly displayed.', rq: 'Nothing, on the drinking side.', op: 'Sets what a consumer believes coffee costs, and reveals nothing about how that figure was divided.' },
    { t: 'Production',     fn: 'Growing and harvesting the cherry.', rq: 'Land, planting material, years before a first yield, household labour.', op: 'A perennial crop commits land and time in advance, which narrows what else the land can do.' },
    { t: 'Labour',         fn: 'Picking, selectively and repeatedly, at ripeness.', rq: 'Workers, and terms on which they work.', op: 'Timing affects quality, so being able to command labour at the right moment is itself a position.', gap: true },
    { t: 'Processing',     fn: 'Turning cherry into something storable and gradable.', rq: 'Equipment or access to it, water, space, knowledge, capital.', op: 'Processing converts a perishable into something that can wait. Whoever controls it controls the clock from the tomato chapter.' },
    { t: 'Organization',   fn: 'Aggregating small lots into a volume worth moving and worth buying.', rq: 'Storage, transport, working capital, a market route.', op: 'Opens access to buyers who will not deal in small lots at all. Alternatives change here.' },
    { t: 'Auction rules',  fn: 'The sector mechanism for price formation and market access.', rq: 'Licensing, registration, standing to participate.', op: 'Rules decide who may transact and on what terms. Participation is a permission, not a default.' },
    { t: 'Documentation',  fn: 'Making a lot legible: origin, grade, chain of custody.', rq: 'Records, certification costs, administrative capacity.', op: 'The bean becomes information. Documentation opens premium markets and excludes whoever cannot produce it.' },
    { t: 'Export and roast', fn: 'Licensed market access, branding, and the downstream functions.', rq: 'Licences, contracts, finance, compliance capacity, a brand somebody trusts.', op: 'Conditions set outside the country now apply inside the transaction, and the product acquires the price the cup implies.' }
  ];

  safe(() => {
    const list = $('#gateList');
    if (!list) return;
    GATES.forEach((g, i) => {
      const li = document.createElement('li');
      li.className = 'gate-item';
      li.dataset.open = 'false';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gate-btn';
      btn.setAttribute('aria-expanded', 'false');
      const pid = 'gate-panel-' + i;
      btn.setAttribute('aria-controls', pid);
      const n = document.createElement('span'); n.className = 'gate-n'; n.textContent = String(i + 1).padStart(2, '0');
      const t = document.createElement('span'); t.className = 'gate-t'; t.textContent = g.t;
      const x = document.createElement('span'); x.className = 'gate-x'; x.setAttribute('aria-hidden', 'true'); x.textContent = '+';
      btn.append(n, t, x);

      const panel = document.createElement('div');
      panel.className = 'gate-panel';
      panel.id = pid;
      const dl = document.createElement('dl');
      [['Function added', g.fn], ['Resource required', g.rq], ['Option created or constrained', g.op]].forEach(row => {
        const dt = document.createElement('dt'); dt.textContent = row[0];
        const dd = document.createElement('dd'); dd.textContent = row[1];
        dl.append(dt, dd);
      });
      const dt2 = document.createElement('dt'); dt2.textContent = 'Value captured here';
      const dd2 = document.createElement('dd'); dd2.className = 'unk';
      dd2.textContent = g.gap
        ? 'Unknown. This is the gap the essay stops at rather than fills.'
        : 'Unknown. Not measured by this project.';
      dl.append(dt2, dd2);
      panel.appendChild(dl);

      btn.addEventListener('click', () => {
        const open = li.dataset.open === 'true';
        li.dataset.open = open ? 'false' : 'true';
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      });

      li.append(btn, panel);
      list.appendChild(li);
    });
  });

  /* ── SOURCE DRAWER ───────────────────────────────────────*/
  safe(() => {
    const drawer = $('#sourceDrawer');
    const content = $('#drawerContent');
    const closeBtn = $('#drawerClose');
    if (!drawer) return;
    const sourceMap = new Map((window.SOURCES || []).map(s => [s.id, s]));
    let last = null;

    const close = () => {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
      if (last) { try { last.focus(); } catch (e) {} }
    };
    closeBtn.addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    document.addEventListener('click', e => {
      if (drawer.classList.contains('open') && !drawer.contains(e.target) && !e.target.closest('.source')) close();
    });

    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

    $$('.source').forEach(btn => btn.addEventListener('click', () => {
      const s = sourceMap.get(btn.dataset.source);
      if (!s) return;
      last = btn;
      content.replaceChildren();
      content.appendChild(el('p', 'drawer-tag', s.id + ' · ' + s.type));
      content.appendChild(el('h3', null, s.short));

      const cite = el('p');
      cite.appendChild(el('strong', null, s.author));
      cite.appendChild(document.createTextNode(' (' + s.year + '). '));
      cite.appendChild(el('em', null, s.title));
      cite.appendChild(document.createTextNode('.'));
      content.appendChild(cite);

      content.appendChild(el('p', 'drawer-pages', 'Relevant pages / scope: ' + s.pages));

      const sup = el('div', 'drawer-supports');
      sup.appendChild(el('strong', null, 'Used here to support'));
      sup.appendChild(document.createElement('br'));
      sup.appendChild(document.createTextNode(s.supports));
      content.appendChild(sup);

      const used = el('p', 'drawer-used');
      used.appendChild(el('strong', null, 'Used in: '));
      used.appendChild(document.createTextNode((s.used_in || []).join(' · ')));
      content.appendChild(used);

      if (s.url) {
        const p = el('p');
        const a = el('a', null, 'open source ↗');
        a.href = s.url; a.target = '_blank'; a.rel = 'noreferrer';
        p.appendChild(a);
        content.appendChild(p);
      }

      drawer.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
      try { closeBtn.focus(); } catch (e) {}
    }));
  });

  /* ── BIBLIOGRAPHY ────────────────────────────────────────*/
  safe(() => {
    const bib = $('#bibliography');
    if (!bib) return;
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

    function render(filter) {
      const list = (window.SOURCES || []).filter(s => filter === 'all' || (s.tags || []).indexOf(filter) > -1);
      bib.replaceChildren();
      list.forEach(s => {
        const art = el('article', 'bib-item');
        art.appendChild(el('span', 'bib-id', s.id + ' · ' + s.type));
        art.appendChild(el('h3', null, s.short));

        const cite = el('p');
        cite.appendChild(document.createTextNode(s.author + ' (' + s.year + '). '));
        cite.appendChild(el('em', null, s.title));
        cite.appendChild(document.createTextNode('.'));
        art.appendChild(cite);

        const pages = el('p');
        pages.appendChild(el('strong', null, 'Relevant pages / scope: '));
        pages.appendChild(document.createTextNode(s.pages));
        art.appendChild(pages);

        const used = el('p', 'bib-used');
        used.appendChild(el('strong', null, 'Used in: '));
        used.appendChild(document.createTextNode((s.used_in || []).join(' · ')));
        art.appendChild(used);

        if (s.url) {
          const p = el('p');
          const a = el('a', null, 'open source ↗');
          a.href = s.url; a.target = '_blank'; a.rel = 'noreferrer';
          p.appendChild(a);
          art.appendChild(p);
        }
        bib.appendChild(art);
      });
      bib.setAttribute('aria-label', list.length + ' references shown');
    }

    render('all');
    $$('.filter').forEach(btn => btn.addEventListener('click', () => {
      $$('.filter').forEach(b => b.classList.toggle('active', b === btn));
      render(btn.dataset.filter);
    }));
  });

  /* ── AMBIENT LOOPS ───────────────────────────────────────
     Short real clips, muted, played only while on screen and
     never when the reader has asked for reduced motion.      */
  safe(() => {
    const loops = $$('video[loop]:not(#fieldFilm)');
    if (!loops.length || !HAS_IO) return;
    if (REDUCED) { loops.forEach(v => { v.setAttribute('controls', ''); v.preload = 'metadata'; }); return; }
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) {
        if (!v.dataset.lit) { v.preload = 'auto'; v.dataset.lit = '1'; }
        const p = v.play(); if (p && p.catch) p.catch(() => {});
      } else { v.pause(); }
    }), { rootMargin: '200px' });
    loops.forEach(v => io.observe(v));
  });
})();
