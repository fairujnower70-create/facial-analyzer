// Kinesin: a tiny, friendly robot who TALKS WITH YOU by voice, like a real person.
// Touch him: he says hello, then listens. Speak to him and he answers out loud in
// a natural human voice, then listens again. Touch him again to stop.
// There is no chat box, no songs, no jokes and no dancing: just voice.
// You talk with the microphone (browser speech recognition: Chrome / Edge / Safari);
// he answers using the same /api/chat as Mood Buddy (with a small local fallback)
// and the browser's text-to-speech. Nothing is stored on the server.
// He is a friendly companion, not a therapist.
(function () {
  if (window.Kinesin) return;
  console.log('Kinesin v8 loaded');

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
  .kin.listen .kin-bulb{fill:#f43f5e;animation:kGlow .6s ease-in-out infinite}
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
  let nudged = false, cancelAt = 0, starting = false;
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const mode = (...names) => {
    ['talk', 'laugh', 'sad', 'listen'].forEach((n) => root.classList.remove(n));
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
  // Chrome drops or garbles a speak() that comes right after cancel(), and the
  // voice list can still be empty on the very first touch. Both made Kinesin
  // stutter or talk over himself before the conversation began, so we wait for
  // the voices and give the speech queue a moment to settle first.
  async function say(text, t, opts) {
    opts = opts || {};
    const wait = Math.max(900, text.length * 62);
    if (!synth || prefs.muted) return sleep(wait);
    const clean = text.replace(EMOJI, ' ').replace(/\s+/g, ' ').trim();
    const parts = (clean.match(/[^.!?,;]+[.!?,;]*/g) || [clean]).map((p) => p.trim()).filter(Boolean);
    if (!parts.length) return;
    if (!voice && !synth.getVoices().length) { await sleep(450); chooseVoice(); }
    if (synth.speaking || synth.pending) { try { synth.cancel(); } catch (_) {} cancelAt = Date.now(); }
    const settle = 260 - (Date.now() - cancelAt);
    if (settle > 0) await sleep(settle);
    if (token !== t) return;
    return new Promise((resolve) => {
      let done = false, left = parts.length, guard = null;
      const fin = () => { if (!done) { done = true; clearTimeout(guard); resolve(); } };
      guard = setTimeout(fin, wait * 2.5 + 4000);
      try {
        parts.forEach((p) => {
          const u = new SpeechSynthesisUtterance(p);
          if (voice) { u.voice = voice; u.lang = voice.lang; }
          u.pitch = opts.sad ? 0.98 : 1.05;          // natural human pitch
          u.rate = (opts.plain || opts.sad) ? 0.9 : 1;
          u.volume = 1;
          u.onend = () => { if (--left <= 0) fin(); };
          u.onerror = (ev) => {
            // cancelled by us (touch again / new line): stop waiting right away
            if (ev && (ev.error === 'canceled' || ev.error === 'interrupted')) fin();
            else if (--left <= 0) fin();
          };
          synth.speak(u);
        });
        try { synth.resume(); } catch (_) {}
      } catch (_) { fin(); }
    });
  }

  // ---------------------------------------------------------------- conversation
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const history = [];
  let active = false;      // a conversation is going on
  let rec = null, silent = 0, lowMood = false;
  let lang = 'en-US';

  const FALLBACK = {
    sad: ["I'm sorry you're feeling that way. I'm here with you. Do you want to tell me what happened?", "That sounds hard. Take a slow breath with me. I'm listening."],
    stressed: ["That sounds like a lot. Let's take it one small step at a time. What is worrying you most?", "Okay, breathe in slowly, and out. I'm here. What's on your mind?"],
    _default: ["I hear you. Tell me a little more.", "Thanks for telling me. How does that make you feel?", "I'm listening. Go on, I'm here."]
  };
  const kindOf = (v) => /\b(sad|cry|crying|lonely|down|hopeless|depress)/i.test(v) ? 'sad'
    : /\b(stress|anxious|anxiety|worried|panic|overwhelm|pressure)/i.test(v) ? 'stressed' : '';

  async function speak(line, opts) {
    const t = token;
    mode(opts && opts.sad ? 'sad' : 'talk');
    caption(line, Math.max(4000, line.length * 70));
    await say(line, t, opts);
    if (token !== t) return false;
    mode();
    return true;
  }

  async function ask(text) {
    const kind = kindOf(text);
    let reply = '', crisis = false;
    try {
      const r = await fetch('/api/chat', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: history.slice(-8), live: null })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.reply) throw new Error(data.error || 'failed');
      reply = data.reply; crisis = !!data.crisis;
    } catch (_) {
      reply = pick(FALLBACK[kind] || FALLBACK._default);
    }
    history.push({ role: 'user', content: text }, { role: 'assistant', content: reply });
    return { reply, crisis, kind };
  }

  // speak only the first few sentences so it feels like a real chat, not a lecture
  function shorten(reply) {
    const sents = reply.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g) || [reply];
    let out = '';
    for (const sn of sents) { if (out && (out + sn).length > 260) break; out += sn; }
    return out.trim();
  }

  // Starts the microphone a moment after he stops talking (so he never hears
  // himself), and keeps one steady "listening" look instead of flickering on
  // every short restart of the browser's recogniser.
  let quick = 0, hintShown = false;
  function listen(delay) {
    const t = token;
    if (!active || !SR) return;
    setTimeout(() => { if (token === t && active) startRec(t); }, delay == null ? 400 : delay);
  }
  function startRec(t) {
    try { rec && rec.abort(); } catch (_) {}
    rec = new SR();
    rec.lang = lang; rec.interimResults = false; rec.maxAlternatives = 1; rec.continuous = false;
    let heard = '';
    const began = Date.now();
    rec.onresult = (ev) => { heard = (ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript || '').trim(); };
    rec.onerror = (ev) => {
      if (ev && (ev.error === 'not-allowed' || ev.error === 'service-not-allowed')) {
        heard = ''; silent = 99; caption('Please allow the microphone so I can hear you 🎤', 6000);
      }
    };
    rec.onend = async () => {
      rec = null;
      if (token !== t || !active) return;
      if (!heard) {
        const lived = Date.now() - began;
        if (silent === 99) { await finish(); return; }
        if (lived < 1200) {                       // recogniser died straight away
          if (++quick >= 4) { await finish("I can't hear you right now. Touch me when you're ready."); return; }
          listen(700); return;
        }
        quick = 0; silent++;
        if (silent >= 3) { await finish("I'm still here. Just touch me when you want to talk again."); return; }
        if (silent === 2) { mode(); await speak("Are you still there? I'm listening."); if (token !== t) return; }
        listen(); return;
      }
      quick = 0; silent = 0;
      caption('“' + heard + '”', 2500);
      mode('talk');
      const { reply, crisis, kind } = await ask(heard);
      if (token !== t || !active) return;
      const ok = await speak(shorten(reply), { plain: crisis, sad: crisis || kind === 'sad' });
      if (!ok) return;
      listen();
    };
    if (!root.classList.contains('listen')) mode('listen');
    if (!hintShown) { hintShown = true; caption('🎤 Listening… speak to me', 4000); }
    try { rec.start(); } catch (_) { if (++quick >= 4) { active = false; mode(); } else listen(700); }
  }

  async function finish(line) {
    const t = token;
    if (line) await speak(line);
    if (token !== t) return;
    active = false; mode();
  }

  function stopAll() {
    token++;
    active = false;
    try { rec && rec.abort(); } catch (_) {}
    rec = null;
    try { synth && synth.cancel(); } catch (_) {}
    cancelAt = Date.now(); quick = 0; hintShown = false;
    clearTimeout(capTimer); cap.classList.remove('on');
    mode();
  }

  async function begin() {
    if (starting) return;
    starting = true;
    stopAll(); const t = token;
    active = true; silent = 0;
    const hello = lowMood
      ? "Hey, you look a little down. I'm right here. Do you want to talk about it?"
      : pick(["Hi! I'm Kinesin. How are you feeling today?", "Hello, my friend! How was your day?", "Hey there! It's nice to see you. How are you?"]);
    const sad = lowMood; lowMood = false;
    if (!SR) {
      await speak(hello, { sad });
      starting = false;
      if (token !== t) return;
      caption("I can't hear you in this browser, but you can try Chrome, Edge or Safari so we can talk.", 7000);
      active = false; return;
    }
    const ok = await speak(hello, { sad });
    starting = false;
    if (!ok || token !== t) return;
    listen();
  }

  // ---------------------------------------------------------------- wiring
  bot.addEventListener('click', () => {
    if (root.classList.contains('hidden')) { root.classList.remove('hidden'); prefs.hidden = false; savePrefs(); }
    if (active) { stopAll(); caption('Okay, bye for now! 👋', 2500); return; }   // touch again = stop
    begin();
  });
  // long-press (about 0.7 s) tucks him away / brings him back
  let pressTimer = null, longPressed = false;
  const startPress = () => { longPressed = false; clearTimeout(pressTimer); pressTimer = setTimeout(() => { longPressed = true; stopAll(); root.classList.toggle('hidden'); prefs.hidden = root.classList.contains('hidden'); savePrefs(); }, 1100); };
  const endPress = () => clearTimeout(pressTimer);
  let pdx = 0, pdy = 0;
  bot.addEventListener('pointermove', (e) => { if (Math.abs(e.clientX - pdx) + Math.abs(e.clientY - pdy) > 10) endPress(); });
  bot.addEventListener('pointerdown', (e) => { pdx = e.clientX; pdy = e.clientY; startPress(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => bot.addEventListener(ev, endPress));
  bot.addEventListener('click', (e) => { if (longPressed) { e.stopImmediatePropagation(); longPressed = false; } }, true);
  bot.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') stopAll(); });
  window.addEventListener('pagehide', stopAll);

  // ---------------------------------------------------------------- public API
  // Scan pages already call MoodAgent.setLive({face, feeling}). Kinesin listens in
  // and, if the face reads low, shows a quiet text note; when you touch him he
  // starts the conversation gently.
  function react(face, feeling) {
    if (nudged || active) return;
    const lowFace = /sad|angry|fear|disgust/i.test(face || '');
    const lowFeel = /sad|stress|anx|angry|tired/i.test(feeling || '');
    if (!lowFace && !lowFeel) return;
    nudged = true; lowMood = true;
    mode('sad'); caption('Hey… you look a little down. Touch me and let’s talk. 💜', 8000);
    setTimeout(() => { if (!active) mode(); }, 8000);
  }
  window.Kinesin = {
    react, stop: stopAll, talk: begin,
    setLang: (l) => { lang = l || 'en-US'; },   // e.g. Kinesin.setLang('bn-BD')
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

  // first-time hello bubble (text only; sound starts only after a touch)
  if (!prefs.hidden && !sessionStorage.getItem('mien-kin-hi')) {
    try { sessionStorage.setItem('mien-kin-hi', '1'); } catch (_) {}
    setTimeout(() => { if (!active) caption("Hi! I'm Kinesin 🤖 Touch me and let's talk.", 6000); }, 1800);
  }
})();
