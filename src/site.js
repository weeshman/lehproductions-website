const base = document.currentScript.src;

// Phone menu
const burger = document.querySelector('.burger');
const menu = document.querySelector('.menu');
function toggleMenu(open) {
  menu.hidden = !open;
  document.documentElement.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
burger.addEventListener('click', () => toggleMenu(menu.hidden));
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggleMenu(false); burger.focus(); } });
matchMedia('(min-width: 800px)').addEventListener('change', () => toggleMenu(false));

// Video player
const icons = {
  play: '<svg viewBox="0 0 32 38"><path d="M0 0l32 19L0 38z"/></svg>',
  pause: '<svg viewBox="0 0 32 38"><path d="M3 2h9v34H3zM20 2h9v34h-9z"/></svg>',
  sound: '<svg viewBox="0 0 22 22"><path d="M1 7.5h4L11 3v16l-6-4.5H1zM14 8.5a3 3 0 010 5M15.500 5a6.300 6.300 0 010 12"/></svg>',
  muted: '<svg viewBox="0 0 22 22"><path d="M1 7.5h4L11 3v16l-6-4.5H1zM15 8.500l5 5M20 8.500l-5 5"/></svg>',
  gear: '<svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="5.700"/><path d="M11 2v3.300M11 16.700V20M2 11h3.300M16.700 11H20M4.600 4.600L7 7M15 15l2.400 2.400M4.600 17.400L7 15M15 7l2.400-2.400"/></svg>',
  full: '<svg viewBox="0 0 22 22"><path d="M3 8V3h5M14 3h5v5M19 14v5h-5M8 19H3v-5"/></svg>',
};
const clock = s => [s / 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':');

// Browsers without built-in streaming support get hls.js, on first play only.
let hlsScript;
const loadHls = () => hlsScript ||= new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = new URL('hls.min.js', base);
  s.onload = () => ok(window.Hls);
  s.onerror = fail;
  document.head.append(s);
});

for (const el of document.querySelectorAll('.player')) {
  const video = el.querySelector('video');
  const total = Number(el.dataset.seconds);
  const speedList = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
    .map(r => `<button type="button" role="menuitemradio" aria-checked="${r === 1}" value="${r}">${r === 1 ? 'Normal' : r + 'x'}</button>`).join('');
  el.insertAdjacentHTML('beforeend', `
    <button class="big" type="button" aria-label="Play">${icons.play}</button>
    <div class="bar">
      <div class="row">
        <span class="time"><span>00:00</span> / ${clock(total)}</span>
        <button class="mute" type="button" aria-label="Mute">${icons.sound}</button>
        <div class="speed"><button type="button" aria-label="Speed" aria-expanded="false">${icons.gear}</button><div class="speeds" role="menu" hidden>${speedList}</div></div>
        <button class="full" type="button" aria-label="Fullscreen">${icons.full}</button>
      </div>
      <input type="range" min="0" max="${total}" step="0.1" value="0" aria-label="Seek">
    </div>`);
  const [big, bar, now, mute, gear, speeds, full, seek] =
    ['.big', '.bar', '.time span', '.mute', '.speed > button', '.speeds', '.full', 'input'].map(s => el.querySelector(s));

  const fail = () => {
    if (!el.querySelector('.error')) el.insertAdjacentHTML('beforeend', '<div class="error">This video could not load. Please refresh the page.</div>');
  };
  let ready;
  const load = () => ready ||= (async () => {
    const src = el.dataset.src;
    if (video.canPlayType('application/vnd.apple.mpegurl')) { video.src = src; return; }
    const Hls = await loadHls();
    if (!Hls.isSupported()) throw new Error('unsupported');
    const hls = new Hls({ capLevelToPlayerSize: true });
    hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) fail(); });
    hls.loadSource(src);
    hls.attachMedia(video);
    await new Promise(ok => hls.once(Hls.Events.MANIFEST_PARSED, ok));
  })();
  const toggle = async () => {
    if (!video.paused) { video.pause(); return; }
    el.classList.add('started');
    try { await load(); await video.play(); } catch (e) { if (e.name !== 'AbortError') fail(); }
  };

  let idle;
  const wake = () => { el.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => el.classList.add('idle'), 2500); };
  el.addEventListener('pointermove', wake);
  el.addEventListener('focusin', wake);
  el.addEventListener('click', e => { if (!bar.contains(e.target)) { toggle(); wake(); } });
  el.addEventListener('keydown', e => {
    if (e.target === seek && e.key.startsWith('Arrow')) return;
    if (e.key === 'f') full.click();
    else if (e.key === 'm') mute.click();
    else if (e.key === 'ArrowRight') video.currentTime += 5;
    else if (e.key === 'ArrowLeft') video.currentTime -= 5;
  });
  const state = () => {
    el.classList.toggle('playing', !video.paused);
    big.innerHTML = video.paused ? icons.play : icons.pause;
    big.setAttribute('aria-label', video.paused ? 'Play' : 'Pause');
  };
  video.addEventListener('play', state);
  video.addEventListener('pause', state);
  video.addEventListener('timeupdate', () => {
    now.textContent = clock(video.currentTime);
    seek.value = video.currentTime;
    seek.style.setProperty('--p', video.currentTime / (video.duration || total) * 100 + '%');
  });
  seek.addEventListener('input', async () => {
    const t = Number(seek.value);
    el.classList.add('started');
    try { await load(); video.currentTime = t; } catch { fail(); }
  });
  mute.addEventListener('click', () => { video.muted = !video.muted; });
  video.addEventListener('volumechange', () => {
    mute.innerHTML = video.muted ? icons.muted : icons.sound;
    mute.setAttribute('aria-label', video.muted ? 'Unmute' : 'Mute');
  });
  const openSpeeds = open => { speeds.hidden = !open; gear.setAttribute('aria-expanded', open); };
  gear.addEventListener('click', () => openSpeeds(speeds.hidden));
  speeds.addEventListener('click', e => {
    if (!e.target.value) return;
    video.playbackRate = video.defaultPlaybackRate = Number(e.target.value);
    for (const b of speeds.children) b.setAttribute('aria-checked', b === e.target);
    openSpeeds(false);
  });
  full.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen();
    else load().then(() => { el.classList.add('started'); video.webkitEnterFullscreen?.(); }, fail);
  });
}
