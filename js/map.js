/* 홈 (호호박사 과학관 + 실험 메뉴) and 발견 카드 도감 */
(function () {
  const { el, rng, ZONES, CATALOG, TOTAL_EXPS } = HH;
  const ZCOL = { field: '#d9692e', build: '#a8700c', sky: '#2b8fc4', water: '#23867d', magnet: '#c0392b', theater: '#7457a8' };

  /* 호호박사 과학관: the illustrated museum, with one light per experiment along the front of its white ring */
  const RING = { cx: 956, cy: 372, rx: 694, ry: 96 };   // the ring's front arc in image pixels (1938×811)
  function heroSVG(done) {
    let lights = '';
    for (let i = 0; i < TOTAL_EXPS; i++) {
      const th = Math.PI * (.08 + .84 * i / (TOTAL_EXPS - 1)), x = RING.cx - Math.cos(th) * RING.rx, y = RING.cy + Math.sin(th) * RING.ry;
      lights += i < done
        ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="#ffd56b" opacity=".35"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="#fff3c4" stroke="#e8a92a" stroke-width="2"/>`
        : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="#c9d2e6" fill-opacity=".55" stroke="#8a9ab3" stroke-width="1.5"/>`;
    }
    return `<div class="hero"><img src="img/hero.webp" width="1938" height="811" alt="별이 빛나는 밤, 유리 돔과 하얀 고리, 전망 탑이 있는 미래 도시의 호호박사 과학관. 실험을 마칠 때마다 고리에 불이 하나씩 켜진다.">
      <svg viewBox="0 0 1938 811" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${lights}</svg></div>`;
  }

  /* all 17 lights on: the fanfare burst (3D, fanfare.json via three.js) and then the gold medal.
     If three.js can't load (offline), simple paper confetti plays instead; the medal shows either way. */
  let celebrating = false;
  function celebrate(fireworksOnly) {
    if (celebrating) return; celebrating = true;
    const ov = document.createElement('div'); ov.className = 'celebrate' + (fireworksOnly ? ' fx-only' : ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `<canvas class="cel-3d" aria-hidden="true"></canvas><div class="cel-confetti" aria-hidden="true"></div>
      <button type="button" class="cel-x" data-celclose aria-label="축하 화면 닫기">✕ 닫기</button>
      <div class="cel-card"><img class="cel-medal" src="img/medal.webp" alt="호호박사 과학관 금메달">
        <p class="eyebrow">17가지 과학 미션 모두 완료</p><h2>호호박사 과학관 금메달!</h2>
        <p class="lead">과학관의 불이 모두 켜졌어요.<br>너는 정말 훌륭한 과학자야!</p>
        <div class="row" style="justify-content:center;margin-top:4px"><button type="button" class="btn primary" data-celclose>고마워요!</button><button type="button" class="btn" data-celclose>닫기</button></div></div>`;
    document.body.appendChild(ov);
    let alive = true, raf = 0, renderer = null;
    const close = () => { if (!alive) return; alive = false; cancelAnimationFrame(raf); if (renderer) renderer.dispose(); document.removeEventListener('keydown', onKey); ov.remove(); celebrating = false; };
    ov.addEventListener('click', e => { if (e.target.closest('[data-celclose]') || e.target === ov) close(); });   // buttons, or a tap on the dark background
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', close, { once: true });
    ov.querySelector('[data-celclose]').focus({ preventScroll: true });
    const confetti = () => {
      const box = ov.querySelector('.cel-confetti'), cols = ['#f2c230', '#d4574a', '#4f9fd8', '#5aa64a', '#ec8a1c', '#8657cc'];
      for (let i = 0; i < 90; i++) { const p = document.createElement('i'); p.style.left = (Math.random() * 100) + '%'; p.style.background = cols[i % cols.length]; p.style.animationDelay = (Math.random() * 1.2) + 's'; p.style.animationDuration = (2.4 + Math.random() * 1.6) + 's'; p.style.transform = `rotate(${Math.random() * 360}deg)`; box.appendChild(p); }
    };
    (async () => {
      try {
        const THREE = await import('three');
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        if (!alive) return;
        const cv = ov.querySelector('.cel-3d');
        renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        const size = () => { renderer.setSize(window.innerWidth, window.innerHeight, false); cam.aspect = window.innerWidth / window.innerHeight; cam.updateProjectionMatrix(); };
        const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .01, 1000);
        scene.add(new THREE.AmbientLight(0xffffff, 1.6)); const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(2, 4, 5); scene.add(sun);
        size(); window.addEventListener('resize', size, { once: false });
        const gltf = await new GLTFLoader().loadAsync('img/fanfare.json');   // glTF with its data embedded (made from fanfare.glb)
        if (!alive) return;
        // measure one burst at its widest moment
        const clip = gltf.animations[0];
        let dur = 4;
        const probe = new THREE.AnimationMixer(gltf.scene);
        if (clip) { const a = probe.clipAction(clip); a.setLoop(THREE.LoopOnce, 1); a.play(); dur = clip.duration; probe.setTime(dur * .45); }
        const bb = new THREE.Box3().setFromObject(gltf.scene), c = bb.getCenter(new THREE.Vector3()), S = Math.max(bb.getSize(new THREE.Vector3()).x, bb.getSize(new THREE.Vector3()).y) || 1;
        probe.stopAllAction();
        // three big bursts across the top of the screen, one after another; their sparks and confetti rain down the screen
        // (the burst file already holds several fireworks; one copy is drawn screen-filling, then a mirrored copy goes off again)
        const BURSTS = [{ x: 0, y: .1, s: 1, at: 0 }, { x: 0, y: .14, s: -1, at: 1.3 }];
        const runs = BURSTS.map((b, i) => {
          const obj = i ? gltf.scene.clone(true) : gltf.scene;
          obj.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.side = THREE.DoubleSide; }); });   // stays visible when mirrored
          const g = new THREE.Group(); g.add(obj); g.scale.set(b.s, 1, 1); g.position.set(-c.x * b.s + b.x * S, -c.y + b.y * S, -c.z); scene.add(g);
          const mx = new THREE.AnimationMixer(obj);
          if (clip) { const a = mx.clipAction(clip); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play(); mx.setTime(0); }
          g.visible = false; return { g, mx, at: b.at };
        });
        // camera: the screen is about one burst tall, so each burst is drawn large and spills past the edges
        const viewH = S * .62 / Math.min(1, window.innerWidth / window.innerHeight / 1.2);
        cam.position.set(0, 0, viewH / 2 / Math.tan(cam.fov * Math.PI / 360)); cam.lookAt(0, 0, 0);
        const end = dur + BURSTS[BURSTS.length - 1].at;
        const t0 = performance.now();
        setTimeout(() => { if (alive) confetti(); }, 700);   // paper confetti also rains from the top
        (function frame(n) {
          if (!alive) return;
          const t = (n - t0) / 1000;
          runs.forEach(r => { const lt = t - r.at; r.g.visible = lt >= 0; if (lt >= 0 && clip) r.mx.setTime(Math.min(lt, dur)); });
          renderer.render(scene, cam);
          if (t > end) cv.style.opacity = Math.max(0, 1 - (t - end) / .8);
          if (t < end + .9) raf = requestAnimationFrame(frame);
          else if (fireworksOnly) close();   // crown replay: the fireworks alone, then it goes away by itself
        })(t0);
      } catch (e) { if (alive) { confetti(); if (fireworksOnly) setTimeout(close, 4200); } }
    })();
  }
  HH.celebrate = celebrate;

  /* the crown beside 17/17 once every light is on; tapping it plays the celebration again */
  const CROWN = `<button type="button" class="crown" data-replay title="폭죽 다시 터뜨리기" aria-label="모든 불을 밝혔어요! 왕관을 누르면 폭죽이 다시 터져요"><svg viewBox="0 0 120 96" aria-hidden="true">
    <defs><linearGradient id="crGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".45" stop-color="#f6c531"/><stop offset="1" stop-color="#c98a0c"/></linearGradient>
      <linearGradient id="crBand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe17a"/><stop offset="1" stop-color="#b8780a"/></linearGradient></defs>
    <path d="M14 70 L8 26 L34 46 L60 12 L86 46 L112 26 L106 70 Z" fill="url(#crGold)" stroke="#9c6a06" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M22 58 L18 38 M98 58 L102 38" stroke="#fff7c8" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    <rect x="12" y="68" width="96" height="16" rx="5" fill="url(#crBand)" stroke="#9c6a06" stroke-width="2.4"/>
    <circle cx="8" cy="24" r="6" fill="#ff5a6e" stroke="#9c6a06" stroke-width="1.6"/><circle cx="60" cy="10" r="7" fill="#5fd3ff" stroke="#9c6a06" stroke-width="1.6"/><circle cx="112" cy="24" r="6" fill="#ff5a6e" stroke="#9c6a06" stroke-width="1.6"/>
    <circle cx="34" cy="76" r="4.6" fill="#4fd18b" stroke="#7a5206" stroke-width="1.2"/><path d="M60 70 l6 6 l-6 6 l-6 -6 Z" fill="#ff5a6e" stroke="#7a5206" stroke-width="1.2"/><circle cx="86" cy="76" r="4.6" fill="#4fd18b" stroke="#7a5206" stroke-width="1.2"/>
    <circle cx="57" cy="7" r="2" fill="#fff"/><circle cx="6" cy="22" r="1.6" fill="#fff"/><circle cx="110" cy="22" r="1.6" fill="#fff"/>
    <g class="crown-spark" fill="#fff8d0"><path d="M100 4 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 Z"/><path d="M18 2 l1.4 4 l4 1.4 l-4 1.4 l-1.4 4 l-1.4 -4 l-4 -1.4 l4 -1.4 Z"/></g></svg></button>`;

  HH.view('map', {
    mount(root) {
      const done = HH.doneCount();
      root.innerHTML = `
        <div class="home-top">
          <div class="home-title"><p class="eyebrow">초등 저학년 과학 체험</p><h1>호호박사의 과학 놀이터</h1></div>
          <div class="bubble home-say" id="homeSay" aria-live="polite"></div>
          <div class="prog"><p>과학관 불 밝히기 <b>${done}</b> / ${TOTAL_EXPS}${done >= TOTAL_EXPS ? CROWN : ''}</p><div class="prog-bar"><i style="width:${(done / TOTAL_EXPS * 100).toFixed(1)}%"></i></div></div>
        </div>
        <div class="stage-wrap" style="background:#1d2560">${heroSVG(done)}</div>
        <div class="menu">${ZONES.map(z => `
          <section class="zone-sec" style="--z:${ZCOL[z.id]}">
            <h2 class="zone-h"><span class="zdot" aria-hidden="true"></span>${z.name}<small>${z.sub}</small></h2>
            <div class="xbtns">${z.exps.map(eid => {
              const c = CATALOG[eid], built = !!HH.exps[eid];
              if (!built) return `<div class="xbtn soon"><strong>${c.title}</strong><span>${c.line}</span><em>준비 중</em></div>`;
              const cards = HH.expCards(eid), n = cards.filter(k => HH.hasCard(k.id)).length;
              return `<a class="xbtn" href="#${eid}"><strong>${c.title}</strong><span>${c.line}</span><em>${cards.map(k => `<i class="${HH.hasCard(k.id) ? 'on' : ''}"></i>`).join('')}발견 카드 ${n}/${cards.length}</em></a>`;
            }).join('')}</div>
          </section>`).join('')}</div>`;
      
      
      const msg = done === 0 ? '어서 와! 실험을 마칠 때마다 과학관 고리에 <b>불이 하나씩</b> 켜진단다. 아래에서 하고 싶은 실험을 골라 봐!'
        : done < TOTAL_EXPS ? `과학관에 불이 <b>${done}개</b> 켜졌어! 아직 켜지지 않은 실험도 해 볼까?`
        : '과학관의 불이 모두 켜졌어! 너는 정말 훌륭한 과학자야!';
      root.querySelector('#homeSay').innerHTML = `<span class="who">호호박사</span>${msg}`;
      root.addEventListener('click', e => { if (e.target.closest('[data-replay]')) celebrate(true); });   // crown: fireworks again
      // the first time every light is on, celebrate once (remembered on this device)
      if (done >= TOTAL_EXPS) { let seen = false; try { seen = localStorage.getItem('hh-celebrated') === '1'; localStorage.setItem('hh-celebrated', '1'); } catch (e) { } if (!seen) setTimeout(celebrate, 600); }
    }
  });

  HH.view('cards', {
    mount(root) {
      const render = () => {
        let total = 0, have = 0, items = '';
        ZONES.forEach(z => z.exps.forEach(eid => {
          const c = CATALOG[eid];
          if (!HH.exps[eid]) {
            items += `<div class="ccard locked"><div class="qart">?</div><p class="dno">${z.name} · ${c.title}</p><p class="dtext">준비 중인 실험이에요</p></div>`;
            return;
          }
          HH.expCards(eid).forEach(k => {
            total++;
            if (HH.hasCard(k.id)) { have++; items += `<div class="ccard">${k.art()}<p class="dno">${c.title} · 카드 ${k.no}</p><p class="dtext">${k.text}</p></div>`; }
            else items += `<a class="ccard locked" href="#${eid}" style="text-decoration:none"><div class="qart">?</div><p class="dno">${c.title} · 카드 ${k.no}</p><p class="dtext">실험을 하면 받을 수 있어요</p></a>`;
          });
        }));
        root.innerHTML = `
          <div class="map-top"><div><p class="eyebrow">내가 모은 발견</p><h1>발견 카드 도감</h1></div>
            <div class="prog" style="min-width:min(320px,100%)"><p>모은 카드 <b>${have}</b> / ${total}</p><div class="prog-bar"><i style="width:${total ? (have / total * 100).toFixed(1) : 0}%"></i></div></div></div>
          <div class="cards-grid">${items}</div>
          <details class="teacher"><summary>선생님 도구</summary><div class="teacher-body">
            <p>발견 카드는 이 기기의 브라우저에만 저장돼요. 다음 학생이 쓰기 전에 지울 수 있어요.</p>
            <div class="confirm" id="confirmRow"><button type="button" class="btn small" data-act="ask">카드 모두 지우기</button></div>
          </div></details>`;
      };
      render();
      root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const row = root.querySelector('#confirmRow');
        if (b.dataset.act === 'ask') row.innerHTML = `<span>모든 발견 카드를 지울까요? 되돌릴 수 없어요.</span><button type="button" class="btn small" data-act="wipe" style="border-color:#9c4524;color:#9c4524">지우기</button><button type="button" class="btn small" data-act="keep">그만두기</button>`;
        else if (b.dataset.act === 'keep') row.innerHTML = `<button type="button" class="btn small" data-act="ask">카드 모두 지우기</button>`;
        else if (b.dataset.act === 'wipe') { HH.clearAll(); render(); root.querySelector('details.teacher').open = true; root.querySelector('#confirmRow').insertAdjacentHTML('afterbegin', '<span>모두 지웠어요.</span>'); }
      });
    }
  });
})();
