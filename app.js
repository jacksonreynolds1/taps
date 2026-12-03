(() => {
'use strict';

const KEY = 'taps.v1';
const DAY = 864e5;
const MAX_NEW = 3;   // plans still being learned at once
const GOAL = 5;
const ENOUGH = 3;

/* ---------- starter ideas ---------- */

const IDEAS = [
  ['Morning', [
    ['my alarm goes off', 'put both feet on the floor'],
    ['my feet touch the floor', 'drink the glass of water by my bed'],
    ['I finish brushing my teeth', 'splash my face with cold water'],
    ['I switch the kettle on', "write today's one main task on a sticky note"],
    ['I pour my coffee', 'open my calendar and read today'],
    ['I pick up my keys', 'check my bag for the three things I need'],
  ]],
  ['Work and focus', [
    ['I sit down at my desk', 'write the next action on paper before opening anything'],
    ['I open my laptop', "close every tab left from yesterday"],
    ['I open a new tab mid-task', 'say out loud what I was doing'],
    ['a meeting ends', 'write down the one thing I owe someone'],
    ['I finish a task', 'tick it off and read the next line of my list'],
    ['I close my laptop for lunch', 'leave my phone on the desk'],
    ['I hit send on an email', 'close the mail tab'],
  ]],
  ['Study', [
    ['I sit down in the library', 'zip my phone into my bag'],
    ['I open a textbook', 'write one question I want answered'],
    ['I finish a page of notes', 'close the book and say the main point aloud'],
    ['a lecture ends', 'write three lines from memory'],
    ['I see a term I don’t know', 'add it to my list'],
    ['I get marked work back', 'read the comments before the grade'],
  ]],
  ['Health', [
    ['I walk into the kitchen', 'fill my water bottle'],
    ['I put my plate in the sink', 'take my vitamins'],
    ['I sit down to eat', 'put my phone face down across the room'],
    ['I pick up my toothbrush at night', 'floss one tooth'],
    ['my lunch alarm rings', 'stand up and step outside'],
    ['I open the fridge', 'take the fruit out first'],
  ]],
  ['Fitness', [
    ['I take my shoes off at home', 'change into my gym kit'],
    ['I tie my trainers', 'walk out the front door'],
    ['the kettle starts boiling', 'do five squats'],
    ['I walk past the pull-up bar', 'do one pull-up'],
    ['I finish my last set', 'write the weights in my log'],
    ['I zip up my bag at night', 'put my gym kit by the door'],
  ]],
  ['Evening and sleep', [
    ['I put my fork down after dinner', "set out tomorrow's clothes"],
    ['my wind-down alarm rings', 'plug my phone in outside the bedroom'],
    ['I plug my phone in', 'pick up my book'],
    ['I get into bed', 'read one page'],
    ['I turn off my desk lamp', "write tomorrow's first task on a sticky note"],
  ]],
  ['Phone and distraction', [
    ['I unlock my phone', 'say what I picked it up for'],
    ['I see a feed load', 'close the app and open my to-do list'],
    ['I sit down on the sofa', 'put my phone on the shelf'],
    ['a notification lights up while I work', 'turn the phone face down'],
    ['I catch my thumb scrolling', 'lock the phone and stand up'],
  ]],
  ['Thinking clearly', [
    ["I hear myself say 'later'", 'name a specific time or trigger now'],
    ["a task takes under 5 minutes and I'm not rushed", 'do it right away'],
    ['I think of something I need to do', 'write it in my to-do app'],
    ['I give a time estimate', 'check how long it took last time, or add 15 min'],
    ["I set a goal I've already stalled on", 'turn it into a plan here'],
    ["I hear myself say 'obviously'", 'ask what would change my mind'],
    ["I say 'I bet'", 'put a number on it'],
    ["I say 'that's weird'", 'write down what I expected instead'],
    ['someone disagrees with me', 'repeat their point back before answering'],
  ]],
  ['People', [
    ['someone tells me their name', 'say it back to them'],
    ['I hang up a call', 'write down anything I promised'],
    ['I walk in the front door', 'say hello before touching my phone'],
    ["a friend's name comes up", 'send them one line'],
    ['I read a message I can’t answer yet', 'set a reminder before closing it'],
  ]],
  ['Money and admin', [
    ['a letter lands on the mat', 'open it before I put it down'],
    ['I reach a checkout page', 'add it to my 48-hour list and close the tab'],
    ['my pay notification arrives', 'open my banking app and check the balance'],
    ['a form or bill arrives by email', 'flag it and put ten minutes in my calendar'],
  ]],
  ['Fallbacks', [
    ["I've slept through my alarm", 'do only the first step of my morning'],
    ['I see rain when I’m due to run', 'put my jacket on and do ten minutes'],
    ["I see yesterday's box unticked", 'do the two-minute version today'],
    ['I unpack in a new place', "set out tomorrow's kit"],
    ['I get interrupted mid-task', 'write one line on where I was'],
  ]],
];

const STARTER_ROUTINES = [
  ['Wake-up', [
    ['my alarm goes off', 'put both feet on the floor'],
    ['', 'drink the glass of water by my bed'],
    ['', 'splash my face with cold water'],
    ['', 'open the curtains'],
  ]],
  ['Start of work', [
    ['I sit down at my desk', 'put my phone in the drawer'],
    ['', "write today's main task on paper"],
    ['', 'open only what that task needs'],
  ]],
  ['Wind-down', [
    ['my wind-down alarm rings', 'plug my phone in outside the bedroom'],
    ['', "set out tomorrow's clothes"],
    ['', 'get into bed and read one page'],
  ]],
];

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const byCreated = (a, b) => a.created - b.created;

/* ---------- storage ---------- */

function blank() { return { v: 2, taps: [], routines: [], lastReview: null }; }

function cleanTap(t) {
  if (!t || typeof t.will !== 'string') return null;
  return {
    id: typeof t.id === 'string' ? t.id : uid(),
    when: typeof t.when === 'string' ? t.when.slice(0, 300) : '',
    will: t.will.slice(0, 300),
    why: typeof t.why === 'string' ? t.why.slice(0, 1000) : '',
    status: ['active', 'paused', 'archived'].includes(t.status) ? t.status : 'paused',
    created: Number(t.created) || Date.now(),
    routine: typeof t.routine === 'string' ? t.routine : null,
    after: typeof t.after === 'string' ? t.after : null,
    // A fallback is a branch marked as "if this goes wrong". It can rejoin the routine at a later step.
    fallback: t.fallback === true,
    rejoin: typeof t.rejoin === 'string' ? t.rejoin : null,
    // run: logged by "I ran the whole routine", so a whole run can be undone together.
    reps: Array.isArray(t.reps) ? t.reps.filter(r => r && r.at).map(r => {
      const o = { at: Number(r.at), kind: r.kind === 'imagined' ? 'imagined' : 'real' };
      if (r.run === true) o.run = true;
      return o;
    }) : [],
    reviews: Array.isArray(t.reviews) ? t.reviews.filter(r => r && r.at).map(r => ({ at: Number(r.at), result: String(r.result) })) : [],
  };
}

function cleanRoutine(r) {
  if (!r || typeof r.id !== 'string') return null;
  return { id: r.id, name: String(r.name || 'Routine').slice(0, 60), created: Number(r.created) || Date.now() };
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && Array.isArray(raw.taps)) {
      return {
        v: 2,
        taps: raw.taps.map(cleanTap).filter(Boolean),
        routines: (Array.isArray(raw.routines) ? raw.routines : []).map(cleanRoutine).filter(Boolean),
        lastReview: Number(raw.lastReview) || null,
      };
    }
  } catch (e) { /* fall through to a fresh state */ }
  return blank();
}

let state = load();
let view = 'plans';
let session = null;      // weekly review in progress
let sheetClosed = null;  // callback after the sheet closes

const byId = id => state.taps.find(t => t.id === id);
const routineById = id => state.routines.find(r => r.id === id);
const parentOf = t => (t.after ? byId(t.after) : undefined);
const kidsOf = t => state.taps.filter(k => k.after === t.id);
const active = () => state.taps.filter(t => t.status === 'active');
const lastResult = t => (t.reviews.length ? t.reviews[t.reviews.length - 1].result : null);
// Plans that haven't yet been confirmed as working at a weekly review.
const learning = () => active().filter(t => lastResult(t) !== 'worked');

// A linked step has no trigger of its own: the step before it is the trigger.
function whenOf(t) {
  if (t.when) return t.when;
  const p = parentOf(t);
  return p ? 'I ' + p.will : 'the step before is done';
}

function descendants(t, seen = new Set()) {
  kidsOf(t).forEach(k => { if (!seen.has(k.id)) { seen.add(k.id); descendants(k, seen); } });
  return seen;
}

// Keep links valid: a step can only follow a plan that exists and sits in the same routine.
function normalize() {
  state.taps.forEach(t => {
    if (t.routine && !routineById(t.routine)) t.routine = null;
  });
  state.taps.forEach(t => {
    if (!t.after) return;
    const p = byId(t.after);
    let loop = false;
    for (let x = p, i = 0; x && i < 200; x = parentOf(x), i++) if (x === t) { loop = true; break; }
    if (!p || loop || p.routine !== t.routine) {
      if (!t.when) t.when = p && !loop ? 'I ' + p.will : 'the step before is done';
      t.after = null;
    }
  });
  // A fallback hangs off a step and has its own trigger. It can only rejoin further down from that step.
  state.taps.forEach(t => {
    if (t.fallback && !(t.after && t.when)) t.fallback = false;
    if (!t.fallback) { t.rejoin = null; return; }
    if (!t.rejoin) return;
    const j = byId(t.rejoin);
    if (!j || j === t || j.routine !== t.routine || !descendants(byId(t.after)).has(j.id) || descendants(t).has(j.id)) t.rejoin = null;
  });
}

function save() {
  normalize();
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { toast("Couldn't save on this device. Export a backup from More."); }
}

normalize();

function reviewAnchor() {
  if (state.lastReview) return state.lastReview;
  const a = active();
  return a.length ? Math.min(...a.map(t => t.created)) : null;
}
function reviewDue() {
  const a = reviewAnchor();
  return a !== null && active().length > 0 && Date.now() - a >= 7 * DAY;
}

/* ---------- hints ---------- */

// Ignore anything inside quotation marks, so "when I hear myself say 'later'" isn't flagged.
const unquote = s => (' ' + s.toLowerCase()).replace(/(\s)["'“‘][^"'“”‘’]*["'”’](?=[\s.,;!?]|$)/g, '$1');

function triggerHint(raw) {
  const s = unquote(raw);
  if (s.trim().length < 3) return '';
  if (/\b(i feel|i'm feeling|feeling|feel like|tired|sleepy|bored|stressed|anxious|sad|angry|upset|nervous|lazy|overwhelmed|motivated|unmotivated|in the mood|energy|energetic|distracted|procrastinat\w*|tempted|i want to|i remember|i have time|i get a chance|free time)\b/.test(s))
    return "That's a feeling or a state of mind, and those are easy to miss in the moment. What would you see, hear or touch right then? A door closing, an alarm, sitting down at your desk.";
  if (/\b(alarm|timer|reminder|bell|notification)\b/.test(s)) return '';
  if (/\b(later|soon|sometime|some point|eventually|whenever|tomorrow|tonight|this week|next week|every day|each day|daily|(before|after|by|around|about) \d{1,2}\b(?!\s*min))/.test(s))
    return "That's a stretch of time, not a moment, so nothing sets it off. What happens right at that point? For example: when I close my laptop for lunch.";
  if (/\b(at )?\d{1,2}([:.]\d\d)?\s?(am|pm|o'clock)\b|\b\d{1,2}:\d\d\b|\b(in the|every) (morning|afternoon|evening)\b|\bat night\b/.test(s))
    return 'Clock times slide past unnoticed. Tie it to something that happens then, or set an alarm and make the alarm the trigger.';
  return '';
}

function actionHint(raw) {
  const s = unquote(raw);
  if (s.trim().length < 3) return '';
  if (/\b(not|don't|dont|won't|wont|stop|avoid|never|quit|resist)\b/.test(s))
    return "That's something to avoid. A plan needs something to do. What will you do instead at that moment?";
  if (/\b(work on|finish|complete|study|revise|exercise|work out|workout|clean|tidy|organi[sz]e|practi[sc]e|meditate|go to the gym|go for a run|learn|be more|try to|get better|focus|for (an?|one|two|\d+) (hours?|minutes|mins?)\b|\d+ (pages|chapters|reps|km|miles))\b/.test(s)
      || s.trim().split(/\s+/).length > 14 || /\b(and then|, then)\b/.test(s))
    return "That looks like the whole job. What's the first physical movement, something under a minute? If there's more to do, make it the next step.";
  return '';
}

/* ---------- pieces ---------- */

const sentence = t =>
  `<p class="tap-when"><span class="kw">When</span> ${esc(t.when || whenOf(t))},</p>` +
  `<p class="tap-will"><span class="kw">I will</span> ${esc(t.will)}.</p>`;

const pips = n => `<span class="pips" aria-hidden="true">${Array.from({ length: GOAL }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`;

// A plain row, for the paused and archive lists.
const tapRow = t => `<button class="row" data-a="open" data-id="${t.id}">${sentence(t)}</button>`;

/* ---------- strip map ---------- */

const COL0 = 16;   // x of the main line
const STOP = 46;   // y of a stop inside its row's drawing
const RAD = 11;

// The step that carries the line on: the oldest follower that uses the step before as its trigger.
const contOf = (t, pool) => pool.filter(k => k.after === t.id && !k.when).sort(byCreated)[0];

// Lay a group of plans out as rows. Each row knows which lines pass it and how its own stop is joined.
function stripRows(pool) {
  const rows = [];
  const walk = (t, col, pass, kind, dot) => {
    const kids = pool.filter(k => k.after === t.id).sort(byCreated);
    const cont = contOf(t, pool);
    const own = kids.filter(k => k.when);
    const joins = k => !!cont && k.rejoin === cont.id;
    // Branches first, then fallbacks. A fallback that rejoins at the very next step goes last, so its line can.
    const spurs = [
      ...own.filter(k => !k.fallback),
      ...kids.filter(k => !k.when && k !== cont),
      ...own.filter(k => k.fallback && !joins(k)),
      ...own.filter(k => k.fallback && joins(k)),
    ];
    rows.push({ t, col, pass, kind, dot, down: spurs.length > 0 || !!cont, cont: cont ? cont.id : null });
    spurs.forEach((k, i) => {
      const more = i < spurs.length - 1 || !!cont;
      walk(k, col + 1, [...pass, more ? (dot ? 2 : 1) : 0], k.fallback ? 'fallback' : k.when ? 'branch' : 'also', !!k.fallback);
    });
    if (cont) walk(cont, col, pass, 'then', dot);
  };
  pool.filter(t => !pool.includes(parentOf(t))).sort(byCreated).forEach(t => walk(t, 0, [], 'root', false));

  // Draw a fallback's way back only when it lands on the row right below it. Otherwise say it in words.
  const at = id => rows.findIndex(r => r.t.id === id);
  rows.forEach(r => {
    if (r.kind !== 'fallback' || !r.t.rejoin) return;
    const j = at(r.t.rejoin);
    if (j < 0) return;
    let end = r;
    while (end.cont) end = rows[at(end.cont)];
    const to = rows[j];
    if (rows[j - 1] === end && !end.down && end.col === to.col + 1 && !to.join) { end.ret = true; to.join = true; }
    else r.note = to.t.will;
  });
  return rows;
}

function stopMark(x, n, off) {
  const full = n >= GOAL;
  let s = `<circle class="st${full ? ' full' : ''}" cx="${x}" cy="${STOP}" r="${RAD}"/>`;
  if (n > 0 && !full) {
    const q = (RAD - 4) / 2;
    s += `<circle class="pie" cx="${x}" cy="${STOP}" r="${q}" stroke-width="${q * 2}" stroke-dasharray="${(n / GOAL * 2 * Math.PI * q).toFixed(2)} 99" transform="rotate(-90 ${x} ${STOP})"/>`;
  }
  return off ? `<g class="off">${s}</g>` : s;
}

// One routine (or the loose plans) as a line running down the left, with a stop for each step.
function strip(pool, cls, extra = '') {
  const rows = stripRows(pool);
  const deep = Math.max(0, ...rows.map(r => r.col));
  const gap = deep <= 3 ? 40 : deep <= 5 ? 28 : 20;
  const x = c => COL0 + c * gap;
  const w = x(deep) + RAD + 3;
  const ln = (c, y1, y2, dot) => `<line class="${dot ? 'dt' : 'ln'}" x1="${x(c)}" y1="${y1}" x2="${x(c)}" y2="${y2}"/>`;
  const html = rows.map(r => {
    const { t, col } = r;
    let g = '';
    r.pass.forEach((p, c) => { if (p) g += ln(c, 0, '100%', p === 2); });
    if (r.kind === 'then') g += ln(col, 0, STOP, r.dot);
    else if (col > 0) g += `<path class="${r.dot ? 'dt' : 'ln'}" d="M${x(col - 1)} 0L${x(col)} ${gap}V${STOP}"/>`;
    if (r.join) g += `<path class="dt" d="M${x(col + 1)} 0L${x(col)} ${gap}"/>`;
    if (r.down || r.ret) g += ln(col, STOP, '100%', r.dot);
    const off = t.status === 'paused';
    const n = t.reps.length;
    g += stopMark(x(col), n, off);
    const kick = r.kind === 'then' || r.kind === 'also' ? 'then'
      : r.kind === 'fallback' ? 'If ' + t.when : 'When ' + whenOf(t);
    const label = `${kick}, ${t.will}. ${off ? 'Paused' : n >= GOAL ? 'Rehearsed' : `${n} of ${GOAL} reps`}.`;
    return `<button class="stop${col ? ' spur' : ''}${off ? ' off' : ''}" data-a="open" data-id="${t.id}" style="padding-left:${x(col) + 28}px" aria-label="${esc(label)}">` +
      `<svg class="rail" width="${w}" aria-hidden="true">${g}</svg>` +
      `<span class="kick">${esc(kick)}${off ? ' · paused' : ''}</span><span class="act">${esc(t.will)}</span>` +
      (r.note ? `<span class="rej">Rejoins at “${esc(r.note)}”</span>` : '') + `</button>`;
  }).join('');
  return `<div class="strip ${cls}">${html}${extra}</div>`;
}

const addRow = (rid, empty) => (empty ? `<p class="none">No steps yet.</p>` : '') +
  `<button class="stop add" data-a="step" data-id="${rid}"><svg class="rail" width="30" aria-hidden="true"><circle cx="${COL0}" cy="24" r="8"/><path d="M${COL0} 20v8M${COL0 - 4} 24h8"/></svg><span class="act">Add step</span></button>`;

function flat(pool) {
  const out = [];
  const walk = t => { out.push(t); pool.filter(k => k.after === t.id).sort((a, b) => a.created - b.created).forEach(walk); };
  pool.filter(t => !pool.includes(parentOf(t))).forEach(walk);
  return out;
}

const routineSteps = id => active().filter(t => t.routine === id).sort(byCreated);
// What a routine shows: paused steps stay in place, dimmed, so the shape of the routine is always visible.
const routineShown = id => state.taps.filter(t => t.routine === id && t.status !== 'archived').sort(byCreated);

// The main line of a routine: every stop drawn on the line itself, not on a branch or fallback.
function mainLine(rid) {
  const pool = routineShown(rid), out = [];
  pool.filter(t => !pool.includes(parentOf(t))).forEach(t => {
    for (let i = 0; t && i < 500; i++) { out.push(t); t = contOf(t, pool); }
  });
  return out;
}

function reviewOrder() {
  const out = [];
  state.routines.forEach(r => out.push(...flat(routineSteps(r.id))));
  out.push(...flat(active().filter(t => !t.routine)));
  return out;
}

const ideaRow = (d, c, i) => `<button class="row" data-a="idea" data-c="${c}" data-i="${i}">${sentence({ when: d[0], will: d[1] })}</button>`;

function ideaIndex() {
  const chev = `<span class="chev">›</span>`;
  return `<h2>Ideas by area</h2><div class="list">` +
    IDEAS.map((c, i) => `<button class="row line cat" data-a="cat" data-c="${i}">${esc(c[0])}<small>${c[1].length} ${chev}</small></button>`).join('') +
    `</div><h2>Ready-made routines</h2><div class="list">` +
    STARTER_ROUTINES.map((r, i) => `<button class="row line cat" data-a="sroutine" data-i="${i}">${esc(r[0])}<small>${plural(r[1].length, 'step')} ${chev}</small></button>`).join('') +
    `</div>`;
}

const RESULTS = {
  worked: 'It worked',
  nofire: "The trigger didn't fire",
  noact: "Noticed, didn't act",
  nochance: "Didn't come up",
};

/* ---------- views ---------- */

function render() {
  const main = $('#main');
  main.innerHTML = view === 'plans' ? plansView() : view === 'review' ? reviewView() : moreView();
  $('#cta').hidden = view !== 'plans';
  document.querySelectorAll('#tabs button').forEach(b => {
    if (b.dataset.tab === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  $('#due-dot').hidden = !reviewDue();
}

function plansView() {
  const a = active();
  const paused = state.taps.filter(t => t.status === 'paused');
  const archived = state.taps.filter(t => t.status === 'archived');
  let h = `<h1>Plans</h1>`;

  if (!state.taps.length && !state.routines.length) {
    return h + `<p class="sub">When this happens, I will do that.</p>
      <p class="body" style="margin-top:26px">A plan ties one clear moment to one small action. Chain a few together and you have a routine. Start with one thing you keep meaning to do.</p>` + ideaIndex();
  }

  const bits = [];
  if (state.routines.length) bits.push(plural(state.routines.length, 'routine'));
  bits.push(a.length ? `${a.length} active` : 'none active');
  if (paused.length) bits.push(`${paused.length} paused`);
  h += `<p class="sub">${bits.join(' · ').replace(/^n/, 'N')}</p>`;

  if (reviewDue()) h += `<p class="note go">Weekly review is due. <button data-a="tab" data-tab="review">Do it now</button></p>`;
  const l = learning().length;
  if (l > MAX_NEW) h += `<p class="note">${l} plans aren't working yet. About three new ones at a time is what sticks. Let these run to the next review before adding more, or pause a few.</p>`;

  state.routines.forEach((r, i) => {
    const steps = routineShown(r.id);
    h += `<div class="rhead"><button class="rname" data-a="routine" data-id="${r.id}"><span>${esc(r.name)}</span></button></div>` +
      strip(steps, 'c' + (i % 5 + 1), addRow(r.id, !steps.length));
  });

  const loose = a.filter(t => !t.routine);
  if (loose.length) h += `<h2 class="lhead">${state.routines.length ? 'On their own' : 'Active'}</h2>${strip(loose, 'c0')}`;
  else if (!state.routines.length) h += `<p class="body" style="margin-top:26px">Nothing active. Make a paused plan active, or add a new one.</p>`;

  const loosePaused = paused.filter(t => !t.routine);
  if (loosePaused.length) h += `<details${a.length ? '' : ' open'}><summary>Paused · ${loosePaused.length}</summary><div class="list">${loosePaused.map(tapRow).join('')}</div></details>`;
  if (archived.length) h += `<details><summary>Archive · ${archived.length}</summary><div class="list">${archived.map(tapRow).join('')}</div></details>`;
  return h;
}

function reviewView() {
  const a = active();
  if (session && session.done) {
    const r = session.results;
    const n = k => r.filter(x => x === k).length;
    const parts = [];
    if (n('worked')) parts.push(`${n('worked')} worked`);
    if (n('nofire')) parts.push(`${n('nofire')} didn't fire`);
    if (n('noact')) parts.push(`${n('noact')} noticed but not acted on`);
    if (n('nochance')) parts.push(`${n('nochance')} didn't come up`);
    return `<h1>Done</h1><p class="sub">${parts.join(' · ')}</p>
      <p class="body" style="margin-top:26px">Next review around <b>${fmtDate(Date.now() + 7 * DAY)}</b>. Anything you changed needs a few fresh reps first.</p>
      <div style="margin-top:26px"><button class="btn" data-a="rv-finish">Back to plans</button></div>`;
  }
  if (session) return reviewStep();

  let h = `<h1>Review</h1>`;
  if (!a.length) return h + `<p class="sub">Nothing to review yet.</p><p class="body" style="margin-top:26px">Once you have an active plan, come back here each week to check whether it's firing.</p>`;
  const due = reviewDue();
  const next = reviewAnchor() + 7 * DAY;
  h += `<p class="sub">${due ? 'Due now' : `Next due ${fmtDate(next)}`}${state.lastReview ? ` · last done ${fmtDate(state.lastReview)}` : ''}</p>
    <p class="body" style="margin-top:26px">Once a week, go through each active plan and say what happened. A plan that fails is telling you which half to fix: the trigger or the action. In a routine, the first step that fails is the one to fix.</p>
    <div style="margin-top:26px"><button class="btn${due ? ' primary' : ''}" data-a="rv-start">${due ? 'Start review' : 'Review early'}</button></div>
    <p class="body" style="margin-top:14px;font-size:14px">${plural(a.length, 'plan')}, a few seconds each.</p>`;
  return h;
}

function reviewStep() {
  const t = byId(session.queue[session.i]);
  const r = t.routine && routineById(t.routine);
  const head = `<p class="step">${session.i + 1} of ${session.queue.length}${r ? ` · ${esc(r.name)}` : ''}</p><div class="big">${sentence(t)}</div>`;
  const last = session.i === session.queue.length - 1;
  const nextBtn = (label, cls = '') => `<button class="btn ${cls}" data-a="rv-next">${label || (last ? 'Finish' : 'Next')}</button>`;

  if (!session.picked) {
    const opt = (k, title, sub) => `<button class="opt" data-a="rv-pick" data-k="${k}"><b>${title}</b><small>${sub}</small></button>`;
    return head + `<p class="q">How did it go this week?</p><div class="list">` +
      opt('worked', 'It worked', 'The moment came and I did it.') +
      opt('nofire', "The trigger didn't fire", 'The moment came and went without me noticing.') +
      opt('noact', "I noticed, but didn't act", 'I caught the moment and let it pass.') +
      opt('nochance', "It didn't come up", 'The situation never happened this week.') +
      `</div><button class="link center" data-a="rv-quit">Stop review</button>`;
  }

  const k = session.picked;
  const linked = !t.when && parentOf(t);
  let fix, acts;
  if (k === 'worked') {
    fix = r ? "Keep it running. This link holds, so the routine can take one more step after it."
            : "Keep it running. If it happens without thinking now, archive it and free the slot for another.";
    acts = nextBtn(last ? 'Keep it and finish' : 'Keep it', 'primary') + (r ? '' : `<button class="btn" data-a="rv-archive">It's a habit now. Archive it.</button>`);
  } else if (k === 'nofire') {
    fix = linked ? "This step hangs off the one before it. If that one didn't happen, fix that one. If it did, the hand-off isn't catching: rehearse the two together from zero."
                 : "The cue isn't catching. Make it something you physically see, hear or touch, then rehearse it again from zero.";
    acts = `<button class="btn primary" data-a="rv-edit" data-f="when">Change the trigger</button><button class="btn" data-a="rv-reset">Same trigger, rehearse again</button>` + `<button class="link center" data-a="rv-next">Leave it as is</button>`;
  } else if (k === 'noact') {
    fix = "The action is too big for that moment. Shrink it to the first physical movement, something that takes under a minute. If one thing keeps getting in the way, give it a fallback.";
    acts = `<button class="btn primary" data-a="rv-edit" data-f="will">Shrink the action</button>` + `<button class="link center" data-a="rv-next">Leave it as is</button>`;
  } else {
    fix = "Nothing to fix. If it keeps not coming up, the trigger is too rare to practise. A daily action needs a trigger that happens daily.";
    acts = nextBtn('', 'primary') + `<button class="btn" data-a="rv-edit" data-f="when">Change the trigger</button>`;
  }
  return head + `<p class="verdict">${esc(RESULTS[k])}</p><p class="fix">${fix}</p><div class="stack">${acts}</div>`;
}

function moreView() {
  const chev = `<span class="chev">›</span>`;
  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return `<h1>More</h1>
    <h2>Help</h2><div class="list">
      <button class="row line" data-a="how">How this works ${chev}</button>
      <button class="row line" data-a="shortcuts">Fire a plan from Shortcuts ${chev}</button>
      <button class="row line" data-a="ideas">Starter ideas ${chev}</button>
    </div>
    <h2>Backup</h2><div class="list">
      <button class="row line" data-a="export">Export backup <small>${plural(state.taps.length, 'plan')}</small></button>
      <button class="row line" data-a="import">Import backup ${chev}</button>
    </div>
    <p class="body" style="margin-top:16px;font-size:14px">Your plans live on this phone only. No account, nothing uploaded. Export now and then so a lost phone doesn't lose them.</p>
    ${standalone ? '' : `<p class="body" style="font-size:14px">To install: open this page in Safari, tap Share, then Add to Home Screen.</p>`}`;
}

/* ---------- sheet ---------- */

function openSheet(html, tall) {
  const s = $('#sheet'), sc = $('#scrim');
  s.innerHTML = html;
  s.className = (tall ? 'tall' : '') + (s.classList.contains('on') ? ' on' : '');
  s.hidden = sc.hidden = false;
  s.scrollTop = 0;
  void s.offsetHeight;
  s.classList.add('on'); sc.classList.add('on');
}

function closeSheet() {
  const s = $('#sheet'), sc = $('#scrim');
  if (s.hidden) return;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  s.classList.remove('on'); sc.classList.remove('on');
  form = null;
  const cb = sheetClosed; sheetClosed = null;
  setTimeout(() => { if (!s.classList.contains('on')) { s.hidden = sc.hidden = true; s.innerHTML = ''; } }, 270);
  if (cb) cb();
}

const bar = (title, left = '', right = `<button class="link" data-a="close">Done</button>`) =>
  `<div class="bar">${left || '<span class="spacer"></span>'}<h3>${title}</h3>${right || '<span class="spacer"></span>'}</div>`;

/* ---------- add / edit ---------- */

let form = null; // { id, routine, after, linked, whenText, fallback, rejoin }

function formSheet(opts = {}) {
  const t = opts.id ? byId(opts.id) : null;
  form = {
    id: t ? t.id : null,
    routine: t ? t.routine || '' : opts.routine || '',
    after: t ? t.after || '' : opts.after || '',
    whenText: t ? t.when : opts.when || '',
    fallback: t ? !!t.fallback : !!opts.fallback,
    rejoin: t ? t.rejoin || '' : '',
  };
  form.linked = t ? !!(t.after && !t.when) : !!(form.after && !opts.fallback && !opts.when);
  const will = t ? t.will : opts.will || '';
  const why = t ? t.why : '';
  const crowded = !t && learning().length >= MAX_NEW;
  const title = t ? 'Edit plan' : form.fallback ? 'New fallback' : form.after ? 'Next step' : 'New plan';

  openSheet(
    bar(title, `<button class="link" data-a="close">Cancel</button>`, '') +
    `<label class="pick"><span>Routine</span><select id="f-routine"></select></label>
     <input class="textin" id="f-rname" maxlength="60" placeholder="Routine name, e.g. Wake-up" hidden>
     <label class="pick" id="f-after-wrap"><span>Follows</span><select id="f-after"></select></label>
     <label class="pick" id="f-fb-wrap"><span>This is a fallback</span><input type="checkbox" class="switch" id="f-fb"></label>
     <label class="pick" id="f-rejoin-wrap"><span>Rejoins at</span><select id="f-rejoin"></select></label>
     <div class="field" id="f-when-wrap"></div>
     <div class="field"><label for="f-will">I will</label>
       <textarea id="f-will" rows="1" maxlength="300" enterkeyhint="done" autocapitalize="none" placeholder="${form.fallback ? 'do only the first step' : 'fill my water bottle'}">${esc(will)}</textarea>
       <p class="hint" id="h-will" hidden></p></div>
     ${crowded ? `<label class="check"><input type="checkbox" id="f-paused"${form.routine || form.after ? '' : ' checked'}> Start paused. ${plural(learning().length, 'plan')} ${learning().length === 1 ? "isn't" : "aren't"} working yet.</label>` : ''}
     <div style="margin-top:18px"><button class="btn primary" data-a="save" id="f-save">${t ? 'Save' : 'Save plan'}</button></div>
     <details class="why"${why ? ' open' : ''}><summary>Why it matters (optional)</summary>
       <textarea id="f-why" rows="2" maxlength="1000" placeholder="For you to look back on. Kept out of the plan itself.">${esc(why)}</textarea></details>
     ${!t && !will ? `<div id="f-ideas"><button class="link" data-a="ideas">Browse starter ideas</button></div>` : ''}`,
    true);
  drawPickers(); drawWhen();
  grow($('#f-will'));
  updateForm();
  const f = $('#f-' + (opts.focus || 'when')) || $('#f-will');
  f.focus({ preventScroll: true });
  f.setSelectionRange(f.value.length, f.value.length);
}

function drawPickers() {
  const rs = $('#f-routine');
  rs.innerHTML = `<option value="">None</option>` +
    state.routines.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('') +
    `<option value="__new">New routine…</option>`;
  rs.value = form.routine;
  $('#f-rname').hidden = form.routine !== '__new';

  const self = form.id ? byId(form.id) : null;
  const banned = self ? descendants(self) : new Set();
  const rid = form.routine || null;
  const picked = form.after ? byId(form.after) : null;
  let cands = rid && rid !== '__new'
    ? state.taps.filter(t => t.routine === rid && t.status !== 'archived').sort((a, b) => a.created - b.created)
    : [];
  if (picked && !cands.includes(picked)) cands.unshift(picked);
  cands = cands.filter(t => t !== self && !banned.has(t.id));
  const as = $('#f-after');
  const cut = s => (s.length > 34 ? s.slice(0, 33) + '…' : s);
  as.innerHTML = `<option value="">Nothing (own trigger)</option>` + cands.map(t => `<option value="${t.id}">${esc(cut(t.will))}</option>`).join('');
  if (!cands.some(t => t.id === form.after)) { form.after = ''; form.linked = false; }
  as.value = form.after;
  $('#f-after-wrap').hidden = !cands.length;

  // Only a step that follows another can be a fallback, and it can only rejoin further down from there.
  const parent = form.after ? byId(form.after) : null;
  if (!parent) form.fallback = false;
  if (!form.fallback) form.rejoin = '';
  $('#f-fb-wrap').hidden = !parent;
  $('#f-fb').checked = form.fallback;
  const joins = parent && form.fallback
    ? [...descendants(parent)].map(byId).filter(t => t !== self && !banned.has(t.id) && (t.status !== 'archived' || t.id === form.rejoin)).sort(byCreated)
    : [];
  if (!joins.some(t => t.id === form.rejoin)) form.rejoin = '';
  const js = $('#f-rejoin');
  js.innerHTML = `<option value="">Nowhere</option>` + joins.map(t => `<option value="${t.id}">${esc(cut(t.will))}</option>`).join('');
  js.value = form.rejoin;
  $('#f-rejoin-wrap').hidden = !joins.length;
}

function drawWhen() {
  const p = form.after ? byId(form.after) : null;
  const wrap = $('#f-when-wrap');
  if (p && form.linked) {
    wrap.innerHTML = `<label>When</label><p class="linked">I ${esc(p.will)}</p>
      <button class="link" data-a="unlink">Use a different trigger</button>`;
    return;
  }
  wrap.innerHTML = `<label for="f-when">When</label>
    <textarea id="f-when" rows="1" maxlength="300" enterkeyhint="next" autocapitalize="none" placeholder="${form.fallback ? "I've slept through my alarm" : 'I close my laptop for lunch'}">${esc(form.whenText)}</textarea>
    <p class="hint" id="h-when" hidden></p>
    ${p ? `<button class="link" data-a="relink">Use the step before as the trigger</button>` : ''}`;
  grow($('#f-when'));
}

function grow(el) { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }

function updateForm() {
  if (!form) return;
  const w = $('#f-when'), a = $('#f-will');
  if (w) {
    const hw = form.fallback ? '' : triggerHint(w.value);
    $('#h-when').textContent = hw; $('#h-when').hidden = !hw;
  }
  const ha = actionHint(a.value);
  $('#h-will').textContent = ha; $('#h-will').hidden = !ha;
  $('#f-save').disabled = !(a.value.trim() && (form.linked || (w && w.value.trim())));
  const ideas = $('#f-ideas');
  if (ideas) ideas.hidden = !!a.value.trim();
}

const tidy = (s, lead) => s.replace(/\s+/g, ' ').trim().replace(lead, '').replace(/[.,;:]+$/, '').trim();

// Move a plan, and everything chained to it, into a routine.
function moveTree(t, rid) {
  let root = t;
  for (let p = parentOf(root), i = 0; p && i < 200; p = parentOf(root), i++) root = p;
  root.routine = rid;
  descendants(root).forEach(id => { byId(id).routine = rid; });
}

function saveForm() {
  const linked = form.linked && !!form.after;
  const when = linked ? '' : tidy(form.whenText, /^when\s+/i);
  const will = tidy($('#f-will').value, /^(then\s+)?(i\s+will|i'll|i’ll)\s+/i);
  const why = $('#f-why').value.trim();
  if (!will || (!linked && !when)) return;

  let rid = form.routine || null;
  if (rid === '__new') {
    const r = { id: uid(), name: $('#f-rname').value.trim() || 'Routine', created: Date.now() };
    state.routines.push(r); rid = r.id;
  }
  const after = form.after || null;
  const parent = after ? byId(after) : null;
  if (parent && parent.routine !== rid) moveTree(parent, rid);

  let t = form.id ? byId(form.id) : null;
  const isNew = !t;
  const fallback = !!(form.fallback && after && !linked);
  const rejoin = fallback && form.rejoin ? form.rejoin : null;
  let relearn = 0;
  if (t) {
    const before = whenOf(t), willBefore = t.will;
    Object.assign(t, { when, will, why, after, fallback, rejoin });
    if (t.routine !== rid) { t.routine = rid; descendants(t).forEach(id => { byId(id).routine = rid; }); }
    if (whenOf(t) !== before) t.reps = [];   // a new trigger has to be practised again
    // This action is the trigger for the steps chained to it, so they need practising again too.
    if (will !== willBefore) kidsOf(t).filter(k => !k.when && k.reps.length).forEach(k => { k.reps = []; relearn++; });
  } else {
    const paused = $('#f-paused') && $('#f-paused').checked;
    t = { id: uid(), when, will, why, status: paused ? 'paused' : 'active', created: Date.now(), routine: rid, after, fallback, rejoin, reps: [], reviews: [] };
    if (rid || after) state.taps.push(t); else state.taps.unshift(t);
  }
  save(); render();
  if (relearn) toast(relearn === 1 ? 'The next step has a new trigger, so its reps start again.' : `${relearn} steps have a new trigger, so their reps start again.`);
  if (sheetClosed) { closeSheet(); return; }   // inside a review: carry on with the review
  if (isNew && t.status === 'active') tapSheet(t.id, true);
  else closeSheet();
}

/* ---------- plan detail / rehearse ---------- */

function tapSheet(id, fresh) {
  const t = byId(id);
  if (!t) return closeSheet();
  form = null;
  const n = t.reps.length;
  const real = t.reps.filter(r => r.kind === 'real').length;
  const r = t.routine && routineById(t.routine);
  const p = parentOf(t);
  let h = bar(fresh ? 'Saved. Now rehearse it.' : r ? esc(r.name) : 'Plan') + `<div class="big" style="margin-top:6px">${sentence(t)}</div>`;

  const back = t.fallback && t.rejoin ? byId(t.rejoin) : null;
  if (t.fallback && p) h += `<p class="body" style="margin-top:12px;font-size:14px">A fallback for “${esc(p.will)}”.${back ? ` Rejoins at “${esc(back.will)}”.` : ''}</p>`;

  if (t.status === 'active') {
    let coach;
    if (n === 0) coach = p && !t.when
      ? `Do the step before, then go straight into this one, for real if you can. Three to five times and the hand-off starts to run on its own.`
      : `Do it for real, right now if you can: set off the trigger, then do the action straight away. Three to five times and it starts to run on its own.`;
    else if (n < ENOUGH) coach = `Again. Reset, set off the trigger, do the action.`;
    else if (n < GOAL) coach = `Three is enough to start. Five makes it stick.`;
    else coach = `Rehearsed. Let it run and see what happens at the weekly review.`;
    h += `<div class="count"><strong>${n}</strong><span>of ${GOAL} reps${n && real < n ? ` · ${n - real} imagined` : ''}</span>${pips(n)}</div>
      <p class="body">${coach}</p>
      <div style="margin-top:18px"><button class="btn primary huge" data-a="rep" data-id="${t.id}" data-kind="real">I did a rep</button></div>
      <button class="link center" data-a="rep" data-id="${t.id}" data-kind="imagined">Can't do it here. I pictured it instead.</button>
      <p class="body" style="font-size:14px">End each rep with a small win: a quiet "yes", a grin. Feeling good straight after is what makes it stick.</p>
      <div class="two"><button class="btn" data-a="next" data-id="${t.id}">Add next step</button><button class="btn" data-a="fallback" data-id="${t.id}">Add a fallback</button></div>`;
  } else {
    h += `<p class="body" style="margin-top:18px">${t.status === 'paused' ? 'Paused. It keeps its place until you have room for it.' : 'Archived.'}</p>`;
  }

  if (t.why) h += `<h2>Why it matters</h2><p class="body" style="-webkit-user-select:text;user-select:text">${esc(t.why)}</p>`;
  const lr = t.reviews[t.reviews.length - 1];
  if (lr) h += `<p class="body" style="margin-top:16px;font-size:14px">Last review, ${fmtDate(lr.at)}: ${esc((RESULTS[lr.result] || lr.result).toLowerCase())}.</p>`;

  h += `<div class="acts">
      <button class="link" data-a="edit" data-id="${t.id}">Edit</button>
      ${t.status === 'active' ? `<button class="link" data-a="status" data-id="${t.id}" data-s="paused">Pause</button>` : `<button class="link" data-a="status" data-id="${t.id}" data-s="active">Make active</button>`}
      ${t.status !== 'archived' ? `<button class="link" data-a="status" data-id="${t.id}" data-s="archived">Archive</button>` : ''}
      ${n ? `<button class="link" data-a="unrep" data-id="${t.id}">Undo last rep</button><button class="link" data-a="reset" data-id="${t.id}">Reset reps</button>` : ''}
      <button class="link danger" data-a="delete" data-id="${t.id}">Delete</button>
    </div>`;
  openSheet(h);
}

/* ---------- routine sheet ---------- */

function routineSheet(id) {
  const r = routineById(id);
  if (!r) return closeSheet();
  form = null;
  const steps = routineSteps(id);
  const all = state.taps.filter(t => t.routine === id).length;
  // A full run-through is the main line. Branches and fallbacks only happen on some days.
  const line = mainLine(id).filter(t => t.status === 'active');
  const least = line.length ? Math.min(...line.map(t => t.reps.length)) : 0;
  const ran = state.taps.some(t => t.routine === id && t.reps.some(x => x.run));
  sheetClosed = () => render();
  openSheet(bar('Routine') +
    `<input class="textin" id="r-name" data-id="${r.id}" maxlength="60" value="${esc(r.name)}" aria-label="Routine name" style="font-size:22px;font-weight:700">
     <p class="body" style="margin-top:12px">${plural(steps.length, 'active step')}${all > steps.length ? `, ${all - steps.length} paused or archived` : ''}.</p>
     ${line.length ? `<div class="count"><strong>${least}</strong><span>full run-throughs of ${GOAL}</span>${pips(least)}</div>
       <p class="body">Walk the main line in order, for real if you can. This logs one rep on each of its steps.${steps.length > line.length ? ' Branches and fallbacks are rehearsed on their own.' : ''}</p>
       <div style="margin-top:18px"><button class="btn primary huge" data-a="run" data-id="${r.id}">I ran the whole routine</button></div>` : ''}
     <div style="margin-top:10px"><button class="btn" data-a="step" data-id="${r.id}">Add a step</button></div>
     <p class="body" style="margin-top:16px;font-size:14px">Add one link at a time. When the last step holds for a week, the routine can take another.</p>
     <div class="acts">${ran ? `<button class="link" data-a="unrun" data-id="${r.id}">Undo last run</button>` : ''}<button class="link danger" data-a="rdelete" data-id="${r.id}">Delete routine</button></div>`);
}

// The end of a routine's main line: where "Add step" attaches by default.
function tailOf(rid) {
  const m = mainLine(rid);
  return m[m.length - 1] || null;
}

/* ---------- help ---------- */

function howSheet() {
  openSheet(bar('How this works') + `
    <p class="body" style="margin-top:8px">A trigger-action plan is one sentence: <b>when</b> something specific happens, <b>I will</b> do one small thing. It moves the decision out of the moment, so there's nothing left to remember or argue with.</p>
    <ol>
      <li><b>Only where there's a gap.</b> Make a plan for things you intend to do and don't. Skip what already happens.</li>
      <li><b>A physical trigger.</b> Something you see, hear or touch. Not a feeling: "when I'm tired" never fires.</li>
      <li><b>A tiny action.</b> The first physical step, not the whole job.</li>
      <li><b>No "because".</b> Reasons in the sentence make it weaker. Keep them in the separate note.</li>
      <li><b>Rehearse 3 to 5 times.</b> With the real trigger if you can. Picture it only when you can't.</li>
      <li><b>Mark the win.</b> A small "yes" straight after each rep. The good feeling is what wires it in.</li>
      <li><b>Review weekly.</b> Did the trigger not fire, or did you notice and not act? Each has a different fix.</li>
      <li><b>Keep few new ones.</b> About three at a time that aren't working yet. Pause the rest.</li>
    </ol>
    <h2>Routines</h2>
    <ol>
      <li><b>Chain them.</b> The end of one action is the best trigger there is for the next: "when I splash my face, I will open the curtains". That's a routine.</li>
      <li><b>One link at a time.</b> Start with the first step. Add the next when that one holds.</li>
      <li><b>Branch where the day differs.</b> Two steps can follow the same one, each with its own trigger: a gym day, a work-from-home day.</li>
      <li><b>Plan for the obstacle.</b> Ask what's most likely to stop a step, then give it a fallback: "when I've slept through my alarm, I will do only the first step". A fallback shows as a dotted line, and can rejoin the routine further down.</li>
      <li><b>Rehearsed, then working.</b> A step is rehearsed after five reps: its stop fills in. It is working once a weekly review says it worked.</li>
      <li><b>Match the rhythm.</b> A daily action needs a trigger that happens daily.</li>
    </ol>
    <p class="body" style="margin-top:16px;font-size:14px">Drawn from implementation intentions (Gollwitzer), mental contrasting (Oettingen), Tiny Habits (Fogg), habit stacking (Clear) and CFAR's trigger-action planning.</p>`);
}

function shortcutsSheet() {
  openSheet(bar('Fire a plan from Shortcuts') + `
    <p class="body" style="margin-top:8px">If a trigger keeps slipping past, your iPhone can point at it for a while. The Shortcuts app can show a notification the moment something physical happens.</p>
    <ol>
      <li>Open <b>Shortcuts</b>, go to the <b>Automation</b> tab, tap <b>+</b>.</li>
      <li>Pick what sets it off:
        <ul>
          <li><b>Arrive</b> or <b>Leave</b>: a place, like home or the gym.</li>
          <li><b>App</b>: when you open or close a particular app.</li>
          <li><b>NFC</b>: when you tap your phone on a sticker tag, stuck where the trigger happens.</li>
          <li><b>Alarm</b>, <b>Charger</b>, <b>CarPlay</b>, <b>Wi-Fi</b>, <b>Focus</b> also work.</li>
        </ul></li>
      <li>Choose <b>Run Immediately</b> so it doesn't ask first.</li>
      <li>Tap <b>New Blank Automation</b>, add the action <b>Show Notification</b>, and type the action half of your plan, e.g. "Fill the water bottle".</li>
      <li>Tap <b>Done</b>.</li>
    </ol>
    <p class="body" style="margin-top:16px;font-size:14px">Everything here is free except NFC tags, which cost very little. Treat the notification as training wheels: once the real cue fires on its own, turn the automation off. For a routine, only the first step needs one.</p>`);
}

let ideaCtx = null; // routine to drop a chosen idea into

function ideasSheet(c) {
  form = null;
  if (c === undefined) {
    return openSheet(bar('Starter ideas') + `<p class="body" style="margin-top:8px">Pick one and make it yours. You can change the wording before saving.</p>` + ideaIndex());
  }
  const cat = IDEAS[c];
  openSheet(bar(esc(cat[0]), `<button class="link" data-a="ideas">Back</button>`) +
    `<div class="list" style="margin-top:6px">${cat[1].map((d, i) => ideaRow(d, c, i)).join('')}</div>`);
}

function starterRoutineSheet(i) {
  const [name, steps] = STARTER_ROUTINES[i];
  const preview = steps.map((s, k) => k === 0
    ? `<div class="row">${sentence({ when: s[0], will: s[1] })}</div>`
    : `<div class="row then"><p class="tap-will"><span class="kw">Then I will</span> ${esc(s[1])}.</p></div>`).join('');
  openSheet(bar(esc(name), `<button class="link" data-a="ideas">Back</button>`) +
    `<div class="list" style="margin-top:6px">${preview}</div>
     <p class="body" style="margin-top:16px;font-size:14px">Adds all ${steps.length} steps as a routine you can edit. Rehearse the first step first, then the rest in order.</p>
     <div style="margin-top:14px"><button class="btn primary" data-a="sroutine-add" data-i="${i}">Add this routine</button></div>`);
}

/* ---------- backup ---------- */

async function exportData() {
  const name = `taps-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function importData(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result);
      const incoming = (Array.isArray(data) ? data : data.taps).map(cleanTap).filter(Boolean);
      if (!incoming.length) throw 0;
      (Array.isArray(data.routines) ? data.routines : []).map(cleanRoutine).filter(Boolean).forEach(x => {
        const i = state.routines.findIndex(y => y.id === x.id);
        if (i >= 0) state.routines[i] = x; else state.routines.push(x);
      });
      let added = 0, updated = 0;
      incoming.forEach(t => {
        const i = state.taps.findIndex(x => x.id === t.id);
        if (i >= 0) { state.taps[i] = t; updated++; } else { state.taps.push(t); added++; }
      });
      if (data.lastReview && Number(data.lastReview) > (state.lastReview || 0)) state.lastReview = Number(data.lastReview);
      save(); render();
      toast(`Imported. ${added} added${updated ? `, ${updated} updated` : ''}.`);
    } catch (e) { toast("That file isn't a Taps backup."); }
  };
  r.onerror = () => toast("Couldn't read that file.");
  r.readAsText(file);
}

/* ---------- toast ---------- */

let toastT;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.hidden = true; }, 2600);
}

/* ---------- review flow ---------- */

function rvNext() {
  if (!session || session.done) return;
  session.i++; session.picked = null;
  if (session.i >= session.queue.length) {
    state.lastReview = Date.now(); save();
    session = { done: true, results: session.results };
  }
  render(); $('#main').scrollTop = 0;
}

/* ---------- actions ---------- */

function arm(el, label, fn) {
  if (el.dataset.armed) return fn();
  const was = el.textContent;
  el.dataset.armed = '1'; el.textContent = label;
  setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.textContent = was; } }, 3000);
}

const actions = {
  tab(el) {
    view = el.dataset.tab;
    if (session && session.done) session = null;
    render(); $('#main').scrollTop = 0;
  },
  close() { closeSheet(); },
  new() { ideaCtx = null; formSheet(); },
  open(el) { tapSheet(el.dataset.id); },
  edit(el) { formSheet({ id: el.dataset.id }); },
  save() { saveForm(); },

  // Structure
  step(el) {
    const tail = tailOf(el.dataset.id);
    sheetClosed = null;
    formSheet({ routine: el.dataset.id, after: tail ? tail.id : '', focus: tail ? 'will' : 'when' });
  },
  next(el) { const t = byId(el.dataset.id); formSheet({ routine: t.routine || '', after: t.id, focus: 'will' }); },
  fallback(el) { const t = byId(el.dataset.id); formSheet({ routine: t.routine || '', after: t.id, fallback: true }); },
  unlink() { form.linked = false; drawWhen(); updateForm(); $('#f-when').focus({ preventScroll: true }); },
  relink() { form.linked = true; form.fallback = false; drawPickers(); drawWhen(); updateForm(); },
  routine(el) { routineSheet(el.dataset.id); },
  run(el) {
    const now = Date.now();
    mainLine(el.dataset.id).filter(t => t.status === 'active').forEach(t => t.reps.push({ at: now, kind: 'real', run: true }));
    save(); render();
    if (navigator.vibrate) navigator.vibrate(10);
    routineSheet(el.dataset.id);
  },
  // Take back the most recent whole-routine run: the one rep it logged on each step.
  unrun(el) {
    const steps = state.taps.filter(t => t.routine === el.dataset.id);
    const last = Math.max(0, ...steps.flatMap(t => t.reps.filter(x => x.run).map(x => x.at)));
    if (!last) return;
    steps.forEach(t => {
      const i = t.reps.findIndex(x => x.run && x.at === last);
      if (i >= 0) t.reps.splice(i, 1);
    });
    save(); render();
    routineSheet(el.dataset.id);
    toast('Last run undone.');
  },
  rdelete(el) {
    arm(el, 'Tap again. The plans are kept.', () => {
      state.routines = state.routines.filter(r => r.id !== el.dataset.id);
      state.taps.forEach(t => { if (t.routine === el.dataset.id) t.routine = null; });
      sheetClosed = null;
      save(); render(); closeSheet();
    });
  },

  rep(el) {
    const t = byId(el.dataset.id); if (!t) return;
    t.reps.push({ at: Date.now(), kind: el.dataset.kind });
    save(); render();
    if (navigator.vibrate) navigator.vibrate(10);
    const y = $('#sheet').scrollTop;
    tapSheet(t.id); $('#sheet').scrollTop = y;
  },
  unrep(el) {
    const t = byId(el.dataset.id); if (!t || !t.reps.length) return;
    t.reps.pop();
    save(); render();
    const y = $('#sheet').scrollTop;
    tapSheet(t.id); $('#sheet').scrollTop = y;
  },
  reset(el) { const t = byId(el.dataset.id); t.reps = []; save(); render(); tapSheet(t.id); },
  status(el) {
    const t = byId(el.dataset.id); if (!t) return;
    t.status = el.dataset.s;
    save(); render(); closeSheet();
    if (t.status === 'active' && learning().length > MAX_NEW) toast(`That makes ${learning().length} not working yet.`);
  },
  delete(el) {
    arm(el, 'Tap again to delete', () => {
      const t = byId(el.dataset.id);
      const kids = kidsOf(t).sort(byCreated);
      const heir = kids.find(k => !k.when);
      // Taking a chained step out of the middle closes the gap: the next step now follows the one before,
      // which is a new trigger, so its reps start again. Otherwise followers keep their trigger as plain text.
      const closeUp = !!parentOf(t) && !t.when;
      let relearn = 0;
      kids.forEach(k => {
        if (!k.when) {
          if (!closeUp) k.when = 'I ' + t.will;
          else if (k.reps.length) { k.reps = []; relearn++; }
        }
        k.after = t.after;
      });
      // A fallback that rejoined here rejoins at the step that took its place, if there is one.
      state.taps.forEach(x => { if (x.rejoin === t.id) x.rejoin = heir ? heir.id : null; });
      state.taps = state.taps.filter(x => x !== t);
      save(); render(); closeSheet();
      if (relearn) toast('The next step has a new trigger, so its reps start again.');
    });
  },

  // Ideas
  how: howSheet, shortcuts: shortcutsSheet,
  ideas() { if (form) ideaCtx = form.routine && form.routine !== '__new' ? form.routine : null; ideasSheet(); },
  cat(el) { ideasSheet(+el.dataset.c); },
  idea(el) {
    const d = IDEAS[+el.dataset.c][1][+el.dataset.i];
    formSheet({ when: d[0], will: d[1], routine: ideaCtx || '', focus: 'will' });
    ideaCtx = null;
  },
  sroutine(el) { starterRoutineSheet(+el.dataset.i); },
  'sroutine-add'(el) {
    const [name, steps] = STARTER_ROUTINES[+el.dataset.i];
    const r = { id: uid(), name, created: Date.now() };
    state.routines.push(r);
    let prev = null;
    steps.forEach((s, k) => {
      const t = { id: uid(), when: s[0], will: s[1], why: '', status: 'active', created: Date.now() + k, routine: r.id, after: prev, reps: [], reviews: [] };
      state.taps.push(t); prev = t.id;
    });
    view = 'plans';
    save(); render(); closeSheet();
    toast(`${name} added. Rehearse the first step.`);
  },

  export() { exportData(); },
  import() { $('#file').click(); },

  'rv-start'() {
    session = { queue: reviewOrder().map(t => t.id), i: 0, picked: null, results: [] };
    render(); $('#main').scrollTop = 0;
  },
  'rv-pick'(el) {
    const t = byId(session.queue[session.i]);
    session.picked = el.dataset.k;
    session.results.push(session.picked);
    t.reviews.push({ at: Date.now(), result: session.picked });
    save(); render(); $('#main').scrollTop = 0;
  },
  'rv-next': rvNext,
  'rv-archive'() { byId(session.queue[session.i]).status = 'archived'; save(); rvNext(); },
  'rv-reset'() { byId(session.queue[session.i]).reps = []; save(); rvNext(); },
  'rv-edit'(el) {
    const t = byId(session.queue[session.i]);
    const snap = () => whenOf(t) + '\n' + t.will;
    const before = snap();
    formSheet({ id: t.id, focus: el.dataset.f });
    if (el.dataset.f === 'when' && form.linked) { form.linked = false; drawWhen(); updateForm(); $('#f-when').focus({ preventScroll: true }); }
    sheetClosed = () => {
      // Cancelled without changing anything: stay on this step. Changed: fresh reps, move on.
      if (snap() === before) { render(); return; }
      t.reps = []; save(); rvNext();
    };
  },
  'rv-quit'() { session = null; render(); },
  'rv-finish'() { session = null; view = 'plans'; render(); },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.a];
  if (fn) fn(el);
});

document.addEventListener('input', e => {
  const id = e.target.id;
  if (id === 'f-when') { form.whenText = e.target.value; grow(e.target); updateForm(); }
  else if (id === 'f-will') { grow(e.target); updateForm(); }
  else if (id === 'r-name') {
    const r = routineById(e.target.dataset.id);
    if (r) { r.name = e.target.value.trim() || 'Routine'; save(); }
  }
});

document.addEventListener('change', e => {
  if (!form) return;
  if (e.target.id === 'f-routine') {
    form.routine = e.target.value;
    const p = form.after ? byId(form.after) : null;
    // Picking a routine while following a loose plan brings that plan along; otherwise the link is dropped.
    if (p && p.routine && (p.routine || '') !== form.routine) { form.after = ''; form.linked = false; }
    drawPickers(); drawWhen(); updateForm();
    if (form.routine === '__new') $('#f-rname').focus({ preventScroll: true });
  } else if (e.target.id === 'f-after') {
    form.after = e.target.value;
    form.linked = !!form.after && !form.fallback;
    drawPickers(); drawWhen(); updateForm();
  } else if (e.target.id === 'f-fb') {
    form.fallback = e.target.checked;
    if (form.fallback) form.linked = false;
    drawPickers(); drawWhen(); updateForm();
  } else if (e.target.id === 'f-rejoin') {
    form.rejoin = e.target.value;
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') return closeSheet();
  if (e.key !== 'Enter' || e.isComposing) return;
  const id = e.target.id;
  if (id === 'f-when' || id === 'f-rname') { e.preventDefault(); ($('#f-when') && id !== 'f-when' ? $('#f-when') : $('#f-will')).focus({ preventScroll: true }); }
  else if (id === 'f-will') { e.preventDefault(); if (!$('#f-save').disabled) saveForm(); }
  else if (id === 'r-name') { e.preventDefault(); e.target.blur(); }
});

$('#file').addEventListener('change', e => {
  if (e.target.files[0]) importData(e.target.files[0]);
  e.target.value = '';
});

// Refresh the "review due" state when the app comes back to the foreground.
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#sheet').hidden) render(); });

render();

if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

})();
