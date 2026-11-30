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
      <svg viewBox="0 0 1938 811" aria-hidden="true">${lights}</svg></div>`;
  }

  HH.view('map', {
    mount(root) {
      const done = HH.doneCount();
      root.innerHTML = `
        <div class="map-top">
          <div><p class="eyebrow">초등 저학년 과학 체험</p><h1>호호박사의 과학 놀이터</h1></div>
          <div class="prog" style="min-width:min(320px,100%)"><p>과학관 불 밝히기 <b>${done}</b> / ${TOTAL_EXPS}</p><div class="prog-bar"><i style="width:${(done / TOTAL_EXPS * 100).toFixed(1)}%"></i></div></div>
        </div>
        <div class="stage-wrap" style="background:#1d2560">${heroSVG(done)}</div>
        <div class="box guide-box"><div class="guide"><div class="portrait" id="portrait"></div><div class="bubble" id="bubble" aria-live="polite"></div></div></div>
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
      
      
      const ui = HH.ui(root);
      if (done === 0) ui.say('owl', '어서 와! 여기는 <b>호호박사 과학관</b>이야. 실험을 마칠 때마다 과학관 고리에 <b>불이 하나씩</b> 켜진단다. 아래에서 하고 싶은 실험을 골라 봐!');
      else if (done < TOTAL_EXPS) ui.say('owl', `과학관에 불이 <b>${done}개</b> 켜졌어! 아직 켜지지 않은 실험도 해 볼까?`, true);
      else ui.say('owl', '과학관의 불이 모두 켜졌어! 너는 정말 훌륭한 과학자야!', true);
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
