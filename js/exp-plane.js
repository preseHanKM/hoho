/* 하늘 정원 · 종이비행기 공방 */
(function () {
  const { el, rng, josa } = HH;
  /* stage = the picture img/plane-bg.webp (1400×585) drawn 1000 wide. Measured on it: the distance posts
     (4, 8 … 24) stand on the grass at y 345, one paw step is 32.74 wide and paw 0 is at x 95.9; the squirrel's
     hand (launch) is at (159, 121); the hill under the lookout slopes down to the grass along HILL. Flight is
     worked out in paw units of 50 and drawn ×F. */
  const VBH = 417.9, GROUND = 345, X0 = 95.9, PAW = 32.74, F = PAW / 50, HX = 159, HY = 121, RIGHT = 985;
  const HILL = [[0, 222], [150, 225], [165, 245], [185, 275], [200, 300], [215, 322], [230, 345]];
  function groundY(sx) {
    if (sx >= HILL[HILL.length - 1][0]) return GROUND;
    for (let i = 1; i < HILL.length; i++) if (sx <= HILL[i][0]) { const [a, b] = [HILL[i - 1], HILL[i]]; return a[1] + (b[1] - a[1]) * (sx - a[0]) / (b[0] - a[0]); }
    return HILL[0][1];
  }
  const TYPES = {
    ball: { name: '종이뭉치', color: '#8a7a5c', kind: 'ball' },
    dart: { name: '좁은 날개', color: '#2f8f86', kind: 'dart', s: 120, gv: 165, wing: .7 },
    wide: { name: '넓은 날개', color: '#d9822b', kind: 'wide', s: 56, gv: 115, wing: 1.3 }
  };
  const KEYS = ['ball', 'dart', 'wide'];
  /* play: the three paper planes (no paper ball) */
  const WINGS = { dart: { name: '좁은 날개', s: 130, gv: 172, wing: .7 }, mid: { name: '중간 날개', s: 85, gv: 143, wing: 1 }, wide: { name: '넓은 날개', s: 56, gv: 115, wing: 1.3 } };
  /* cut-out pictures used while flying (img/plane-fly-*.webp), size on the stage */
  const SPR = { ball: { w: 20, h: 17.5 }, dart: { w: 56, h: 7.9 }, mid: { w: 58, h: 17.2 }, wide: { w: 60, h: 28 } };
  /* landing target (img/plane-target.webp 360×181): its disc centre is at 45.4 % / 63.6 % of the picture */
  const TGT = { w: 104, h: 52.3, cx: .454, cy: .636, up: 13 }, HIT = 75; /* hit = within 1.5 paws of the centre */
  function sprite(kind, clips, k) {
    const s = SPR[kind], z = k || 1, w = s.w * z, h = s.h * z;
    let out = `<image href="img/plane-fly-${kind}.webp?v=2" x="${(-w / 2).toFixed(1)}" y="${(-h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`;
    for (let i = 0; i < (clips || 0); i++) out += `<g transform="translate(${(w / 2 - 12 * z - i * 7 * z).toFixed(1)} ${(2 * z).toFixed(1)}) rotate(90) scale(${(.42 * z).toFixed(2)})"><use href="#obj-clip" x="-10" y="-19" width="20" height="38"/></g>`;
    return out;
  }

  /* style pictures for the buttons and the prediction cards: field strip (img/plane-tilebg.webp) + the plane cut-out */
  function mini(type) {
    /* field background stretches to any box shape (fillTile); the whole plane sits in the middle, never cut off */
    const sz = { ball: [126, 110], dart: [340, 48], mid: [320, 95], wide: [257, 120] }[type] || [300, 90];
    const [w, h] = sz;
    return `<svg viewBox="0 0 428 158" aria-hidden="true"><image href="img/plane-tilebg.webp?v=1" x="0" y="0" width="428" height="158" preserveAspectRatio="xMidYMid slice"/>`
      + `<image href="img/plane-fly-${type}.webp?v=2" x="${214 - w / 2}" y="${79 - h / 2}" width="${w}" height="${h}"/></svg>`;
  }
  function art1() {
    return `<svg viewBox="0 0 160 96" aria-hidden="true"><rect width="160" height="96" fill="#dcebef"/><rect y="80" width="160" height="16" fill="#a9c98a"/>
      <path d="M14 20 Q22 30 30 80" fill="none" stroke="#8a7a5c" stroke-width="1.6" stroke-dasharray="1 4" stroke-linecap="round"/>
      <path d="M14 20 Q50 30 82 80" fill="none" stroke="#2f8f86" stroke-width="1.6" stroke-dasharray="1 4" stroke-linecap="round"/>
      <path d="M14 20 Q90 26 146 80" fill="none" stroke="#d9822b" stroke-width="2" stroke-dasharray="1 4" stroke-linecap="round"/>
      <g transform="translate(138 72) rotate(18)">${sprite('wide', 0, .5)}</g><g transform="translate(78 74) rotate(30)">${sprite('dart', 0, .45)}</g><g transform="translate(30 74)">${sprite('ball', 0, .6)}</g></svg>`;
  }
  function art2() {
    return `<svg viewBox="0 0 160 96" aria-hidden="true"><rect width="160" height="96" fill="#dcebef"/><rect y="80" width="160" height="16" fill="#a9c98a"/>
      <path d="M12 24 C30 10 40 50 56 30 S80 60 92 72" fill="none" stroke="#9c4524" stroke-width="1.4" stroke-dasharray="1 4" stroke-linecap="round" opacity=".7"/>
      <path d="M12 40 Q80 44 146 70" fill="none" stroke="#4f7a3f" stroke-width="2" stroke-dasharray="1 4" stroke-linecap="round"/>
      <g transform="translate(128 64) rotate(14)">${sprite('wide', 1, .6)}</g>
      <text x="40" y="16" font-size="9" fill="#9c4524">클립 없음</text><text x="96" y="40" font-size="9" fill="#3c5f30">클립 1개</text></svg>`;
  }

  const STAGE = `<svg class="stage" viewBox="0 0 1000 ${VBH}" role="img" aria-label="잔디 언덕 전망대 위 도토리가 종이비행기를 날리는 장면, 잔디밭에 4부터 16까지 발자국 말뚝이 서 있다">
    <image href="img/plane-bg.webp?v=2" width="1000" height="${VBH}" preserveAspectRatio="none"/>
    <g id="plTarget"></g>
    <!-- the distance posts cut out of the picture, drawn again in front so the target always sits behind them -->
    <image href="img/plane-posts.webp?v=2" x="0" y="303.57" width="1000" height="64.29" preserveAspectRatio="none"/>
    <g id="plMarks"></g>
    <g id="plTrails"></g>
    <g id="plane"></g>
    <g id="plFx"></g>
  </svg>`;

  const TEACHER = `
    <div><h3>이 실험에서 발견하는 것</h3><p>같은 종이 한 장이라도 날개를 넓게 접으면 공기가 비행기를 더 많이 받쳐 주어 천천히 내려오고 오래 날아갑니다. 날개가 없는 종이뭉치는 바로 떨어집니다. 앞쪽에 클립을 하나 달면 비행기가 위아래로 흔들리지 않고 안정되게 납니다.</p></div>
    <div><h3>수업 흐름</h3><ul><li>예상: 종이뭉치, 좁은 날개, 넓은 날개 중 무엇이 가장 오래 날까? 도토리는 “좁은 날개 비행기가 가장 빠르니까 가장 오래 난다”고 말합니다.</li><li>실험: A4 한 장으로 만들고, 던지는 힘은 똑같이 하여 세 가지를 날립니다. 떠 있던 시간(초)과 날아간 거리(발자국)를 잽니다.</li><li>발견: 날개 넓이와 떠 있던 시간을 비교합니다.</li><li>놀이: 좁은 날개, 중간 날개, 넓은 날개 비행기 중 하나를 고르고, 앞쪽 클립 수와 던지는 힘을 정해 잔디밭의 별 과녁에 착륙시킵니다. 클립 0개와 1개를 비교해 보게 합니다.</li></ul></div>
    <div><h3>함께 던지기 좋은 질문</h3><ul><li>종이뭉치와 종이비행기는 무게가 같은데 왜 다르게 떨어졌을까?</li><li>새는 왜 날개를 넓게 펼치고 날까?</li><li>클립을 너무 많이 달면 어떻게 됐을까?</li></ul></div>
    <div><h3>교과 연계</h3><p>1~2학년 통합교과 놀이 활동, 고학년 과학의 공기 저항 개념 맛보기. 실제 종이비행기 접기 활동과 함께 하면 좋습니다.</p></div>
    <div><h3>참고</h3><p>이 놀이터는 바람이 없는 날을 단순하게 나타냈습니다. 실제로는 좁은 날개 비행기를 세게 던지면 더 멀리 가기도 합니다. 넓은 날개 비행기는 천천히, 오래 나는 쪽에 강합니다.</p></div>`;

  HH.register({
    id: 'plane',
    cards: [
      { id: 'plane-wing', no: 1, text: '같은 종이라도 날개가 넓으면 공기가 받쳐 주어 오래 날아요.', art: art1 },
      { id: 'plane-clip', no: 2, text: '비행기 앞쪽에 클립을 달면 흔들리지 않고 똑바로 날아요.', art: art2 }
    ],
    thumb() { return `<svg class="xart" viewBox="0 0 878 585" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="img/plane-bg.webp?v=2" width="1400" height="585"/></svg>`; },
    unmount() { this._alive = false; },
    mount(root) {
      const self = this; self._alive = true;
      const alive = () => self._alive;
      root.innerHTML = HH.expShell({ id: 'plane', stage: STAGE, teacher: TEACHER, legend: '<svg viewBox="0 0 20 20" aria-hidden="true"><use href="#paw"/></svg>잔디밭 말뚝의 숫자는 전망대에서부터의 발자국 수예요. 떠 있던 시간은 초로 재요.' });
      const $ = s => root.querySelector(s);
      const ui = HH.ui(root), say = ui.say;

      const st = {};
      function fresh() { Object.assign(st, { phase: 'intro', pred: null, type: 'ball', results: {}, flying: false, wing: 'wide', clips: 1, force: .8, target: null, hits: 0, flownClips: {}, testItems: {}, playItems: [] }); }
      fresh();

      /* ---------- flight ---------- */
      function params() {
        if (st.phase === 'test' || st.phase === 'discover') { const t = TYPES[st.type]; return { kind: t.kind, wing: t.wing, s: t.s, gv: t.gv, v0: 180, clips: t.kind === 'ball' ? 0 : 1, color: t.color }; }
        const w = WINGS[st.wing]; let s = w.s, gv = w.gv;
        if (st.clips === 0) s *= 1.25; if (st.clips === 2) { s *= 1.6; gv *= 1.1; }
        return { kind: st.wing, wing: w.wing, s, gv: gv * (.8 + .25 * st.force), v0: 90 + 115 * st.force, clips: st.clips, color: '#3f7fb8' };
      }
      /* x, h, speeds in the old units (1 paw = 50); drawn at X0 + x·F, GROUND − h·F */
      function fly() {
        if (st.flying) return; st.flying = true;
        const p = params();
        const btn = $('#flyBtn'); if (btn) btn.disabled = true;
        const trail = el('polyline', { fill: 'none', stroke: p.color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-dasharray': '1 6', opacity: .9 }, $('#plTrails'));
        let x = (HX - X0) / F, h = (GROUND - HY) / F, vx = p.v0, vy = -40, t = 0, last = null; const pts = [];
        const g = $('#plane'), lift = p.kind === 'ball' ? SPR.ball.h / 2 : 4;
        function frame(n) {
          if (!alive()) return;
          if (last === null) last = n; const dt = Math.min(.033, (n - last) / 1000); last = n; t += dt;
          if (p.kind === 'ball') { vy += 600 * dt; vx += (80 - vx) * dt * 1.5; }
          else { vx += (p.gv - vx) * dt * .6; vy += (p.s - vy) * dt * 2.2; }
          x += vx * dt; h -= vy * dt;
          const sx = X0 + x * F, gy = groundY(sx), above = gy - (GROUND - h * F);
          let wob = 0, pitch = 0;
          if (p.kind !== 'ball' && p.clips === 0) { wob = Math.sin(t * 3.4) * 16 * Math.min(1, t); pitch = Math.cos(t * 3.4) * 22; }
          const sy = Math.min(gy, GROUND - h * F) - wob * F * (above > 20 ? 1 : Math.max(0, above) / 20);
          const ang = p.kind === 'ball' ? t * 240 : Math.atan2(vy, vx) * 180 / Math.PI * .8 - pitch;
          g.innerHTML = `<g transform="translate(${sx.toFixed(1)} ${(sy - lift).toFixed(1)}) rotate(${ang.toFixed(1)})">${sprite(p.kind, p.clips)}</g>`;
          pts.push(sx.toFixed(1) + ',' + sy.toFixed(1)); trail.setAttribute('points', pts.join(' '));
          if (above > 0 && sx < RIGHT + 40) requestAnimationFrame(frame);
          else land(x, t, trail, p);
        }
        requestAnimationFrame(frame);
      }
      function marker(x, paws, secs, color, level) {
        const hgt = 30 + level * 34;
        const g = el('g', { transform: `translate(${Math.min(x, RIGHT - 42).toFixed(1)} ${groundY(x).toFixed(1)})` }, $('#plMarks'));
        el('line', { x1: 0, y1: 2, x2: 0, y2: -hgt, stroke: '#7a5a3a', 'stroke-width': 1.6 }, g);
        el('rect', { x: -40, y: -hgt - 26, width: 80, height: 26, rx: 5, fill: '#fffdf6', stroke: color, 'stroke-width': 1.4 }, g);
        const u = el('use', { href: '#paw', x: -35, y: -hgt - 21, width: 15, height: 15 }, g); u.style.color = color;
        const tx = el('text', { x: 8, y: -hgt - 8, 'text-anchor': 'middle', 'font-size': 14, fill: '#3b3226', 'font-family': 'Jua, sans-serif' }, g);
        tx.textContent = `${paws} · ${secs}초`;
        return g;
      }
      function land(x, t, trail, p) {
        st.flying = false;
        const paws = Math.max(0, Math.round(x / 50)), secs = Math.max(1, Math.round(t));
        if (st.phase === 'test') {
          const k = st.type, old = st.testItems[k]; if (old) old.forEach(e => e.remove());
          const m = marker(X0 + x * F, paws, secs, TYPES[k].color, k === 'dart' ? 1 : 0);
          st.testItems[k] = [trail, m]; st.results[k] = { paws, secs };
          const done = KEYS.every(q => st.results[q]);
          const extra = { ball: ' 날개가 없어서 바로 떨어졌어.', dart: ' 빠르게 날았지만 금방 내려왔어.', wide: ' 날개가 공기를 받쳐서 사뿐사뿐 오래 날았어!' }[k];
          say('owl', `<b>${josa(TYPES[k].name, '은', '는')}</b> <b>${secs}초</b> 동안 떠 있다가 <b>발자국 ${paws}개</b>만큼 날아갔어.${extra}` + (done ? ' 세 가지를 다 날려 봤네. <b>발견하기</b>를 눌러 봐!' : ''), k === 'wide');
        } else if (st.phase === 'play') {
          const m = marker(X0 + x * F, paws, secs, '#3f7fb8', 0);
          st.playItems.push([trail, m]); while (st.playItems.length > 3) st.playItems.shift().forEach(e => e.remove());
          st.playItems.slice(0, -1).forEach(a => a.forEach(e => e.setAttribute('opacity', .35)));
          st.flownClips[st.clips] = true;
          if (Math.abs(x - st.target) <= HIT) {
            st.hits++; HH.stars($('#plFx'), X0 + x * F, GROUND - 10);
            say('owl', '<b>사뿐!</b> 별 과녁에 딱 내려앉았어! 다음 과녁도 맞혀 볼까?', true);
            setTimeout(() => { if (alive()) newTarget(); }, 900);
          } else say('squirrel', x < st.target ? '조금 모자라! <b>넓은 날개</b>로 바꾸거나 힘을 <b>세게</b> 해 볼까?' : '너무 멀리 갔어! <b>좁은 날개</b>로 바꾸거나 힘을 <b>약하게</b> 해 볼까?');
          if (st.clips === 0 && !st.saidWobble) { st.saidWobble = true; setTimeout(() => { if (alive()) say('owl', '방금 비행기가 <b>위아래로 출렁출렁</b> 흔들렸지? 앞쪽에 <b>클립</b>을 달아 보면 어떨까?'); }, 1300); }
          if (st.flownClips[0] && st.flownClips[1] && !HH.hasCard('plane-clip')) setTimeout(() => { if (alive()) clipCard(); }, 1500);
        }
        renderControls();
      }
      function newTarget() {
        st.target = (8 + Math.floor(Math.random() * 13)) * 50; /* 8–20 paws: every one can be reached with the three planes */
        const g = $('#plTarget'), x = X0 + st.target * F;
        g.innerHTML = `<image href="img/plane-target.webp?v=2" x="${(x - TGT.w * TGT.cx).toFixed(1)}" y="${(GROUND - TGT.up - TGT.h * TGT.cy).toFixed(1)}" width="${TGT.w}" height="${TGT.h}"/>`;
      }

      /* ---------- panels ---------- */
      function chartSVG() {
        const base = 130, maxP = 16, hMax = 100;
        let s = `<svg class="chart" viewBox="0 0 300 200" role="img" aria-label="비행기별 날아간 발자국 수와 떠 있던 시간"><use href="#paw" x="4" y="2" width="14" height="14" style="color:#8a7a5c"/><text x="22" y="13" class="ax">발자국 수</text>`;
        for (let k = 0; k <= 16; k += 4) { const y = base - k / maxP * hMax; s += `<line x1="34" x2="292" y1="${y}" y2="${y}" stroke="#d8ccb2" stroke-width="${k ? .7 : 1.2}"/><text x="28" y="${y + 4}" text-anchor="end" class="ax">${k}</text>`; }
        KEYS.forEach((k, i) => {
          const cx = 82 + i * 84, r = st.results[k], c = TYPES[k];
          if (!r) s += `<rect x="${cx - 24}" y="${base - 46}" width="48" height="46" rx="4" fill="none" stroke="#b8ab90" stroke-dasharray="4 4"/><text x="${cx}" y="${base - 16}" text-anchor="middle" class="q">?</text>`;
          else { const h = Math.max(2, Math.min(r.paws, maxP) / maxP * hMax); s += `<rect x="${cx - 24}" y="${(base - h).toFixed(1)}" width="48" height="${h.toFixed(1)}" rx="4" fill="${c.color}" fill-opacity=".85"/><text x="${cx}" y="${(base - h - 6).toFixed(1)}" text-anchor="middle" class="val">${r.paws}</text><text x="${cx}" y="${base + 52}" text-anchor="middle" class="ax">⏱ ${r.secs}초</text>`; }
          s += `<g transform="translate(${cx} ${base + 17})">${sprite(c.kind, 0, k === 'ball' ? .8 : .62)}</g><text x="${cx}" y="${base + 38}" text-anchor="middle" class="nm" style="font-size:12px">${c.name}</text>`;
          if (st.pred === k) s += `<text x="${cx}" y="${base + 66}" text-anchor="middle" class="pred">★ 내 예상</text>`;
        });
        return s + '</svg>';
      }
      const clipIcon = n => n ? Array.from({ length: n }, () => '<svg viewBox="-10 -19 20 38" style="width:10px;height:20px" aria-hidden="true"><use href="#obj-clip" x="-10" y="-19" width="20" height="38"/></svg>').join('') : '<span style="font-size:13px">없음</span>';
      function renderControls() {
        const c = $('#controls'), side = $('#side');
        if (st.phase === 'test' || st.phase === 'discover') {
          c.innerHTML = `<p class="lab">어떤 모양으로 날릴까?</p><div class="angles">${KEYS.map(k => `<button type="button" class="ang ${st.type === k ? 'on' : ''}" data-type="${k}" style="--c:${TYPES[k].color}" aria-pressed="${st.type === k}" ${st.flying ? 'disabled' : ''}>${mini(k)}<span style="font-size:14px">${TYPES[k].name}</span>${st.results[k] ? '<i class="done" aria-label="해 봤어요">✓</i>' : ''}</button>`).join('')}</div>
            <div class="row"><span class="lock"><svg viewBox="0 0 16 18" aria-hidden="true"><rect x="2" y="8" width="12" height="9" rx="2" fill="#c9b48a" stroke="#7a6a4a" stroke-width=".8"/><path d="M4.5 8 V5.5 a3.5 3.5 0 0 1 7 0 V8" fill="none" stroke="#7a6a4a" stroke-width="1.4"/></svg>던지는 힘은 똑같이</span><button type="button" class="throw" id="flyBtn" ${st.flying ? 'disabled' : ''}>날리기!</button></div>`;
          side.innerHTML = `<p class="lab">얼마나 날았을까?</p>${chartSVG()}${KEYS.every(k => st.results[k]) ? '<button type="button" class="btn primary wide glow" data-act="discover">발견하기</button>' : ''}`;
        } else if (st.phase === 'play') {
          c.innerHTML = `<p class="lab">종이비행기</p><div class="angles">${Object.keys(WINGS).map(k => `<button type="button" class="ang ${st.wing === k ? 'on' : ''}" data-wing="${k}" style="--c:#3f7fb8" aria-pressed="${st.wing === k}">${mini(k)}<span>${WINGS[k].name}</span></button>`).join('')}</div>
            <p class="lab" style="margin-top:10px">앞쪽 클립</p><div class="angles">${[0, 1, 2].map(n => `<button type="button" class="ang ${st.clips === n ? 'on' : ''}" data-clips="${n}" style="--c:#3f7fb8;min-height:52px;align-content:center" aria-pressed="${st.clips === n}"><span style="display:flex;gap:2px;align-items:center;min-height:22px">${clipIcon(n)}</span><span>${n}개</span></button>`).join('')}</div>
            <label class="lab" for="forceR" style="margin-top:10px">던지는 힘</label><div class="slide"><span>약하게</span><input type="range" id="forceR" min="30" max="100" value="${Math.round(st.force * 100)}"><span>세게</span></div>
            <div class="row" style="margin-top:0;justify-content:flex-end"><button type="button" class="throw" id="flyBtn" ${st.flying ? 'disabled' : ''}>날리기!</button></div>`;
          side.innerHTML = `<p class="score" style="margin-top:0">과녁 착륙 <b>${st.hits}</b>번</p><p style="margin:8px 0 0;font-size:14px;color:var(--ink-soft)">주황색 별 과녁 위에 비행기를 내려앉혀 봐요. 클립 0개와 1개를 모두 날려 보면 무언가 발견할 수 있어요.</p>`;
        } else {
          c.innerHTML = `<p class="lab">준비 중</p><p style="margin:0;color:var(--ink-soft)">먼저 무엇이 가장 오래 날지 예상해 봐요.</p>`;
          side.innerHTML = `<p class="lab">얼마나 날았을까?</p>${chartSVG()}`;
        }
      }
      function setPhase(p) { st.phase = p; HH.setSteps(root, p); renderControls(); }

      function intro() {
        ui.show(`<div class="ov-card center">
          <div class="chars">${HH.OWL_SVG}<img class="plane-intro" src="img/plane-intro.webp?v=2" alt="" width="466" height="216"></div>
          <p class="eyebrow">하늘 정원 · 공기의 힘</p><h2>종이비행기 공방</h2>
          <p class="lead">똑같은 종이 한 장으로 모양을 다르게 접었어.<br>어떤 모양이 가장 오래 날까?</p>
          <button type="button" class="btn primary" data-act="start">시작하기</button></div>`);
      }
      function predict() {
        setPhase('predict');
        ui.show(`<div class="ov-card">
          ${HH.talk('owl', '똑같은 종이 한 장으로 <b>종이뭉치</b>, <b>좁은 날개</b> 비행기, <b>넓은 날개</b> 비행기를 만들었어. 같은 힘으로 던지면 <b>무엇이 가장 오래</b> 떠 있을까?')}
          ${HH.talk('squirrel', '날개가 좁은 비행기가 제일 빠르니까 제일 오래 날 거야!')}
          <div class="picks">${KEYS.map(k => `<button type="button" class="pick" data-pick="${k}" style="--c:${TYPES[k].color}">${mini(k)}<span>${TYPES[k].name}</span></button>`).join('')}</div></div>`);
      }
      function discover() {
        setPhase('discover'); HH.addCard('plane-wing');
        const msg = { wide: '예상이 딱 맞았어! <b>넓은 날개</b>가 가장 오래 떠 있었지.', dart: '도토리랑 같은 생각이었구나! <b>좁은 날개</b>는 빨랐지만 <b>넓은 날개</b>가 더 오래 떠 있었어.', ball: '종이뭉치는 날개가 없어서 바로 떨어졌어. 가장 오래 난 건 <b>넓은 날개</b>였어.' }[st.pred] || '';
        ui.show(`<div class="ov-card"><h2>무엇을 발견했니?</h2>
          <div class="ov-chart">${chartSVG()}</div>
          ${HH.talk('owl', msg + ' 날개가 넓을수록 <b>공기가 비행기를 받쳐 주는 힘</b>이 커서 천천히 내려온단다.')}
          ${HH.talk('squirrel', '무게는 똑같은데 날개 모양만 달라도 이렇게 다르구나! 새가 날개를 넓게 펴는 것도 그래서구나.')}
          ${HH.dcard(1, art1(), '같은 종이라도 날개가 넓으면 공기가 받쳐 주어 오래 날아요.', '종이뭉치는 바로 떨어지고, 넓은 날개는 가장 오래 떠 있었어요.')}
          <button type="button" class="btn primary" data-act="play">과녁 착륙 놀이 하기</button></div>`);
      }
      function clipCard() {
        HH.addCard('plane-clip');
        ui.show(`<div class="ov-card">
          ${HH.talk('owl', '클립이 없으면 비행기가 <b>출렁출렁</b> 흔들렸지? 앞쪽에 클립을 하나 달면 무게가 앞으로 가서 <b>똑바로</b> 날아. 너무 많이 달면 고개를 숙이고 금방 떨어진단다.')}
          ${HH.dcard(2, art2(), '비행기 앞쪽에 클립을 달면 흔들리지 않고 똑바로 날아요.', '클립 0개는 출렁출렁, 1개는 똑바로, 2개는 빨리 내려왔어요.')}
          <button type="button" class="btn primary" data-act="close">계속 날리기</button></div>`);
      }
      function clearAll() { ['#plMarks', '#plTrails', '#plane', '#plTarget'].forEach(s => $(s).innerHTML = ''); st.testItems = {}; st.playItems = []; }
      function reset() { if (st.flying) return; fresh(); clearAll(); ui.hide(); setPhase('intro'); say('owl', '안녕! 오늘은 <b>종이비행기</b>를 날려 볼 거야.'); intro(); }

      root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.id === 'resetBtn') { reset(); return; }
        if (b.id === 'flyBtn') { fly(); return; }
        if (b.dataset.type && !st.flying) { st.type = b.dataset.type; renderControls(); return; }
        if (b.dataset.wing) { st.wing = b.dataset.wing; renderControls(); return; }
        if (b.dataset.clips) { st.clips = +b.dataset.clips; renderControls(); return; }
        if (b.dataset.pick) { st.pred = b.dataset.pick; ui.hide(); setPhase('test'); say('owl', `<b>${josa(TYPES[st.pred].name, '을', '를')}</b> 골랐구나! 세 가지를 모두 같은 힘으로 날려 보자. 모양을 고르고 <b>날리기!</b>를 눌러 봐.`, true); return; }
        const act = b.dataset.act;
        if (act === 'start') predict();
        else if (act === 'discover') discover();
        else if (act === 'play') { ui.hide(); clearAll(); setPhase('play'); newTarget(); say('owl', '이번엔 <b>과녁 착륙</b> 놀이야! 종이비행기, 앞쪽 클립, 던지는 힘을 골라서 주황색 별 과녁에 내려앉혀 봐.', true); }
        else if (act === 'close') ui.hide();
      });
      root.addEventListener('input', e => { if (e.target.id === 'forceR') st.force = +e.target.value / 100; });

      setPhase('intro');
      say('owl', '안녕! 오늘은 <b>종이비행기</b>를 날려 볼 거야.');
      intro();
    }
  });
})();
