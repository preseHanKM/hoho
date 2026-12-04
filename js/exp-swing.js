/* 운동장 · 그네 흔들기 */
(function () {
  const { el, rng, josa } = HH;
  /* stage = the playground picture: field image widened to 1250 wide, swing frame (1672×941) drawn at 1000 wide in the middle */
  const VW = 1250, VH = 563, FX = 125, FK = 1000 / 1672;
  const PY = 122 * FK, BAR_BOT = 158 * FK, GY = 505, GRAV = 3032, TH0 = 24, DUR = 10, CX = FX + 500;
  const SW = { x: 1131, y: 150, w: 112 }, SWK = 112 / 1261, FACE = { x: SW.x + 610 * SWK, y: SW.y + 732 * SWK, r: 372 * SWK };
  const LENS = { short: { name: '짧은 줄', L: 120, color: '#2f8f86' }, mid: { name: '보통 줄', L: 220, color: '#d9822b' }, long: { name: '긴 줄', L: 330, color: '#7c62ad' } };
  const LK = ['short', 'mid', 'long'];
  const RIDERS = { rabbit: { name: '토끼', s: 74 }, bear: { name: '코끼리', s: 96 } };
  const period = L => 2 * Math.PI * Math.sqrt(L / GRAV);

  /* the background pieces, shared by the stage and the small pictures */
  const BG = `<image href="img/swing-field.webp" x="0" y="0" width="${VW}" height="${VH}" preserveAspectRatio="xMidYMid slice"/>`;
  const FRAME = `<image href="img/swing-frame.webp" x="${FX}" y="0" width="1000" height="${(941 * FK).toFixed(1)}"/>`;
  /* rope picture: the rope fills x 288–376, y 18–1980 of a 667×2000 transparent image; stretch it to 9 wide × L long */
  const RW = 9 * 667 / 88;
  const rope = (x, L) => `<image href="img/rope.webp" x="${(x - RW * 332 / 667).toFixed(1)}" y="${(PY - L * 18 / 1962).toFixed(1)}" width="${RW.toFixed(1)}" height="${(L * 2000 / 1962).toFixed(1)}" preserveAspectRatio="none"/>`;
  /* a hanging swing: two rope pictures, the seat picture (its holes sit 46 either side of the middle), a rider on top */
  /* the frame faces us, so the swing moves toward us and away from us (th > 0 = toward us).
     Simple perspective: the seat at depth z looks k = D/(D − z) times bigger and moves away from the horizon line HZ.
     The rope rings stay on the bar; each rope runs from its ring to its hole in the seat. */
  const HZ = 300, DCAM = 700;
  /* drawn rope length: the short rope is drawn a little longer than its timing length so the rabbit fits under the bar */
  const disp = L => Math.max(L, 160);
  function proj(L, th) { L = disp(L); const a = th * Math.PI / 180, z = L * Math.sin(a), k = DCAM / (DCAM - z); return { k, y: HZ + (PY + L * Math.cos(a) - HZ) * k }; }
  /* the swinging rabbit picture (1205×1306) holds two rope pieces 629 apart (x 271 and 900); drawn at RK they sit
     exactly on the swing ropes, which hang H either side of the middle; the seat is scaled so its holes match */
  const RK = .108, H = 629 * RK / 2, SK = H / 46;
  /* where each rider picture sits (cx = its middle, base = the row that sits on the seat, k = scale) and where its hands are */
  function riderPic(rider) {
    return (rider || 'rabbit') === 'rabbit'
      /* head = the ears and face, which always stay in front of the ropes (cut around the picture's own rope pieces at x 250–293 and 878–921 from y 505) */
      ? { src: 'img/rabbit-swing.webp', cx: 585.5, base: 1248, k: RK, hands: [[205, 688, 120, 135], [850, 690, 128, 135]], head: '0,0 1205,0 1205,498 874,498 874,790 300,790 300,498 0,498' }
      : { src: 'img/elephant-swing.webp', cx: 591.5, base: 1288, k: 2 * H / 711, hands: [[175, 672, 120, 143], [902, 675, 128, 140]], head: '272,0 926,0 926,700 272,700' }; // face only: the big ears stay behind the ropes
  }
  function riderSVG(px, L, rider) {
    if ((rider || 'rabbit') === 'rabbit') return `<image href="img/rabbit-swing.webp" x="${(px - 585.5 * RK).toFixed(1)}" y="${(PY + L + 4 - 1248 * RK).toFixed(1)}" width="${(1205 * RK).toFixed(1)}" height="${(1306 * RK).toFixed(1)}"/>`;
    /* the swinging elephant picture (1205×1306): rope pieces at x 236 and 947, feet at y 1288 */
    const EK = 2 * H / 711;
    return `<image href="img/elephant-swing.webp" x="${(px - 591.5 * EK).toFixed(1)}" y="${(PY + L + 4 - 1288 * EK).toFixed(1)}" width="${(1205 * EK).toFixed(1)}" height="${(1306 * EK).toFixed(1)}"/>`;
  }
  /* one swing's moving parts for a given angle: each rope is the full-length rope picture rotated toward its seat
     hole and squashed to the right length (so the picture is never rebuilt), plus the seat's perspective transform */
  function pose(px, L, th) {
    const p = proj(L, th), D = disp(L), y = PY.toFixed(1);
    /* the rope picture is only turned, never stretched (stretching made its twists, and so the rope, look thinner or
       fatter as the seat came near or went away); it is drawn a little long and cut off at the seat hole (d) instead */
    const rope1 = ax => {
      const bx = px + (ax - px) * p.k, dx = bx - ax, dy = p.y - PY, d = Math.hypot(dx, dy), ang = -Math.atan2(dx, dy) * 180 / Math.PI;
      return [`rotate(${ang.toFixed(2)} ${ax} ${y})`, d];
    };
    /* the colour mark stays halfway down the rope as its length changes */
    const mid = d => `translate(0 ${((d - D) * .5).toFixed(1)})`;
    const [L1, dL] = rope1(px - H), [R1, dR] = rope1(px + H);
    return { L: L1, R: R1, dL, dR, mL: mid(dL), mR: mid(dR), seat: `translate(${px} ${p.y.toFixed(1)}) scale(${p.k.toFixed(3)}) translate(${-px} ${(-(PY + D)).toFixed(1)})`, back: th < 0 };
  }
  /* depth order: swinging away (th < 0) the rider is behind the bar, so a strip of the bar and the rings are shown on top;
     swinging toward us the rider is in front, so its face and ears cover the bar and the rings */
  let swSeq = 0;
  function swingSVG(px, L, th, rider, color) {
    const q = pose(px, L, th), D = disp(L);
    const uid = ++swSeq, cid = side => `swLen${uid}${side}`;   // every drawn swing (stage or small picture) gets its own clip names
    const lenClip = (side, d) => `<clipPath id="${cid(side)}"><rect class="len${side}" x="-2000" y="${(PY - 40).toFixed(1)}" width="6000" height="${(d + 40).toFixed(1)}"/></clipPath>`;
    const ropeG = (ax, tf, cls, mtf) => `<g class="${cls}" transform="${tf}"><g clip-path="url(#${cid(ax < px ? 'L' : 'R')})">${rope(ax, D * 1.06)}</g>${color && mtf ? `<path class="m" transform="${mtf}" d="M${ax - 6} ${(PY + D * .5).toFixed(1)} h12" stroke="${color}" stroke-width="5" stroke-linecap="round"/>` : ''}</g>`;
    // the clamp wraps the whole bar (bar picture rows 85–158 = y 50.8–94.5), so the rope always comes out below the bar
    const ring = x => `<rect x="${x - 8}" y="${(PY - 15).toFixed(1)}" width="16" height="${(BAR_BOT + 3 - (PY - 15)).toFixed(1)}" rx="6" fill="#f6c51e" stroke="#d99a0b" stroke-width="1.2"/>`;
    /* the rider pictures hold their own short, thin rope pieces that move with the seat, so the real swing ropes are drawn
       again whole in front of the rider (below the clamps), and the rider's hands are drawn back on top of them */
    const rp = riderPic(rider), hands = rp.hands.map(([cx, cy, cw, ch]) => {
      const x0 = px - rp.cx * rp.k, y0 = PY + D + 4 - rp.base * rp.k;
      return `<svg x="${(x0 + cx * rp.k).toFixed(1)}" y="${(y0 + cy * rp.k).toFixed(1)}" width="${(cw * rp.k).toFixed(1)}" height="${(ch * rp.k).toFixed(1)}" viewBox="${cx} ${cy} ${cw} ${ch}"><image href="${rp.src}" width="1205" height="1306"/></svg>`;
    }).join('');
    const hid = `swHead${uid}`, x0 = px - rp.cx * rp.k, y0 = PY + D + 4 - rp.base * rp.k;
    const head = rp.head ? `<svg x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${(1205 * rp.k).toFixed(1)}" height="${(1306 * rp.k).toFixed(1)}" viewBox="0 0 1205 1306"><clipPath id="${hid}"><polygon points="${rp.head}"/></clipPath><image href="${rp.src}" width="1205" height="1306" clip-path="url(#${hid})"/></svg>` : '';
    const clip =`<clipPath id="swRopeClip"><rect x="-2000" y="${(BAR_BOT + 2).toFixed(1)}" width="6000" height="3000"/></clipPath>`;
    const bx = px - 90, bw = 180, by = 44, bh = 58;
    const bar = `<svg x="${bx}" y="${by}" width="${bw}" height="${bh}" viewBox="${((bx - FX) / FK).toFixed(1)} ${(by / FK).toFixed(1)} ${(bw / FK).toFixed(1)} ${(bh / FK).toFixed(1)}" preserveAspectRatio="none"><image href="img/swing-frame.webp" width="1672" height="941"/></svg>`;
    return `<g class="swing">${clip}${lenClip('L', q.dL)}${lenClip('R', q.dR)}${ropeG(px - H, q.L, 'rL')}${ropeG(px + H, q.R, 'rR')}
      <g class="ringsB" ${q.back ? 'visibility="hidden"' : ''}>${ring(px - H)}${ring(px + H)}</g>
      <g class="seat" transform="${q.seat}">
        <image href="img/swing-seat.webp" x="${(px - 70 * SK).toFixed(1)}" y="${(PY + D - 15 * SK).toFixed(1)}" width="${(140 * SK).toFixed(1)}" height="${(46.7 * SK).toFixed(1)}"/>
        ${riderSVG(px, D, rider)}</g>
      <g clip-path="url(#swRopeClip)">${ropeG(px - H, q.L, 'rLt', q.mL)}${ropeG(px + H, q.R, 'rRt', q.mR)}</g>
      <g class="hands" transform="${q.seat}">${head}${hands}</g>
      <g class="front" ${q.back ? '' : 'visibility="hidden"'}>${bar}${ring(px - H)}${ring(px + H)}</g></g>`;
  }
  /* move an already drawn swing without rebuilding it */
  function poseSwing(g, px, L, th) {
    const q = pose(px, L, th);
    g.querySelector('.rL').setAttribute('transform', q.L); g.querySelector('.rR').setAttribute('transform', q.R);
    g.querySelector('.lenL').setAttribute('height', (q.dL + 40).toFixed(1)); g.querySelector('.lenR').setAttribute('height', (q.dR + 40).toFixed(1));
    const mL = g.querySelector('.rLt .m'), mR = g.querySelector('.rRt .m'); if (mL) mL.setAttribute('transform', q.mL); if (mR) mR.setAttribute('transform', q.mR);
    g.querySelector('.hands').setAttribute('transform', q.seat);
    const tL = g.querySelector('.rLt'), tR = g.querySelector('.rRt'); if (tL) tL.setAttribute('transform', q.L); if (tR) tR.setAttribute('transform', q.R);
    g.querySelector('.seat').setAttribute('transform', q.seat);
    g.querySelector('.ringsB').setAttribute('visibility', q.back ? 'hidden' : 'visible');
    g.querySelector('.front').setAttribute('visibility', q.back ? 'visible' : 'hidden');
  }
  /* small pictures: the field picture covers exactly the picture's view (so the tile sizer can stretch it to any box,
     and nothing is left empty at the sides); the swing frame and the swing sit on top, whole */
  const crop = (vb, inner) => {
    const [x, y, w, h] = vb.split(' ');
    return `<svg viewBox="${vb}" aria-hidden="true"><image href="img/swing-field.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>${FRAME}${inner}</svg>`;
  };
  /* vb: the control tiles use a wide view; the prediction cards use the 똑같아요 card's shape (160×110) so all three match */
  function mini(L, color, vb) {
    return crop(vb || '60 40 1130 420', `${swingSVG(CX, L, 0, null, color)}<path d="M${CX - 120} ${(PY + L + 40).toFixed(1)} q120 30 240 0" fill="none" stroke="${color}" stroke-width="5" stroke-dasharray="8 10"/>`);
  }
  const PICK_VB = '60 -138 1130 777';
  function art1() {
    const half = (L, lbl, c, x) => `<svg x="${x}" y="0" width="80" height="96" viewBox="${CX - 170} 20 340 408" preserveAspectRatio="xMidYMid slice">${BG}${FRAME}${swingSVG(CX, L, 0, null)}<text x="${CX}" y="${(PY + L + 80).toFixed(1)}" text-anchor="middle" font-size="44" font-family="Jua, sans-serif" fill="${c}" stroke="#fff" stroke-width="8" paint-order="stroke">${lbl}</text></svg>`;
    return `<svg viewBox="0 0 160 96" aria-hidden="true">${half(120, '휙휙휙', '#2f8f86', 0)}${half(330, '휘~익', '#7c62ad', 80)}<line x1="80" y1="0" x2="80" y2="96" stroke="#fff" stroke-width="1.5"/></svg>`;
  }
  function art2() {
    return `<svg viewBox="0 0 160 96" aria-hidden="true"><svg width="160" height="96" viewBox="${FX + 100} 10 800 480" preserveAspectRatio="xMidYMid slice">${BG}${FRAME}${swingSVG(CX - 160, 220, 14, 'rabbit')}${swingSVG(CX + 160, 220, 14, 'bear')}</svg>
      <text x="80" y="90" text-anchor="middle" font-size="9" fill="#3b3226" stroke="#fff" stroke-width="2.5" paint-order="stroke">줄 길이가 같으면 나란히</text></svg>`;
  }

  const STAGE = `<svg class="stage" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="놀이터 그네에 동물 친구가 타고 흔들리는 장면">
    ${BG}
    <g id="swShadows"></g>
    ${FRAME}
    <g id="swSwings"></g>
    <g id="swCounts"></g>
    <image href="img/stopwatch.webp" x="${SW.x}" y="${SW.y}" width="${SW.w}" height="${(1247 * SWK).toFixed(1)}"/>
    <g transform="translate(${FACE.x.toFixed(1)} ${FACE.y.toFixed(1)})">
      <g id="swTicks"></g>
      <path id="swHand2" d="M0 3 V-26" stroke="#c45f33" stroke-width="2.6" stroke-linecap="round"/><circle r="2.8" fill="#3b3226"/>
      <text id="swClock" y="19" text-anchor="middle" font-size="12" font-family="Jua, sans-serif" fill="#3b3226">0초</text>
    </g>
    <text x="${(FACE.x).toFixed(1)}" y="${(SW.y + 1247 * SWK + 16).toFixed(1)}" text-anchor="middle" font-size="15" font-family="Jua, sans-serif" fill="#2f6b3a" stroke="#fff" stroke-width="3" paint-order="stroke">초시계</text>
    <g id="swFx"></g>
  </svg>`;

  const TEACHER = `
    <div><h3>이 실험에서 발견하는 것</h3><p>그네(진자)가 한 번 왔다 갔다 하는 시간은 줄 길이로 정해집니다. 줄이 짧을수록 빨리 왔다 갔다 하고, 타는 사람의 무게가 달라도 줄 길이가 같으면 같은 빠르기로 흔들립니다.</p></div>
    <div><h3>수업 흐름</h3><ul><li>예상: 짧은 줄과 긴 줄 중 어느 그네가 더 자주 왔다 갔다 할까? 도토리는 “긴 그네가 크게 움직이니까 더 빠르다”고 말합니다.</li><li>실험: 10초 동안 왕복한 횟수를 세어 비교합니다. 화면 위 숫자가 저절로 올라갑니다.</li><li>발견: 줄 길이와 왕복 횟수를 막대그래프로 봅니다.</li><li>놀이: 토끼와 코끼리를 두 그네에 태우고 줄 길이를 골라 나란히 흔들리게 만듭니다.</li></ul></div>
    <div><h3>함께 던지기 좋은 질문</h3><ul><li>엄마와 내가 같은 그네를 타면 누가 더 빨리 흔들릴까?</li><li>괘종시계의 추는 왜 길까?</li><li>실에 지우개를 매달아 흔들어 볼까?</li></ul></div>
    <div><h3>교과 연계</h3><p>1~2학년 통합교과 놀이 활동, 2학년 수학 「시각과 시간」(초 세기)과 「표와 그래프」. 고학년 과학의 진자 개념 맛보기입니다.</p></div>
    <div><h3>참고</h3><p>그네를 아주 크게 흔들 때나 사람이 앉았다 일어설 때는 조금 달라질 수 있습니다. 화면은 작게 흔드는 경우를 나타냈습니다.</p></div>`;

  HH.register({
    id: 'swing',
    cards: [
      { id: 'swing-length', no: 1, text: '그네 줄이 짧을수록 더 빨리 왔다 갔다 해요.', art: art1 },
      { id: 'swing-weight', no: 2, text: '타는 친구가 무거워도 줄 길이가 같으면 똑같이 흔들려요.', art: art2 }
    ],
    thumb() { return `<svg class="xart" viewBox="0 0 1536 1024" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="img/swing-thumb.webp" width="1536" height="1024"/></svg>`; },
    unmount() { this._alive = false; },
    mount(root) {
      const self = this; self._alive = true;
      const alive = () => self._alive;
      root.innerHTML = HH.expShell({ id: 'swing', stage: STAGE, teacher: TEACHER, legend: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6 q7 8 14 0" fill="none" stroke="#8a6e48" stroke-width="2"/></svg>그네가 한 번 앞으로 갔다가 제자리로 돌아오면 왕복 1번이에요. 10초 동안 세어 봐요.' });
      const $ = s => root.querySelector(s);
      const ui = HH.ui(root), say = ui.say;
      const st = {};
      function fresh() { Object.assign(st, { phase: 'intro', pred: null, len: 'short', results: {}, running: false, play: [{ len: 'mid', rider: 'rabbit' }, { len: 'mid', rider: 'bear' }] }); }
      fresh();

      (function () {
        const tk = $('#swTicks'), r = FACE.r;
        for (let s = 0; s < 10; s++) { const a = s / 10 * Math.PI * 2; el('path', { d: `M${(Math.sin(a) * (r - 8)).toFixed(1)} ${(-Math.cos(a) * (r - 8)).toFixed(1)} L${(Math.sin(a) * (r - 2)).toFixed(1)} ${(-Math.cos(a) * (r - 2)).toFixed(1)}`, stroke: '#3b3226', 'stroke-width': s % 5 ? 1 : 2 }, tk); }
      })();

      function swingsNow() { return st.phase === 'play' ? st.play.map((p, i) => ({ px: i ? CX + 160 : CX - 160, L: LENS[p.len].L, rider: p.rider, color: LENS[p.len].color })) : [{ px: CX, L: LENS[st.len].L, rider: 'rabbit', color: LENS[st.len].color }]; }
      /* the swings are built once per set-up and then only moved, so the pictures never blink */
      let builtKey = '', lastCounts = '';
      function draw(t, counts) {
        const sw = swingsNow(), key = sw.map(s => s.px + ':' + s.L + ':' + s.rider).join('|');
        const ths = sw.map(s => { const ph = t == null ? 0 : 2 * Math.PI * t / period(s.L); return -TH0 * Math.cos(ph); });
        if (key !== builtKey) {
          builtKey = key;
          $('#swSwings').innerHTML = sw.map((s, i) => swingSVG(s.px, s.L, ths[i], s.rider, s.color)).join('');
          $('#swShadows').innerHTML = sw.map(() => '<ellipse fill="#7d6744" opacity=".22"/>').join('');
        } else {
          const gs = $('#swSwings').querySelectorAll('.swing');
          sw.forEach((s, i) => poseSwing(gs[i], s.px, s.L, ths[i]));
        }
        const els = $('#swShadows').querySelectorAll('ellipse');
        sw.forEach((s, i) => { const k = proj(s.L, ths[i]).k; els[i].setAttribute('cx', s.px); els[i].setAttribute('cy', (HZ + (GY - HZ) * k).toFixed(1)); els[i].setAttribute('rx', (58 * k).toFixed(1)); els[i].setAttribute('ry', (9 * k).toFixed(1)); });
        const ck = counts ? counts.join(',') : '';
        if (ck !== lastCounts) {
          lastCounts = ck;
          $('#swCounts').innerHTML = counts ? sw.map((s, i) => `<g transform="translate(${s.px} ${(PY - 33).toFixed(1)})"><rect x="-58" y="-18" width="116" height="28" rx="8" fill="#fffdf6" stroke="${s.color}" stroke-width="1.4"/><text y="2" text-anchor="middle" font-size="16" font-family="Jua, sans-serif" fill="#3b3226">왕복 ${counts[i]}번</text></g>`).join('') : '';
        }
      }
      function clock(t) { $('#swHand2').setAttribute('transform', `rotate(${(t / 10 * 360).toFixed(1)})`); $('#swClock').textContent = `${Math.min(DUR, Math.floor(t))}초`; }
      function run() {
        if (st.running) return; st.running = true; renderControls();
        const sw = swingsNow(), t0 = performance.now();
        (function f(n) {
          if (!alive()) return;
          const t = (n - t0) / 1000, counts = sw.map(s => Math.floor(Math.min(t, DUR) / period(s.L)));
          draw(Math.min(t, DUR), counts); clock(Math.min(t, DUR));
          if (t < DUR) requestAnimationFrame(f); else finished(counts);
        })(t0);
      }
      function finished(counts) {
        st.running = false;
        if (st.phase === 'test') {
          st.results[st.len] = counts[0];
          const done = LK.every(k => st.results[k] != null);
          say('owl', `<b>${LENS[st.len].name}</b> 그네는 10초 동안 <b>${counts[0]}번</b> 왔다 갔다 했어.` + (done ? ' 세 가지를 다 해 봤네. <b>발견하기</b>를 눌러 봐!' : ' 다른 줄 길이도 해 볼까?'), st.len === 'short');
        } else {
          const [a, b] = st.play;
          if (counts[0] === counts[1] && a.len === b.len) {
            HH.stars($('#swFx'), CX, 200);
            say('owl', `두 그네가 <b>나란히</b> ${counts[0]}번씩 흔들렸어!` + (a.rider !== b.rider ? ' 토끼와 코끼리는 무게가 다른데도 말이야!' : ''), true);
            if (a.rider !== b.rider && !HH.hasCard('swing-weight')) setTimeout(() => { if (alive()) weightCard(); }, 900);
          } else say('squirrel', `왼쪽은 ${counts[0]}번, 오른쪽은 ${counts[1]}번이야. 두 그네가 나란히 흔들리려면 무엇을 똑같이 해야 할까?`);
        }
        renderControls();
      }
      function chart() {
        const base = 120, max = 10, hMax = 92;
        let s = `<svg class="chart" viewBox="0 0 300 180" role="img" aria-label="줄 길이별 10초 동안 왕복한 횟수"><text x="4" y="13" class="ax">10초 동안 왕복 횟수</text>`;
        for (let k = 0; k <= 10; k += 5) { const y = base - k / max * hMax; s += `<line x1="34" x2="292" y1="${y}" y2="${y}" stroke="#d8ccb2" stroke-width="${k ? .7 : 1.2}"/><text x="28" y="${y + 4}" text-anchor="end" class="ax">${k}</text>`; }
        LK.forEach((k, i) => {
          const cx = 82 + i * 84, r = st.results[k], c = LENS[k];
          s += r == null ? `<rect x="${cx - 24}" y="${base - 40}" width="48" height="40" rx="4" fill="none" stroke="#b8ab90" stroke-dasharray="4 4"/><text x="${cx}" y="${base - 14}" text-anchor="middle" class="q">?</text>`
            : `<rect x="${cx - 24}" y="${(base - r / max * hMax).toFixed(1)}" width="48" height="${(r / max * hMax).toFixed(1)}" rx="4" fill="${c.color}" fill-opacity=".85"/><text x="${cx}" y="${(base - r / max * hMax - 6).toFixed(1)}" text-anchor="middle" class="val">${r}</text>`;
          s += `<path d="M${cx} ${base + 6} V${base + 6 + c.L / 14}" stroke="#6d6a64" stroke-width="1.4"/><rect x="${cx - 8}" y="${base + 6 + c.L / 14}" width="16" height="3" fill="#a8743f"/><text x="${cx}" y="${base + 48}" text-anchor="middle" class="nm">${c.name}</text>`;
          if (st.pred === k) s += `<text x="${cx}" y="${base + 62}" text-anchor="middle" class="pred">★ 내 예상</text>`;
        });
        return s + '</svg>';
      }
      function renderControls() {
        const c = $('#controls'), side = $('#side');
        if (st.phase === 'test' || st.phase === 'discover') {
          c.innerHTML = `<p class="lab">그네 줄 길이를 골라 봐</p><div class="angles">${LK.map(k => `<button type="button" class="ang ${st.len === k ? 'on' : ''}" data-len="${k}" style="--c:${LENS[k].color}" ${st.running ? 'disabled' : ''} aria-pressed="${st.len === k}">${mini(LENS[k].L, LENS[k].color)}<span>${LENS[k].name}</span>${st.results[k] != null ? '<i class="done" aria-label="해 봤어요">✓</i>' : ''}</button>`).join('')}</div>
            <div class="row"><span class="lock"><svg viewBox="0 0 16 18" aria-hidden="true"><rect x="2" y="8" width="12" height="9" rx="2" fill="#c9b48a" stroke="#7a6a4a" stroke-width=".8"/><path d="M4.5 8 V5.5 a3.5 3.5 0 0 1 7 0 V8" fill="none" stroke="#7a6a4a" stroke-width="1.4"/></svg>미는 힘은 똑같이</span><button type="button" class="throw" id="runBtn" ${st.running ? 'disabled' : ''}>밀어 주기!</button></div>`;
          side.innerHTML = `<p class="lab">몇 번 왔다 갔다 했을까?</p>${chart()}${LK.every(k => st.results[k] != null) ? '<button type="button" class="btn primary wide glow" data-act="discover">발견하기</button>' : ''}`;
        } else if (st.phase === 'play') {
          const col = (i, label) => `<div><p class="lab">${label}</p><div class="angles" style="grid-template-columns:1fr 1fr">${Object.keys(RIDERS).map(r => `<button type="button" class="ang ${st.play[i].rider === r ? 'on' : ''}" data-side="${i}" data-rider="${r}" style="--c:#7c62ad" ${st.running ? 'disabled' : ''}><svg viewBox="0 0 100 100" style="max-width:40px" aria-hidden="true"><image href="img/${r === 'rabbit' ? 'rabbit' : 'elephant'}-swing.webp" width="100" height="100"/></svg><span style="font-size:13px">${RIDERS[r].name}</span></button>`).join('')}</div>
            <div class="angles" style="margin-top:6px">${LK.map(k => `<button type="button" class="ang ${st.play[i].len === k ? 'on' : ''}" data-side="${i}" data-plen="${k}" style="--c:${LENS[k].color};padding:6px 2px" ${st.running ? 'disabled' : ''}><span style="font-size:13px">${LENS[k].name}</span></button>`).join('')}</div></div>`;
          c.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${col(0, '왼쪽 그네')}${col(1, '오른쪽 그네')}</div><div class="row"><span></span><button type="button" class="throw" id="runBtn" ${st.running ? 'disabled' : ''}>같이 밀어 주기!</button></div>`;
          side.innerHTML = `<p class="lab">짝꿍 그네 미션</p><p style="margin:0;font-size:15px">두 그네가 10초 동안 <b style="font-family:var(--display);font-weight:400">나란히</b> 흔들리게 만들어 봐. 토끼와 코끼리를 따로 태워 보면 신기한 걸 발견할 수 있어!</p>`;
        } else {
          c.innerHTML = `<p class="lab">준비 중</p><p style="margin:0;color:var(--ink-soft)">먼저 어느 그네가 더 자주 왔다 갔다 할지 예상해 봐요.</p>`;
          side.innerHTML = `<p class="lab">몇 번 왔다 갔다 했을까?</p>${chart()}`;
        }
      }
      function setPhase(p) { st.phase = p; HH.setSteps(root, p); draw(null); clock(0); renderControls(); }
      function intro() {
        ui.show(`<div class="ov-card center"><img src="img/swing-thumb.webp" alt="토끼가 놀이터 그네를 타며 신나게 흔들리는 모습" style="width:100%;max-width:440px;border-radius:14px;display:block">
          <p class="eyebrow">운동장 · 힘과 움직임</p><h2>그네 흔들기</h2><p class="lead">그네 줄이 길면 빨리 흔들릴까, 천천히 흔들릴까?<br>10초 동안 몇 번 왔다 갔다 하는지 세어 보자.</p>
          <button type="button" class="btn primary" data-act="start">시작하기</button></div>`);
      }
      function predict() {
        setPhase('predict');
        const eq = `<svg viewBox="0 0 160 110" aria-hidden="true"><rect width="160" height="110" fill="#dcebef"/><text x="80" y="64" text-anchor="middle" font-size="26" font-family="Jua, sans-serif" fill="#3b3226">짧은 = 긴</text></svg>`;
        ui.show(`<div class="ov-card">${HH.talk('owl', '<b>짧은 줄</b> 그네와 <b>긴 줄</b> 그네를 똑같이 밀어 주면, 10초 동안 <b>더 자주</b> 왔다 갔다 하는 건 어느 쪽일까?')}
          ${HH.talk('squirrel', '긴 그네가 크게 움직이니까 더 빨리 왔다 갔다 할 거야!')}
          <div class="picks"><button type="button" class="pick" data-pick="short">${mini(120, '#2f8f86', PICK_VB)}<span>짧은 줄</span></button><button type="button" class="pick" data-pick="long">${mini(330, '#7c62ad', PICK_VB)}<span>긴 줄</span></button><button type="button" class="pick" data-pick="same">${eq}<span>똑같아요</span></button></div></div>`);
      }
      function discover() {
        setPhase('discover'); HH.addCard('swing-length');
        const msg = { short: '예상이 딱 맞았어! <b>짧은 줄</b> 그네가 가장 자주 왔다 갔다 했지.', long: '도토리랑 같은 생각이었구나! 그런데 <b>짧은 줄</b> 그네가 더 자주 왔다 갔다 했어.', same: '횟수가 달랐어. <b>짧은 줄</b> 그네가 가장 자주 왔다 갔다 했지.' }[st.pred] || '';
        ui.show(`<div class="ov-card"><h2>무엇을 발견했니?</h2><div class="ov-chart">${chart()}</div>
          ${HH.talk('owl', msg + ' 줄이 길면 한 번 다녀오는 길이 길어서 <b>천천히</b> 왔다 갔다 한단다.')}
          ${HH.talk('squirrel', '그럼 괘종시계 추가 길쭉한 것도 천천히 똑딱이려고 그런 거구나!')}
          ${HH.dcard(1, art1(), '그네 줄이 짧을수록 더 빨리 왔다 갔다 해요.', `10초 동안 짧은 줄은 ${st.results.short}번, 긴 줄은 ${st.results.long}번 왕복했어요.`)}
          <button type="button" class="btn primary" data-act="play">짝꿍 그네 놀이 하기</button></div>`);
      }
      function weightCard() {
        HH.addCard('swing-weight');
        ui.show(`<div class="ov-card">${HH.talk('owl', '코끼리가 토끼보다 훨씬 무거운데도, 줄 길이가 같으니 <b>똑같이</b> 흔들렸어. 그네가 흔들리는 빠르기는 타는 사람의 무게가 아니라 <b>줄 길이</b>로 정해진단다.')}
          ${HH.dcard(2, art2(), '타는 친구가 무거워도 줄 길이가 같으면 똑같이 흔들려요.', '그래서 엄마와 내가 같은 그네를 타도 흔들리는 빠르기는 같아요.')}
          <button type="button" class="btn primary" data-act="close">계속 놀기</button></div>`);
      }
      function reset() { if (st.running) return; fresh(); ui.hide(); setPhase('intro'); say('owl', '안녕! 오늘은 <b>그네</b>를 흔들어 볼 거야.'); intro(); }

      root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.id === 'resetBtn') { reset(); return; }
        if (b.id === 'runBtn') { run(); return; }
        if (st.running) return;
        if (b.dataset.len) { st.len = b.dataset.len; draw(null); clock(0); renderControls(); return; }
        if (b.dataset.rider) { st.play[+b.dataset.side].rider = b.dataset.rider; draw(null); clock(0); renderControls(); return; }
        if (b.dataset.plen) { st.play[+b.dataset.side].len = b.dataset.plen; draw(null); clock(0); renderControls(); return; }
        if (b.dataset.pick) { st.pred = b.dataset.pick; ui.hide(); setPhase('test'); say('owl', '줄 길이를 고르고 <b>밀어 주기!</b>를 눌러 봐. 10초 동안 몇 번 왔다 갔다 하는지 저절로 세어 줄게.', true); return; }
        const act = b.dataset.act;
        if (act === 'start') predict();
        else if (act === 'discover') discover();
        else if (act === 'play') { ui.hide(); setPhase('play'); say('owl', '두 그네에 친구를 태우고 줄 길이를 골라 봐. <b>나란히</b> 흔들리게 할 수 있을까?', true); }
        else if (act === 'close') ui.hide();
      });

      setPhase('intro'); say('owl', '안녕! 오늘은 <b>그네</b>를 흔들어 볼 거야.'); intro();
    }
  });
})();
