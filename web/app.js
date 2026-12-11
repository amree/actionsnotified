(() => {
  const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const tick = () => {
    const now = Date.now();
    document.querySelectorAll('.time[data-start]').forEach(el => {
      el.textContent = fmt(+el.dataset.start + Math.floor((now - +el.dataset.t0) / 1000));
    });
  };

  // Runs, and the story the popover loops through.
  const R = {
    flaky:   { t: 'fix/flaky-login-spec', s: 'amree/gheen · CI' },
    release: { t: 'Release 0.1.0', s: 'amree/gheen · main · Release' },
    bump:    { t: 'Bump rails to 8.1', s: 'petakopi/web · deps · Test' },
    settings:{ t: 'feat/settings-window', s: 'amree/gheen · CI' },
    deploy:  { t: 'Deploy production', s: 'petakopi/web · main · Deploy' },
  };
  // [run, state, time] — state: run | wait | ok | fail; for run, time = elapsed seconds.
  const frames = [
    { icon: 'active', running: [['flaky','run',187], ['release','run',52]],
      finished: [['bump','fail','4m',1], ['settings','ok','12m'], ['deploy','ok','1h']] },
    { icon: 'active', running: [['flaky','run',190]],
      finished: [['release','ok','now',0,1], ['bump','fail','4m'], ['settings','ok','12m'], ['deploy','ok','1h']] },
    { icon: 'failed', running: [],
      finished: [['flaky','fail','now',1,1], ['release','ok','1m'], ['bump','fail','5m'], ['settings','ok','13m'], ['deploy','ok','1h']] },
    { icon: 'active', running: [['flaky','wait',0]],
      finished: [['release','ok','1m'], ['bump','fail','5m'], ['settings','ok','13m'], ['deploy','ok','1h']] },
    { icon: 'active', running: [['flaky','run',4]],
      finished: [['release','ok','2m'], ['bump','fail','6m'], ['settings','ok','14m'], ['deploy','ok','1h']] },
    { icon: 'idle', running: [],
      finished: [['flaky','ok','now',0,1], ['release','ok','3m'], ['bump','fail','7m'], ['settings','ok','15m'], ['deploy','ok','1h']] },
  ];
  const icon = { ok: '<svg width="16" height="16" style="color:var(--ok);flex:none"><use href="#ok"/></svg>',
                 fail: '<svg width="16" height="16" style="color:var(--fail);flex:none"><use href="#x"/></svg>',
                 run: '<span class="spin"></span>',
                 wait: '<svg width="16" height="16" style="color:var(--ink2);flex:none"><use href="#active"/></svg>' };
  const row = ([key, st, time, hover, fresh]) => {
    const r = R[key];
    const sub = st === 'fail' ? `<span class="f">Failed</span> · ${r.s}` : st === 'wait' ? `Queued · ${r.s}` : r.s;
    const right = st === 'run' ? `<span class="time" data-start="${time}" data-t0="${Date.now()}">${fmt(time)}</span>`
                : st === 'wait' ? '' : `<span class="time">${time}</span>`;
    return `<div class="row${hover ? ' hover' : ''}${fresh ? ' fresh' : ''}">${icon[st]}
      <div class="txt"><div class="t">${r.t}</div><div class="s">${sub}</div></div>
      ${hover ? '<span class="rerun">Rerun</span>' : ''}${right}</div>`;
  };
  const runs = document.getElementById('runs'), mb = document.getElementById('mb');
  const show = f => {
    runs.innerHTML = (f.running.length ? '<div class="sec">Running</div>' + f.running.map(row).join('') : '')
                   + '<div class="sec">Finished</div>' + f.finished.map(row).join('');
    mb.innerHTML = `<use href="#${f.icon}"/>`;
    mb.classList.toggle('red', f.icon === 'failed');
  };

  // Notifications fire on the frames where a run finishes: the popover closes
  // (as it would while you work), the banner slides in, then the menu reopens.
  const notes = {
    1: ['✅', 'Release 0.1.0', 'amree/gheen · main · Release'],
    2: ['❌', 'Fix flaky login spec', 'amree/gheen · fix/flaky-login-spec · CI'],
    5: ['✅', 'Fix flaky login spec', 'amree/gheen · fix/flaky-login-spec · CI'],
  };
  const pop = document.querySelector('.pop'), toast = document.getElementById('toast');
  const mbBox = mb.parentElement;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const swapIcon = async name => {
    if (mb.dataset.icon === name) return;
    mb.classList.add('fading'); await wait(300);
    mb.innerHTML = `<use href="#${name}"/>`; mb.dataset.icon = name;
    mb.classList.toggle('red', name === 'failed'); mb.classList.remove('fading');
  };

  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    show(frames[0]); mb.dataset.icon = frames[0].icon;
    setInterval(tick, 1000);
    (async () => {
      for (let i = 1; ; i = (i + 1) % frames.length) {
        await wait(3200);
        const f = frames[i], n = notes[i];
        if (n) {
          pop.classList.add('closed'); mbBox.classList.remove('open');
          await wait(500);
          await swapIcon(f.icon);
          toast.querySelector('b').textContent = `${n[0]} ${n[1]}`;
          toast.querySelector('small').textContent = n[2];
          toast.classList.add('in');
          await wait(2800);
          toast.classList.remove('in');
          await wait(450);
          show(f);
          pop.classList.remove('closed'); mbBox.classList.add('open');
        } else {
          runs.classList.add('fading');
          await wait(350);
          show(f); swapIcon(f.icon);
          runs.classList.remove('fading');
        }
      }
    })();
  }

  document.querySelectorAll('.copy').forEach(b => b.addEventListener('click', () => {
    const done = () => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1500); };
    const pick = () => { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
    try { navigator.clipboard.writeText(b.dataset.copy).then(done, pick); } catch (e) { pick(); }
  }));
})();
