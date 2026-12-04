/* 호호박사의 과학 놀이터 — shared core: helpers, catalog, card store, guide UI, router */
window.HH = (function () {
  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  /* Korean particle by final consonant: josa('반달곰','은','는') → '반달곰은' */
  function josa(word, withBatchim, without) {
    const c = word.charCodeAt(word.length - 1);
    const has = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0;
    return word + (has ? withBatchim : without);
  }
  const OWL_SVG ='<svg viewBox="0 0 120 150" aria-hidden="true"><use href="#owl" width="120" height="150"/></svg>';
  const SQ_SVG = '<svg viewBox="0 0 120 120" aria-hidden="true"><use href="#squirrel" width="120" height="120"/></svg>';

  /* every experiment planned for the playground, by zone */
  const ZONES = [
    { id: 'field', name: '운동장', sub: '힘과 움직임', exps: ['balloon', 'seesaw', 'slide', 'swing', 'race'] },
    { id: 'build', name: '공사장', sub: '도구의 힘', exps: ['pulley', 'crane', 'lever'] },
    { id: 'sky', name: '하늘 정원', sub: '공기의 힘', exps: ['plane', 'parachute', 'rocket'] },
    { id: 'water', name: '물놀이장', sub: '뜨고 가라앉기', exps: ['float', 'clayboat'] },
    { id: 'magnet', name: '자석 낚시터', sub: '자석의 힘', exps: ['magnet'] },
    { id: 'theater', name: '빛과 소리 극장', sub: '빛과 소리', exps: ['shadow', 'xylophone', 'cupphone'] }
  ];
  const CATALOG = {
    balloon: { title: '물풍선 멀리 던지기', line: '어느 방향으로 던져야 가장 멀리 갈까?' },
    seesaw: { title: '동물 시소', line: '무거운 코끼리와 가벼운 토끼가 수평을 맞출 수 있을까?' },
    slide: { title: '미끄럼틀 바닥 바꾸기', line: '얼음, 나무, 모래 미끄럼틀 중 어디가 가장 빠를까?' },
    swing: { title: '그네 흔들기', line: '줄이 길면 그네가 빨리 흔들릴까, 천천히 흔들릴까?' },
    race: { title: '어느 길이 가장 빠를까?', line: '출발점과 도착점이 같은 네 가지 길, 구슬은 어디로 가야 가장 먼저 도착할까?' },
    pulley: { title: '도르래 엘리베이터', line: '도르래를 쓰면 아기 코끼리를 더 쉽게 올릴 수 있을까?' },
    crane: { title: '기중기 기사', line: '기중기 팔을 길게 뻗으면 무슨 일이 생길까?' },
    lever: { title: '지렛대로 바위 들기', line: '받침을 어디에 두어야 바위가 쉽게 들릴까?' },
    plane: { title: '종이비행기 공방', line: '날개 모양을 바꾸면 얼마나 멀리 날까?' },
    parachute: { title: '달걀 낙하산', line: '달걀이 깨지지 않게 내려오려면?' },
    rocket: { title: '풍선 로켓', line: '바람을 빼면 풍선은 어느 쪽으로 날아갈까?' },
    float: { title: '둥둥 퐁당', line: '크고 무거우면 무조건 가라앉을까?' },
    clayboat: { title: '찰흙 배 만들기', line: '가라앉는 찰흙을 물에 띄울 수 있을까?' },
    magnet: { title: '자석 낚시', line: '자석에 붙는 물건과 붙지 않는 물건을 찾아보자.' },
    shadow: { title: '그림자 인형극', line: '손전등을 가까이 대면 그림자는 어떻게 될까?' },
    xylophone: { title: '물병 실로폰', line: '물의 양을 바꾸면 소리가 어떻게 달라질까?' },
    cupphone: { title: '실 전화기', line: '실을 느슨하게 하면 소리가 잘 들릴까?' }
  };
  const TOTAL_EXPS = Object.keys(CATALOG).length;
  function zoneOf(expId) { return ZONES.find(z => z.exps.includes(expId)); }

  /* registry */
  const exps = {}, views = {};
  function register(e) { exps[e.id] = e; }
  function view(name, v) { views[name] = v; }

  /* discovery cards (kept per device; the page works without storage) */
  /* the store is re-read before every save and on every screen change, so cards earned in another tab or window
     of the same browser are never overwritten or hidden */
  let got = new Set();
  function readStore() { try { const s = localStorage.getItem('hh-cards'); return s ? JSON.parse(s) : []; } catch (e) { return null; } }   // null = no storage here
  function load() { const s = readStore(); if (s) got = new Set(s); }
  load();
  function save() { const s = readStore(); if (!s) return; got = new Set([...s, ...got]); try { localStorage.setItem('hh-cards', JSON.stringify([...got])); } catch (e) { } }
  window.addEventListener('storage', e => { if (e.key === 'hh-cards') { load(); updateCount(); } });
  function hasCard(id) { return got.has(id); }
  function addCard(id) {
    if (got.has(id)) return false;
    got.add(id); save(); updateCount();
    const n = document.getElementById('cardsNav');
    if (n) { n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); }
    return true;
  }
  function clearAll() { got = new Set(); try { localStorage.setItem('hh-cards', '[]'); localStorage.removeItem('hh-celebrated'); } catch (e) { } updateCount(); }
  function updateCount() { const n = document.getElementById('cardN'); if (n) n.textContent = got.size; }
  function expCards(id) { return exps[id] ? exps[id].cards : []; }
  function expDone(id) { return expCards(id).some(c => got.has(c.id)); }
  function doneCount() { return Object.keys(CATALOG).filter(expDone).length; }

  /* guide + overlay inside a mounted view */
  function ui(root) {
    const ov = root.querySelector('.ov');
    return {
      say(who, text, cheer) {
        const p = root.querySelector('#portrait'), b = root.querySelector('#bubble');
        if (!p || !b) return;
        p.innerHTML = who === 'owl' ? OWL_SVG : SQ_SVG;
        b.innerHTML = `<span class="who">${who === 'owl' ? '호호박사' : '도토리'}</span>${text}`;
        if (cheer) { p.classList.remove('cheer'); void p.offsetWidth; p.classList.add('cheer'); }
      },
      show(html) { ov.innerHTML = withPoses(html); ov.hidden = false; const b = ov.querySelector('button,a'); if (b) b.focus({ preventScroll: true }); },
      hide() { ov.hidden = true; ov.innerHTML = ''; }
    };
  }
  /* 호호박사 poses in the pop-up cards: waving on the 시작하기 card, magnifier while predicting, light bulb on discoveries */
  const POSE = f => `<img class="hoho-pose" src="img/${f}" alt="호호박사">`;
  function withPoses(html) {
    const sq = curId === 'balloon' ? 'dotori-balloon.webp' : 'dotori-wave.webp';
    html = html.split(`<div class="chars">${OWL_SVG}`).join(`<div class="chars"><img class="hoho-big" src="img/hoho-wave.webp" alt="손을 흔드는 호호박사"><img class="dotori-big" src="img/${sq}" alt="다람쥐 조수 도토리">`);
    const disc = html.includes('class="dcard"'), pred = html.includes('class="picks"');
    const pose = disc ? 'hoho-idea.webp' : pred ? 'hoho-magnify.webp' : null;
    if (pose) html = html.split(`<div class="portrait">${OWL_SVG}</div>`).join(`<div class="portrait">${POSE(pose)}</div>`);
    const sqPose = disc ? 'dotori-note.webp' : pred ? 'dotori-magnify.webp' : 'dotori-wave.webp';
    html = html.split(`<div class="portrait">${SQ_SVG}</div>`).join(`<div class="portrait"><img src="img/${sqPose}" alt="도토리"></div>`);
    /* every pop-up that appears while playing ends the same way: 나가기 (back to the playground) and 더 놀기 */
    html = html.replace(/<button type="button" class="btn primary" data-act="close">[^<]*<\/button>/g,
      '<div class="row" style="justify-content:center;margin-top:4px"><a class="btn" href="#map">나가기</a><button type="button" class="btn primary" data-act="close">더 놀기</button></div>');
    return html;
  }
  function talk(who, text) {
    return `<div class="talk"><div class="portrait">${who === 'owl' ? OWL_SVG : SQ_SVG}</div><div class="bubble"><span class="who">${who === 'owl' ? '호호박사' : '도토리'}</span>${text}</div></div>`;
  }
  function dcard(no, art, text, sub) {
    return `<div class="dcard">${art}<div><p class="dno">발견 카드 ${no}</p><p class="dtext">${text}</p>${sub ? `<p class="dsub">${sub}</p>` : ''}</div></div>`;
  }

  /* experiment page frame: header with steps, stage, guide/controls/side, teacher notes, overlay */
  function expShell(o) {
    const z = zoneOf(o.id);
    return `
    <header class="top">
      <div><p class="eyebrow">${z ? z.name + ' · ' + z.sub : ''}</p><h1>${CATALOG[o.id].title}</h1></div>
      <div class="stepbar"><ol class="steps" id="steps"><li data-step="predict">예상</li><li data-step="test">실험</li><li data-step="discover">발견</li><li data-step="play">놀이</li></ol><div class="mission" id="missionChip" hidden></div></div>
      <div class="tools"><a class="exit-btn" id="exitBtn" href="#map" hidden>나가기</a></div>
    </header>
    <div class="guide-strip"><div class="guide"><div class="portrait" id="portrait"></div><div class="bubble" id="bubble" aria-live="polite"></div></div></div>
    <div class="play-area">
      <div class="stage-col"><div class="stage-wrap">${o.stage}</div>${o.legend ? `<div class="legend">${o.legend}</div>` : ''}</div>
      <div class="ctrl-col">
        <div class="box" id="controls"></div>
      </div>
    </div>
    <section class="panel">
      <div class="box" id="side"></div>
    </section>
    <details class="teacher"><summary>선생님 안내</summary><div class="teacher-body">${o.teacher}</div></details>
    <div class="ov" role="dialog" aria-modal="true" hidden></div>`;
  }
  function setSteps(root, phase) {
    const order = ['predict', 'test', 'discover', 'play'], idx = order.indexOf(phase);
    root.querySelectorAll('#steps li').forEach((li, i) => { li.classList.toggle('now', i === idx); li.classList.toggle('done', idx > i); });
    const ex = root.querySelector('#exitBtn'); if (ex) ex.hidden = phase !== 'play';   // 나가기 only while playing
    const m = missionOf(root);
    if (phase === 'play') { if (!m.on) { Object.assign(m, { on: true, n: 0, done: false, goal: (exps[curId] && exps[curId].goal) || 4 }); hookMission(root); } }
    else m.on = false;
    drawMission(root);
  }

  /* play missions: after discovering, each experiment's play has a few tries; finishing them shows 미션 완료 */
  function missionOf(root) { return root._hhMission || (root._hhMission = { on: false, n: 0, goal: 4, done: false, hooked: false }); }
  function drawMission(root) {
    const m = missionOf(root), chip = root.querySelector('#missionChip'); if (!chip) return;
    chip.hidden = !m.on;
    if (m.on) chip.innerHTML = `<span>${m.done ? '미션 완료!' : '놀이 미션'}</span>${Array.from({ length: m.goal }, (_, i) => `<i class="${i < m.n ? 'on' : ''}"></i>`).join('')}<b>${Math.min(m.n, m.goal)}/${m.goal}</b>`;
  }
  function hookMission(root) {
    const m = missionOf(root); if (m.hooked) return; m.hooked = true;
    /* experiments whose play is "press the big button and watch": a try ends when that button is ready again */
    root.addEventListener('click', e => {
      const b = e.target.closest('button.throw[id]');
      if (!b || !m.on || m.done || (exps[curId] && exps[curId].manualTry)) return;
      const id = b.id, t0 = performance.now();
      const wait = () => {
        if (!root.isConnected || !m.on) return;
        const nb = root.querySelector('#' + id);
        if ((nb && !nb.disabled) || performance.now() - t0 > 20000) setTimeout(() => playTry(root), 500);
        else setTimeout(wait, 150);
      };
      setTimeout(wait, 300);
    }, true);
    root.addEventListener('click', e => { if (e.target.closest('[data-hhclose]')) ui(root).hide(); });
  }
  function playTry(root) {
    const m = missionOf(root); if (!m.on || m.done) return;
    m.n++; drawMission(root);
    const chip = root.querySelector('#missionChip'); if (chip) { chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop'); }
    if (m.n < m.goal) return;
    m.done = true; drawMission(root);
    const show = () => {
      if (!root.isConnected) return;
      const ov = root.querySelector('.ov'); if (ov && !ov.hidden) { setTimeout(show, 400); return; }
      ui(root).show(`<div class="ov-card center done-card">
        <div class="chars"><img src="img/hoho-flask.webp" alt="엄지를 치켜든 호호박사" class="done-hoho"><img src="img/dotori-wave.webp" alt="손을 흔드는 도토리" class="dotori-big"></div>
        <p class="eyebrow">${CATALOG[curId] ? CATALOG[curId].title : ''} · 놀이 미션 ${m.goal}/${m.goal}</p>
        <h2>미션 완료!</h2>
        <p class="lead">${m.goal}번의 과학 놀이를 모두 해냈어요. 정말 멋진 과학자예요!</p>
        <div class="row" style="justify-content:center;margin-top:4px"><a class="btn primary" href="#map">나가기</a><button type="button" class="btn" data-hhclose>더 놀기</button></div></div>`);
    };
    setTimeout(show, 1400);
  }

  /* right-hand choices: picture buttons become big tiles that fill the column next to the stage */
  function tileControls(root) {
    const c = root.querySelector('#controls'); if (!c) return;
    const apply = () => c.querySelectorAll('.angles').forEach(a => {
      const angs = [...a.children].filter(b => b.classList.contains('ang'));
      const tiles = angs.length > 0 && angs.every(b => { const s = b.firstElementChild; return s && s.tagName.toLowerCase() === 'svg' && !s.getAttribute('style'); });
      a.classList.toggle('tiles', tiles); a.classList.toggle('icons', !tiles);
      if (tiles) angs.forEach(b => b.firstElementChild.setAttribute('preserveAspectRatio', 'xMidYMid meet'));
      if (tiles) angs.forEach(b => tileSizer.observe(b.firstElementChild));   // fit each picture once its box has a size (and again if it changes)
    });
    new MutationObserver(apply).observe(c, { childList: true }); apply();
  }
  const tileSizer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(es => es.forEach(e => fillTile(e.target))) : { observe: s => requestAnimationFrame(() => fillTile(s)) };
  /* every tile picture is shown whole AND fills its box: the picture's view is widened (or made taller) to the box's
     shape around its middle, and the picture's own full-width sky/ground/background pieces are stretched to cover the
     extra room, so nothing is cut off and there is no empty margin */
  function fillTile(svg) {
    const w = svg.clientWidth, h = svg.clientHeight; if (!w || !h) return;
    const vb0 = (svg.dataset.vb0 || svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number); if (vb0.length !== 4) return;
    svg.dataset.vb0 = vb0.join(' ');
    const [x, y, vw, vh] = vb0, want = w / h;
    let nx = x, ny = y, nw = vw, nh = vh;
    if (vw / vh < want) { nw = vh * want; nx = x - (nw - vw) / 2; } else { nh = vw / want; ny = y - (nh - vh) / 2; }
    svg.setAttribute('viewBox', `${nx} ${ny} ${nw} ${nh}`);
    const near = (a, b) => Math.abs(a - b) <= Math.max(1, b * .02);
    [...svg.children].forEach(el => {
      const t = el.tagName.toLowerCase(); if (t !== 'rect' && t !== 'image') return;
      const ex = +el.getAttribute(el.dataset.x0 != null ? 'data-x0' : 'x') || 0, ey = +el.getAttribute(el.dataset.y0 != null ? 'data-y0' : 'y') || 0;
      const ew = +el.getAttribute(el.dataset.w0 != null ? 'data-w0' : 'width'), eh = +el.getAttribute(el.dataset.h0 != null ? 'data-h0' : 'height');
      if (!ew || !eh) return;
      Object.assign(el.dataset, { x0: ex, y0: ey, w0: ew, h0: eh });
      const fullW = near(ex, x) && near(ex + ew, x + vw), fullH = near(ey, y) && near(ey + eh, y + vh);
      if (t === 'image' && (fullW || fullH)) {   // a background picture: cover the whole widened view
        el.setAttribute('x', nx); el.setAttribute('y', ny); el.setAttribute('width', nw); el.setAttribute('height', nh); el.setAttribute('preserveAspectRatio', 'xMidYMid slice');
        return;
      }
      if (t === 'rect') {   // sky / ground bands: stretch sideways (and the top or bottom band down/up to the edge)
        if (fullW) { el.setAttribute('x', nx); el.setAttribute('width', nw); }
        if (fullH) { el.setAttribute('y', ny); el.setAttribute('height', nh); }
        else if (fullW && near(ey + eh, y + vh)) el.setAttribute('height', ny + nh - ey);
        else if (fullW && near(ey, y)) { el.setAttribute('y', ny); el.setAttribute('height', ey + eh - ny); }
      }
    });
  }

  /* keep the stage short enough that the controls fit on a laptop screen */
  function fitStage(root) {
    const col = root.querySelector('.stage-col'), sv = col && col.querySelector('svg.stage');
    if (!sv || !sv.viewBox || !sv.viewBox.baseVal || !sv.viewBox.baseVal.width) return;
    const r = sv.viewBox.baseVal.width / sv.viewBox.baseVal.height;
    col.style.maxWidth = `calc(var(--stage-h) * ${r.toFixed(4)})`;
  }

  /* little scenery helpers shared by stages */
  function tree(parent, x, y, s) {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s.toFixed(2)})` }, parent);
    el('rect', { x: -2.5, y: -18, width: 5, height: 18, fill: '#7a5a3a', stroke: '#5e4428', 'stroke-width': .5 }, g);
    [[-9, -26, 12], [8, -28, 13], [0, -40, 14], [-4, -32, 11]].forEach(([cx, cy, r]) => el('circle', { cx, cy, r, fill: 'url(#treeG)', stroke: '#557d40', 'stroke-width': .6 }, g));
    return g;
  }
  function stars(fxLayer, x, y) {
    const items = [];
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      const p = el('path', { d: 'M0 -7 L2 -2 L7 -2 L3 1.5 L4.5 7 L0 3.8 L-4.5 7 L-3 1.5 L-7 -2 L-2 -2 Z', fill: i % 2 ? '#f2c230' : '#ffe08a', stroke: '#b8860b', 'stroke-width': .6 }, fxLayer);
      items.push({ p, a });
    }
    const t0 = performance.now();
    (function f(n) {
      const k = Math.min(1, (n - t0) / 800);
      items.forEach(({ p, a }) => { const r = 10 + 60 * k; p.setAttribute('transform', `translate(${(x + Math.cos(a) * r).toFixed(1)} ${(y - 20 + Math.sin(a) * r * 0.7).toFixed(1)}) scale(${(1.2 - k * 0.6).toFixed(2)})`); p.setAttribute('opacity', (1 - k * k).toFixed(2)); });
      if (k < 1) requestAnimationFrame(f); else items.forEach(i => i.p.remove());
    })(t0);
  }

  /* load pictures ahead of time and keep them decoded in memory, so a picture swapped in mid-animation
     (a deflating balloon, a landing parachute) shows at once instead of blinking out while it downloads */
  const warmed = {};
  function warm(src) {
    if (warmed[src]) return warmed[src].p;
    const im = new Image(); im.decoding = 'async'; im.src = 'img/' + src;
    const p = (im.decode ? im.decode() : Promise.resolve()).catch(() => { });
    warmed[src] = { im, p }; return p;
  }
  /* which pictures each experiment needs first (by name start); everything else follows quietly in the background */
  const FIRST = { rocket: ['rk-'], parachute: ['pc-'], cupphone: ['cp-'], lever: ['lever-', 'worksite-bg', 'fulcrum', 'plank'], pulley: ['pulley-', 'worksite-bg'], crane: ['crane-', 'worksite-bg'], plane: ['plane-'], race: ['race-'], slide: ['slide-'], clayboat: ['clay-'], float: ['float-'], swing: ['swing-', 'rabbit-swing', 'elephant-swing', 'stopwatch', 'field'], seesaw: ['plank', 'fulcrum', 'rabbit', 'elephant', 'playground'], balloon: ['water-balloon', 'playground'] };
  let bgStarted = false;
  function preloadFor(id) {
    const all = HH.ASSETS || [];
    (FIRST[id] || []).forEach(pre => all.filter(n => n.startsWith(pre)).forEach(warm));
    if (bgStarted) return; bgStarted = true;
    let i = 0; const next = () => { while (i < all.length && warmed[all[i]]) i++; if (i < all.length) warm(all[i++]).then(() => setTimeout(next, 30)); };
    setTimeout(() => { next(); next(); }, 1200);   // two at a time, after the page has settled
  }

  /* redraw an svg group for the next animation frame without throwing its pictures away: when the new drawing has the
     same pieces, only their positions and sizes are changed. Rebuilding with innerHTML made every <image> start over,
     and a fresh svg <image> can stay blank for a frame, so the egg or the balloon blinked out at each change.
     When the pieces really change (the parachute lands, the balloon shrinks to its next picture), the old drawing stays
     on screen until the new pictures have loaded, so there is never an empty frame. */
  function patch(a, b) {
    const ac = [...a.childNodes].filter(n => !(n.nodeType === 1 && n.hasAttribute('data-leaving'))), bc = [...b.childNodes];
    if (ac.length !== bc.length || ac.some((n, i) => n.nodeName !== bc[i].nodeName || (n.nodeName === 'image' && n.getAttribute('href') !== bc[i].getAttribute('href')))) {
      const imgs = bc.flatMap(n => n.nodeType === 1 ? (n.nodeName === 'image' ? [n] : [...n.querySelectorAll('image')]) : []);
      const old = ac.filter(n => n.nodeType === 1);
      ac.filter(n => n.nodeType !== 1).forEach(n => n.remove());
      bc.forEach(n => a.appendChild(n));
      if (!imgs.length || !old.length) { old.forEach(n => n.remove()); return; }
      old.forEach(n => n.setAttribute('data-leaving', ''));
      let left = imgs.length; const done = () => { if (--left <= 0) old.forEach(n => n.remove()); };
      imgs.forEach(im => { im.addEventListener('load', done, { once: true }); im.addEventListener('error', done, { once: true }); });
      setTimeout(() => old.forEach(n => n.remove()), 300);
      return;
    }
    ac.forEach((n, i) => {
      const m = bc[i];
      if (n.nodeType === 3) { if (n.data !== m.data) n.data = m.data; return; }
      if (n.nodeType !== 1) return;
      for (const at of [...n.attributes]) if (!m.hasAttribute(at.name)) n.removeAttribute(at.name);
      for (const at of [...m.attributes]) if (n.getAttribute(at.name) !== at.value) n.setAttribute(at.name, at.value);
      patch(n, m);
    });
  }
  function morph(el, html) { const t = document.createElementNS(NS, 'svg'); t.innerHTML = html; patch(el, t); }

  /* router: #map, #cards, or an experiment id */
  let current = null, curId = null;
  function route() {
    const h = (location.hash || '#map').slice(1);
    if (current && current.unmount) { try { current.unmount(); } catch (e) { } }
    const host = document.getElementById('view');
    host.innerHTML = '';
    const root = document.createElement('div');
    host.appendChild(root);
    window.scrollTo(0, 0);
    load(); updateCount();
    curId = exps[h] ? h : null;
    preloadFor(curId);
    if (exps[h]) current = exps[h];
    else if (views[h]) current = views[h];
    else current = views.map;
    current.mount(root);
    if (curId) { fitStage(root); tileControls(root); }
    const navKey = h === 'cards' ? 'cards' : 'map';
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === navKey));
  }
  function start() { window.addEventListener('hashchange', route); updateCount(); route(); }

  return { NS, morph, el, rng, josa, OWL_SVG, SQ_SVG, ZONES, CATALOG, TOTAL_EXPS, zoneOf, register, view, exps, hasCard, addCard, clearAll, expCards, expDone, doneCount, ui, talk, dcard, expShell, setSteps, playTry, tree, stars, start };
})();
