/* V1Model AI Wrapped 2026.
   Landing: pick an AI, copy its prompt, paste the JSON reply back.
   Story: full-screen slides over a WebGL glow, warp transitions (GSAP), scratch-to-reveal #1.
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
- Mark any number you estimated by adding "_estimate": true next to it.
- Never include passwords, API keys, private names of people, or anything confidential. Keep it fun and safe to share publicly.

Reply with ONLY this JSON, no other text:
{
  "year": 2026,
  "display_name": "first name or handle, or null",
  "volume": {
    "total_chats": null,
    "total_messages": null,
    "longest_streak_days": null,
    "busiest_month": "",
    "busiest_day_of_week": "",
    "peak_hour": "e.g. 2 AM",
    "night_owl_percent": null,
    "monthly_activity": [12 numbers, Jan to Dec, or null]
  },
  "models": {
    "top_models": [{"name": "", "share_percent": null}],
    "models_tried": null,
    "first_model_of_year": ""
  },
  "code": {
    "top_languages": [{"name": "", "share_percent": null}],
    "top_frameworks_and_tools": ["", "", ""],
    "bugs_fixed": null,
    "most_common_error": "",
    "hardest_bug": "one sentence"
  },
  "projects": {
    "top_projects": [{"name": "", "one_liner": ""}],
    "things_shipped": null,
    "biggest_win": "one sentence"
  },
  "topics": {
    "top_topics": ["", "", "", "", ""],
    "new_skill_learned": "",
    "rabbit_hole_of_the_year": ""
  },
  "moments": {
    "first_chat_of_year": {"date": "", "topic": ""},
    "longest_conversation": {"topic": "", "messages": null},
    "most_repeated_question": "",
    "catchphrase": "a phrase they type a lot",
    "funniest_moment": "one sentence, safe to share"
  },
  "style": {
    "prompt_style": "short and punchy / long and detailed / chaotic",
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
      prompt: "Look at the git log for this repo (and any others in this folder) for 2026. Count commits per month, the hour I commit most, the main languages and what I worked on. Use commit messages to fill in projects, bugs fixed and the most common error. Leave the models section null unless you can see which AI tools I used." },
    { id: 'manual', label: 'No memory? Answer it yourself', url: 'https://chatgpt.com/', tip: "If your AI doesn't remember past chats, it will ask you 6 quick questions instead.",
      prompt: 'Ask me 6 short, fun questions, one at a time, about my year coding with AI (which AIs I used most, what I built, my main language, when I code, my biggest bug). Then turn my answers into a Spotify-style Wrapped.' },
  ];

  /* ------------------------------------------------------------------ demo data (clearly sample) */
  const DEMO = {
    year: 2026, display_name: 'Demo Dev',
    volume: { total_chats: 1184, total_messages: 4772, longest_streak_days: 41, busiest_month: 'March', peak_hour: '2 AM', night_owl_percent: 38,
      monthly_activity: [210, 260, 640, 480, 330, 290, 350, 410, 380, 520, 460, 432] },
    models: { top_models: [{ name: 'Claude Opus', share_percent: 41 }, { name: 'GPT-5', share_percent: 24 }, { name: 'Gemini Pro', share_percent: 15 }, { name: 'Claude Sonnet', share_percent: 12 }, { name: 'Grok', share_percent: 8 }],
      models_tried: 14, first_model_of_year: 'GPT-5' },
    code: { top_languages: [{ name: 'Swift', share_percent: 46 }, { name: 'TypeScript', share_percent: 31 }, { name: 'Python', share_percent: 23 }],
      top_frameworks_and_tools: ['SwiftUI', 'Supabase', 'Raspberry Pi', 'GitHub Actions'], bugs_fixed: 412,
      most_common_error: "Cannot find 'x' in scope", hardest_bug: 'A race condition that only happened when the phone was on low power mode.' },
    projects: { top_projects: [{ name: 'Model tracker bot', one_liner: 'Posts new AI models the second they ship' }, { name: 'Price watcher app', one_liner: 'iOS app that tracks cruise prices' }, { name: 'Energy drink site', one_liner: 'Store and brand site' }],
      things_shipped: 7, biggest_win: 'Got the bot posting new models before the official announcements.' },
    topics: { top_topics: ['SwiftUI', 'Raspberry Pi', 'Supabase', 'X API', 'Regex pain'], new_skill_learned: 'WebGL shaders', rabbit_hole_of_the_year: 'Why DNS is always the problem' },
    moments: { first_chat_of_year: { date: 'Jan 1', topic: 'New Year project ideas' }, longest_conversation: { topic: 'Getting push notifications working', messages: 186 },
      most_repeated_question: 'Why is this building on my Mac but not in CI?', catchphrase: 'fix this', funniest_moment: 'Asked for a regex, got a poem about regex.' },
    style: { prompt_style: 'short and punchy', politeness_score: '8', mood_of_the_year: 'shipping' },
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
        if (nl && Q.test(n)) { out += '",'; inStr = false; continue; } // missing comma before the next key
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
  function normalize(j) {
    const v = j.volume || {}, m = j.models || {}, c = j.code || {}, p = j.projects || {}, t = j.topics || {}, mo = j.moments || {}, pe = j.personality || {};
    const named = (x) => (typeof x === 'string' ? { name: str(x), share: null } : { name: str(x && x.name), share: num(x && (x.share_percent ?? x.share)) });
    const months = arr(v.monthly_activity).map(num);
    return {
      name: str(j.display_name) || str(j.name),
      chats: num(v.total_chats ?? j.total_chats), messages: num(v.total_messages ?? j.total_messages),
      streak: num(v.longest_streak_days), busiestMonth: str(v.busiest_month ?? j.busiest_month), peakHour: str(v.peak_hour ?? j.peak_hour),
      nightOwl: num(v.night_owl_percent), months: months.length === 12 && months.every((x) => x !== null) ? months : null,
      models: arr(m.top_models ?? j.top_models).map(named).filter((x) => x.name).slice(0, 5),
      tried: num(m.models_tried), firstModel: str(m.first_model_of_year),
      langs: arr(c.top_languages).map(named).filter((x) => x.name).slice(0, 3), lang: str(j.top_language),
      tools: arr(c.top_frameworks_and_tools).map(str).filter(Boolean).slice(0, 6), bugs: num(c.bugs_fixed ?? j.bugs_fixed),
      error: str(c.most_common_error), hardBug: str(c.hardest_bug),
      projects: arr(p.top_projects).map((x) => ({ name: str(x && x.name), line: str(x && x.one_liner) })).filter((x) => x.name).slice(0, 4),
      shipped: num(p.things_shipped), win: str(p.biggest_win),
      topics: arr(t.top_topics ?? j.top_topics).map(str).filter(Boolean).slice(0, 5), skill: str(t.new_skill_learned), rabbit: str(t.rabbit_hole_of_the_year),
      first: mo.first_chat_of_year && str(mo.first_chat_of_year.topic) ? { date: str(mo.first_chat_of_year.date), topic: str(mo.first_chat_of_year.topic) } : null,
      longest: mo.longest_conversation && str(mo.longest_conversation.topic) ? { topic: str(mo.longest_conversation.topic), n: num(mo.longest_conversation.messages) } : null,
      question: str(mo.most_repeated_question), catchphrase: str(mo.catchphrase), funny: str(mo.funniest_moment),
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

  /* ------------------------------------------------------------------ WebGL glow */
  const PAL = {
    lav: { ink: '#A693FF', c: ['#6A4BFF', '#8BD13A', '#4D7CFF'] },
    lime: { ink: '#C5F26B', c: ['#2FD3C1', '#FF4D6D', '#8BD13A'] },
    coral: { ink: '#F7948B', c: ['#FF4D6D', '#2FD3C1', '#B8433C'] },
    mint: { ink: '#7FE3CC', c: ['#2FD3C1', '#6A4BFF', '#3DDC84'] },
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const glow = (() => {
    const cv = $('#glow');
    const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    const cur = { c: PAL.lav.c.map(hex), lay: 0, e: 0 }, tgt = { c: cur.c.map((x) => x.slice()), lay: 0 };
    if (!gl) { cv.style.background = 'radial-gradient(60% 50% at 0% 50%, #6A4BFF55, transparent), radial-gradient(60% 50% at 100% 50%, #8BD13A44, transparent)'; return { set() {}, pulse() {} }; }
    const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    const fs = `precision mediump float;uniform vec2 r;uniform float t,e,lay;uniform vec3 c1,c2,c3;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 uv=(gl_FragCoord.xy-.5*r)/r.y;float asp=r.x/r.y;
vec2 p=uv+vec2(n(uv*1.4+t*.05)-.5,n(uv*1.2-t*.04+7.)-.5)*.32;
vec2 f1=mix(vec2(-.5*asp-.28,.0),vec2(0.,.78),lay),f2=mix(vec2(.5*asp+.28,.0),vec2(0.,-.78),lay);
float d=min(length((p-f1)*vec2(1.,.75)),length((p-f2)*vec2(1.,.75)));
float band=d*8.5-t*.55;float s=sin(band);float ring=smoothstep(.2,1.,s);
float k=mod(floor(band/6.2832),3.);vec3 col=k<1.?c1:(k<2.?c2:c3);col=mix(col,vec3(1.),smoothstep(.93,1.,s)*.35);
float fade=smoothstep(1.15,.15,d);float mid=smoothstep(.05,.6,length(uv*vec2(.75,1.)));
vec3 c=col*ring*fade*(.25+.75*mid)*(1.+e*1.8);
c+=c3*.05*n(uv*2.+t*.1);
gl_FragColor=vec4(vec3(.118,.118,.129)+c,1.);}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = ['r', 't', 'e', 'lay', 'c1', 'c2', 'c3'].reduce((o, k) => ((o[k] = gl.getUniformLocation(pr, k)), o), {});
    const scale = 0.5;
    const size = () => { cv.width = Math.max(2, Math.round(innerWidth * scale)); cv.height = Math.max(2, Math.round(innerHeight * scale)); gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener('resize', size);
    let t = 0, lastT = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; t += reduced ? dt * 0.15 : dt;
      const k = 1 - Math.pow(0.02, dt);
      cur.c.forEach((c, i) => c.forEach((v, j) => (c[j] = v + (tgt.c[i][j] - v) * k)));
      cur.lay += (tgt.lay - cur.lay) * k; cur.e *= Math.pow(0.05, dt);
      gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, t); gl.uniform1f(U.e, cur.e); gl.uniform1f(U.lay, cur.lay);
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
    let streaks = [], start = 0, raf = 0, cols = ['#F7948B', '#7FE3CC', '#ffffff'];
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
    return (ink) => {
      if (reduced) return;
      cv.width = Math.round(innerWidth * 0.75); cv.height = Math.round(innerHeight * 0.75);
      cols = [ink, '#7FE3CC', '#ffffff'];
      streaks = Array.from({ length: 70 }, () => ({ a: Math.random() * Math.PI * 2, r: 0.05 + Math.random() * 0.2, v: 0.4 + Math.random() * 0.6, len: 0.05 + Math.random() * 0.2,
        w: 2 + Math.random() * 10, o: 0.25 + Math.random() * 0.6, c: cols[(Math.random() * 3) | 0] }));
      cancelAnimationFrame(raf); start = performance.now(); raf = requestAnimationFrame(run);
    };
  })();

  /* ------------------------------------------------------------------ slides */
  const icon = { moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    share: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg>' };
  const split = (s) => esc(s).split(/(\s+)/).map((w) => (w.trim() ? `<span class="w">${w}</span>` : w)).join('');
  const sharePill = '<button type="button" class="share-pill" data-share>' + icon.share + 'Share</button>';
  const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function buildSlides(d) {
    const S = [];
    const add = (pal, html, opts = {}) => S.push({ pal, html, ...opts });
    add('lav', `<h1 class="k-md split">${split(`Buckle up${d.name ? ', ' + d.name : ''}.`)}</h1><p class="body split">${split('Your 2026 with AI, wrapped.')}</p>${d.demo ? '<p class="body" style="font-size:13px">This is a demo with sample data.</p>' : ''}<p class="body hint" style="font-size:13px;color:var(--dim)">Tap, click or press → to continue</p>`);

    if (d.messages || d.chats) {
      add('lime', `<h2 class="k-md split">${split('In 2026, you talked to AI. A lot.')}</h2><p class="body split">${split("Don't worry, we did the math.")}</p>`);
      const units = [];
      if (d.messages) units.push({ label: 'Messages', v: d.messages, cap: 'Total messages sent' });
      if (d.chats) units.push({ label: 'Chats', v: d.chats, cap: 'Total conversations' });
      add('lime', `<div class="k-sm" data-cap>${esc(units[0].cap)}</div><div class="k-big" data-count="${units[0].v}">0</div>
        ${units.length > 1 ? `<div class="units interactive">${units.map((u, i) => `<button type="button" aria-pressed="${i === 0}" data-u="${i}">${u.label}</button>`).join('')}</div>` : ''}${sharePill}`, { units });
    }
    if (d.peakHour) {
      add('lav', `<div class="k-sm split">${split('You did your best thinking at')}</div><div class="k-big">${esc(d.peakHour)}</div>
        ${d.nightOwl ? `<p class="body split">${split(`${Math.round(d.nightOwl)}% of your chats happened late at night.`)}</p>` : ''}`);
    }
    if (d.months) {
      const max = Math.max(...d.months, 1), top = d.months.indexOf(max);
      add('lime', `<div class="k-sm split">${split('Your year, month by month')}</div>
        <div class="chart" role="img" aria-label="Monthly activity, busiest in ${MONTH_NAMES[top]}">${d.months.map((v, i) => `<div class="col${i === top ? ' top' : ''}"><div class="b" style="height:${Math.max(3, (v / max) * 100)}%"></div><span class="m">${MONTHS[i]}</span></div>`).join('')}</div>
        <p class="body split">${split(`${d.busiestMonth || MONTH_NAMES[top]} was your busiest month.`)}</p>`, { chart: true });
    }
    if (d.streak) add('lime', `<div class="k-sm split">${split('Your longest streak')}</div><div class="k-big" data-count="${d.streak}">0</div><p class="body split">${split('days in a row. Your keyboard needs a vacation.')}</p>${sharePill}`);

    if (d.models.length) {
      add('coral', `<h2 class="k-md split">${split('Now for your top models.')}</h2>`);
      const rest = d.models.slice(1).reverse();
      if (rest.length >= 2) {
        add('coral', `<div class="ring"><h2>Top Models</h2><div class="rows">${rest.map((m) => {
          const rank = d.models.indexOf(m) + 1;
          return `<div class="row" data-row><span class="r">${rank}</span><span class="nm">${esc(m.name)}</span>${m.share ? `<span class="v">${Math.round(m.share)}%<small>of chats</small></span>` : ''}</div>`;
        }).join('')}</div></div>`, { rows: true });
      }
      const one = d.models[0];
      add('coral', `<h2 class="k-md split">${split('And your #1 was…')}</h2>
        <div class="scratch interactive" data-scratch><span class="under-n">#1</span><span class="under-t">${esc(one.name)}</span><canvas></canvas></div>
        <button type="button" class="linkish on-ink" data-reveal>Scratch to reveal (or tap here)</button>`, { scratch: true });
      const initial = esc(one.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || '#1');
      add('coral', `<span class="row r" style="border:1px solid var(--ink);border-radius:999px;padding:2px 10px;font-size:12px">1</span><h2 class="k-md split">${split(one.name)}</h2>
        <div class="badge-art">${initial}</div>
        <div class="stats">${one.share ? `<div class="row"><span class="v">${Math.round(one.share)}%</span><span class="nm">of your chats</span></div>` : ''}
        ${d.tried ? `<div class="row"><span class="v">${d.tried}</span><span class="nm">models tried this year</span></div>` : ''}
        ${d.firstModel ? `<div class="row"><span class="v" style="font-size:16px">${esc(d.firstModel)}</span><span class="nm">your first model of 2026</span></div>` : ''}</div>${sharePill}`);
    }

    const lang = d.langs[0] ? d.langs[0].name : d.lang;
    if (lang || d.tools.length) {
      add('lime', `<div class="k-sm split">${split('You spoke mostly')}</div><div class="k-big" style="font-size:clamp(64px,11vw,150px)">${esc(lang || d.tools[0])}</div>
        ${d.tools.length ? `<div class="chips">${d.tools.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}
        ${d.bugs ? `<p class="body split">${split(`And you squashed ${fmt(d.bugs)} bugs along the way.`)}</p>` : ''}`);
    }
    if (d.hardBug || d.error) {
      add('coral', `<div class="k-sm split">${split('Your hardest bug')}</div>${d.hardBug ? `<p class="quote split">${split('“' + d.hardBug + '”')}</p>` : ''}
        ${d.error ? `<p class="body">Most common error: <b style="font-family:'JetBrains Mono',monospace">${esc(d.error)}</b></p>` : ''}`);
    }
    if (d.projects.length || d.shipped) {
      add('mint', `<h2 class="k-md split">${split(d.shipped ? `You shipped ${d.shipped} things this year.` : 'What you built')}</h2>
        ${d.projects.length ? `<div class="stats">${d.projects.map((p) => `<div class="row" data-row><span class="v" style="font-size:clamp(14px,1.6vw,18px)">${esc(p.name)}</span><span class="nm" style="font-size:14px;color:var(--soft)">${esc(p.line || '')}</span></div>`).join('')}</div>` : ''}
        ${d.win ? `<p class="body"><b>Biggest win:</b> ${esc(d.win)}</p>` : ''}`, { rows: true });
    }
    if (d.first || d.longest || d.catchphrase) {
      add('lav', `${d.first ? `<div class="k-sm split">${split(`Your first chat of 2026${d.first.date ? ', ' + d.first.date : ''}:`)}</div><h2 class="k-md split">${split(d.first.topic)}</h2>` : ''}
        ${d.longest ? `<p class="body split">${split(`Your longest conversation${d.longest.n ? ' (' + d.longest.n + ' messages)' : ''} was about ${lowerFirst(d.longest.topic)}.`)}</p>` : ''}
        ${d.catchphrase ? `<p class="body">And you typed <b>“${esc(d.catchphrase)}”</b> more than anything else.</p>` : ''}`);
    }
    if (d.rabbit || d.skill || d.topics.length) {
      add('mint', `${d.rabbit ? `<div class="k-sm split">${split('Rabbit hole of the year')}</div><h2 class="k-md split">${split(d.rabbit)}</h2>` : `<h2 class="k-md split">${split('What was on your mind')}</h2>`}
        ${d.topics.length ? `<div class="chips">${d.topics.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}
        ${d.skill ? `<p class="body">New skill unlocked: <b>${esc(d.skill)}</b></p>` : ''}`);
    }
    if (d.persona) {
      add('lav', `<div class="k-sm">Your dev status</div><h2 class="k-md split">${split(d.persona)}</h2><div class="orb">${icon.moon}</div>
        ${d.blurb ? `<p class="body split">${split(d.blurb)}</p>` : ''}${d.traits.length ? `<div class="chips">${d.traits.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}${sharePill}`);
    }
    if (d.roast || d.prediction) {
      add('coral', `${d.roast ? `<div class="k-sm">A gentle roast</div><p class="quote split">${split(d.roast)}</p>` : ''}
        ${d.prediction ? `<p class="body"><b>2027 prediction:</b> ${esc(d.prediction)}</p>` : ''}`);
    }
    add('lav', summaryHTML(d) + `<div class="end-ctas"><button type="button" class="pill white" data-share>Share my Wrapped</button><button type="button" class="pill ghost" data-replay>Replay</button><a class="pill ghost" href="/wrapped#get">Make your own</a></div>`, { end: true });
    return S;
  }
  function summaryHTML(d) {
    const li = (xs) => xs.slice(0, 5).map((x, i) => `<li>${i + 1} ${esc(x)}</li>`).join('');
    const lang = d.langs[0] ? d.langs[0].name : d.lang;
    return `<div class="summary"><div class="art"><i style="left:-30px;top:-30px;width:220px;height:90px;border:18px solid #2FD3C1"></i><i style="right:-40px;bottom:-40px;width:240px;height:100px;border:18px solid #FF4D6D"></i><i style="left:90px;bottom:10px;width:140px;height:50px;background:#8BD13A;filter:blur(16px)"></i><b>${esc(d.persona || 'My year with AI')}</b></div>
      <div class="grid2"><div><div class="lbl">Top Models</div><ol>${li(d.models.map((m) => m.name)) || '<li>—</li>'}</ol></div><div><div class="lbl">Top Topics</div><ol>${li(d.topics.length ? d.topics : d.tools) || '<li>—</li>'}</ol></div></div>
      <div class="grid2"><div><div class="lbl">${d.messages ? 'Messages Sent' : d.chats ? 'Chats' : d.busiestMonth ? 'Busiest Month' : 'Top Tool'}</div><div class="big2">${esc(d.messages || d.chats ? fmt(d.messages || d.chats) : d.busiestMonth || d.tools[0] || '—')}</div></div><div><div class="lbl">Top Language</div><div class="big2">${esc(lang || '—')}</div></div></div>
      <div class="foot"><span>AI WRAPPED 2026</span><span>V1MODEL.COM/WRAPPED</span></div></div>`;
  }

  /* ------------------------------------------------------------------ player */
  let slides = [], idx = 0, data = null, busy = false;
  const stage = $('#s-stage'), bar = $('#s-bar');
  function openStory(d) {
    data = d; slides = buildSlides(d); idx = 0;
    bar.innerHTML = slides.map(() => '<span><i></i></span>').join('');
    document.body.classList.add('in-story'); $('#story').hidden = false; stage.innerHTML = '';
    show(0, 1, true);
    $('#s-next').focus({ preventScroll: true });
  }
  function closeStory() { $('#story').hidden = true; document.body.classList.remove('in-story'); glow.set('lav'); stage.innerHTML = ''; }
  function show(i, dir, first) {
    if (i < 0 || i >= slides.length || (busy && !first)) return;
    const s = slides[i]; const ink = PAL[s.pal].ink;
    const old = stage.firstElementChild;
    const el = document.createElement('section'); el.className = 'slide'; el.style.setProperty('--ink', ink); el.innerHTML = s.html;
    el.setAttribute('aria-label', `Slide ${i + 1} of ${slides.length}`);
    $('#story').style.setProperty('--ink', ink);
    glow.set(s.pal); if (!first) { glow.pulse(); warp(ink); }
    [...bar.children].forEach((b, k) => (b.firstChild.style.width = k < i ? '100%' : k === i ? '100%' : '0%'));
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
      const words = el.querySelectorAll('.split .w');
      if (words.length) tl.from(words, { opacity: 0, y: 26, filter: 'blur(8px)', duration: 0.6, stagger: 0.035, ease: 'power3.out' }, 0);
      const others = el.querySelectorAll('.k-big, .chips, .stats, .ring, .scratch, .badge-art, .orb, .summary, .share-pill, .units, .end-ctas, .chart');
      if (others.length) tl.from(others, { opacity: 0, y: 30, scale: 0.96, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, 0.15);
      el.querySelectorAll('[data-row]').forEach((r, k) => tl.from(r, { opacity: 0, x: -20, duration: 0.5, ease: 'power2.out' }, 0.5 + k * 0.35));
      if (s.chart) tl.from(el.querySelectorAll('.chart .b'), { scaleY: 0, duration: 0.8, stagger: 0.05, ease: 'power3.out' }, 0.3);
      el.querySelectorAll('[data-count]').forEach((n) => countUp(n, +n.dataset.count, tl));
      setTimeout(done, 1600);
    } else {
      el.querySelectorAll('[data-count]').forEach((n) => (n.textContent = fmt(+n.dataset.count)));
      done();
    }
  }
  function countUp(n, to, tl) {
    const o = { v: 0 };
    tl.to(o, { v: to, duration: 1.4, ease: 'power3.out', onUpdate: () => (n.textContent = fmt(o.v)) }, 0.2);
  }
  function wire(el, s) {
    el.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', shareImage));
    const rp = el.querySelector('[data-replay]'); if (rp) rp.addEventListener('click', () => show(0, -1));
    if (s.units) {
      el.querySelectorAll('[data-u]').forEach((b) => b.addEventListener('click', () => {
        const u = s.units[+b.dataset.u];
        el.querySelectorAll('[data-u]').forEach((x) => x.setAttribute('aria-pressed', x === b));
        el.querySelector('[data-cap]').textContent = u.cap;
        const n = el.querySelector('[data-count]');
        if (hasGsap && !reduced) { const o = { v: 0 }; gsap.to(o, { v: u.v, duration: 0.9, ease: 'power3.out', onUpdate: () => (n.textContent = fmt(o.v)) }); }
        else n.textContent = fmt(u.v);
      }));
    }
    if (s.scratch) setupScratch(el);
  }
  function setupScratch(el) {
    const box = el.querySelector('[data-scratch]'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
    const reveal = () => { if (box.dataset.done) return; box.dataset.done = 1; if (hasGsap && !reduced) gsap.to(cv, { opacity: 0, duration: 0.5 }); else cv.style.opacity = 0; glow.pulse(); };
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
  });
  let tx = null; // swipe on phones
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
    col(110, 760, 'Top Models', data.models.map((m) => m.name)); col(580, 760, 'Top Topics', data.topics.length ? data.topics : data.tools);
    const big = (x, y, t, v) => { c.fillStyle = '#9A9AA4'; c.font = '600 30px Figtree'; c.fillText(t, x, y); c.fillStyle = '#F7948B'; c.font = '62px "Krona One"'; c.fillText(clip(c, v, 420), x, y + 80); };
    big(110, 1240, data.messages ? 'Messages Sent' : data.chats ? 'Chats' : data.busiestMonth ? 'Busiest Month' : 'Top Tool', data.messages || data.chats ? fmt(data.messages || data.chats) : data.busiestMonth || data.tools[0] || '—');
    big(580, 1240, 'Top Language', (data.langs[0] && data.langs[0].name) || data.lang || '—');
    if (data.roast) { c.fillStyle = '#C9C9D1'; c.font = 'italic 500 34px Figtree'; c.textAlign = 'center'; wrapText(c, '“' + data.roast + '”', W / 2, 1480, 860, 46); }
    c.textAlign = 'center'; c.fillStyle = '#F7948B'; c.font = '800 32px Figtree'; c.fillText('V1MODEL.COM/WRAPPED', W / 2, 1760);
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

  if (location.hash === '#demo') openStory(normalize(DEMO));
})();
