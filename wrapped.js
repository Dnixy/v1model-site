/* V1Model AI Wrapped 2026.
   Landing: pick an AI, copy its prompt, paste the JSON reply back.
   Story: six chapters of full-screen slides over a WebGL glow, warp transitions (GSAP),
   CSS 3D objects, scratch-to-reveal #1, a soundtrack whose beat drives the glow.
   Nothing is sent anywhere: the reply is parsed and kept in this browser only. */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let reduced = store.get('v1w-motion') ? store.get('v1w-motion') === 'reduced' : mq.matches;
  const hasGsap = typeof window.gsap !== 'undefined';

  /* ------------------------------------------------------------------ prompts */
  const SCHEMA = `

Rules:
- Only use what you actually remember or can see. If you are not sure, use null. Never make numbers up.
- If a number is your best estimate rather than a count, add a matching key ending in _estimate set to true (for example "total_messages_estimate": true).
- Never include passwords, API keys, private names of people, client names, or anything confidential. Keep it fun and safe to share publicly.

Reply with ONLY this JSON, no other text:
{
  "year": 2026,
  "display_name": "first name or handle, or null",
  "year_in_three_words": ["", "", ""],
  "volume": {
    "total_chats": null,
    "total_messages": null,
    "avg_messages_per_chat": null,
    "longest_streak_days": null,
    "busiest_month": "",
    "busiest_day_of_week": "",
    "weekend_percent": null,
    "peak_hour": "e.g. 2 AM",
    "night_owl_percent": null,
    "latest_night_session": "the latest time they were still chatting, e.g. 4:12 AM",
    "monthly_activity": [12 numbers, Jan to Dec, or null]
  },
  "models": {
    "top_models": [{"name": "", "share_percent": null, "share_of_bugs_fixed_percent": null, "best_for": "what they used it for most, a few words"}],
    "models_tried": null,
    "model_switches": null,
    "first_model_of_year": "",
    "spirit_model": {"name": "the model whose personality matches theirs", "why": "one funny line"}
  },
  "code": {
    "top_languages": [{"name": "", "share_percent": null}],
    "top_frameworks_and_tools": ["", "", "", ""],
    "commits": null,
    "lines_written_with_ai": null,
    "bugs_fixed": null,
    "most_common_error": "",
    "hardest_bug": "one sentence",
    "proudest_fix": "one sentence"
  },
  "projects": {
    "top_projects": [{"name": "", "one_liner": "", "stack": ["", ""], "status": "shipped / in progress / paused", "time_share_percent": null}],
    "things_shipped": null,
    "biggest_win": "one sentence"
  },
  "topics": {
    "top_topics": [{"name": "", "share_percent": null}],
    "new_skill_learned": "",
    "rabbit_hole_of_the_year": "",
    "questions_asked": null
  },
  "moments": {
    "first_chat_of_year": {"date": "", "topic": ""},
    "longest_conversation": {"topic": "", "messages": null},
    "biggest_aha_moment": "one sentence",
    "most_repeated_question": "",
    "catchphrase": "a phrase they type a lot",
    "funniest_moment": "one sentence, safe to share"
  },
  "style": {
    "prompt_style": "short and punchy / long and detailed / chaotic",
    "avg_prompt_words": null,
    "times_said_thanks": null,
    "politeness_score": "0 to 10",
    "mood_of_the_year": "one word"
  },
  "personality": {
    "name": "The ___",
    "blurb": "one or two funny sentences",
    "traits": ["", "", ""],
    "gentle_roast": "one friendly roast line",
    "prediction_for_2027": "one fun sentence"
  },
  "source": "which app this came from and whether you used memory, chat history or git"
}`;
  const AIS = [
    { id: 'chatgpt', label: 'ChatGPT', url: 'https://chatgpt.com/', tip: 'Works best with Memory and "Reference chat history" turned on (Settings › Personalization).',
      prompt: "Look back over everything you remember about me and our past chats from 2026. I'm a developer. Summarize my year of coding with AI like a Spotify Wrapped." },
    { id: 'claude', label: 'Claude', url: 'https://claude.ai/new', tip: 'Works best with memory and "Search and reference chats" turned on, so Claude can search your past chats.',
      prompt: "Search my past chats from 2026 and use what you remember about me. I'm a developer. Build my year of coding with AI as a Spotify-style Wrapped." },
    { id: 'gemini', label: 'Gemini', url: 'https://gemini.google.com/app', tip: 'Works best with past chats / personal context turned on in Gemini settings.',
      prompt: 'Using my past Gemini conversations from 2026 and anything you know about me, summarize my developer year with AI as a Spotify-style Wrapped.' },
    { id: 'coding', label: 'Cursor / Claude Code', url: null, tip: 'Run it inside a project folder. It reads your git history instead of chat history.',
      prompt: "Look at the git log for this repo (and any others in this folder) for 2026. Count commits per month, the hour and weekday I commit most, the latest time I committed, the main languages and their share, and what I worked on. Use commit messages to fill in projects, bugs fixed, the most common error and my proudest fix. Leave the models section null unless you can see which AI tools I used." },
    { id: 'manual', label: 'No memory? Answer it yourself', url: 'https://chatgpt.com/', tip: "If your AI doesn't remember past chats, it will ask you a few quick questions instead.",
      prompt: 'Ask me 8 short, fun questions, one at a time, about my year coding with AI (which AIs I used most and for what, what I built, my main language, when I code, my biggest bug, my proudest fix, my catchphrase). Then turn my answers into a Spotify-style Wrapped.' },
  ];

  /* ------------------------------------------------------------------ demo data (clearly sample) */
  const DEMO = {
    year: 2026, display_name: 'Demo Dev', year_in_three_words: ['Ship', 'Debug', 'Repeat'],
    volume: { total_chats: 1184, total_messages: 4772, avg_messages_per_chat: 4, longest_streak_days: 41, busiest_month: 'March', busiest_day_of_week: 'Sunday', weekend_percent: 34,
      peak_hour: '2 AM', night_owl_percent: 38, latest_night_session: '4:12 AM', monthly_activity: [210, 260, 640, 480, 330, 290, 350, 410, 380, 520, 460, 432] },
    models: { top_models: [{ name: 'Claude Opus', share_percent: 41, share_of_bugs_fixed_percent: 63, best_for: 'big refactors' }, { name: 'GPT-5', share_percent: 24, share_of_bugs_fixed_percent: 18, best_for: 'quick questions' },
      { name: 'Gemini Pro', share_percent: 15, best_for: 'reading long docs' }, { name: 'Claude Sonnet', share_percent: 12, best_for: 'autocomplete' }, { name: 'Grok', share_percent: 8, best_for: 'hot takes' }],
      models_tried: 14, model_switches: 231, first_model_of_year: 'GPT-5', spirit_model: { name: 'Claude Opus', why: 'Thinks out loud, then ships the whole thing at once.' } },
    code: { top_languages: [{ name: 'Swift', share_percent: 46 }, { name: 'TypeScript', share_percent: 31 }, { name: 'Python', share_percent: 23 }],
      top_frameworks_and_tools: ['SwiftUI', 'Supabase', 'Raspberry Pi', 'GitHub Actions'], commits: 1290, lines_written_with_ai: 38000, lines_written_with_ai_estimate: true, bugs_fixed: 412,
      most_common_error: "Cannot find 'x' in scope", hardest_bug: 'A race condition that only happened when the phone was on low power mode.', proudest_fix: 'Cut the app launch time in half by deferring one network call.' },
    projects: { top_projects: [{ name: 'Model tracker bot', one_liner: 'Posts new AI models the second they ship', stack: ['Python', 'Raspberry Pi', 'X API'], status: 'shipped', time_share_percent: 40 },
      { name: 'Price watcher app', one_liner: 'iOS app that tracks cruise prices', stack: ['SwiftUI', 'Cloudflare Workers'], status: 'shipped', time_share_percent: 35 },
      { name: 'Energy drink site', one_liner: 'Store and brand site', stack: ['Cloudflare Pages'], status: 'in progress', time_share_percent: 25 }],
      things_shipped: 7, biggest_win: 'Got the bot posting new models before the official announcements.' },
    topics: { top_topics: [{ name: 'SwiftUI', share_percent: 28 }, { name: 'Raspberry Pi', share_percent: 19 }, { name: 'Supabase', share_percent: 14 }, { name: 'X API', share_percent: 9 }, { name: 'Regex pain', share_percent: 6 }],
      new_skill_learned: 'WebGL shaders', rabbit_hole_of_the_year: 'Why DNS is always the problem', questions_asked: 3120 },
    moments: { first_chat_of_year: { date: 'Jan 1', topic: 'New Year project ideas' }, longest_conversation: { topic: 'Getting push notifications working', messages: 186 },
      biggest_aha_moment: 'Realizing the bug was the cache, again.', most_repeated_question: 'Why is this building on my Mac but not in CI?', catchphrase: 'fix this', funniest_moment: 'Asked for a regex, got a poem about regex.' },
    style: { prompt_style: 'short and punchy', avg_prompt_words: 11, times_said_thanks: 640, politeness_score: '8', mood_of_the_year: 'shipping' },
    personality: { name: 'The Midnight Shipper', blurb: 'You do your best work after dark and you never met a side project you didn\'t want to launch.',
      traits: ['Ships first', 'Debugs out loud', '5 projects at once'], gentle_roast: 'You have more side projects than finished READMEs.', prediction_for_2027: 'You will finally write tests. For one file.' },
    source: 'demo',
  };

  /* ------------------------------------------------------------------ parsing */
  function parseAnswer(raw) {
    let s = String(raw || '').trim();
    if (!s) throw new Error('Paste your AI\'s answer first.');
    s = s.replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '');
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b < a) throw new Error('That doesn\'t look like the JSON reply. Ask your AI to "reply with only the JSON".');
    s = s.slice(a, b + 1).replace(/ /g, ' ');
    const noTrail = (x) => x.replace(/,\s*([}\]])/g, '$1');
    for (const attempt of [s, repairJSON(s)]) {
      try { return JSON.parse(noTrail(attempt)); } catch (e) {}
    }
    throw new Error('Almost: the reply has a formatting mistake. Ask your AI to "send it again as valid JSON only".');
  }
  /* Fixes what copy-paste does to JSON: curly quotes, lost backslashes before inner quotes
     ("he said "hi""), raw line breaks inside strings, and missing commas between lines.
     A quote closes a string only if the next non-space character is , } ] : or a new key. */
  function repairJSON(s) {
    const Q = /["“”„]/;
    let out = '', inStr = false;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (!inStr) {
        if (Q.test(c)) { inStr = true; out += '"'; continue; }
        out += c; continue;
      }
      if (c === '\\' && i + 1 < s.length) { out += c + s[++i]; continue; }
      if (Q.test(c)) {
        let j = i + 1; while (j < s.length && /\s/.test(s[j])) j++;
        const n = s[j], nl = /\n/.test(s.slice(i + 1, j));
        if (n === undefined || ',}]:'.includes(n)) { out += '"'; inStr = false; continue; }
        if (nl && Q.test(n)) { out += '",'; inStr = false; continue; }
        out += c === '"' ? '\\"' : c; continue;
      }
      if (c === '\n') { out += '\\n'; continue; }
      if (c === '\r' || c === '\t') { out += ' '; continue; }
      out += c;
    }
    return out;
  }
  const num = (v) => { const n = typeof v === 'string' ? parseFloat(v.replace(/[^0-9.\-]/g, '')) : v; return Number.isFinite(n) ? n : null; };
  const str = (v) => (typeof v === 'string' && v.trim() && !/^(null|n\/a|unknown|none|e\.g\.)/i.test(v.trim()) ? v.trim() : null);
  const arr = (v) => (Array.isArray(v) ? v : []);
  const est = (o, k) => !!(o && (o[k + '_estimate'] === true || o._estimate === true));
  function normalize(j) {
    const v = j.volume || {}, m = j.models || {}, c = j.code || {}, p = j.projects || {}, t = j.topics || {}, mo = j.moments || {}, pe = j.personality || {}, st = j.style || {};
    const named = (x) => (typeof x === 'string' ? { name: str(x), share: null } : { name: str(x && x.name), share: num(x && (x.share_percent ?? x.share)) });
    const months = arr(v.monthly_activity).map(num);
    const sp = m.spirit_model || {};
    return {
      name: str(j.display_name) || str(j.name),
      words: arr(j.year_in_three_words).map(str).filter(Boolean).slice(0, 3),
      chats: num(v.total_chats ?? j.total_chats), messages: num(v.total_messages ?? j.total_messages),
      chatsEst: est(v, 'total_chats'), messagesEst: est(v, 'total_messages'), perChat: num(v.avg_messages_per_chat),
      streak: num(v.longest_streak_days), busiestMonth: str(v.busiest_month ?? j.busiest_month), busiestDay: str(v.busiest_day_of_week),
      weekend: num(v.weekend_percent), peakHour: str(v.peak_hour ?? j.peak_hour), nightOwl: num(v.night_owl_percent), latest: str(v.latest_night_session),
      months: months.length === 12 && months.every((x) => x !== null) ? months : null,
      models: arr(m.top_models ?? j.top_models).map((x) => ({ ...named(x), bugs: num(x && x.share_of_bugs_fixed_percent), best: str(x && x.best_for) })).filter((x) => x.name).slice(0, 5),
      tried: num(m.models_tried), switches: num(m.model_switches), firstModel: str(m.first_model_of_year),
      spirit: str(sp.name) ? { name: str(sp.name), why: str(sp.why) } : null,
      langs: arr(c.top_languages).map(named).filter((x) => x.name).slice(0, 4), lang: str(j.top_language),
      tools: arr(c.top_frameworks_and_tools).map(str).filter(Boolean).slice(0, 6), bugs: num(c.bugs_fixed ?? j.bugs_fixed), bugsEst: est(c, 'bugs_fixed'),
      commits: num(c.commits), commitsEst: est(c, 'commits'), lines: num(c.lines_written_with_ai), linesEst: est(c, 'lines_written_with_ai'),
      error: str(c.most_common_error), hardBug: str(c.hardest_bug), proudFix: str(c.proudest_fix),
      projects: arr(p.top_projects).map((x) => ({ name: str(x && x.name), line: str(x && x.one_liner), stack: arr(x && x.stack).map(str).filter(Boolean).slice(0, 4),
        status: str(x && x.status), time: num(x && x.time_share_percent) })).filter((x) => x.name).slice(0, 4),
      shipped: num(p.things_shipped), win: str(p.biggest_win),
      topics: arr(t.top_topics ?? j.top_topics).map(named).filter((x) => x.name).slice(0, 5), skill: str(t.new_skill_learned), rabbit: str(t.rabbit_hole_of_the_year), asked: num(t.questions_asked),
      first: mo.first_chat_of_year && str(mo.first_chat_of_year.topic) ? { date: str(mo.first_chat_of_year.date), topic: str(mo.first_chat_of_year.topic) } : null,
      longest: mo.longest_conversation && str(mo.longest_conversation.topic) ? { topic: str(mo.longest_conversation.topic), n: num(mo.longest_conversation.messages) } : null,
      aha: str(mo.biggest_aha_moment), question: str(mo.most_repeated_question), catchphrase: str(mo.catchphrase), funny: str(mo.funniest_moment),
      promptStyle: str(st.prompt_style), promptWords: num(st.avg_prompt_words), thanks: num(st.times_said_thanks), polite: num(st.politeness_score), mood: str(st.mood_of_the_year),
      persona: str(pe.name ?? j.personality_name), blurb: str(pe.blurb ?? j.personality_blurb), traits: arr(pe.traits ?? j.traits).map(str).filter(Boolean).slice(0, 4),
      roast: str(pe.gentle_roast), prediction: str(pe.prediction_for_2027),
      demo: j.source === 'demo',
    };
  }
  const lowerFirst = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
  const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e5 ? Math.round(n / 1e3) + 'K' : Math.round(n).toLocaleString('en-US'));

  /* ------------------------------------------------------------------ landing */
  let aiIdx = 0;
  function renderTabs() {
    const tabs = $('#tabs');
    tabs.innerHTML = AIS.map((a, i) => `<button type="button" role="tab" class="tab" aria-selected="${i === aiIdx}" data-i="${i}">${esc(a.label)}</button>`).join('');
    const a = AIS[aiIdx];
    $('#prompt-title').textContent = a.id === 'manual' ? 'Answer-it-yourself prompt' : `${a.label} prompt`;
    $('#prompt-tip').textContent = a.tip;
    $('#prompt-text').textContent = a.prompt + SCHEMA;
    const open = $('#open-ai');
    open.hidden = !a.url; if (a.url) { open.href = a.url; open.textContent = `Open ${a.id === 'manual' ? 'ChatGPT' : a.label} ↗`; }
    $('#copy-btn').textContent = 'Copy prompt';
  }
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (!b) return; aiIdx = +b.dataset.i; renderTabs(); });
  $('#copy-btn').addEventListener('click', async () => {
    const text = AIS[aiIdx].prompt + SCHEMA;
    try { await navigator.clipboard.writeText(text); } catch (e) {
      const r = document.createRange(); r.selectNodeContents($('#prompt-text')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    }
    $('#copy-btn').textContent = 'Copied!';
  });
  $('#make-btn').addEventListener('click', () => {
    const err = $('#answer-err'); err.textContent = '';
    try { const d = normalize(parseAnswer($('#answer').value)); store.set('v1w-last', $('#answer').value); openStory(d); }
    catch (e) { err.textContent = e.message; }
  });
  $('#demo-btn').addEventListener('click', () => openStory(normalize(DEMO)));
  const motionBtn = $('#motion-btn');
  const syncMotion = () => { motionBtn.textContent = `Reduce motion: ${reduced ? 'on' : 'off'}`; };
  motionBtn.addEventListener('click', () => { reduced = !reduced; store.set('v1w-motion', reduced ? 'reduced' : 'full'); syncMotion(); });
  syncMotion();
  const last = store.get('v1w-last'); if (last) $('#answer').value = last;
  renderTabs();

  /* ------------------------------------------------------------------ soundtrack */
  const music = (() => {
    const el = $('#song'), btn = $('#s-mute'), chip = $('#now-playing');
    const title = el && el.dataset.title, artist = el && el.dataset.artist;
    let ctx = null, gain = null, an = null, bins = null, ok = !!(el && el.getAttribute('src')), muted = store.get('v1w-mute') === '1';
    if (!ok) { btn.hidden = true; chip.hidden = true; }
    if (ok && title) chip.querySelector('span').textContent = artist ? `${title} · ${artist}` : title;
    el && el.addEventListener('error', () => { ok = false; btn.hidden = true; chip.hidden = true; });
    const setIcon = () => { btn.setAttribute('aria-label', muted ? 'Unmute soundtrack' : 'Mute soundtrack'); btn.setAttribute('aria-pressed', String(muted)); btn.classList.toggle('muted', muted); };
    const target = () => (muted ? 0 : 0.85);
    const ramp = (v, s) => { if (gain) { const t = ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(v, t + s); } else if (el) el.volume = v; };
    setIcon();
    return {
      start() {
        if (!ok) return;
        try {
          if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            ctx = new AC(); const src = ctx.createMediaElementSource(el);
            gain = ctx.createGain(); gain.gain.value = 0; an = ctx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = 0.8;
            bins = new Uint8Array(an.frequencyBinCount); src.connect(an); an.connect(gain); gain.connect(ctx.destination);
          }
          ctx.resume && ctx.resume();
        } catch (e) { ctx = null; }
        el.currentTime = 0;
        const p = el.play(); if (p && p.catch) p.catch(() => {});
        ramp(target(), 2.5);
        chip.classList.add('show'); setTimeout(() => chip.classList.remove('show'), 5000);
      },
      stop() { if (!ok) return; ramp(0, 0.8); setTimeout(() => el.pause(), 850); },
      toggle() { muted = !muted; store.set('v1w-mute', muted ? '1' : '0'); setIcon(); ramp(target(), 0.4); if (!muted && el.paused) { const p = el.play(); if (p && p.catch) p.catch(() => {}); } },
      level() { // 0..1 bass energy, for the glow
        if (!an || el.paused || muted) return 0;
        an.getByteFrequencyData(bins); let s = 0; for (let i = 1; i < 9; i++) s += bins[i]; return Math.max(0, (s / 8 / 255 - 0.45) / 0.55);
      },
      credit() { return ok && title ? (artist ? `${title} by ${artist}` : title) : null; },
    };
  })();
  $('#s-mute').addEventListener('click', () => music.toggle());

  /* ------------------------------------------------------------------ WebGL glow */
  const PAL = {
    lav: { ink: '#A693FF', c: ['#6A4BFF', '#8BD13A', '#4D7CFF'] },
    lime: { ink: '#C5F26B', c: ['#2FD3C1', '#FF4D6D', '#8BD13A'] },
    coral: { ink: '#F7948B', c: ['#FF4D6D', '#2FD3C1', '#B8433C'] },
    mint: { ink: '#7FE3CC', c: ['#2FD3C1', '#6A4BFF', '#3DDC84'] },
    gold: { ink: '#F2C46B', c: ['#F2994A', '#6A4BFF', '#F2C46B'] },
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const glow = (() => {
    const cv = $('#glow');
    const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    const cur = { c: PAL.lav.c.map(hex), lay: 0, e: 0, beat: 0 }, tgt = { c: cur.c.map((x) => x.slice()), lay: 0 };
    if (!gl) { cv.style.background = 'radial-gradient(60% 50% at 0% 50%, #6A4BFF55, transparent), radial-gradient(60% 50% at 100% 50%, #8BD13A44, transparent)'; return { set() {}, pulse() {} }; }
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;uniform vec2 r;uniform float t,e,lay,bt;uniform vec3 c1,c2,c3;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 uv=(gl_FragCoord.xy-.5*r)/r.y;float asp=r.x/r.y;
vec2 p=uv+vec2(n(uv*1.4+t*.05)-.5,n(uv*1.2-t*.04+7.)-.5)*.32;
vec2 f1=mix(vec2(-.5*asp-.28,.0),vec2(0.,.78),lay),f2=mix(vec2(.5*asp+.28,.0),vec2(0.,-.78),lay);
float d=min(length((p-f1)*vec2(1.,.75)),length((p-f2)*vec2(1.,.75)))-bt*.06;
float band=d*8.5-t*.55;float s=sin(band);float ring=smoothstep(.2,1.,s);
float k=mod(floor(band/6.2832),3.);vec3 col=k<1.?c1:(k<2.?c2:c3);col=mix(col,vec3(1.),smoothstep(.93,1.,s)*.35);
float fade=smoothstep(1.15+bt*.15,.15,d);float mid=smoothstep(.05,.6,length(uv*vec2(.75,1.)));
vec3 c=col*ring*fade*(.25+.75*mid)*(1.+e*1.8+bt*.6);
c+=c3*.05*n(uv*2.+t*.1);
gl_FragColor=vec4(vec3(.118,.118,.129)+c,1.);}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = ['r', 't', 'e', 'lay', 'bt', 'c1', 'c2', 'c3'].reduce((o, k) => ((o[k] = gl.getUniformLocation(pr, k)), o), {});
    const scale = 0.5;
    const size = () => { cv.width = Math.max(2, Math.round(innerWidth * scale)); cv.height = Math.max(2, Math.round(innerHeight * scale)); gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener('resize', size);
    let t = 0, lastT = performance.now();
    const root = document.documentElement;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; t += reduced ? dt * 0.15 : dt;
      const k = 1 - Math.pow(0.02, dt);
      cur.c.forEach((c, i) => c.forEach((v, j) => (c[j] = v + (tgt.c[i][j] - v) * k)));
      cur.lay += (tgt.lay - cur.lay) * k; cur.e *= Math.pow(0.05, dt);
      const lvl = reduced ? 0 : music.level(); cur.beat += (lvl - cur.beat) * (lvl > cur.beat ? 0.6 : 0.12);
      root.style.setProperty('--beat', cur.beat.toFixed(3));
      gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, t); gl.uniform1f(U.e, cur.e); gl.uniform1f(U.lay, cur.lay); gl.uniform1f(U.bt, cur.beat);
      gl.uniform3fv(U.c1, cur.c[0]); gl.uniform3fv(U.c2, cur.c[1]); gl.uniform3fv(U.c3, cur.c[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return {
      set(pal, lay) { tgt.c = PAL[pal].c.map(hex); tgt.lay = lay ?? (innerWidth < innerHeight ? 1 : 0); },
      pulse() { if (!reduced) cur.e = 1; },
    };
  })();
  glow.set('lav', innerWidth < innerHeight ? 1 : 0);

  /* ------------------------------------------------------------------ warp transition */
  const warp = (() => {
    const cv = $('#warp'), ctx = cv.getContext('2d');
    let streaks = [], start = 0, raf = 0;
    const run = (now) => {
      const p = Math.min(1, (now - start) / 650); const W = cv.width, H = cv.height;
      ctx.clearRect(0, 0, W, H);
      const a = p < 0.35 ? p / 0.35 : 1 - (p - 0.35) / 0.65;
      ctx.globalCompositeOperation = 'lighter';
      for (const s of streaks) {
        const r0 = (s.r + p * s.v) * Math.max(W, H), r1 = r0 + s.len * Math.max(W, H) * (0.4 + p);
        const x0 = W / 2 + Math.cos(s.a) * r0, y0 = H / 2 + Math.sin(s.a) * r0, x1 = W / 2 + Math.cos(s.a) * r1, y1 = H / 2 + Math.sin(s.a) * r1;
        const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, s.c);
        ctx.strokeStyle = g; ctx.globalAlpha = a * s.o; ctx.lineWidth = s.w * (W / 900); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (p < 1) raf = requestAnimationFrame(run); else ctx.clearRect(0, 0, W, H);
    };
    return (ink, big) => {
      if (reduced) return;
      cv.width = Math.round(innerWidth * 0.75); cv.height = Math.round(innerHeight * 0.75);
      const cols = [ink, '#7FE3CC', '#ffffff'];
      streaks = Array.from({ length: big ? 120 : 70 }, () => ({ a: Math.random() * Math.PI * 2, r: 0.05 + Math.random() * 0.2, v: 0.4 + Math.random() * 0.6, len: 0.05 + Math.random() * (big ? 0.3 : 0.2),
        w: 2 + Math.random() * 10, o: 0.25 + Math.random() * 0.6, c: cols[(Math.random() * 3) | 0] }));
      cancelAnimationFrame(raf); start = performance.now(); raf = requestAnimationFrame(run);
    };
  })();

  /* ------------------------------------------------------------------ 3D objects (CSS) */
  const I = {
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    heart: '<path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3.1A4.6 4.6 0 0 1 20 10c0 5.8-8 11-8 11z"/>',
    code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    star: '<path d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z"/>',
    spark: '<path d="M12 2l2 7 8 3-8 3-2 7-2-7-8-3 8-3z"/>',
    rocket: '<path d="M14 3c4 0 7 3 7 7l-6 6-5-5zM9 12l3 3-5 5-2-2-2 1 1-2-1-2zM15 7a2 2 0 1 0 .01 0z"/>',
    chat: '<path d="M4 4h16v12H8l-4 4z"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
  const cube = (faces) => `<div class="obj3d" aria-hidden="true"><div class="cube">${['f', 'b', 'r', 'l', 't', 'd'].map((s, i) => `<i class="${s} g${i % 3}">${svg(faces[i % faces.length])}</i>`).join('')}</div></div>`;
  const orb = (k) => `<div class="obj3d" aria-hidden="true"><div class="orb">${svg(k)}</div></div>`;

  /* ------------------------------------------------------------------ slides */
  const share = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg>';
  const split = (s) => esc(s).split(/(\s+)/).map((w) => (w.trim() ? `<span class="w">${w}</span>` : w)).join('');
  const sharePill = `<button type="button" class="share-pill" data-share>${share}Share</button>`;
  const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const about = (e) => (e ? 'about ' : '');
  const pct = (n) => `${Math.round(n)}%`;
  const rows = (items) => `<div class="stats">${items.filter(Boolean).map(([v, l]) => `<div class="row" data-row><span class="v">${v}</span><span class="nm">${l}</span></div>`).join('')}</div>`;
  const chips = (xs) => (xs.length ? `<div class="chips">${xs.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : '');
  const bars = (xs) => `<div class="bars">${xs.map((x, i) => `<div class="bar${i === 0 ? ' top' : ''}" data-row><div class="bl"><span>${esc(x.name)}</span><b>${x.share ? pct(x.share) : ''}</b></div><div class="bt"><i style="width:${Math.max(4, x.share || (100 - i * 18))}%"></i></div></div>`).join('')}</div>`;

  function buildSlides(d) {
    const S = [];
    const add = (pal, html, opts = {}) => S.push({ pal, html, ...opts });
    const chapter = (n, title, sub, pal, obj) => add(pal, `<div class="ch-n">${String(n).padStart(2, '0')}</div><h2 class="k-md split">${split(title)}</h2>${obj}${sub ? `<p class="body split">${split(sub)}</p>` : ''}`, { chapter: true });
    let ch = 0;

    add('lav', `<h1 class="k-md split">${split(`Buckle up${d.name ? ', ' + d.name : ''}.`)}</h1><p class="body split">${split('Your 2026 with AI, wrapped.')}</p>${d.demo ? '<p class="body" style="font-size:13px">This is a demo with sample data.</p>' : ''}${cube(['spark', 'bolt', 'heart'])}<p class="body hint" style="font-size:13px;color:var(--dim)">Tap, click or press → to continue${music.credit() ? ' · Sound on' : ''}</p>`);

    /* 1 · numbers */
    const hasNums = d.messages || d.chats || d.peakHour || d.months || d.streak || d.busiestDay;
    if (hasNums) {
      chapter(++ch, 'The Numbers', 'Let\'s start with how much you actually talked to AI.', 'lime', orb('chat'));
      if (d.messages || d.chats) {
        add('lime', `<h2 class="k-md split">${split('In 2026, you talked to AI. A lot.')}</h2><p class="body split">${split("Don't worry, we did the math.")}</p>`);
        const units = [];
        if (d.messages) units.push({ label: 'Messages', v: d.messages, cap: `Total messages sent`, e: d.messagesEst });
        if (d.chats) units.push({ label: 'Chats', v: d.chats, cap: `Total conversations`, e: d.chatsEst });
        add('lime', `<div class="k-sm" data-cap>${esc(units[0].cap)}</div><div class="k-big" data-count="${units[0].v}" data-about="${units[0].e ? 1 : ''}">0</div>
          ${units.length > 1 ? `<div class="units interactive">${units.map((u, i) => `<button type="button" aria-pressed="${i === 0}" data-u="${i}">${u.label}</button>`).join('')}</div>` : ''}
          ${d.perChat || (d.messages && d.chats) ? `<p class="body">That's ${about(d.messagesEst)}<b>${Math.round(d.perChat || d.messages / d.chats)} messages</b> per conversation${d.asked ? `, and <b>${fmt(d.asked)} questions</b> asked` : ''}.</p>` : ''}${sharePill}`, { units });
      }
      if (d.peakHour) {
        add('lav', `<div class="k-sm split">${split('You did your best thinking at')}</div><div class="k-big">${esc(d.peakHour)}</div>
          ${rows([d.nightOwl && [pct(d.nightOwl), 'of your chats happened late at night'], d.latest && [esc(d.latest), 'latest you were still going']])}`);
      }
      if (d.busiestDay || d.weekend) {
        add('lime', `<div class="k-sm split">${split('Your favorite day to build')}</div><div class="k-big" style="font-size:clamp(56px,10vw,140px)">${esc(d.busiestDay || 'Weekends')}</div>
          ${d.weekend ? `<p class="body split">${split(`${pct(d.weekend)} of your chats happened on weekends. ${d.weekend > 30 ? 'Days off are for side projects.' : 'You keep work at work. Mostly.'}`)}</p>` : ''}`);
      }
      if (d.months) {
        const max = Math.max(...d.months, 1), top = d.months.indexOf(max), total = d.months.reduce((a, b) => a + b, 0);
        add('lime', `<div class="k-sm split">${split('Your year, month by month')}</div>
          <div class="chart" role="img" aria-label="Monthly activity, busiest in ${MONTH_NAMES[top]}">${d.months.map((v, i) => `<div class="col${i === top ? ' top' : ''}"><div class="b" style="height:${Math.max(3, (v / max) * 100)}%"></div><span class="m">${MONTHS[i]}</span></div>`).join('')}</div>
          <p class="body split">${split(`${d.busiestMonth || MONTH_NAMES[top]} was your busiest month: ${pct((max / total) * 100)} of your whole year.`)}</p>`, { chart: true });
      }
      if (d.streak) add('lime', `<div class="k-sm split">${split('Your longest streak')}</div><div class="k-big" data-count="${d.streak}">0</div><p class="body split">${split(`days in a row. ${d.streak > 30 ? 'Your keyboard needs a vacation.' : 'Consistency, who knew.'}`)}</p>${sharePill}`);
    }

    /* 2 · models */
    if (d.models.length) {
      chapter(++ch, 'Your Models', d.tried ? `You tried ${d.tried} different models this year. Some of them stuck.` : 'The AIs that got you through the year.', 'coral', cube(['spark', 'heart', 'bolt']));
      add('coral', `<h2 class="k-md split">${split('Now for your top models.')}</h2>`);
      const rest = d.models.slice(1).reverse();
      if (rest.length >= 2) {
        add('coral', `<div class="ring"><h2>Top Models</h2><div class="rows">${rest.map((m) => {
          const rank = d.models.indexOf(m) + 1;
          return `<div class="row" data-row><span class="r">${rank}</span><span class="nm">${esc(m.name)}${m.best ? `<small>${esc(m.best)}</small>` : ''}</span>${m.share ? `<span class="v">${pct(m.share)}<small>of chats</small></span>` : ''}</div>`;
        }).join('')}</div></div>`, { rows: true });
      }
      const one = d.models[0];
      add('coral', `<h2 class="k-md split">${split('And your #1 was…')}</h2>
        <div class="scratch interactive" data-scratch><span class="under-n">#1</span><span class="under-t">${esc(one.name)}</span><canvas></canvas></div>
        <button type="button" class="linkish on-ink" data-reveal>Scratch to reveal (or tap here)</button>`, { scratch: true });
      const initial = esc(one.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || '#1');
      add('coral', `<span class="rank-pill">1</span><h2 class="k-md split">${split(one.name)}</h2>
        <div class="badge-art">${initial}</div>
        ${rows([one.share && [pct(one.share), 'of your chats'], one.best && [esc(one.best), 'what you used it for'], d.firstModel && [esc(d.firstModel), 'your first model of 2026']])}${sharePill}`, { rows: true });
      if (one.share && one.bugs && one.bugs > one.share) {
        add('coral', `<p class="k-sm split">${split(`${one.name} was ${pct(one.share)} of your chats…`)}</p><div class="k-big" data-count="${one.bugs}" data-suffix="%">0</div><p class="k-sm split">${split('of the bugs you fixed.')}</p><p class="body split">${split('When it mattered, you knew who to call.')}</p>${sharePill}`);
      }
      if (d.switches || d.tried > 3) {
        add('coral', `<div class="k-sm split">${split('Model hopping')}</div><div class="k-big" data-count="${d.switches || d.tried}">0</div>
          <p class="body split">${split(d.switches ? `times you switched models mid-project${d.tried ? `, across ${d.tried} different models` : ''}. Commitment issues? Or just thorough.` : 'different models tried. Always shopping.')}</p>`);
      }
      if (d.spirit) add('lav', `<div class="k-sm">Your spirit model</div><h2 class="k-md split">${split(d.spirit.name)}</h2>${orb('star')}${d.spirit.why ? `<p class="body split">${split(d.spirit.why)}</p>` : ''}`);
    }

    /* 3 · code */
    const lang = d.langs[0] ? d.langs[0].name : d.lang;
    if (lang || d.tools.length || d.hardBug || d.bugs) {
      chapter(++ch, 'Your Code', d.commits ? `${about(d.commitsEst)}${fmt(d.commits)} commits later…` : 'What you actually wrote.', 'lime', cube(['code', 'bolt', 'spark']));
      if (d.langs.length > 1) add('lime', `<div class="k-sm split">${split('You spoke mostly')}</div><h2 class="k-md" style="font-size:clamp(40px,6vw,80px)">${esc(lang)}</h2>${bars(d.langs)}`, { rows: true });
      else if (lang) add('lime', `<div class="k-sm split">${split('You spoke mostly')}</div><div class="k-big" style="font-size:clamp(64px,11vw,150px)">${esc(lang)}</div>`);
      if (d.tools.length || d.bugs || d.lines) {
        add('lime', `<div class="k-sm split">${split('Your toolbox')}</div>${chips(d.tools)}
          ${rows([d.bugs && [`${about(d.bugsEst)}${fmt(d.bugs)}`, 'bugs squashed'], d.lines && [`${about(d.linesEst)}${fmt(d.lines)}`, 'lines written with AI'], d.commits && [`${about(d.commitsEst)}${fmt(d.commits)}`, 'commits']])}`, { rows: true });
      }
      if (d.hardBug || d.error) {
        add('coral', `<div class="k-sm split">${split('Your hardest bug')}</div>${d.hardBug ? `<p class="quote split">${split('“' + d.hardBug + '”')}</p>` : ''}
          ${d.error ? `<p class="body">Most common error: <b class="mono">${esc(d.error)}</b></p>` : ''}`);
      }
      if (d.proudFix) add('mint', `<div class="k-sm split">${split('But also, your proudest fix')}</div><p class="quote split">${split(d.proudFix)}</p>${orb('star')}`);
    }

    /* 4 · built */
    if (d.projects.length || d.shipped || d.win) {
      chapter(++ch, 'What You Built', d.shipped ? `You shipped ${d.shipped} things this year. Here are the ones that took the most of you.` : 'The things that took the most of you.', 'mint', orb('rocket'));
      d.projects.forEach((p, i) => {
        add('mint', `<span class="rank-pill">Project ${i + 1}</span><h2 class="k-md split">${split(p.name)}</h2>${p.line ? `<p class="body split">${split(p.line)}</p>` : ''}${chips(p.stack)}
          ${rows([p.status && [`<span class="status s-${esc(p.status.split(' ')[0].toLowerCase())}">${esc(p.status)}</span>`, 'status'], p.time && [pct(p.time), 'of your building time']])}`, { rows: true });
      });
      if (d.win) add('gold', `<div class="k-sm">Biggest win of the year</div><p class="quote split">${split(d.win)}</p>${cube(['star', 'rocket', 'spark'])}${sharePill}`);
    }

    /* 5 · moments */
    if (d.first || d.longest || d.aha || d.catchphrase || d.funny || d.topics.length || d.rabbit) {
      chapter(++ch, 'Moments', 'The chats you\'ll remember. And a few you\'d rather not.', 'lav', orb('heart'));
      if (d.first) add('lav', `<div class="k-sm split">${split(`Your first chat of 2026${d.first.date ? ', ' + d.first.date : ''}:`)}</div><h2 class="k-md split">${split(d.first.topic)}</h2><p class="body split">${split('Where it all began.')}</p>`);
      if (d.longest) add('lav', `<div class="k-sm split">${split('Your longest conversation')}</div>${d.longest.n ? `<div class="k-big" data-count="${d.longest.n}">0</div><div class="k-sm">messages about</div>` : ''}<h2 class="k-md split">${split(d.longest.topic)}</h2>`);
      if (d.aha) add('gold', `<div class="k-sm">Your biggest aha moment</div><p class="quote split">${split(d.aha)}</p>`);
      if (d.catchphrase || d.question) {
        add('coral', `${d.catchphrase ? `<div class="k-sm">You typed this more than anything else</div><h2 class="k-big" style="font-size:clamp(48px,9vw,120px)">“${esc(d.catchphrase)}”</h2>` : ''}
          ${d.question ? `<p class="body">And you kept asking: <b>${esc(d.question)}</b></p>` : ''}`);
      }
      if (d.funny) add('mint', `<div class="k-sm">Funniest moment</div><p class="quote split">${split(d.funny)}</p>`);
      if (d.topics.length) {
        add('mint', `<div class="ring"><h2>Top Topics</h2><div class="rows">${d.topics.slice().reverse().map((t) => `<div class="row" data-row><span class="r">${d.topics.indexOf(t) + 1}</span><span class="nm">${esc(t.name)}</span>${t.share ? `<span class="v">${pct(t.share)}</span>` : ''}</div>`).join('')}</div></div>`, { rows: true });
      }
      if (d.rabbit || d.skill) {
        add('mint', `${d.rabbit ? `<div class="k-sm split">${split('Rabbit hole of the year')}</div><h2 class="k-md split">${split(d.rabbit)}</h2>` : ''}
          ${d.skill ? `<p class="body">New skill unlocked: <b>${esc(d.skill)}</b></p>` : ''}`);
      }
    }

    /* 6 · you */
    chapter(++ch, 'You', 'Last chapter. This one\'s about you.', 'lav', cube(['moon', 'heart', 'star']));
    if (d.promptStyle || d.polite !== null || d.thanks || d.promptWords) {
      const pol = d.polite !== null ? Math.max(0, Math.min(10, d.polite)) : null;
      add('gold', `<div class="k-sm">How you talk to AI</div>${d.promptStyle ? `<h2 class="k-md split">${split(d.promptStyle.charAt(0).toUpperCase() + d.promptStyle.slice(1))}</h2>` : ''}
        ${pol !== null ? `<div class="meter" role="img" aria-label="Politeness ${pol} out of 10"><div class="ml"><span>Politeness</span><b>${pol}/10</b></div><div class="bt"><i style="width:${pol * 10}%"></i></div></div>` : ''}
        ${rows([d.promptWords && [d.promptWords, 'words per prompt, on average'], d.thanks && [fmt(d.thanks), `times you said thanks${d.thanks > 100 ? '. The robots will remember.' : ''}`], d.mood && [esc(d.mood), 'mood of the year']])}`, { rows: true });
    }
    if (d.persona) {
      add('lav', `<div class="k-sm">Your dev status</div><h2 class="k-md split">${split(d.persona)}</h2>${orb('moon')}
        ${d.blurb ? `<p class="body split">${split(d.blurb)}</p>` : ''}${chips(d.traits)}${sharePill}`);
    }
    if (d.roast || d.prediction) {
      add('coral', `${d.roast ? `<div class="k-sm">A gentle roast</div><p class="quote split">${split(d.roast)}</p>` : ''}
        ${d.prediction ? `<p class="body"><b>2027 prediction:</b> ${esc(d.prediction)}</p>` : ''}`);
    }
    if (d.words.length) add('gold', `<div class="k-sm">Your 2026 in three words</div><div class="three">${d.words.map((w) => `<span class="w3">${esc(w)}</span>`).join('')}</div>`, { three: true });
    add('lav', summaryHTML(d) + `<div class="end-ctas"><button type="button" class="pill white" data-share>Share my Wrapped</button><button type="button" class="pill ghost" data-replay>Replay</button></div>`, { end: true });
    add('lav', `<h2 class="k-md split">${split(`That's a wrap${d.name ? ', ' + d.name : ''}.`)}</h2><p class="body split">${split('Thanks for building with us this year. See you in 2027.')}</p>${cube(['heart', 'spark', 'star'])}
      ${music.credit() ? `<p class="credit">Soundtrack: ${esc(music.credit())}</p>` : ''}<a class="pill lime" href="/wrapped#get">Make another</a>`);
    return S;
  }
  function summaryHTML(d) {
    const li = (xs) => xs.slice(0, 5).map((x, i) => `<li>${i + 1} ${esc(x)}</li>`).join('');
    const lang = d.langs[0] ? d.langs[0].name : d.lang;
    const n = d.messages || d.chats;
    return `<div class="summary"><div class="art"><i style="left:-30px;top:-30px;width:220px;height:90px;border:18px solid #2FD3C1"></i><i style="right:-40px;bottom:-40px;width:240px;height:100px;border:18px solid #FF4D6D"></i><i style="left:90px;bottom:10px;width:140px;height:50px;background:#8BD13A;filter:blur(16px)"></i><b>${esc(d.persona || 'My year with AI')}</b></div>
      <div class="grid2"><div><div class="lbl">Top Models</div><ol>${li(d.models.map((m) => m.name)) || '<li>—</li>'}</ol></div><div><div class="lbl">Top Topics</div><ol>${li(d.topics.length ? d.topics.map((t) => t.name) : d.tools) || '<li>—</li>'}</ol></div></div>
      <div class="grid2"><div><div class="lbl">${d.messages ? 'Messages Sent' : d.chats ? 'Chats' : d.busiestMonth ? 'Busiest Month' : 'Top Tool'}</div><div class="big2">${esc(n ? fmt(n) : d.busiestMonth || d.tools[0] || '—')}</div></div><div><div class="lbl">Top Language</div><div class="big2">${esc(lang || '—')}</div></div></div>
      <div class="foot"><span>AI WRAPPED 2026</span><span>V1MODEL.COM/WRAPPED</span></div></div>`;
  }

  /* ------------------------------------------------------------------ player */
  let slides = [], idx = 0, data = null, busy = false;
  const stage = $('#s-stage'), bar = $('#s-bar');
  function openStory(d) {
    data = d; slides = buildSlides(d); idx = 0;
    bar.innerHTML = slides.map(() => '<span><i></i></span>').join('');
    document.body.classList.add('in-story'); $('#story').hidden = false; stage.innerHTML = '';
    music.start();
    show(0, 1, true);
    $('#s-next').focus({ preventScroll: true });
  }
  function closeStory() { music.stop(); $('#story').hidden = true; document.body.classList.remove('in-story'); glow.set('lav'); stage.innerHTML = ''; }
  function show(i, dir, first) {
    if (i < 0 || i >= slides.length || (busy && !first)) return;
    const s = slides[i]; const ink = PAL[s.pal].ink;
    const old = stage.firstElementChild;
    const el = document.createElement('section'); el.className = 'slide' + (s.chapter ? ' is-chapter' : ''); el.style.setProperty('--ink', ink); el.innerHTML = s.html;
    el.setAttribute('aria-label', `Slide ${i + 1} of ${slides.length}`);
    $('#story').style.setProperty('--ink', ink);
    glow.set(s.pal); if (!first) { glow.pulse(); warp(ink, s.chapter); }
    [...bar.children].forEach((b, k) => (b.firstChild.style.width = k <= i ? '100%' : '0%'));
    idx = i; busy = true;
    const done = () => { busy = false; };
    if (old) {
      if (hasGsap && !reduced) gsap.to(old, { opacity: 0, scale: dir > 0 ? 1.12 : 0.92, filter: 'blur(14px)', duration: 0.45, ease: 'sine.inOut', onComplete: () => old.remove() });
      else old.remove();
    }
    stage.appendChild(el);
    wire(el, s);
    if (hasGsap && !reduced) {
      const tl = gsap.timeline({ delay: first ? 0.1 : 0.3, onComplete: done });
      tl.from(el, { opacity: 0, duration: 0.35, ease: 'sine.out' });
      if (s.chapter) tl.from(el.querySelector('.ch-n'), { opacity: 0, scale: 2.4, filter: 'blur(20px)', duration: 0.9, ease: 'expo.out' }, 0);
      const words = el.querySelectorAll('.split .w');
      if (words.length) tl.from(words, { opacity: 0, y: 26, filter: 'blur(8px)', duration: 0.6, stagger: 0.035, ease: 'power3.out' }, s.chapter ? 0.25 : 0);
      const others = el.querySelectorAll('.k-big, .chips, .ring, .scratch, .badge-art, .summary, .share-pill, .units, .end-ctas, .chart, .meter, .rank-pill, .credit');
      if (others.length) tl.from(others, { opacity: 0, y: 30, scale: 0.96, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, 0.15);
      el.querySelectorAll('.obj3d').forEach((o) => tl.from(o, { opacity: 0, scale: 0.4, rotate: -40, y: 40, duration: 1.1, ease: 'back.out(1.6)' }, 0.2));
      el.querySelectorAll('.chip').forEach((c, k) => tl.from(c, { opacity: 0, y: 14, scale: 0.8, duration: 0.4, ease: 'back.out(2)' }, 0.4 + k * 0.06));
      el.querySelectorAll('[data-row]').forEach((r, k) => tl.from(r, { opacity: 0, x: -20, duration: 0.5, ease: 'power2.out' }, 0.5 + k * 0.3));
      el.querySelectorAll('.bars .bt i, .meter .bt i').forEach((b, k) => tl.from(b, { width: '0%', duration: 1, ease: 'power3.out' }, 0.7 + k * 0.3));
      if (s.chart) tl.from(el.querySelectorAll('.chart .b'), { scaleY: 0, duration: 0.8, stagger: 0.05, ease: 'power3.out' }, 0.3);
      if (s.three) tl.from(el.querySelectorAll('.w3'), { opacity: 0, scale: 1.8, filter: 'blur(12px)', duration: 0.7, stagger: 0.45, ease: 'expo.out' }, 0.3);
      el.querySelectorAll('[data-count]').forEach((n) => countUp(n, +n.dataset.count, tl));
      setTimeout(done, 1600);
    } else {
      el.querySelectorAll('[data-count]').forEach((n) => (n.textContent = label(n, +n.dataset.count)));
      done();
    }
  }
  const label = (n, v) => (n.dataset.about ? '~' : '') + fmt(v) + (n.dataset.suffix || '');
  function countUp(n, to, tl) {
    const o = { v: 0 };
    tl.to(o, { v: to, duration: 1.4, ease: 'power3.out', onUpdate: () => (n.textContent = label(n, o.v)) }, 0.2);
  }
  function wire(el, s) {
    el.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', shareImage));
    const rp = el.querySelector('[data-replay]'); if (rp) rp.addEventListener('click', () => { music.start(); show(0, -1); });
    if (s.units) {
      el.querySelectorAll('[data-u]').forEach((b) => b.addEventListener('click', () => {
        const u = s.units[+b.dataset.u];
        el.querySelectorAll('[data-u]').forEach((x) => x.setAttribute('aria-pressed', x === b));
        el.querySelector('[data-cap]').textContent = u.cap;
        const n = el.querySelector('[data-count]'); n.dataset.about = u.e ? 1 : '';
        if (hasGsap && !reduced) { const o = { v: 0 }; gsap.to(o, { v: u.v, duration: 0.9, ease: 'power3.out', onUpdate: () => (n.textContent = label(n, o.v)) }); }
        else n.textContent = label(n, u.v);
      }));
    }
    if (s.scratch) setupScratch(el);
  }
  function setupScratch(el) {
    const box = el.querySelector('[data-scratch]'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
    const reveal = () => { if (box.dataset.done) return; box.dataset.done = 1; if (hasGsap && !reduced) gsap.to(cv, { opacity: 0, duration: 0.5 }); else cv.style.opacity = 0; glow.pulse(); warp('#F7948B', true); };
    requestAnimationFrame(() => {
      const r = box.getBoundingClientRect(); cv.width = r.width * 2; cv.height = r.height * 2;
      const g = ctx.createLinearGradient(0, 0, cv.width, cv.height);
      g.addColorStop(0, '#3DDC84'); g.addColorStop(0.35, '#B8433C'); g.addColorStop(0.6, '#2FD3C1'); g.addColorStop(1, '#3DDC84');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
      for (let k = 0; k < 14; k++) { ctx.fillStyle = ['#FF4D6D55', '#4D7CFF55', '#3DDC8455'][k % 3]; ctx.beginPath(); ctx.arc(Math.random() * cv.width, Math.random() * cv.height, 30 + Math.random() * 90, 0, 7); ctx.fill(); }
    });
    let down = false, scratched = 0;
    const draw = (e) => {
      const r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) * 2, y = (e.clientY - r.top) * 2;
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, 52, 0, 7); ctx.fill();
      if (++scratched % 12 === 0) {
        const px = ctx.getImageData(0, 0, cv.width, cv.height).data; let clear = 0;
        for (let k = 3; k < px.length; k += 64) if (px[k] === 0) clear++;
        if (clear / (px.length / 64) > 0.4) reveal();
      }
    };
    box.addEventListener('pointerdown', (e) => { down = true; box.setPointerCapture(e.pointerId); draw(e); });
    box.addEventListener('pointermove', (e) => { if (down) draw(e); });
    box.addEventListener('pointerup', () => (down = false));
    el.querySelector('[data-reveal]').addEventListener('click', reveal);
  }
  const next = () => (idx < slides.length - 1 ? show(idx + 1, 1) : null);
  const prev = () => show(idx - 1, -1);
  $('#s-next').addEventListener('click', next); $('#s-prev').addEventListener('click', prev);
  $('#tap-r').addEventListener('click', next); $('#tap-l').addEventListener('click', prev);
  $('#s-close').addEventListener('click', closeStory); $('#s-share').addEventListener('click', shareImage);
  addEventListener('keydown', (e) => {
    if ($('#story').hidden) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && e.target === document.body)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === 'Escape') closeStory();
    else if (e.key === 'm' || e.key === 'M') music.toggle();
  });
  let tx = null;
  $('#story').addEventListener('touchstart', (e) => { if (!e.target.closest('.scratch')) tx = e.touches[0].clientX; }, { passive: true });
  $('#story').addEventListener('touchend', (e) => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 60) (dx < 0 ? next : prev)(); }, { passive: true });

  /* ------------------------------------------------------------------ share image (1080×1920 PNG) */
  async function shareImage() {
    if (!data) return;
    try { await document.fonts.ready; } catch (e) {}
    const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    c.fillStyle = '#1E1E21'; c.fillRect(0, 0, W, H);
    const blob = (x, y, rx, ry, col, w) => { c.save(); c.filter = 'blur(26px)'; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.stroke(); c.restore(); };
    blob(W / 2, -120, 620, 300, '#6A4BFF', 70); blob(W / 2, -60, 420, 200, '#8BD13A', 50); blob(W / 2, H + 140, 680, 320, '#6A4BFF', 80); blob(W / 2, H + 60, 460, 220, '#8BD13A', 55);
    c.textAlign = 'center'; c.fillStyle = '#F4F4F0'; c.font = '600 46px Lora, serif'; c.fillText('/v1model', W / 2, 250);
    c.fillStyle = '#C5F26B'; c.font = '34px "Krona One"'; c.fillText('AI WRAPPED 2026', W / 2, 330);
    c.fillStyle = '#A693FF'; c.font = '64px "Krona One"'; wrapText(c, data.persona || (data.name ? data.name + "'s year" : 'My year with AI'), W / 2, 470, 920, 78);
    c.textAlign = 'left'; const col = (x, y, title, items) => { c.fillStyle = '#9A9AA4'; c.font = '600 30px Figtree'; c.fillText(title, x, y); c.fillStyle = '#F4F4F0'; c.font = '800 40px Figtree'; items.slice(0, 5).forEach((t, i) => c.fillText(`${i + 1}  ${clip(c, t, 400)}`, x, y + 66 + i * 62)); };
    col(110, 760, 'Top Models', data.models.map((m) => m.name)); col(580, 760, 'Top Topics', data.topics.length ? data.topics.map((t) => t.name) : data.tools);
    const big = (x, y, t, v) => { c.fillStyle = '#9A9AA4'; c.font = '600 30px Figtree'; c.fillText(t, x, y); c.fillStyle = '#F7948B'; c.font = '62px "Krona One"'; c.fillText(clip(c, v, 420), x, y + 80); };
    const n = data.messages || data.chats;
    big(110, 1240, data.messages ? 'Messages Sent' : data.chats ? 'Chats' : data.busiestMonth ? 'Busiest Month' : 'Top Tool', n ? fmt(n) : data.busiestMonth || data.tools[0] || '—');
    big(580, 1240, 'Top Language', (data.langs[0] && data.langs[0].name) || data.lang || '—');
    if (data.words.length) { c.textAlign = 'center'; c.fillStyle = '#F2C46B'; c.font = '44px "Krona One"'; c.fillText(data.words.join(' · '), W / 2, 1440); }
    if (data.roast) { c.fillStyle = '#C9C9D1'; c.font = 'italic 500 34px Figtree'; c.textAlign = 'center'; wrapText(c, '“' + data.roast + '”', W / 2, 1550, 860, 46); }
    c.textAlign = 'center'; c.fillStyle = '#F7948B'; c.font = '800 32px Figtree'; c.fillText('V1MODEL.COM/WRAPPED', W / 2, 1780);
    const file = await new Promise((r) => cv.toBlob((b) => r(new File([b], 'my-ai-wrapped-2026.png', { type: 'image/png' })), 'image/png'));
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'My 2026 AI Wrapped', text: 'My year with AI, wrapped. Make yours at v1model.com/wrapped' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function clip(c, t, w) { t = String(t); while (c.measureText(t).width > w && t.length > 2) t = t.slice(0, -2) + '…'; return t; }
  function wrapText(c, t, x, y, w, lh) {
    const words = String(t).split(' '); let line = '', yy = y;
    for (const wd of words) { const test = line ? line + ' ' + wd : wd; if (c.measureText(test).width > w && line) { c.fillText(line, x, yy); line = wd; yy += lh; } else line = test; }
    if (line) c.fillText(line, x, yy);
  }

  if (location.hash === '#demo') $('#demo-btn').click();
})();
