/* ============================================================
   THE TOMATOES WILL NOT WAIT
   Progressive enhancement: every module is isolated. If one
   fails, the rest of the site — and all of its text — survives.
   ============================================================ */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HAS_IO = typeof IntersectionObserver === 'function';

  // Modules are isolated so a failure never breaks the page. Append ?debug to
  // the URL to surface anything that was swallowed.
  var DEBUG = /[?&]debug\b/.test(location.search);
  function safe(fn) {
    try { fn(); } catch (e) { if (DEBUG && window.console) console.warn('[twnw] module failed:', e); }
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  /* ---------------------------------------------------------
     DATA
     --------------------------------------------------------- */
  var INLINE = window.__TWNW__ || {};
  var MANIFEST = null;

  function loadJSON(path, key) {
    var inline = INLINE[key];
    if (inline) return Promise.resolve(inline);
    if (typeof fetch !== 'function') return Promise.resolve(null);
    return fetch(path).then(function (r) {
      if (!r.ok) throw new Error('bad status');
      return r.json();
    }).catch(function () { return null; });
  }

  /* ---------------------------------------------------------
     REVEAL
     --------------------------------------------------------- */
  function initReveal() {
    var items = $$('.rv');
    if (!HAS_IO || REDUCED) { items.forEach(function (el) { el.classList.add('in'); }); }
    else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
      items.forEach(function (el) { io.observe(el); });
    }

    // staggered lists
    var lists = $$('[data-words], [data-qlist]');
    lists.forEach(function (list) {
      var kids = $$('li', list);
      if (!HAS_IO || REDUCED) { kids.forEach(function (li) { li.classList.add('in'); }); return; }
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          kids.forEach(function (li, i) { setTimeout(function () { li.classList.add('in'); }, i * 110); });
          io2.unobserve(e.target);
        });
      }, { threshold: 0.25 });
      io2.observe(list);
    });
  }

  /* ---------------------------------------------------------
     NAV + PROGRESS
     --------------------------------------------------------- */
  function initNav() {
    var nav = $('#nav'), bar = $('#progress'), hero = $('#top');
    var links = $$('.nav__links a');
    var sections = links.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);

    if (HAS_IO && hero) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { nav.classList.toggle('show', !e.isIntersecting); });
      }, { threshold: 0.15 }).observe(hero);
    } else { nav.classList.add('show'); }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = (h > 0 ? clamp(window.scrollY / h, 0, 1) * 100 : 0) + '%';
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (HAS_IO && sections.length) {
      var current = null;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          if (current === e.target) return;
          current = e.target;
          links.forEach(function (a) {
            a.setAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id ? 'true' : 'false');
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      sections.forEach(function (s) { io.observe(s); });
    }
  }

  /* ---------------------------------------------------------
     SOUND GATE + SOUNDTRACK
     --------------------------------------------------------- */
  function initGate() {
    var gate = $('#gate'), btnSound = $('#gate-sound'), btnSilent = $('#gate-silent');
    var audio = $('#track'), toggle = $('#sound'), label = $('#sound-label');
    if (!gate) return;

    // Resolved at click time: the gate never waits on the data layer.
    function trackSrc() {
      try {
        var a = MANIFEST && MANIFEST.audio;
        if (a && a.opening_music && a.present !== false) return 'assets/' + a.opening_music;
      } catch (e) {}
      return null;
    }

    var available = false, fadeTimer = null;

    function stopFade() { if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; } }

    function fadeTo(target, done) {
      stopFade();
      fadeTimer = setInterval(function () {
        var v = audio.volume, step = 0.035;
        if (Math.abs(v - target) <= step) { audio.volume = target; stopFade(); if (done) done(); return; }
        audio.volume = clamp(v + (target > v ? step : -step), 0, 1);
      }, 45);
    }

    function setUI(on) {
      toggle.dataset.state = on ? 'playing' : 'muted';
      toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
      label.textContent = on ? 'Sound on' : 'Sound off';
    }

    function tryPlay() {
      var src = trackSrc();
      if (!src) return Promise.reject();
      return new Promise(function (resolve, reject) {
        var settled = false;
        function fail() { if (!settled) { settled = true; reject(); } }
        audio.addEventListener('error', fail, { once: true });
        audio.src = src;
        audio.volume = 0;
        var p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(function () { if (!settled) { settled = true; resolve(); } }).catch(fail);
        } else {
          setTimeout(function () { if (!settled) { settled = true; resolve(); } }, 400);
        }
      });
    }

    function dismiss() {
      gate.classList.add('gone');
      setTimeout(function () { gate.setAttribute('hidden', ''); }, 850);
      var main = $('#main');
      if (main) { main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true }); main.removeAttribute('tabindex'); }
    }

    btnSound.addEventListener('click', function () {
      tryPlay().then(function () {
        available = true;
        toggle.classList.add('on');
        setUI(true);
        fadeTo(0.32);
      }).catch(function () {
        available = false;
        toggle.classList.remove('on');
      });
      dismiss();
    });

    btnSilent.addEventListener('click', function () {
      if (trackSrc()) { toggle.classList.add('on'); setUI(false); }
      dismiss();
    });

    toggle.addEventListener('click', function () {
      if (!available) {
        tryPlay().then(function () {
          available = true; setUI(true); fadeTo(0.32);
        }).catch(function () {
          toggle.classList.remove('on');
        });
        return;
      }
      if (audio.paused) {
        audio.play().then(function () { setUI(true); fadeTo(0.32); }).catch(function () {});
      } else {
        fadeTo(0, function () { audio.pause(); });
        setUI(false);
      }
    });

    // show the gate only once JS is confirmed alive
    gate.removeAttribute('hidden');
    setTimeout(function () { try { btnSound.focus(); } catch (e) {} }, 60);

    // keep focus inside the gate while it is up
    gate.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = [btnSound, btnSilent];
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    });
  }

  /* ---------------------------------------------------------
     DOCUMENTARY MEDIA
     Mounts real files over the designed typographic plates.
     A missing file simply leaves the plate in place.
     --------------------------------------------------------- */
  function initAssets(manifest) {
    if (!manifest || !manifest.assets) return;
    var byId = {};
    manifest.assets.forEach(function (a) { byId[a.id] = a; });

    $$('[data-asset]').forEach(function (host) {
      var a = byId[host.getAttribute('data-asset')];
      if (!a || !a.file) return;
      // Never request a file the manifest reports as absent: the designed
      // plate stays, and the page makes no failed requests.
      if (a.present === false) return;
      var plateLine = $('.plate__line', host);
      var describe = a.alt || (plateLine ? plateLine.textContent.trim() : '');
      if (a.crop) host.style.setProperty('--pos', a.crop);

      if (a.type === 'video') mountVideo(host, a, describe);
      else mountImage(host, a, describe);

      var cap = $('[data-caption="' + a.id + '"]');
      if (cap) {
        var bits = [a.caption, a.location, a.date].filter(function (x) { return x; });
        cap.textContent = bits.join(' · ');
      }
    });

    function mountImage(host, a, describe) {
      var img = new Image();
      img.decoding = 'async';
      if (host.closest('.hero')) { img.loading = 'eager'; img.fetchPriority = 'high'; }
      else { img.loading = 'lazy'; }
      img.alt = describe;
      img.addEventListener('load', function () {
        host.insertBefore(img, host.firstChild);
        host.classList.add('has-media');
      });
      img.addEventListener('error', function () { /* plate stays; nothing breaks */ });
      img.src = 'assets/' + a.file;
    }

    function mountVideo(host, a, describe) {
      var v = document.createElement('video');
      v.muted = true; v.defaultMuted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.setAttribute('aria-label', describe);
      v.preload = 'metadata';
      if (a.poster && a.poster_present !== false) v.poster = 'assets/' + a.poster;
      v.addEventListener('loadedmetadata', function () {
        host.insertBefore(v, host.firstChild);
        host.classList.add('has-media');
        if (REDUCED) return;
        if (HAS_IO) {
          new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
              if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
              else { v.pause(); }
            });
          }, { threshold: 0.25 }).observe(host);
        }
      });
      v.addEventListener('error', function () { /* plate stays */ });
      v.src = 'assets/' + a.file;
    }
  }

  /* ---------------------------------------------------------
     EMBEDDED FILM
     --------------------------------------------------------- */
  function initFilm(manifest) {
    var host = $('#film-player');
    if (!host || !manifest || !manifest.film || !manifest.film.video) return;
    var f = manifest.film;
    if (f.present === false) return;

    var v = document.createElement('video');
    v.controls = true;
    v.preload = 'metadata';
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('controlsList', 'nodownload');
    if (f.poster && f.poster_present !== false) v.poster = 'assets/' + f.poster;
    if (f.captions && f.captions_present !== false) {
      var t = document.createElement('track');
      t.kind = 'captions'; t.label = 'English'; t.srclang = 'en';
      t.src = 'assets/' + f.captions; t.default = true;
      v.appendChild(t);
    }
    v.addEventListener('loadedmetadata', function () {
      host.innerHTML = '';
      host.appendChild(v);
    });
    v.addEventListener('error', function () { /* title card stays */ });
    v.src = 'assets/' + f.video;

    // transcript, only if the caption file genuinely resolves
    if (f.captions && f.captions_present !== false && typeof fetch === 'function') {
      fetch('assets/' + f.captions).then(function (r) {
        if (!r.ok) throw new Error('no captions');
        return r.text();
      }).then(function (txt) {
        var lines = txt.split(/\r?\n/).filter(function (l) {
          return l && !/^WEBVTT/i.test(l) && !/-->/.test(l) && !/^\d+$/.test(l.trim()) && !/^NOTE/.test(l);
        });
        if (!lines.length) return;
        var body = $('#film-transcript-body');
        body.textContent = '';
        lines.forEach(function (l) {
          var p = document.createElement('p');
          p.textContent = l;
          p.style.margin = '0 0 .5rem';
          body.appendChild(p);
        });
        $('#film-transcript').removeAttribute('hidden');
      }).catch(function () {});
    }
  }

  /* ---------------------------------------------------------
     THE WAIT / TOMATO MECHANISM
     --------------------------------------------------------- */
  function initWait() {
    var host = $('[data-wait]');
    if (!host) return;
    var dayEl = $('[data-wait-day]', host);
    var fill = $('[data-wait-fill]', host);
    var stateEl = $('[data-wait-state]', host);
    var readEl = $('[data-wait-read]', host);
    var opts = $$('[data-opt]', host);
    var optsList = $('[data-wait-opts]', host);
    if (optsList) optsList.removeAttribute('aria-live');
    if (readEl) readEl.setAttribute('aria-live', 'polite');

    var MAXDAY = 6;
    var day = 0;
    var res = { move: false, store: false, alt: false };

    function open(key) {
      if (key === 'refuse') return day < 3 || res.store;
      if (key === 'move') return res.move;
      if (key === 'store') return res.store;
      if (key === 'alt') return res.alt && (res.move || day < 3);
      return false;
    }

    function stateText() {
      if (day === 0 && !res.move && !res.store && !res.alt)
        return 'The crop is picked. Right now the producer can say no to any price.';
      if (res.store && day >= 3)
        return 'Stored, the clock slows down. Waiting becomes a decision rather than a loss.';
      if (day >= 5 && !res.store)
        return 'The crop will not survive another negotiation. Whatever is offered now is the price.';
      if (day >= 3 && !res.store)
        return 'The right to refuse is completely intact. It has nowhere left to go.';
      if (res.move && res.alt)
        return 'Transport and a second buyer together: refusing this offer now costs something the buyer can feel.';
      if (res.move)
        return 'With transport, another market stops being hypothetical.';
      if (res.alt)
        return 'A second buyer exists. Whether they can be reached in time is a different question.';
      return 'Day ' + day + '. Still sellable, and every hour of that is doing bargaining work.';
    }

    function render() {
      dayEl.textContent = day;
      var freshness = res.store ? clamp(100 - (day / MAXDAY) * 35, 0, 100) : clamp(100 - (day / MAXDAY) * 100, 0, 100);
      fill.style.width = freshness + '%';
      fill.style.background = freshness > 55 ? 'var(--tomato)' : (freshness > 25 ? '#8E4433' : '#5C3128');
      stateEl.textContent = stateText();
      var n = 0;
      opts.forEach(function (li) {
        var ok = open(li.getAttribute('data-opt'));
        if (ok) n++;
        li.setAttribute('data-open', ok ? 'yes' : 'no');
      });
      readEl.textContent = n === 0
        ? 'No options open. This is what an intact right to refuse looks like when nothing supports it.'
        : n + ' of 4 options open on day ' + day + '.';
    }

    $$('[data-res]', host).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var k = btn.getAttribute('data-res');
        res[k] = !res[k];
        btn.setAttribute('aria-pressed', res[k] ? 'true' : 'false');
        render();
      });
    });

    if (REDUCED) { day = 4; render(); return; }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var r = host.getBoundingClientRect();
        var vh = window.innerHeight;
        var p = clamp((vh - r.top) / (vh + r.height), 0, 1);
        var d = Math.round(clamp((p - 0.18) / 0.62, 0, 1) * MAXDAY);
        if (d !== day) { day = d; render(); }
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    render();
    onScroll();
  }

  /* ---------------------------------------------------------
     SAME MARKET, DIFFERENT POSITIONS
     --------------------------------------------------------- */
  var POSITIONS = {
    producer: {
      name: 'Producer-seller',
      rows: [
        ['Selling', 'What they grew themselves.'],
        ['Capital at risk', 'A season of inputs, labour and land use, all already spent.'],
        ['If the price is bad', 'The loss is theirs, and it is the whole season’s loss.'],
        ['Who sets the hours', 'Themselves, inside the hours the market keeps.'],
        ['End of the day', 'Unsold stock they still own, and still have to do something with.']
      ],
      note: 'Closest to the tomato chapter: perishability, transport and the ability to wait are decisive here.'
    },
    reseller: {
      name: 'Reseller',
      rows: [
        ['Selling', 'Stock bought from someone else, often that same morning.'],
        ['Capital at risk', 'Cash already converted into goods that deteriorate.'],
        ['If the price is bad', 'The loss is theirs too — but it is one day’s loss, not one season’s.'],
        ['Who sets the hours', 'Themselves, and whoever they buy from.'],
        ['End of the day', 'Unsold stock they paid for, and a decision about tomorrow’s buying.']
      ],
      note: 'Performs a function the system needs, and sits in a different relation to risk than the person who grew the crop.'
    },
    employee: {
      name: 'Hired seller',
      rows: [
        ['Selling', 'Somebody else’s stock.'],
        ['Capital at risk', 'None of the stock. Their own day, and their own position.'],
        ['If the price is bad', 'Not their loss directly — which does not mean it does not reach them.'],
        ['Who sets the hours', 'The person who owns the stock.'],
        ['End of the day', 'A wage, if it is paid, and no claim on what did not sell.']
      ],
      note: 'A wage relation inside a market that looks, in a photograph, exactly like the other two.'
    }
  };

  function initPositions() {
    var host = $('[data-pos]');
    if (!host) return;
    var body = $('[data-posbody]', host);
    var tabs = $$('[data-postab]', host);

    function show(key) {
      var d = POSITIONS[key];
      if (!d) return;
      tabs.forEach(function (t) {
        t.setAttribute('aria-selected', t.getAttribute('data-postab') === key ? 'true' : 'false');
      });
      body.innerHTML = '';
      var h = document.createElement('p');
      h.className = 'pos__name';
      h.textContent = d.name;
      body.appendChild(h);
      var ul = document.createElement('ul');
      ul.className = 'pos__rows';
      d.rows.forEach(function (r) {
        var li = document.createElement('li');
        var b = document.createElement('b'); b.textContent = r[0];
        var s = document.createElement('span'); s.textContent = r[1];
        li.appendChild(b); li.appendChild(s);
        ul.appendChild(li);
      });
      body.appendChild(ul);
      var n = document.createElement('p');
      n.className = 'body small muted';
      n.style.marginTop = '1.2rem';
      n.textContent = d.note;
      body.appendChild(n);
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(t.getAttribute('data-postab')); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, j = null;
        if (k === 'ArrowRight') j = (i + 1) % tabs.length;
        if (k === 'ArrowLeft') j = (i + tabs.length - 1) % tabs.length;
        if (j === null) return;
        e.preventDefault();
        tabs[j].focus();
        show(tabs[j].getAttribute('data-postab'));
      });
    });
    show('producer');
  }

  /* ---------------------------------------------------------
     COFFEE MAP
     --------------------------------------------------------- */
  function initMap(geo, cfg) {
    var host = $('#map-svg');
    if (!host || !geo || !cfg) return;

    var W = 720, PAD = 26;
    var lons = [], lats = [];
    geo.features.forEach(function (f) {
      f.geometry.coordinates.forEach(function (poly) {
        poly.forEach(function (ring) {
          ring.forEach(function (p) { lons.push(p[0]); lats.push(p[1]); });
        });
      });
    });
    var minX = Math.min.apply(null, lons), maxX = Math.max.apply(null, lons);
    var minY = Math.min.apply(null, lats), maxY = Math.max.apply(null, lats);
    var scale = (W - PAD * 2) / (maxX - minX);
    var H = (maxY - minY) * scale + PAD * 2;

    function px(lon) { return PAD + (lon - minX) * scale; }
    function py(lat) { return PAD + (maxY - lat) * scale; }

    function pathFor(feature) {
      var d = '';
      feature.geometry.coordinates.forEach(function (poly) {
        poly.forEach(function (ring) {
          ring.forEach(function (p, i) {
            d += (i ? 'L' : 'M') + px(p[0]).toFixed(1) + ' ' + py(p[1]).toFixed(1);
          });
          d += 'Z';
        });
      });
      return d;
    }

    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Math.round(H));
    svg.setAttribute('role', 'presentation');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    var arabica = (cfg.production.categories.find(function (c) { return c.id === 'arabica'; }) || {}).regions || [];
    var robusta = (cfg.production.categories.find(function (c) { return c.id === 'robusta'; }) || {}).regions || [];

    var gRegions = document.createElementNS(NS, 'g');
    var paths = {};
    geo.features.forEach(function (f) {
      var name = f.properties.name;
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', pathFor(f));
      p.setAttribute('class', 'map__region');
      p.setAttribute('data-region', name);
      var title = document.createElementNS(NS, 'title');
      title.textContent = name;
      p.appendChild(title);
      gRegions.appendChild(p);
      paths[name] = f;
    });
    svg.appendChild(gRegions);

    // zone membership drawn as outlines over member regions — never a merged
    // boundary this project cannot verify, and never an intensity value.
    var gZones = document.createElementNS(NS, 'g');
    cfg.institutional.zones.forEach(function (z) {
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'map__zone');
      g.setAttribute('data-zone', z.id);
      z.regions.forEach(function (rn) {
        if (!paths[rn]) return;
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('d', pathFor(paths[rn]));
        g.appendChild(p);
      });
      gZones.appendChild(g);
    });
    svg.appendChild(gZones);

    var gNodes = document.createElementNS(NS, 'g');
    cfg.institutional.zones.forEach(function (z) {
      if (!z.node) return;
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'map__node');
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', px(z.node.lon).toFixed(1));
      c.setAttribute('cy', py(z.node.lat).toFixed(1));
      c.setAttribute('r', '4');
      var t = document.createElementNS(NS, 'text');
      t.setAttribute('x', (px(z.node.lon) + 8).toFixed(1));
      t.setAttribute('y', (py(z.node.lat) + 3.5).toFixed(1));
      t.textContent = z.label;
      g.appendChild(c); g.appendChild(t);
      gNodes.appendChild(g);
    });
    svg.appendChild(gNodes);

    var gFW = document.createElementNS(NS, 'g');
    cfg.field_windows.points.forEach(function (pt) {
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'map__fw');
      var halo = document.createElementNS(NS, 'circle');
      halo.setAttribute('class', 'halo');
      halo.setAttribute('cx', px(pt.lon).toFixed(1));
      halo.setAttribute('cy', py(pt.lat).toFixed(1));
      halo.setAttribute('r', '11');
      var dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('class', 'dot');
      dot.setAttribute('cx', px(pt.lon).toFixed(1));
      dot.setAttribute('cy', py(pt.lat).toFixed(1));
      dot.setAttribute('r', '3.5');
      var t = document.createElementNS(NS, 'text');
      t.setAttribute('x', (px(pt.lon) - 14).toFixed(1));
      t.setAttribute('y', (py(pt.lat) - 16).toFixed(1));
      t.setAttribute('text-anchor', 'end');
      t.textContent = 'Field window';
      g.appendChild(halo); g.appendChild(dot); g.appendChild(t);
      gFW.appendChild(g);
    });
    svg.appendChild(gFW);

    host.innerHTML = '';
    host.appendChild(svg);

    /* layer control ---------------------------------------- */
    var wrap = $('#coffeemap');
    var state = { production: false, institutional: false, field: false };

    function apply() {
      $$('.map__region', svg).forEach(function (p) {
        var n = p.getAttribute('data-region');
        p.classList.toggle('arabica', state.production && arabica.indexOf(n) > -1);
        p.classList.toggle('robusta', state.production && robusta.indexOf(n) > -1);
      });
      $$('.map__zone', svg).forEach(function (g) { g.classList.toggle('on', state.institutional); });
      $$('.map__node', svg).forEach(function (g) { g.classList.toggle('on', state.institutional); });
      $$('.map__fw', svg).forEach(function (g) { g.classList.toggle('on', state.field); });
      $$('[data-layer]').forEach(function (b) {
        b.setAttribute('aria-pressed', state[b.getAttribute('data-layer')] ? 'true' : 'false');
      });
      note();
    }

    var NOTES = {
      base: cfg.production.unmarked_note,
      production: cfg.production.unmarked_note + ' ' + cfg.boundary_provenance.caveat,
      institutional: cfg.institutional.encoding + ' ' + cfg.institutional.attribution,
      field: cfg.field_windows.disclaimer + ' ' + cfg.excluded.gulu
    };
    function note() {
      var el = $('#map-note');
      if (!el) return;
      var k = state.field ? 'field' : (state.institutional ? 'institutional' : (state.production ? 'production' : 'base'));
      el.textContent = NOTES[k];
    }

    $$('[data-layer]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-layer');
        state[k] = !state[k];
        wrap.classList.remove('stripped');
        apply();
      });
    });

    /* legend ------------------------------------------------ */
    var legend = $('#map-legend');
    if (legend) {
      [
        ['k-arabica', 'Highland Arabica production geography — category, not quantity'],
        ['k-robusta', 'Western Robusta production geography'],
        ['k-neutral', 'Not part of the categorical geography this map will assert'],
        ['k-zone', 'Auction and zone geography — institutional, never production intensity'],
        ['k-fw', 'Where the fieldwork stood — illustrative only']
      ].forEach(function (row) {
        var li = document.createElement('li');
        var i = document.createElement('i'); i.className = row[0];
        var s = document.createElement('span'); s.textContent = row[1];
        li.appendChild(i); li.appendChild(s);
        legend.appendChild(li);
      });
    }

    apply();

    /* scroll cues ------------------------------------------- */
    if (HAS_IO) {
      var cues = $$('[data-mapcue]');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var k = e.target.getAttribute('data-mapcue');
          if (k === 'strip') { wrap.classList.add('stripped'); }
          else { wrap.classList.remove('stripped'); state[k] = true; apply(); }
        });
      }, { rootMargin: '0px 0px -35% 0px', threshold: 0.5 });
      cues.forEach(function (c) { io.observe(c); });
    } else {
      state.production = state.institutional = state.field = true;
      apply();
    }
  }

  /* ---------------------------------------------------------
     COFFEE FUNCTIONS LADDER
     --------------------------------------------------------- */
  var LADDER = [
    { t: 'Cup', fn: 'The point where most people meet coffee, and the only price in the whole sequence that is openly displayed.', rq: 'Nothing, on the drinking side.', op: 'Sets what a consumer believes coffee costs — and reveals nothing about how that figure was divided.', vc: null },
    { t: 'Production', fn: 'Growing and harvesting the cherry.', rq: 'Land, planting material, years before a first yield, household labour.', op: 'A perennial crop commits land and time in advance. That commitment narrows what else the land can be used for.', vc: null },
    { t: 'Labour', fn: 'Picking, selectively and repeatedly, at ripeness.', rq: 'Workers, and terms on which they work.', op: 'Timing affects quality, so being able to command labour at the right moment is itself a position.', vc: null, claim: 'c21' },
    { t: 'Processing', fn: 'Turning cherry into something storable and gradable.', rq: 'Pulping and drying capacity or access to it, water, space, know-how.', op: 'Processing converts a perishable into something that can wait. Whoever controls it controls the clock from the tomato chapter.', vc: null },
    { t: 'Aggregation', fn: 'Combining small lots into a volume worth moving and worth buying.', rq: 'Storage, transport, working capital.', op: 'Opens access to buyers who will not deal in small lots at all.', vc: null },
    { t: 'Cooperative or buyer', fn: 'The point where the producer actually sells.', rq: 'Membership, a relationship, or simply being reachable.', op: 'How many counterparties exist here decides whether refusing one of them means anything.', vc: null },
    { t: 'Auction and market rules', fn: 'The sector’s mechanism for price formation and market access.', rq: 'Licensing, registration, standing to participate.', op: 'Rules decide who may transact and on what terms. Participation is a permission, not a default.', vc: null, claim: 'c17' },
    { t: 'Traceability and documentation', fn: 'Making a lot legible: origin, grade, chain of custody.', rq: 'Records, certification costs, administrative capacity.', op: 'Documentation opens premium markets and simultaneously excludes whoever cannot produce it.', vc: null, claim: 'c25' },
    { t: 'Export', fn: 'Moving the crop across a border and into another jurisdiction’s conditions.', rq: 'Licences, contracts, finance, compliance capacity.', op: 'Conditions set outside the country now apply inside the transaction.', vc: null, claim: 'c20' },
    { t: 'Roasting and retail', fn: 'Transformation, branding, and sale to a consumer.', rq: 'Capital, equipment, market access, a brand somebody trusts.', op: 'Where the product acquires the price the cup implies.', vc: null }
  ];

  function initLadder() {
    var host = $('#ladder');
    if (!host) return;
    LADDER.forEach(function (g, i) {
      var li = document.createElement('li');
      li.className = 'gate-row';
      li.setAttribute('data-open', 'false');

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gate-row__btn';
      btn.setAttribute('aria-expanded', 'false');
      var pid = 'gate-panel-' + i;
      btn.setAttribute('aria-controls', pid);
      btn.innerHTML = '<span class="gate-row__n">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="gate-row__t"></span><span class="gate-row__x" aria-hidden="true">+</span>';
      $('.gate-row__t', btn).textContent = g.t;

      var panel = document.createElement('div');
      panel.className = 'gate-row__panel';
      panel.id = pid;
      var dl = document.createElement('dl');
      [['Function added', g.fn], ['Resource required', g.rq], ['Option created or constrained', g.op]].forEach(function (r) {
        var dt = document.createElement('dt'); dt.textContent = r[0];
        var dd = document.createElement('dd'); dd.textContent = r[1];
        dl.appendChild(dt); dl.appendChild(dd);
      });
      var dt2 = document.createElement('dt'); dt2.textContent = 'Value captured here';
      var dd2 = document.createElement('dd');
      dd2.className = 'unk';
      dd2.textContent = 'Unknown — not measured by this project';
      if (g.claim) {
        var c = document.createElement('button');
        c.className = 'cite';
        c.setAttribute('data-claim', g.claim);
        c.textContent = g.claim.replace('c', '');
        dd2.appendChild(document.createTextNode(' '));
        dd2.appendChild(c);
      }
      dl.appendChild(dt2); dl.appendChild(dd2);
      panel.appendChild(dl);

      btn.addEventListener('click', function () {
        var open = li.getAttribute('data-open') === 'true';
        li.setAttribute('data-open', open ? 'false' : 'true');
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      });

      li.appendChild(btn);
      li.appendChild(panel);
      host.appendChild(li);
    });
  }

  /* ---------------------------------------------------------
     HISTORY TIMELINE
     --------------------------------------------------------- */
  function initTimeline(bib) {
    if (!bib || !bib.policy_anchors) return;
    ['TZ', 'UG'].forEach(function (code) {
      var host = $('[data-timeline="' + code + '"]');
      if (!host) return;
      var country = code === 'TZ' ? 'Tanzania' : 'Uganda';
      bib.policy_anchors.filter(function (a) { return a.country === country; }).forEach(function (a) {
        var li = document.createElement('li');
        if (a.none) li.className = 'tl__none';
        var y = document.createElement('span'); y.className = 'tl__yr'; y.textContent = a.year;
        var l = document.createElement('span'); l.className = 'tl__lbl'; l.textContent = a.label;
        var n = document.createElement('p'); n.className = 'tl__note'; n.textContent = a.note;
        li.appendChild(y); li.appendChild(l); li.appendChild(n);
        host.appendChild(li);
      });
    });
  }

  /* ---------------------------------------------------------
     METHODS: EVIDENCE STATUSES
     --------------------------------------------------------- */
  function initStatuses(claims) {
    var host = $('#status-list');
    if (!host || !claims || !claims.statuses) return;
    Object.keys(claims.statuses).forEach(function (k) {
      var li = document.createElement('li');
      var b = document.createElement('span');
      b.innerHTML = '<span class="status">' + k + '</span>';
      var s = document.createElement('span');
      s.textContent = claims.statuses[k];
      li.appendChild(b); li.appendChild(s);
      host.appendChild(li);
    });
  }

  /* ---------------------------------------------------------
     SOURCES
     --------------------------------------------------------- */
  function initSources(bib) {
    var list = $('#reflist'), filters = $('#filters');
    if (!list || !bib || !bib.readings) return;

    bib.readings.forEach(function (r) {
      var li = document.createElement('li');
      li.setAttribute('data-tags', (r.tags || []).join('|'));

      var a = document.createElement('p'); a.className = 'ref__a'; a.textContent = r.author;
      li.appendChild(a);

      if (r.paraphrase) {
        var p = document.createElement('p'); p.className = 'ref__p';
        p.textContent = r.paraphrase + ' — editorial compression, not a quotation';
        li.appendChild(p);
      }
      if (r.descriptor) {
        var d = document.createElement('p'); d.className = 'ref__d'; d.textContent = r.descriptor;
        li.appendChild(d);
      }
      if (r.citation) {
        var c = document.createElement('p'); c.className = 'ref__cite'; c.textContent = r.citation;
        li.appendChild(c);
      }
      if (r.tags && r.tags.length) {
        var ul = document.createElement('ul'); ul.className = 'ref__tags';
        r.tags.forEach(function (t) {
          var tl = document.createElement('li'); tl.textContent = t; ul.appendChild(tl);
        });
        li.appendChild(ul);
      }
      if (r.scenes && r.scenes.length) {
        var u = document.createElement('p'); u.className = 'ref__used';
        u.textContent = 'Doing work in: ' + r.scenes.join(', ');
        li.appendChild(u);
      }
      list.appendChild(li);
    });

    var active = 'ALL';
    var tags = ['ALL'].concat(bib.filters || []);
    tags.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = t === 'ALL' ? 'All' : t;
      b.setAttribute('aria-pressed', t === 'ALL' ? 'true' : 'false');
      b.addEventListener('click', function () {
        active = t;
        $$('button', filters).forEach(function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        // direct children only — nested tag chips must not be filtered out
        $$(':scope > li', list).forEach(function (li) {
          var has = active === 'ALL' || (li.getAttribute('data-tags') || '').split('|').indexOf(active) > -1;
          if (has) li.removeAttribute('hidden'); else li.setAttribute('hidden', '');
        });
        var shown = $$(':scope > li:not([hidden])', list).length;
        list.setAttribute('aria-label', shown + ' of ' + $$(':scope > li', list).length + ' readings shown');
      });
      filters.appendChild(b);
    });
  }

  /* ---------------------------------------------------------
     CLAIM DRAWER
     --------------------------------------------------------- */
  function initDrawer(claims, bib) {
    var drawer = $('#drawer'), body = $('#drawer-body'), close = $('#drawer-close');
    if (!drawer || !claims) return;

    var byId = {};
    (claims.claims || []).forEach(function (c) { byId[c.id] = c; });
    var refs = {};
    if (bib) {
      (bib.readings || []).forEach(function (r) { refs[r.id] = r.author + (r.descriptor ? ' — ' + r.descriptor : ''); });
      (bib.policy_anchors || []).forEach(function (a) { refs[a.id] = a.label + (a.year ? ' (' + a.year + ')' : ''); });
    }

    var lastFocus = null;

    function row(k, v, cls) {
      var d = document.createElement('div'); d.className = 'drawer__row';
      var a = document.createElement('span'); a.className = 'drawer__k'; a.textContent = k;
      var b = document.createElement('span'); b.className = 'drawer__v' + (cls ? ' ' + cls : ''); b.textContent = v;
      d.appendChild(a); d.appendChild(b);
      return d;
    }

    function open(id, trigger) {
      var c = byId[id];
      if (!c) return;
      lastFocus = trigger || null;
      body.innerHTML = '';

      var st = document.createElement('span');
      st.className = 'status' + (c.status === 'UNKNOWN' ? ' status--unknown' : (c.status === 'TOLD' ? ' status--told' : ''));
      st.textContent = c.status;
      body.appendChild(st);

      var q = document.createElement('p'); q.className = 'drawer__claim'; q.textContent = c.claim;
      body.appendChild(q);

      if (c.scene) body.appendChild(row('Scene', c.scene));
      if (claims.statuses && claims.statuses[c.status]) body.appendChild(row('How it is held', claims.statuses[c.status]));
      if (c.sources && c.sources.length) {
        body.appendChild(row('Rests on', c.sources.map(function (s) { return refs[s] || s; }).join(' · ')));
      } else {
        body.appendChild(row('Rests on', 'Nothing external. This is exactly why it is not asserted.'));
      }
      if (c.limit) body.appendChild(row('Limit', c.limit));

      drawer.classList.add('open');
      try { close.focus(); } catch (e) {}
    }

    function shut() {
      drawer.classList.remove('open');
      if (lastFocus) { try { lastFocus.focus(); } catch (e) {} }
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.cite[data-claim]') : null;
      if (btn) { e.preventDefault(); open(btn.getAttribute('data-claim'), btn); return; }
      if (drawer.classList.contains('open') && !drawer.contains(e.target)) shut();
    });
    close.addEventListener('click', shut);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('open')) shut();
    });

    // normalise the visible marker + accessible name
    $$('.cite[data-claim]').forEach(function (b) {
      var id = b.getAttribute('data-claim');
      b.textContent = id.replace(/^c/, '');
      var c = byId[id];
      b.setAttribute('aria-label', 'Source and evidence status' + (c ? ': ' + c.status.toLowerCase() : ''));
      b.setAttribute('type', 'button');
    });
  }

  /* ---------------------------------------------------------
     BOOT
     --------------------------------------------------------- */
  function boot() {
    safe(initReveal);
    safe(initNav);
    safe(initGate);
    safe(initWait);
    safe(initPositions);
    safe(initLadder);

    Promise.all([
      loadJSON('assets/data/asset-manifest.json', 'manifest'),
      loadJSON('assets/data/bibliography.json', 'bibliography'),
      loadJSON('assets/data/claims.json', 'claims'),
      loadJSON('assets/data/tanzania-regions.geojson', 'geo'),
      loadJSON('assets/data/coffee-geography.json', 'coffee')
    ]).then(function (d) {
      var manifest = d[0], bib = d[1], claims = d[2], geo = d[3], coffee = d[4];
      MANIFEST = manifest;
      safe(function () { initAssets(manifest); });
      safe(function () { initFilm(manifest); });
      safe(function () { initMap(geo, coffee); });
      safe(function () { initTimeline(bib); });
      safe(function () { initStatuses(claims); });
      safe(function () { initSources(bib); });
      safe(function () { initDrawer(claims, bib); });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else { boot(); }
})();
