/* 운동장 · 미끄럼틀 바닥 바꾸기 (배경 그림 속 미끄럼틀을 그대로 따라 내려가요) */
(function () {
  const { el, josa } = HH;
  /* the stage is the picture itself at half size: 2000×714 → 1000×357 */
  const VW = 1000, VH = 357, G = 500, PAW = 50, X0 = 195, GY = 289, RIGHT = 975;
  /* top edge of the pictured chute: the slope, a smooth round bend (the pictures were bent to match, radius 400),
     then the long flat run */
  const PATH = (() => {
    const s = (285.5 - 208) / (175 - 22), FY = 289, KX = 175 + (FY - 285.5) / s, R = 400, th = Math.atan(s), L = R * Math.tan(th / 2);
    const p = [[22, 208]], cx = KX + L, cy = FY - R, a0 = Math.PI / 2 + th, n = 24;
    for (let i = 0; i <= n; i++) { const a = a0 - th * i / n; p.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }   // from the slope's tangent point round to the flat
    p.push([982, FY]); return p;
  })();
  const SURF = {
    ice: { name: '얼음', mu: .15, img: 'img/slide-ice-curve.webp', edge: '#7fb4d6', fill: '#d3ecf7' },
    wood: { name: '나무', mu: .28, img: 'img/slide-wood-curve.webp', edge: '#8f6438', fill: '#c99c66' },
    sand: { name: '모래', mu: .37, img: 'img/slide-sand-curve.webp', edge: '#b8954f', fill: '#e3ca92' }
  };
  const SK = ['ice', 'wood', 'sand'];
  const STARTS = { top: { name: '꼭대기', k: .03 }, mid: { name: '중간', k: .36 }, low: { name: '아래쪽', k: .66 } };
  const STK = ['top', 'mid', 'low'];

  /* path helpers */
  const SEG = []; let LEN = 0;
  for (let i = 1; i < PATH.length; i++) { const [x1, y1] = PATH[i - 1], [x2, y2] = PATH[i], l = Math.hypot(x2 - x1, y2 - y1); SEG.push({ x1, y1, x2, y2, l, s0: LEN, ang: Math.atan2(y2 - y1, x2 - x1) }); LEN += l; }
  const SLOPE = (() => { const g = SEG.find(q => q.x2 >= X0); return g.s0 + (X0 - g.x1) / (g.x2 - g.x1) * g.l; })();   // ruler 0: where the path passes x = X0
  function at(s) { const g = SEG.find(q => s <= q.s0 + q.l) || SEG[SEG.length - 1]; const k = Math.max(0, Math.min(1, (s - g.s0) / g.l)); return { x: g.x1 + (g.x2 - g.x1) * k, y: g.y1 + (g.y2 - g.y1) * k, ang: g.ang }; }
  function simulate(k, s0) {
    const mu = SURF[k].mu; let s = s0, v = 30; const dt = 1 / 240;
    for (let n = 0; n < 240 * 30; n++) { const p = at(s); v = Math.max(0, v + G * (Math.sin(p.ang) - mu * Math.cos(p.ang)) * dt); s += v * dt; if (v === 0) return s < SLOPE ? -1 : s - SLOPE; if (s >= LEN) return LEN - SLOPE; }
    return s - SLOPE;
  }

  function rider() {
    return `<rect x="-26" y="-8" width="52" height="8" rx="3.5" fill="#3fbfa8" stroke="#1f7f70" stroke-width=".8"/><path d="M-26 -4 q-7 0 -7 -7" fill="none" stroke="#1f7f70" stroke-width="1.8"/>
      <use href="#rabbit" x="-30" y="-62" width="58" height="58"/>`;
  }
  /* crop of a surface picture around the slope, for buttons and cards */
  function crop(k, vb, cls, extra) { return `<svg ${cls ? `class="${cls}"` : ''} viewBox="${vb}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${SURF[k].img}" width="2000" height="714"/>${extra || ''}</svg>`; }
  const slideMini = (k, extra) => crop(k, '0 230 760 475', '', extra);
  function startMini(st) { const p = at(STARTS[st].k * SLOPE); return slideMini('ice', `<circle cx="${p.x * 2}" cy="${p.y * 2 - 30}" r="26" fill="#d4574a" stroke="#fff" stroke-width="8"/>`); }
  function art1() {
    const row = (k, i, d) => `<svg x="0" y="${i * 32}" width="160" height="32" viewBox="300 420 1500 300" preserveAspectRatio="xMidYMid slice"><image href="${SURF[k].img}" width="2000" height="714"/><use href="#rabbit" x="${380 + d}" y="440" width="150" height="150"/></svg><text x="6" y="${i * 32 + 12}" font-size="9" font-family="Jua, sans-serif" fill="#3b3226">${SURF[k].name}</text>`;
    return `<svg viewBox="0 0 160 96" aria-hidden="true">${row('ice', 0, 1100)}${row('wood', 1, 380)}${row('sand', 2, 80)}</svg>`;
  }
  function art2() {
    const dot = (st, c) => { const p = at(STARTS[st].k * SLOPE); return `<circle cx="${p.x * 2}" cy="${p.y * 2 - 30}" r="24" fill="${c}" stroke="#fff" stroke-width="6"/>`; };
    return `<svg viewBox="0 0 160 96" aria-hidden="true"><svg width="160" height="96" viewBox="0 200 850 510" preserveAspectRatio="xMidYMid slice"><image href="img/slide-ice.webp" width="2000" height="714"/>${dot('top', '#d4574a')}${dot('low', '#7fa3b2')}
      <path d="M400 620 H830" stroke="#d4574a" stroke-width="12" stroke-dasharray="24 20"/><path d="M400 665 H540" stroke="#7fa3b2" stroke-width="12" stroke-dasharray="24 20"/></svg>
      <text x="100" y="20" text-anchor="middle" font-size="9" fill="#3b3226">높이 출발할수록 멀리</text></svg>`;
  }

  const STAGE = `<svg class="stage" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="잔디밭 미끄럼틀에서 토끼가 썰매를 타고 내려와 미끄러지는 장면">
    <image id="slBg" href="${SURF.ice.img}" x="0" y="0" width="${VW}" height="${VH}"/>
    <g id="slRuler"></g><g id="slTarget"></g><g id="slMarks"></g><g id="slStart"></g><g id="slRider"></g><g id="slFx"></g>
  </svg>`;

  const TEACHER = `
    <div><h3>이 실험에서 발견하는 것</h3><p>바닥이 매끄러우면 잘 미끄러지고, 거칠면 빨리 멈춥니다(마찰). 같은 바닥이라도 더 높은 곳에서 출발하면 더 빨라져서 더 멀리 미끄러집니다.</p></div>
    <div><h3>수업 흐름</h3><ul><li>예상: 얼음, 나무, 모래 미끄럼틀 중 어디에서 가장 멀리 미끄러져 나갈까? 도토리는 “까끌까끌한 모래가 더 잘 밀어 준다”고 말합니다.</li><li>실험: 같은 미끄럼틀 모양, 같은 출발 위치에서 바닥만 바꿔 토끼 썰매를 내려보내고, 평평한 곳에서 미끄러진 거리를 발자국으로 잽니다.</li><li>발견: 바닥의 매끄러움과 미끄러진 거리를 비교합니다.</li><li>놀이: 바닥과 출발 위치(꼭대기·중간·아래쪽)를 골라 꽃 매트 위에 멈추게 합니다.</li></ul></div>
    <div><h3>함께 던지기 좋은 질문</h3><ul><li>겨울에 빙판길이 위험한 까닭은?</li><li>운동화 바닥은 왜 울퉁불퉁할까?</li><li>미끄럼틀 꼭대기와 중간에서 출발하면 무엇이 다를까?</li></ul></div>
    <div><h3>교과 연계</h3><p>1~2학년 통합교과 놀이 활동, 고학년 과학의 마찰력 맛보기. 실제 실험에서는 같은 장난감 차를 경사판 위에 수건, 종이, 비닐을 깔고 굴려 볼 수 있습니다.</p></div>
    <div><h3>참고</h3><p>화면은 차이가 잘 보이도록 미끄러지는 정도를 단순하게 정했습니다. 실제 얼음은 이보다 훨씬 더 미끄럽습니다.</p></div>`;

  HH.register({
    id: 'slide',
    cards: [
      { id: 'slide-surface', no: 1, text: '바닥이 매끄러울수록 잘 미끄러지고, 거칠수록 빨리 멈춰요.', art: art1 },
      { id: 'slide-angle', no: 2, text: '더 높은 곳에서 출발할수록 더 빨리, 더 멀리 미끄러져요.', art: art2 }
    ],
    thumb() { return `<svg class="xart" viewBox="0 0 1586 992" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="img/slide-thumb.webp" width="1586" height="992"/></svg>`; },
    unmount() { this._alive = false; },
    mount(root) {
      const self = this; self._alive = true;
      const alive = () => self._alive;
      root.innerHTML = HH.expShell({ id: 'slide', stage: STAGE, teacher: TEACHER, legend: '<svg viewBox="0 0 20 20" aria-hidden="true"><use href="#paw"/></svg>미끄럼틀이 평평해지는 곳(0)부터 미끄러져 나간 거리를 발자국으로 재요.' });
      const $ = s => root.querySelector(s);
      const ui = HH.ui(root), say = ui.say;
      const st = {};
      function fresh() { Object.assign(st, { phase: 'intro', pred: null, surf: 'ice', start: 'top', results: {}, moving: false, target: null, hits: 0, startTried: {} }); }
      fresh();

      (function ruler() {
        const r = $('#slRuler');
        for (let k = 0; X0 + k * PAW <= RIGHT; k++) { const x = X0 + k * PAW; el('path', { d: `M${x} ${GY + 16} v8`, stroke: '#fffaf0', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, r); const tx = el('text', { x, y: GY + 40, 'text-anchor': 'middle', 'font-size': 15, fill: '#fffdf6', stroke: '#4f7a3f', 'stroke-width': 3, 'paint-order': 'stroke', 'font-family': 'Jua, sans-serif' }, r); tx.textContent = k; }
      })();

      const startS = () => (st.phase === 'play' ? STARTS[st.start].k : STARTS.top.k) * SLOPE;
      function placeRider(s) { const p = at(s); $('#slRider').innerHTML = `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(p.ang * 180 / Math.PI).toFixed(1)})">${rider()}</g>`; }
      function showSurface() { $('#slBg').setAttribute('href', SURF[st.surf].img); }
      function idle() {
        showSurface(); placeRider(startS());
        const sm = $('#slStart'); sm.innerHTML = '';
        if (st.phase === 'play') STK.forEach(k => { const p = at(STARTS[k].k * SLOPE); el('circle', { cx: p.x.toFixed(1), cy: (p.y + 6).toFixed(1), r: 5, fill: k === st.start ? '#d4574a' : '#ffffff', stroke: '#8a2c22', 'stroke-width': 1, opacity: .9 }, sm); });
      }

      function go() {
        if (st.moving) return; st.moving = true; renderControls(); if (st.phase !== 'test') $('#slMarks').innerHTML = '';
        const mu = SURF[st.surf].mu; let s = startS(), v = 30, last = null;
        (function f(n) {
          if (!alive()) return;
          if (last === null) last = n; const dt = Math.min(.033, (n - last) / 1000); last = n;
          for (let i = 0; i < 4; i++) { const h = dt / 4, p = at(s); v = Math.max(0, v + G * (Math.sin(p.ang) - mu * Math.cos(p.ang)) * h); s += v * h; if (v === 0 || s >= LEN) break; }
          placeRider(Math.min(s, LEN));
          if (v === 0 || s >= LEN) return stopped(s < SLOPE ? -1 : Math.min(s, LEN) - SLOPE);
          requestAnimationFrame(f);
        })(performance.now());
      }
      function marker(x, paws, color) {
        const g = el('g', { transform: `translate(${(X0 + x).toFixed(1)} ${GY - 2})` }, $('#slMarks'));
        el('line', { x1: 0, y1: 0, x2: 0, y2: -78, stroke: '#7a5a3a', 'stroke-width': 1.6 }, g);
        el('rect', { x: -26, y: -102, width: 52, height: 24, rx: 5, fill: '#fffdf6', stroke: color, 'stroke-width': 1.4 }, g);
        const u = el('use', { href: '#paw', x: -21, y: -98, width: 15, height: 15 }, g); u.style.color = color;
        const tx = el('text', { x: 7, y: -84, 'text-anchor': 'middle', 'font-size': 15, fill: '#3b3226', 'font-family': 'Jua, sans-serif' }, g); tx.textContent = paws;
      }
      function stopped(x) {
        st.moving = false;
        const stuck = x < 0, paws = stuck ? 0 : Math.round(x / PAW);
        if (st.phase === 'test') {
          st.results[st.surf] = paws; if (!stuck) marker(x, paws, SURF[st.surf].edge);
          const done = SK.every(k => st.results[k] != null);
          const extra = { ice: ' 쌩~ 하고 멀리 미끄러져 나갔어!', wood: '', sand: ' 까끌까끌해서 금방 멈췄어.' }[st.surf];
          say('owl', `<b>${SURF[st.surf].name}</b> 미끄럼틀에서는 <b>발자국 ${paws}개</b>만큼 미끄러져 나갔어.${extra}` + (done ? ' 세 가지를 다 타 봤네. <b>발견하기</b>를 눌러 봐!' : ''), st.surf === 'ice');
        } else if (st.phase === 'play') {
          st.startTried[st.start] = true;
          if (stuck) say('squirrel', `어? 토끼가 <b>${SURF[st.surf].name}</b> 미끄럼틀 중간에서 <b>멈춰 버렸어</b>!`);
          else {
            marker(x, paws, '#3f7fb8');
            if (Math.abs(x - st.target) <= 26) { st.hits++; HH.stars($('#slFx'), X0 + x, GY - 30); say('owl', '<b>딱!</b> 꽃 매트 위에 멈췄어! 다음 매트도 맞혀 볼까?', true); setTimeout(() => { if (alive() && !st.moving) { newTarget(); $('#slMarks').innerHTML = ''; idle(); } }, 1200); }
            else say('squirrel', x < st.target ? '조금 모자라! 더 <b>매끄러운 바닥</b>이나 더 <b>높은 곳</b>에서 출발해 볼까?' : '너무 멀리 갔어! 더 <b>거친 바닥</b>이나 더 <b>낮은 곳</b>에서 출발해 볼까?');
          }
          if (Object.keys(st.startTried).length >= 3 && !HH.hasCard('slide-angle')) setTimeout(() => { if (alive()) startCard(); }, 1300);
        }
        renderControls();
      }
      function newTarget() {
        const ok = [];
        SK.forEach(k => STK.forEach(sp => { const d = simulate(k, STARTS[sp].k * SLOPE); if (d > 20 && d < RIGHT - X0 - 30) ok.push(d); }));
        st.target = ok[Math.floor(Math.random() * ok.length)];
        $('#slTarget').innerHTML = `<g transform="translate(${(X0 + st.target).toFixed(1)} ${GY + 1})"><ellipse rx="28" ry="6" fill="#f3b6c6" stroke="#c4778c" stroke-width=".9"/>${[-15, -5, 5, 15].map(d => `<circle cx="${d}" cy="${d % 2 ? -1 : 1}" r="2.4" fill="#fff" stroke="#e08aa0" stroke-width=".5"/>`).join('')}</g>`;
      }

      function resultChart() {
        const base = 120, max = 10, hMax = 92;
        let s = `<svg class="chart" viewBox="0 0 300 180" role="img" aria-label="바닥별 미끄러진 발자국 수"><use href="#paw" x="4" y="2" width="14" height="14" style="color:#8a7a5c"/><text x="22" y="13" class="ax">미끄러진 발자국</text>`;
        for (let k = 0; k <= 10; k += 5) { const y = base - k / max * hMax; s += `<line x1="34" x2="292" y1="${y}" y2="${y}" stroke="#d8ccb2" stroke-width="${k ? .7 : 1.2}"/><text x="28" y="${y + 4}" text-anchor="end" class="ax">${k}</text>`; }
        SK.forEach((k, i) => {
          const cx = 82 + i * 84, r = st.results[k];
          s += r == null ? `<rect x="${cx - 24}" y="${base - 40}" width="48" height="40" rx="4" fill="none" stroke="#b8ab90" stroke-dasharray="4 4"/><text x="${cx}" y="${base - 14}" text-anchor="middle" class="q">?</text>`
            : `<rect x="${cx - 24}" y="${(base - Math.max(2, r / max * hMax)).toFixed(1)}" width="48" height="${Math.max(2, r / max * hMax).toFixed(1)}" rx="4" fill="${SURF[k].fill}" stroke="${SURF[k].edge}"/><text x="${cx}" y="${(base - Math.max(2, r / max * hMax) - 6).toFixed(1)}" text-anchor="middle" class="val">${r}</text>`;
          s += `<rect x="${cx - 24}" y="${base + 10}" width="48" height="12" rx="3" fill="${SURF[k].fill}" stroke="${SURF[k].edge}"/><text x="${cx}" y="${base + 40}" text-anchor="middle" class="nm">${SURF[k].name}</text>`;
          if (st.pred === k) s += `<text x="${cx}" y="${base + 56}" text-anchor="middle" class="pred">★ 내 예상</text>`;
        });
        return s + '</svg>';
      }
      function renderControls() {
        const c = $('#controls'), side = $('#side');
        const surfBtns = SK.map(k => `<button type="button" class="ang ${st.surf === k ? 'on' : ''}" data-surf="${k}" style="--c:${SURF[k].edge}" ${st.moving ? 'disabled' : ''} aria-pressed="${st.surf === k}">${slideMini(k)}<span>${SURF[k].name}</span>${st.phase === 'test' && st.results[k] != null ? '<i class="done" aria-label="해 봤어요">✓</i>' : ''}</button>`).join('');
        if (st.phase === 'test' || st.phase === 'discover') {
          c.innerHTML = `<p class="lab">미끄럼틀 바닥을 골라 봐</p><div class="angles">${surfBtns}</div>
            <div class="row"><span class="lock"><svg viewBox="0 0 16 18" aria-hidden="true"><rect x="2" y="8" width="12" height="9" rx="2" fill="#c9b48a" stroke="#7a6a4a" stroke-width=".8"/><path d="M4.5 8 V5.5 a3.5 3.5 0 0 1 7 0 V8" fill="none" stroke="#7a6a4a" stroke-width="1.4"/></svg>모양과 출발 위치는 똑같이</span><button type="button" class="throw" id="goBtn" ${st.moving ? 'disabled' : ''}>출발!</button></div>`;
          side.innerHTML = `<p class="lab">얼마나 미끄러졌을까?</p>${resultChart()}${SK.every(k => st.results[k] != null) ? '<button type="button" class="btn primary wide glow" data-act="discover">발견하기</button>' : ''}`;
        } else if (st.phase === 'play') {
          c.innerHTML = `<p class="lab">바닥</p><div class="angles">${surfBtns}</div>
            <p class="lab" style="margin-top:10px">출발 위치</p><div class="angles">${STK.map(k => `<button type="button" class="ang ${st.start === k ? 'on' : ''}" data-start="${k}" style="--c:#d4574a" ${st.moving ? 'disabled' : ''} aria-pressed="${st.start === k}">${startMini(k)}<span>${STARTS[k].name}</span></button>`).join('')}</div>
            <div class="row"><span></span><button type="button" class="throw" id="goBtn" ${st.moving ? 'disabled' : ''}>출발!</button></div>`;
          side.innerHTML = `<p class="score" style="margin-top:0">꽃 매트 맞히기 <b>${st.hits}</b>번</p><p style="margin:8px 0 0;font-size:14px;color:var(--ink-soft)">바닥과 출발 위치를 바꿔서 토끼를 분홍 꽃 매트 위에 멈추게 해 봐요. 세 출발 위치를 모두 타 보면 발견이 있어요.</p>`;
        } else {
          c.innerHTML = `<p class="lab">준비 중</p><p style="margin:0;color:var(--ink-soft)">먼저 어떤 바닥에서 가장 멀리 갈지 예상해 봐요.</p>`;
          side.innerHTML = `<p class="lab">얼마나 미끄러졌을까?</p>${resultChart()}`;
        }
      }
      function setPhase(p) { st.phase = p; HH.setSteps(root, p); idle(); renderControls(); }
      function intro() {
        ui.show(`<div class="ov-card center"><img src="img/slide-thumb.webp" alt="토끼가 썰매를 타고 미끄럼틀 꼭대기에 앉아 있는 모습" style="width:100%;max-width:460px;border-radius:14px;display:block">
          <p class="eyebrow">운동장 · 힘과 움직임</p><h2>미끄럼틀 바닥 바꾸기</h2>
          <p class="lead">미끄럼틀 바닥이 얼음, 나무, 모래라면<br>어디에서 가장 멀리 미끄러질까?</p>
          <button type="button" class="btn primary" data-act="start">시작하기</button></div>`);
      }
      function predict() {
        setPhase('predict');
        ui.show(`<div class="ov-card">${HH.talk('owl', '미끄럼틀 모양은 똑같고 <b>바닥만</b> 달라. 토끼 썰매가 어느 미끄럼틀에서 <b>가장 멀리</b> 미끄러져 나갈까?')}
          ${HH.talk('squirrel', '까끌까끌한 모래가 썰매를 더 잘 밀어 줄 거야!')}
          <div class="picks">${SK.map(k => `<button type="button" class="pick" data-pick="${k}" style="--c:${SURF[k].edge}">${slideMini(k)}<span>${SURF[k].name}</span></button>`).join('')}</div></div>`);
      }
      function discover() {
        setPhase('discover'); HH.addCard('slide-surface');
        const msg = { ice: '예상이 딱 맞았어! 매끄러운 <b>얼음</b>에서 가장 멀리 갔지.', sand: '도토리랑 같은 생각이었구나! 그런데 모래는 썰매를 <b>붙잡아서</b> 금방 멈췄어.', wood: '나무도 잘 미끄러졌지만, <b>얼음</b>이 가장 멀리 갔어.' }[st.pred] || '';
        ui.show(`<div class="ov-card"><h2>무엇을 발견했니?</h2><div class="ov-chart">${resultChart()}</div>
          ${HH.talk('owl', msg + ' 바닥이 거칠수록 썰매를 <b>붙잡는 힘</b>이 커서 빨리 멈춘단다. 이 힘을 <b>마찰</b>이라고 해.')}
          ${HH.talk('squirrel', '그래서 겨울 빙판길에서 쭉 미끄러지는구나!')}
          ${HH.dcard(1, art1(), '바닥이 매끄러울수록 잘 미끄러지고, 거칠수록 빨리 멈춰요.', '얼음은 가장 멀리, 모래는 가장 짧게 미끄러졌어요.')}
          <button type="button" class="btn primary" data-act="play">꽃 매트 멈추기 놀이 하기</button></div>`);
      }
      function startCard() {
        HH.addCard('slide-angle');
        ui.show(`<div class="ov-card">${HH.talk('owl', '<b>높은 곳</b>에서 출발하면 내려오는 동안 더 빨라져서 더 멀리 미끄러져. 아래쪽에서 출발하면 속도가 덜 붙어서 금방 멈춘단다.')}
          ${HH.dcard(2, art2(), '더 높은 곳에서 출발할수록 더 빨리, 더 멀리 미끄러져요.', '꼭대기에서 출발하면 가장 멀리, 아래쪽에서 출발하면 가장 짧게!')}
          <button type="button" class="btn primary" data-act="close">계속 놀기</button></div>`);
      }
      function reset() { if (st.moving) return; fresh(); ui.hide(); $('#slMarks').innerHTML = ''; $('#slTarget').innerHTML = ''; setPhase('intro'); say('owl', '안녕! 오늘은 <b>미끄럼틀</b> 바닥을 바꿔 볼 거야.'); intro(); }

      root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.id === 'resetBtn') { reset(); return; }
        if (b.id === 'goBtn') { go(); return; }
        if (b.dataset.surf && !st.moving) { st.surf = b.dataset.surf; idle(); renderControls(); return; }
        if (b.dataset.start && !st.moving) { st.start = b.dataset.start; idle(); renderControls(); return; }
        if (b.dataset.pick) { st.pred = b.dataset.pick; ui.hide(); setPhase('test'); say('owl', '바닥을 하나씩 바꿔 가며 토끼 썰매를 내려보내 보자. 바닥을 고르고 <b>출발!</b>을 눌러 봐.', true); return; }
        const act = b.dataset.act;
        if (act === 'start') predict();
        else if (act === 'discover') discover();
        else if (act === 'play') { ui.hide(); $('#slMarks').innerHTML = ''; setPhase('play'); newTarget(); say('owl', '이번엔 토끼를 <b>분홍 꽃 매트</b> 위에 멈추게 해 봐! 바닥과 <b>출발 위치</b>를 바꿀 수 있어.', true); }
        else if (act === 'close') ui.hide();
      });

      setPhase('intro'); say('owl', '안녕! 오늘은 <b>미끄럼틀</b> 바닥을 바꿔 볼 거야.'); intro();
    }
  });
})();
