// Kinesin: a tiny, cute robot friend that lives in the bottom-left corner of
// every signed-in page. He has only one job: when you touch (tap / click) him,
// he says a short, friendly line out loud in a natural human voice.
// No chat, no songs, no jokes. Nothing is sent to any server or stored.
// His voice is the browser's text-to-speech, using the most natural voice on the device.
(function () {
  if (window.Kinesin) return;
  console.log('Kinesin v7 loaded');

  const LS = 'mien-kinesin';
  let prefs = { muted: false, hidden: false, voiceName: null };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (_) {}
  const savePrefs = () => { try { localStorage.setItem(LS, JSON.stringify(prefs)); } catch (_) {} };

  // ---------------------------------------------------------------- styles
  const css = `
  .kin{position:fixed;left:14px;bottom:14px;z-index:140;font-family:inherit}
  body.has-tabbar .kin{bottom:86px}
  .kin-bot{position:relative;touch-action:manipulation;width:86px;height:100px;border:0;padding:0;background:none;cursor:pointer;display:block;-webkit-tap-highlight-color:transparent}
  .kin-bot svg{width:100%;height:100%;overflow:visible;filter:drop-shadow(0 8px 14px rgba(99,102,241,.45))}
  .kin.hidden .kin-bot{width:46px;height:54px;opacity:.85}
  .kin-cap{position:absolute;left:70px;bottom:78px;max-width:230px;padding:9px 12px;border-radius:16px 16px 16px 4px;background:var(--bg-card,#0f172a);color:var(--text-primary,#f8fafc);border:1px solid var(--border,rgba(148,163,184,.3));font-size:13.5px;line-height:1.4;box-shadow:0 10px 30px rgba(0,0,0,.35);opacity:0;transform:translateY(6px) scale(.96);transform-origin:left bottom;pointer-events:none;transition:opacity .25s,transform .25s}
  .kin-cap.on{opacity:1;transform:none}
  .kin-notes{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible}
  .kin-note{position:absolute;left:50%;top:28%;font-size:20px;color:#a78bfa;opacity:0;animation:kinNote 2.4s ease-out forwards}
  @keyframes kinNote{0%{opacity:0;transform:translate(0,0) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-70px) rotate(var(--r)) scale(1.1)}}
  /* ---- robot parts ---- */
  .kin-bot svg *{transform-box:fill-box}
  #k-root{transform-origin:50% 100%}
  .kin:not(.still) #k-root{animation:kBob 3.2s ease-in-out infinite}
  .kin-bulb{animation:kGlow 2.2s ease-in-out infinite}
  .kin .eyes-n{animation:kBlink 4.5s infinite;transform-origin:50% 50%}
  .kin .eyes-h,.kin .eyes-s,.kin .m-open,.kin .m-sad,.kin .tear{display:none}
  .kin.laugh .eyes-n{display:none}
  .kin.laugh .eyes-h{display:block}
  .kin.sad .eyes-n{display:none}.kin.sad .eyes-s,.kin.sad .m-sad,.kin.sad .tear{display:block}
  .kin.sad .m-smile,.kin.laugh .m-smile{display:none}
  .kin.talk .m-sad{display:none}
  .kin.talk .m-smile{display:none}.kin.talk .m-open{display:block;animation:kTalk .22s ease-in-out infinite alternate;transform-origin:50% 40%}
  .kin.laugh .m-open{display:block;animation:kTalk .3s ease-in-out infinite alternate;transform-origin:50% 40%}
  @keyframes kBob{50%{transform:translateY(-4px)}}
  @keyframes kBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
  @keyframes kGlow{50%{opacity:.45}}
  @keyframes kTalk{from{transform:scaleY(.5)}to{transform:scaleY(1.2)}}
  @media (max-width:600px){.kin-cap{max-width:190px}}
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // ---------------------------------------------------------------- DOM
  const robotSvg = `
  <svg viewBox="0 0 120 140" aria-hidden="true">
    <defs>
      <linearGradient id="kg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#818cf8"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>
      <linearGradient id="kg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a5b4fc"/><stop offset="1" stop-color="#6366f1"/></linearGradient>
    </defs>
    <g id="k-root">
      <line x1="60" y1="22" x2="60" y2="8" stroke="#a5b4fc" stroke-width="3" stroke-linecap="round"/>
      <circle class="kin-bulb" cx="60" cy="7" r="5.5" fill="#22d3ee"/>
      <g class="arm-l"><rect x="14" y="78" width="14" height="30" rx="7" fill="url(#kg2)" transform="rotate(8 21 80)"/></g>
      <g class="arm-r"><rect x="92" y="78" width="14" height="30" rx="7" fill="url(#kg2)" transform="rotate(-8 99 80)"/></g>
      <rect x="40" y="108" width="14" height="20" rx="6" fill="#6366f1"/><rect x="66" y="108" width="14" height="20" rx="6" fill="#6366f1"/>
      <rect x="34" y="72" width="52" height="42" rx="18" fill="url(#kg1)"/>
      <path d="M60 99c-7-5-11-8-11-12a5.5 5.5 0 0 1 11-1 5.5 5.5 0 0 1 11 1c0 4-4 7-11 12z" fill="#fb7185" opacity=".95"/>
      <circle cx="21" cy="46" r="6" fill="#6366f1"/><circle cx="99" cy="46" r="6" fill="#6366f1"/>
      <rect x="20" y="20" width="80" height="62" rx="28" fill="url(#kg1)"/>
      <rect x="28" y="30" width="64" height="42" rx="20" fill="#0b1226"/>
      <g class="eyes-n"><ellipse cx="46" cy="49" rx="6" ry="8" fill="#67e8f9"/><ellipse cx="74" cy="49" rx="6" ry="8" fill="#67e8f9"/>
        <circle cx="48" cy="46" r="2" fill="#fff"/><circle cx="76" cy="46" r="2" fill="#fff"/></g>
      <g class="eyes-h" fill="none" stroke="#67e8f9" stroke-width="4" stroke-linecap="round"><path d="M40 52q6-9 12 0"/><path d="M68 52q6-9 12 0"/></g>
      <g class="eyes-s"><ellipse cx="46" cy="51" rx="6" ry="7" fill="#67e8f9"/><ellipse cx="74" cy="51" rx="6" ry="7" fill="#67e8f9"/>
        <path d="M38 41l14 4M82 41l-14 4" stroke="#67e8f9" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="48" r="2" fill="#fff"/><circle cx="76" cy="48" r="2" fill="#fff"/></g>
      <ellipse class="tear" cx="40" cy="62" rx="2.4" ry="3.6" fill="#93c5fd"/>
      <circle cx="36" cy="62" r="4.5" fill="#fb7185" opacity=".45"/><circle cx="84" cy="62" r="4.5" fill="#fb7185" opacity=".45"/>
      <path class="m-smile" d="M52 62q8 8 16 0" fill="none" stroke="#67e8f9" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse class="m-open" cx="60" cy="64" rx="6.5" ry="5" fill="#67e8f9"/>
      <path class="m-sad" d="M53 67q7-7 14 0" fill="none" stroke="#67e8f9" stroke-width="3.5" stroke-linecap="round"/>
    </g>
  </svg>`;

  const root = document.createElement('div');
  root.className = 'kin' + (prefs.hidden ? ' hidden' : '');
  root.innerHTML = `
    <div class="kin-cap" id="kin-cap" role="status" aria-live="polite"></div>
    <button type="button" class="kin-bot" id="kin-bot" aria-label="Touch Kinesin the robot to hear him talk">${robotSvg}<div class="kin-notes" id="kin-notes"></div></button>`;
  document.body.appendChild(root);

  const $ = (id) => document.getElementById(id);
  const cap = $('kin-cap'), bot = $('kin-bot');

  // ---------------------------------------------------------------- helpers
  let token = 0;              // bumping this cancels whatever Kinesin is saying
  let capTimer = null, actx = null, master = null;
  let speaking = false, lastLine = -1, nudged = false, lowMood = false;
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const mode = (...names) => {
    ['talk', 'laugh', 'sad'].forEach((n) => root.classList.remove(n));
    names.forEach((n) => n && root.classList.add(n));
  };
  function caption(text, ms) {
    cap.textContent = text;
    cap.classList.add('on');
    clearTimeout(capTimer);
    capTimer = setTimeout(() => cap.classList.remove('on'), ms || Math.max(3200, text.length * 55));
  }

  // ---------------------------------------------------------------- voice
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let voice = null;
  const LIGHT = /samantha|aria|jenny|zira|karen|tessa|moira|allison|ava|susan|victoria|female/i;
  const HEAVY = /\bmale\b|david|mark|daniel|alex|fred|ralph|bruce|george|james|guy|ryan|eric|aaron|arthur|rishi/i;
  // Natural / neural voices sound most like a real person, so they are preferred.
  const NATURAL = /natural|neural|premium|enhanced|online|google/i;
  function chooseVoice() {
    if (!synth) return;
    const vs = synth.getVoices();
    const en = vs.filter((v) => /^en/i.test(v.lang));
    const pool = en.length ? en : vs;
    if (!pool.length) return;
    const score = (v) => (NATURAL.test(v.name) ? -6 : 0) + (HEAVY.test(v.name) ? 20 : 0) + (LIGHT.test(v.name) ? 0 : 3);
    const l = pool.slice().sort((a, b) => score(a) - score(b));
    voice = (prefs.voiceName && l.find((v) => v.name === prefs.voiceName)) || l[0];
  }
  if (synth) { chooseVoice(); synth.addEventListener && synth.addEventListener('voiceschanged', chooseVoice); }

  const EMOJI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu;

  function audio() {
    if (prefs.muted) return null;
    try {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        actx = new AC();
        master = actx.createGain(); master.gain.value = 0.9;
        master.connect(actx.destination);
      }
      if (actx.state === 'suspended') actx.resume();
      return actx;
    } catch (_) { return null; }
  }
  function tone(freq, start, dur, type, vol) {
    const c = audio(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'triangle'; o.frequency.value = freq;
    const t0 = c.currentTime + (start || 0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  // Speaks one line (split into short phrases so it sounds natural).
  function say(text, t) {
    const wait = Math.max(900, text.length * 62);
    if (!synth || prefs.muted) return sleep(wait);
    const clean = text.replace(EMOJI, ' ').replace(/\s+/g, ' ').trim();
    const parts = (clean.match(/[^.!?,;]+[.!?,;]*/g) || [clean]).map((p) => p.trim()).filter(Boolean);
    if (!parts.length) return Promise.resolve();
    return new Promise((resolve) => {
      let done = false, left = parts.length;
      const fin = () => { if (!done) { done = true; resolve(); } };
      try {
        synth.cancel();
        parts.forEach((p) => {
          const u = new SpeechSynthesisUtterance(p);
          if (voice) { u.voice = voice; u.lang = voice.lang; }
          u.pitch = 1.05;                           // natural human pitch
          u.rate = 0.97 + Math.random() * 0.06;
          u.volume = 1;
          u.onend = u.onerror = () => { if (--left <= 0) fin(); };
          synth.speak(u);
        });
        setTimeout(fin, wait * 2.5 + 3000);
      } catch (_) { fin(); }
    });
  }

  // ---------------------------------------------------------------- what he says
  const LINES = [
    "Hi! I'm Kinesin, your little robot friend.",
    "Hello! Nice to see you today.",
    "Hello there! You are doing great.",
    "Hee hee, that tickles! Hello!",
    "Hi friend! Remember to smile a little.",
    "I am happy you tapped me.",
    "Hello! Don't forget to drink some water.",
    "Hi! Take a slow, deep breath with me. In, and out.",
    "You are awesome, just the way you are.",
    "Hey! I'm right here in the corner if you need a friend."
  ];
  const COMFORT = [
    "Hey, you look a little down. It's okay. I'm right here with you.",
    "Hello friend. Take a slow breath. Everything will be okay."
  ];

  // ---------------------------------------------------------------- behaviour
  function stopAll() {
    token++;
    try { synth && synth.cancel(); } catch (_) {}
    clearTimeout(capTimer); cap.classList.remove('on');
    mode(); speaking = false;
  }

  async function talk() {
    // touching him while he is talking makes him stop
    if (speaking) { stopAll(); return; }
    stopAll(); const t = token; speaking = true;
    audio();
    let line;
    if (lowMood) { line = pick(COMFORT); lowMood = false; }
    else { let i; do { i = Math.floor(Math.random() * LINES.length); } while (i === lastLine && LINES.length > 1); lastLine = i; line = LINES[i]; }
    mode(/down|okay/.test(line) ? 'sad' : 'talk');
    root.classList.add('talk');
    if (prefs.muted) { caption(line + ' (sound is off)', 3500); } else { caption(line, 5000); }
    await say(line, t);
    if (token !== t) return;
    mode('laugh');
    await sleep(900);
    if (token !== t) return;
    mode(); speaking = false;
  }

  // ---------------------------------------------------------------- wiring
  bot.addEventListener('click', () => {
    if (root.classList.contains('hidden')) { root.classList.remove('hidden'); prefs.hidden = false; savePrefs(); }
    talk();
  });
  // long-press (about 0.7 s) tucks him away / brings him back
  let pressTimer = null, longPressed = false;
  const startPress = () => { longPressed = false; clearTimeout(pressTimer); pressTimer = setTimeout(() => { longPressed = true; stopAll(); root.classList.toggle('hidden'); prefs.hidden = root.classList.contains('hidden'); savePrefs(); }, 700); };
  const endPress = () => clearTimeout(pressTimer);
  bot.addEventListener('pointerdown', startPress);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => bot.addEventListener(ev, endPress));
  bot.addEventListener('click', (e) => { if (longPressed) { e.stopImmediatePropagation(); longPressed = false; } }, true);
  bot.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') stopAll(); });
  window.addEventListener('pagehide', () => { try { synth && synth.cancel(); } catch (_) {} });

  // ---------------------------------------------------------------- public API
  // Scan pages already call MoodAgent.setLive({face, feeling}). Kinesin listens in
  // and, if the face reads low, only shows a quiet text note; he speaks the
  // comforting line when the person touches him.
  function react(face, feeling) {
    if (nudged || speaking) return;
    const lowFace = /sad|angry|fear|disgust/i.test(face || '');
    const lowFeel = /sad|stress|anx|angry|tired/i.test(feeling || '');
    if (!lowFace && !lowFeel) return;
    nudged = true; lowMood = true;
    mode('sad'); caption('Hey… you look a little down. Tap me. 💜', 8000);
    setTimeout(() => { if (!speaking) mode(); }, 8000);
  }
  window.Kinesin = {
    react, stop: stopAll, talk,
    mute: (m) => { prefs.muted = m !== false; savePrefs(); if (prefs.muted) stopAll(); }
  };

  const hook = () => {
    const ma = window.MoodAgent;
    if (!ma || ma.__kin || typeof ma.setLive !== 'function') return false;
    const orig = ma.setLive.bind(ma);
    ma.setLive = (o) => { orig(o); if (o) react(o.face, o.feeling); };
    ma.__kin = true; return true;
  };
  if (!hook()) { let n = 0; const iv = setInterval(() => { if (hook() || ++n > 20) clearInterval(iv); }, 500); }

  // first-time hello bubble (text only; sound starts only after a tap)
  if (!prefs.hidden && !sessionStorage.getItem('mien-kin-hi')) {
    try { sessionStorage.setItem('mien-kin-hi', '1'); } catch (_) {}
    setTimeout(() => caption("Hi! I'm Kinesin 🤖 Touch me and I'll say hello.", 6000), 1800);
  }
})();
