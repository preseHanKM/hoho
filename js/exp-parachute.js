/* 하늘 정원 · 달걀 낙하산 */
(function () {
  const { el } = HH;
  /* layout follows the user's mockup (1600×900 drawn at 0.625): the egg hangs from the tower arm, the payload bottom starts at Y0
     and lands on the mat at LAND */
  const DX = 330, Y0 = 170, LAND = 480, G = 900, K = 220, SAFE = 150, VMAX_METER = 394;
  const TESTS = { none: { name: '낙하산 없음', A: .02, color: '#8a7a5c' }, small: { name: '작은 낙하산', A: 1, color: '#2f8f86' }, big: { name: '큰 낙하산', A: 4, color: '#d9822b' } };
  const TKEYS = ['none', 'small', 'big'];
  const SIZES = [1, 2, 3, 4, 6, 8];   // canopy areas for the 6 slider steps
  const vt = (A, m) => K * Math.sqrt(m / A);

  /* the user's pictures, measured in their original pixels:
     parachute-large 1101×1004: canopy x5–1093 (centre 549), canopy bottom y≈400, basket x358–716 (centre 538), rim y818, bottom y998
     parachute-small 884×1278:  canopy x6–875 (centre 441),  canopy bottom y≈400, basket x203–671 (centre 437), rim y985, bottom y1271
     egg 675×891, broken egg 980×645 */
  const CHUTE = {
    large: { src: 'img/pc-chute-large.webp', W: 1101, H: 1004, cx: 538, bottom: 998, canopy: 1090, ccx: 549, cb: 400, cy: 385, rim: 818, bw: 358 },
    small: { src: 'img/pc-chute-small.webp', W: 884, H: 1278, cx: 437, bottom: 1271, canopy: 872, ccx: 441, cb: 400, cy: 370, rim: 985, bw: 440 }
  };
  const EGG_W = 32.7, EGG_H = 43.2;
  const eggImg = (x, y, w) => `<image href="img/pc-egg.webp" x="${(x - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(w * 891 / 675).toFixed(1)}"/>`;
  const canopyW = A => 80 * Math.pow(A, .4);
  const chuteOf = A => { const c = CHUTE[A < 2.5 ? 'small' : 'large']; return { c, s: canopyW(A) / c.canopy }; };
  const chuteH = A => { const { c, s } = chuteOf(A); return c.bottom * s; };
  /* one horizontal band (source rows y0–y1) of a parachute picture, in the parachute's own coordinates */
  function band(c, s, y0, y1, extra) {
    return `<svg x="${(-c.cx * s).toFixed(2)}" y="${((y0 - c.bottom) * s).toFixed(2)}" width="${(c.W * s).toFixed(2)}" height="${((y1 - y0) * s).toFixed(2)}" viewBox="0 ${y0} ${c.W} ${y1 - y0}" preserveAspectRatio="none" ${extra || ''}><image href="${c.src}" width="${c.W}" height="${c.H}"/></svg>`;
  }
  /* eggs sitting in the basket, about as big as the bare egg: drawn over the picture's own little egg, then the basket front again on top */
  function basketEggs(c, s, n) {
    if (!n) return '';
    const bw = c.bw * s, rimY = (c.rim - c.bottom) * s;
    const w = bw * [0, .62, .5, .44][n], h = w * 891 / 675, xs = [[0], [-.24, .24], [-.3, .3, 0]][n - 1];
    return xs.map(k => eggImg(k * bw, rimY - h * .58 + (n === 3 && k === 0 ? 2 : 0), w)).join('');
  }
  /* a parachute with its basket; origin = bottom centre of the basket.
     p = 0: hanging open. p → 1: after landing the canopy sinks, tips over to the right and lies flat on the ground beside the basket. */
  function chute(A, eggs, p) {
    const { c, s } = chuteOf(A);
    const front = band(c, s, c.rim, c.H);
    if (!p) return `<image href="${c.src}" x="${(-c.cx * s).toFixed(1)}" y="${(-c.bottom * s).toFixed(1)}" width="${(c.W * s).toFixed(1)}" height="${(c.H * s).toFixed(1)}"/>${basketEggs(c, s, eggs)}${eggs ? front : ''}`;
    const P = [(c.ccx - c.cx) * s, (c.cb - c.bottom) * s], cw = c.canopy * s, ch = (c.cb - 5) * s;
    const T = [c.bw * s / 2 + 2, -.15 * cw];
    const tx = P[0] + (T[0] - P[0]) * p, ty = P[1] + (T[1] - P[1]) * p, sy = 1 - .7 * p, rot = 90 * p, a = rot * Math.PI / 180;
    const map = (x, y) => { const dx = x - P[0], dy = y - P[1]; return [tx + dx * Math.cos(a) - dy * Math.sin(a), ty + (dx * Math.sin(a) + dy * Math.cos(a)) * sy]; };
    // strings: from the basket rim to the canopy edge, following the canopy as it falls
    const rimY = (c.rim - c.bottom) * s, bw = c.bw * s, edgeY = (c.cy - c.bottom) * s;
    let lines = '';
    [0, .3, .7, 1].forEach((f, i) => {
      const b = [(-.5 + [0, .35, .65, 1][i]) * bw * .92, rimY], q = map(P[0] + (f - .5) * cw * .98, edgeY);
      lines += `<path d="M${b[0].toFixed(1)} ${b[1].toFixed(1)} L${q[0].toFixed(1)} ${q[1].toFixed(1)}" stroke="#c99a5b" stroke-width="${Math.max(1, s * 14).toFixed(2)}" stroke-linecap="round"/>`;
    });
    const canopy = `<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(1 ${sy.toFixed(3)}) rotate(${rot.toFixed(1)}) translate(${(-P[0]).toFixed(2)} ${(-P[1]).toFixed(2)})">${band(c, s, 0, c.cb)}</g>`;
    const strings = band(c, s, c.cb, c.rim - 40, `opacity="${Math.max(0, 1 - 3 * p).toFixed(2)}"`);
    return `${strings}<g opacity="${Math.min(1, 3 * p).toFixed(2)}">${lines}</g>${canopy}${band(c, s, c.rim - 40, c.H)}${basketEggs(c, s, eggs)}${eggs ? front : ''}`;
  }
  /* what is dropped: origin = bottom centre of the payload */
  function rig(A, eggs) { return A < .5 ? eggImg(0, -EGG_H, EGG_W) : chute(A, eggs); }
  function splat(w) { w = w || 62; return `<image href="img/pc-egg-broken.webp" x="${(-w / 2).toFixed(1)}" y="${(-w * 645 / 980).toFixed(1)}" width="${w}" height="${(w * 645 / 980).toFixed(1)}"/>`; }
  /* big-parachute landing picture (1100×248): origin = bottom centre of the basket; the basket is drawn as wide as in flight.
     More eggs (play) peek out of the basket behind the picture's own egg. */
  function landLarge(A, eggs) {
    const { c, s } = chuteOf(A), bw = c.bw * s, w = bw / .1668, h = w * .2255;
    const ew = bw * .5, extra = [[], [], [-.27], [-.27, .27]][eggs || 1].map(x => eggImg(x * bw, -.79 * h, ew)).join('');
    return `${extra}<image href="img/pc-land-large.webp" x="${(-.1008 * w).toFixed(1)}" y="${(-.854 * h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`;
  }
  /* small-parachute crash picture (1000×328): origin = the smashed egg, standing on the ground */
  function crash(w) { const h = w * .328; return `<image href="img/pc-crash-small.webp" x="${(-w * .284).toFixed(1)}" y="${(-h).toFixed(1)}" width="${w}" height="${h.toFixed(1)}"/>`; }
  const tileBg =(w, h) => `<image href="img/pc-tilebg.webp" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
  const fit = (A, h) => Math.min(1, h / chuteH(A)).toFixed(3);
  /* control tiles: a field strip that stretches to any box (fillTile) + the whole parachute or egg in the middle */
  function mini(key) {
    const t = TESTS[key];
    const body = key === 'none' ? eggImg(80, 40, 30) : `<g transform="translate(80 93) scale(${fit(t.A, 86)})">${rig(t.A, 1)}</g>`;
    return `<svg viewBox="0 0 160 100" aria-hidden="true">${tileBg(160, 100)}${body}</svg>`;
  }
  /* the user's card pictures for the prediction choices */
  const card = k => `<svg viewBox="0 0 492 301" aria-hidden="true"><image href="img/pc-card-${k}.webp" width="492" height="301"/></svg>`;
  function art1() {
    return `<svg viewBox="0 0 160 96" aria-hidden="true">${tileBg(160, 96)}
      <g transform="translate(26 86)">${crash(72)}</g><text x="40" y="93" text-anchor="middle" font-size="8.5" fill="#9c4524">작은 낙하산</text>
      <g transform="translate(112 84) scale(${fit(4, 72)})">${chute(4, 1)}</g><text x="112" y="93" text-anchor="middle" font-size="8.5" fill="#3c5f30">큰 낙하산</text>
      <path d="M40 18 V54" stroke="#9c4524" stroke-width="1.4" stroke-dasharray="2 3"/><path d="M36 48 L40 56 L44 48" fill="none" stroke="#9c4524" stroke-width="1.4"/></svg>`;
  }
  function art2() {
    return `<svg viewBox="0 0 160 96" aria-hidden="true">${tileBg(160, 96)}
      <g transform="translate(44 82) scale(${fit(2, 62)})">${chute(2, 1)}</g><g transform="translate(116 82) scale(${fit(8, 74)})">${chute(8, 3)}</g>
      <text x="44" y="93" text-anchor="middle" font-size="8.5" fill="#3b3226">달걀 1개</text><text x="116" y="93" text-anchor="middle" font-size="8.5" fill="#3b3226">달걀 3개</text></svg>`;
  }

  /* stopwatch dial centre and the speed meter's scale (meter picture 384×784: slow end y695, fast end y125, dashed "breaks" line y478) */
  const SW = { x: 821.9, y: 48.75, s: .23125 }, SWC = [SW.x + 200 * SW.s, SW.y + 211 * SW.s];
  const MT = { x: 812.5, y: 188.75, s: .2875 }, PT = { x: 893.1, s: .26875 };
  const ptrY = v => MT.y + (695 - Math.min(1, v / VMAX_METER) * 570) * MT.s - 38 * PT.s;

  const STAGE = `<svg class="stage" viewBox="0 0 1000 560" role="img" aria-label="하늘 정원 전망 탑에서 낙하산을 단 달걀을 떨어뜨리는 장면">
    <image href="img/pc-bg.webp" x="0" y="-1.25" width="1000" height="562.5" preserveAspectRatio="none"/>
    <image href="img/pc-tower.webp" x="94" y="68" width="240.8" height="420.5"/>
    <image href="img/pc-mat.webp" x="251.5" y="467.1" width="156.2" height="33.2"/>
    <g id="pcBody"></g>
    <g id="pcFx"></g>
    <!-- stopwatch: dial picture + a hand picture that turns around the dial centre -->
    <image href="img/pc-dial.webp" x="${SW.x}" y="${SW.y}" width="${400 * SW.s}" height="${440 * SW.s}"/>
    <image id="swHand" href="img/pc-hand.webp" x="${SW.x}" y="${SW.y}" width="${400 * SW.s}" height="${440 * SW.s}"/>
    <text id="swTxt" x="${SWC[0]}" y="173" text-anchor="middle" font-size="17" font-family="Jua, sans-serif" fill="#3b3226" stroke="#fffaf0" stroke-width="3" paint-order="stroke">초시계 0초</text>
    <!-- speed meter picture and its pointer -->
    <image href="img/pc-meter.webp" x="${MT.x}" y="${MT.y}" width="${384 * MT.s}" height="${784 * MT.s}"/>
    <image id="spdPtr" href="img/pc-pointer.webp" x="${PT.x}" y="${ptrY(0).toFixed(1)}" width="${144 * PT.s}" height="${76 * PT.s}"/>
  </svg>`;

  const TEACHER = `
    <div><h3>이 실험에서 발견하는 것</h3><p>낙하산이 클수록 공기가 더 많이 받쳐 주어(공기 저항) 천천히 내려오고, 달걀이 깨지지 않습니다. 짐이 무거워지면 더 큰 낙하산이 필요합니다.</p></div>
    <div><h3>수업 흐름</h3><ul><li>예상: 큰 낙하산과 작은 낙하산 중 무엇이 더 천천히 내려올까? 도토리는 “작은 낙하산이 가벼워서 더 천천히 내려온다”고 말합니다.</li><li>실험: 같은 높이에서 낙하산 없음, 작은 낙하산, 큰 낙하산으로 달걀을 떨어뜨리고 초시계로 시간을 잽니다. 오른쪽 막대로 내려오는 빠르기를 봅니다.</li><li>발견: 낙하산 크기, 걸린 시간, 달걀 상태를 비교합니다.</li><li>놀이: 낙하산 크기와 달걀 수를 바꿔 배달 미션을 해결합니다. 깨지지 않는 가장 작은 낙하산도 찾아봅니다.</li></ul></div>
    <div><h3>함께 던지기 좋은 질문</h3><ul><li>낙하산 없이 떨어진 달걀은 왜 깨졌을까?</li><li>민들레 씨앗은 왜 천천히 날아갈까?</li><li>무거운 짐을 내릴 때는 어떤 낙하산이 필요할까?</li></ul></div>
    <div><h3>교과 연계</h3><p>1~2학년 통합교과 놀이 활동, 고학년 과학의 공기 저항 개념 맛보기. 종이비행기 공방 실험과 함께 “공기가 받쳐 준다”는 생각을 이어 갈 수 있습니다.</p></div>
    <div><h3>교실에서 실제로 해 보기</h3><p>비닐봉지와 실, 종이컵으로 낙하산을 만들어 날달걀 대신 삶은 달걀이나 지우개를 떨어뜨려 보세요. 높은 곳에서 하는 활동은 반드시 선생님이 함께해 주세요.</p></div>`;

  HH.register({
    id: 'parachute',
    cards: [
      { id: 'chute-size', no: 1, text: '낙하산이 클수록 천천히 내려와서 달걀이 깨지지 않아요.', art: art1 },
      { id: 'chute-load', no: 2, text: '짐이 무거울수록 더 큰 낙하산이 필요해요.', art: art2 }
    ],
    thumb() { return '<svg class="xart" viewBox="0 0 1600 900" aria-hidden="true"><image href="img/pc-thumb.webp" width="1600" height="900"/></svg>'; },
    unmount() { this._alive = false; },
    mount(root) {
      const self = this; self._alive = true;
      const alive = () => self._alive;
      root.innerHTML = HH.expShell({ id: 'parachute', stage: STAGE, teacher: TEACHER, legend: '<svg viewBox="0 0 34 44" aria-hidden="true"><image href="img/pc-egg.webp" width="34" height="44"/></svg>모두 같은 높이에서 떨어뜨려요. 초시계로 걸린 시간을, 오른쪽 막대로 내려오는 빠르기를 봐요.' });
      const $ = s => root.querySelector(s);
      const ui = HH.ui(root), say = ui.say;

      const st = {};
      function fresh() { Object.assign(st, { phase: 'intro', pred: null, test: 'none', results: {}, falling: false, size: 2, eggs: 1, missions: {}, lastSafe: null }); }
      fresh();

      function current() {
        if (st.phase === 'play') return { A: SIZES[st.size], m: st.eggs };
        const t = TESTS[st.test]; return { A: t.A, m: 1 };
      }
      const handAt = t => $('#swHand').setAttribute('transform', `rotate(${(t / 6 * 360).toFixed(1)} ${SWC[0].toFixed(2)} ${SWC[1].toFixed(2)})`);
      function setSpeed(v) { $('#spdPtr').setAttribute('y', ptrY(v).toFixed(1)); }
      function drawIdle() {
        const c = current();
        $('#pcBody').innerHTML = `<g transform="translate(${DX} ${Y0})">${rig(c.A, c.m)}</g>`;
        handAt(0); $('#swTxt').textContent = '초시계 0초'; setSpeed(0);
      }
      function drop() {
        if (st.falling) return; st.falling = true; renderControls();
        $('#pcFx').innerHTML = '';
        const c = current(), term = vt(c.A, c.m), chute = c.A >= .5;
        let y = Y0, v = 0, t = 0, last = null;
        (function f(n) {
          if (!alive()) return;
          if (last === null) last = n; const dt = Math.min(.033, (n - last) / 1000); last = n; t += dt;
          v += (G - G * (v / term) * (v / term)) * dt; y += v * dt;
          const sway = chute ? Math.sin(t * 2.6) * 6 * Math.min(1, t) : 0, rot = chute ? Math.sin(t * 2.6) * 4 : t * 300;
          const yy = Math.min(y, LAND);
          // a parachute swings about its basket; a bare egg tumbles about its middle
          $('#pcBody').innerHTML = chute ? `<g transform="translate(${(DX + sway).toFixed(1)} ${yy.toFixed(1)}) rotate(${rot.toFixed(1)})">${rig(c.A, c.m)}</g>`
            : `<g transform="translate(${DX} ${(yy - EGG_H / 2).toFixed(1)}) rotate(${rot.toFixed(1)}) translate(0 ${EGG_H / 2})">${rig(c.A, c.m)}</g>`;
          handAt(t); $('#swTxt').textContent = `초시계 ${Math.floor(t)}초`;
          setSpeed(v);
          if (y < LAND) requestAnimationFrame(f); else landed(t, v, c);
        })(performance.now());
      }
      function landed(t, v, c) {
        st.falling = false;
        const safe = v <= SAFE, secs = Math.max(1, Math.round(t));
        $('#swTxt').textContent = `초시계 약 ${secs}초`;
        const brokenEgg = safe ? '' : `<g transform="translate(${DX} ${LAND + 3})">${splat(c.A >= .5 ? 70 : 62)}</g>`;
        if (!safe && c.A >= .5 && c.A < 2.5) {
          // small (green) parachute crash: the user's picture of the tipped basket, smashed egg and collapsed canopy
          const t0 = performance.now();
          (function pop(n) {
            if (!alive()) return;
            const k = Math.min(1, (n - t0) / 320), sy = 1.25 - .25 * (1 - Math.pow(1 - k, 3)) - .1 * Math.sin(k * Math.PI);
            $('#pcBody').innerHTML = `<g transform="translate(${DX} ${LAND + 8}) scale(${(2 - sy).toFixed(3)} ${sy.toFixed(3)})">${crash(150)}</g>`;
            if (k < 1) requestAnimationFrame(pop);
          })(t0);
        } else if (safe && c.A >= 2.5) {
          // big (orange) parachute lands safely: the user's picture of the upright basket with the canopy lying beside it
          const t0 = performance.now(), land = landLarge(c.A, c.m);
          (function pop(n) {
            if (!alive()) return;
            const k = Math.min(1, (n - t0) / 320), sy = 1.12 - .12 * (1 - Math.pow(1 - k, 3)) - .06 * Math.sin(k * Math.PI);
            $('#pcBody').innerHTML = `<g transform="translate(${DX} ${LAND + 2}) scale(${(2 - sy).toFixed(3)} ${sy.toFixed(3)})">${land}</g>`;
            if (k < 1) requestAnimationFrame(pop);
          })(t0);
        } else if (c.A >= .5) {
          // the canopy sinks and folds down onto the ground beside the basket (safe: eggs still in the basket; broken: the egg lies smashed in front)
          const t0 = performance.now();
          (function sink(n) {
            if (!alive()) return;
            const k = Math.min(1, (n - t0) / 750), p = 1 - Math.pow(1 - k, 2);
            $('#pcBody').innerHTML = `<g transform="translate(${DX} ${LAND})">${chute(c.A, safe ? c.m : 0, p)}</g>` + brokenEgg;
            if (k < 1) requestAnimationFrame(sink);
          })(t0);
        } else $('#pcBody').innerHTML = brokenEgg;
        if (safe) HH.stars($('#pcFx'), DX, LAND - 30);
        if (st.phase === 'test') {
          st.results[st.test] = { secs, safe };
          const done = TKEYS.every(k => st.results[k]);
          const msg = safe ? `<b>${TESTS[st.test].name}</b>은 <b>약 ${secs}초</b> 동안 천천히 내려와서 달걀이 <b>무사해</b>!` : `<b>퍽!</b> ${TESTS[st.test].name}${st.test === 'none' ? '이면' : '은'} 너무 빨리 떨어져서 달걀이 <b>깨졌어</b>. 걸린 시간은 약 ${secs}초야.`;
          say(safe ? 'owl' : 'squirrel', msg + (done ? ' 세 가지를 다 해 봤네. <b>발견하기</b>를 눌러 봐!' : ''), safe);
        } else if (st.phase === 'play') {
          st.lastSafe = safe;
          if (safe) {
            const newly = [];
            const hit = (id, cond) => { if (cond && !st.missions[id]) { st.missions[id] = true; newly.push(id); } };
            hit('e1', st.eggs === 1); hit('e2', st.eggs === 2); hit('e3', st.eggs === 3);
            const minIdx = SIZES.findIndex(A => vt(A, st.eggs) <= SAFE);
            hit('min', st.eggs === 1 && st.size === minIdx);
            say('owl', `달걀 <b>${st.eggs}개</b>를 무사히 배달했어!` + (newly.includes('min') ? ' 깨지지 않는 <b>가장 작은</b> 낙하산을 찾았구나!' : st.eggs === 1 && st.size > minIdx ? ' 낙하산을 더 작게 해도 괜찮을까?' : ''), true);
            if (st.eggs === 3 && !HH.hasCard('chute-load')) setTimeout(() => { if (alive()) loadCard(); }, 1000);
          } else say('squirrel', `퍽! 달걀 <b>${st.eggs}개</b>에는 낙하산이 너무 작았나 봐. 낙하산을 <b>더 크게</b> 해 볼까?`);
        }
        renderControls();
      }

      /* ---------- panels ---------- */
      function resultTable() {
        return `<table class="mtable"><thead><tr><th>낙하산</th><th>걸린 시간</th><th>달걀</th></tr></thead><tbody>${TKEYS.map(k => {
          const r = st.results[k];
          return `<tr><td><span style="display:block;width:64px">${mini(k)}</span><span style="font-size:13px">${TESTS[k].name}</span></td><td>${r ? `<span class="seatno">${r.secs}</span>초` : '<span class="wait">?</span>'}</td><td>${r ? (r.safe ? '<span style="color:#3c5f30;font-family:var(--display)">무사해요</span>' : '<span style="color:#9c4524;font-family:var(--display)">깨졌어요</span>') : '<span class="wait">?</span>'}</td></tr>`;
        }).join('')}</tbody></table>`;
      }
      const MISSIONS = [{ id: 'e1', text: '달걀 1개 무사히 배달하기' }, { id: 'e2', text: '달걀 2개 무사히 배달하기' }, { id: 'e3', text: '달걀 3개 무사히 배달하기' }, { id: 'min', text: '달걀 1개를 깨지지 않는 가장 작은 낙하산으로' }];
      function renderControls() {
        const c = $('#controls'), side = $('#side');
        if (st.phase === 'test' || st.phase === 'discover') {
          c.innerHTML = `<p class="lab">어떻게 떨어뜨릴까?</p><div class="angles">${TKEYS.map(k => `<button type="button" class="ang ${st.test === k ? 'on' : ''}" data-test="${k}" style="--c:${TESTS[k].color}" ${st.falling ? 'disabled' : ''} aria-pressed="${st.test === k}">${mini(k)}<span style="font-size:14px">${TESTS[k].name}</span>${st.results[k] ? '<i class="done" aria-label="해 봤어요">✓</i>' : ''}</button>`).join('')}</div>
            <div class="row"><span class="lock"><svg viewBox="0 0 16 18" aria-hidden="true"><rect x="2" y="8" width="12" height="9" rx="2" fill="#c9b48a" stroke="#7a6a4a" stroke-width=".8"/><path d="M4.5 8 V5.5 a3.5 3.5 0 0 1 7 0 V8" fill="none" stroke="#7a6a4a" stroke-width="1.4"/></svg>높이와 달걀은 똑같이</span><button type="button" class="throw" id="dropBtn" ${st.falling ? 'disabled' : ''}>떨어뜨리기!</button></div>`;
          side.innerHTML = `<p class="lab">어떻게 됐을까?</p>${resultTable()}${TKEYS.every(k => st.results[k]) ? '<button type="button" class="btn primary wide glow" data-act="discover">발견하기</button>' : ''}`;
        } else if (st.phase === 'play') {
          c.innerHTML = `<label class="lab" for="sizeR">낙하산 크기</label><div class="slide"><span>작게</span><input type="range" id="sizeR" min="0" max="5" step="1" value="${st.size}" ${st.falling ? 'disabled' : ''}><span>크게</span></div>
            <p class="lab">배달할 달걀</p><div class="angles">${[1, 2, 3].map(n => `<button type="button" class="ang ${st.eggs === n ? 'on' : ''}" data-eggs="${n}" style="--c:#d9822b" ${st.falling ? 'disabled' : ''} aria-pressed="${st.eggs === n}"><svg viewBox="-27 -24 54 26" style="max-width:${30 + n * 12}px" aria-hidden="true">${[...Array(n)].map((_, i) => eggImg((i - (n - 1) / 2) * 17, -22, 16)).join('')}</svg><span>${n}개</span></button>`).join('')}</div>
            <div class="row"><span></span><button type="button" class="throw" id="dropBtn" ${st.falling ? 'disabled' : ''}>떨어뜨리기!</button></div>`;
          side.innerHTML = `<p class="lab">달걀 배달 미션</p><ul style="list-style:none;margin:0;padding:0;display:grid;gap:6px">${MISSIONS.map(m => `<li style="display:flex;gap:8px;align-items:center;font-size:15px"><span style="flex:none;width:22px;height:22px;border-radius:6px;border:1.5px solid ${st.missions[m.id] ? '#4f7a3f' : '#c9b48a'};background:${st.missions[m.id] ? '#4f7a3f' : '#fff'};color:#fff;display:grid;place-items:center;font-size:14px">${st.missions[m.id] ? '✓' : ''}</span>${m.text}</li>`).join('')}</ul>`;
        } else {
          c.innerHTML = `<p class="lab">준비 중</p><p style="margin:0;color:var(--ink-soft)">먼저 어느 낙하산이 천천히 내려올지 예상해 봐요.</p>`;
          side.innerHTML = `<p class="lab">어떻게 됐을까?</p>${resultTable()}`;
        }
      }
      function setPhase(p) { st.phase = p; HH.setSteps(root, p); renderControls(); drawIdle(); }

      function intro() {
        ui.show(`<div class="ov-card center">
          <div class="chars">${HH.OWL_SVG}<img class="plane-intro" src="img/pc-chute-large.webp" alt="" width="440" height="401"></div>
          <p class="eyebrow">하늘 정원 · 공기의 힘</p><h2>달걀 낙하산</h2>
          <p class="lead">높은 전망 탑에서 달걀을 떨어뜨리면 깨질까?<br>낙하산을 달면 어떻게 될까?</p>
          <button type="button" class="btn primary" data-act="start">시작하기</button></div>`);
      }
      function predict() {
        setPhase('predict');
        ui.show(`<div class="ov-card">
          ${HH.talk('owl', '같은 높이에서 떨어뜨리면 <b>큰 낙하산</b>과 <b>작은 낙하산</b> 중 어느 쪽이 <b>더 천천히</b> 내려올까?')}
          ${HH.talk('squirrel', '작은 낙하산이 더 가벼우니까 더 천천히 내려올 거야!')}
          <div class="picks">
            <button type="button" class="pick" data-pick="big">${card('big')}<span>큰 낙하산</span></button>
            <button type="button" class="pick" data-pick="small">${card('small')}<span>작은 낙하산</span></button>
            <button type="button" class="pick" data-pick="same">${card('same')}<span>똑같아요</span></button>
          </div></div>`);
      }
      function discover() {
        setPhase('discover'); HH.addCard('chute-size');
        const msg = { big: '예상이 딱 맞았어! <b>큰 낙하산</b>이 가장 천천히 내려왔지.', small: '도토리랑 같은 생각이었구나! 그런데 <b>큰 낙하산</b>이 더 천천히 내려왔어.', same: '내려오는 시간이 달랐어. <b>큰 낙하산</b>이 더 오래 걸렸지.' }[st.pred] || '';
        ui.show(`<div class="ov-card"><h2>무엇을 발견했니?</h2>
          ${resultTable()}
          ${HH.talk('owl', msg + ' 낙하산이 크면 <b>공기를 더 많이 받아서</b> 떨어지는 걸 붙잡아 준단다. 그래서 천천히 내려와 달걀이 무사했어.')}
          ${HH.talk('squirrel', '민들레 씨앗이 천천히 날아가는 것도 솜털이 공기를 받아서구나!')}
          ${HH.dcard(1, art1(), '낙하산이 클수록 천천히 내려와서 달걀이 깨지지 않아요.', '낙하산 없음 → 작은 낙하산 → 큰 낙하산 순서로 오래 걸렸어요.')}
          <button type="button" class="btn primary" data-act="play">달걀 배달 놀이 하기</button></div>`);
      }
      function loadCard() {
        HH.addCard('chute-load');
        ui.show(`<div class="ov-card">
          ${HH.talk('owl', '달걀이 많아질수록 무거워져서 빨리 떨어지려고 해. 그래서 <b>더 큰 낙하산</b>으로 공기를 더 많이 받아야 무사히 내려올 수 있어.')}
          ${HH.dcard(2, art2(), '짐이 무거울수록 더 큰 낙하산이 필요해요.', '달걀 1개는 보통 낙하산, 달걀 3개는 가장 큰 낙하산이 필요했어요.')}
          <button type="button" class="btn primary" data-act="close">계속 배달하기</button></div>`);
      }
      function reset() { if (st.falling) return; fresh(); ui.hide(); $('#pcFx').innerHTML = ''; setPhase('intro'); say('owl', '안녕! 오늘은 <b>달걀 낙하산</b>을 만들어 볼 거야.'); intro(); }

      root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.id === 'resetBtn') { reset(); return; }
        if (b.id === 'dropBtn') { drop(); return; }
        if (b.dataset.test && !st.falling) { st.test = b.dataset.test; $('#pcFx').innerHTML = ''; drawIdle(); renderControls(); return; }
        if (b.dataset.eggs && !st.falling) { st.eggs = +b.dataset.eggs; $('#pcFx').innerHTML = ''; drawIdle(); renderControls(); return; }
        if (b.dataset.pick) { st.pred = b.dataset.pick; ui.hide(); setPhase('test'); say('owl', '세 가지 방법으로 같은 높이에서 떨어뜨려 보자. <b>초시계</b>와 오른쪽 <b>빠르기 막대</b>를 잘 봐!', true); return; }
        const act = b.dataset.act;
        if (act === 'start') predict();
        else if (act === 'discover') discover();
        else if (act === 'play') { ui.hide(); $('#pcFx').innerHTML = ''; setPhase('play'); say('owl', '이번엔 <b>달걀 배달</b>이야! 낙하산 크기와 달걀 수를 골라서 깨지지 않게 내려 보내 봐.', true); }
        else if (act === 'close') ui.hide();
      });
      root.addEventListener('input', e => { if (e.target.id === 'sizeR') { st.size = +e.target.value; $('#pcFx').innerHTML = ''; drawIdle(); } });

      setPhase('intro');
      say('owl', '안녕! 오늘은 <b>달걀 낙하산</b>을 만들어 볼 거야.');
      intro();
    }
  });
})();
