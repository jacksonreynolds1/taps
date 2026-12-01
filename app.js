(() => {
'use strict';

const KEY = 'taps.v1';
const DAY = 864e5;
const MAX_ACTIVE = 3;
const GOAL = 5;
const ENOUGH = 3;

const IDEAS = [
  ["I hear myself say 'later'", 'name a specific time or trigger now'],
  ["a task takes under 5 minutes and I'm not rushed", 'do it right away'],
  ['I think of something I need to do', 'write it in my to-do app'],
  ['I give a time estimate', 'check how long it took last time, or add 15 min'],
  ["I set a goal I've already stalled on", 'turn it into a plan here'],
];

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- storage ---------- */

function blank() { return { v: 1, taps: [], lastReview: null }; }

function cleanTap(t) {
  if (!t || typeof t.when !== 'string' || typeof t.will !== 'string') return null;
  return {
    id: typeof t.id === 'string' ? t.id : uid(),
    when: t.when.slice(0, 300),
    will: t.will.slice(0, 300),
    why: typeof t.why === 'string' ? t.why.slice(0, 1000) : '',
    status: ['active', 'paused', 'archived'].includes(t.status) ? t.status : 'paused',
    created: Number(t.created) || Date.now(),
    reps: Array.isArray(t.reps) ? t.reps.filter(r => r && r.at).map(r => ({ at: Number(r.at), kind: r.kind === 'imagined' ? 'imagined' : 'real' })) : [],
    reviews: Array.isArray(t.reviews) ? t.reviews.filter(r => r && r.at).map(r => ({ at: Number(r.at), result: String(r.result) })) : [],
  };
}

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && Array.isArray(raw.taps)) {
      return { v: 1, taps: raw.taps.map(cleanTap).filter(Boolean), lastReview: Number(raw.lastReview) || null };
    }
  } catch (e) { /* fall through to a fresh state */ }
  return blank();
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { toast("Couldn't save on this device. Export a backup from More."); }
}

let state = load();
let view = 'plans';
let session = null;      // weekly review in progress
let sheetClosed = null;  // callback after the sheet closes

const byId = id => state.taps.find(t => t.id === id);
const active = () => state.taps.filter(t => t.status === 'active');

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
    return "That looks like the whole job. What's the first physical movement, something under a minute? For example: open the doc and type one line.";
  return '';
}

/* ---------- pieces ---------- */

const sentence = t =>
  `<p class="tap-when"><span class="kw">When</span> ${esc(t.when)},</p>` +
  `<p class="tap-will"><span class="kw">I will</span> ${esc(t.will)}.</p>`;

const pips = n => `<span class="pips" aria-hidden="true">${Array.from({ length: GOAL }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`;

function repMeta(t) {
  const n = t.reps.length;
  if (n === 0) return `<div class="meta todo">Not rehearsed yet</div>`;
  if (n >= GOAL) return `<div class="meta">${pips(n)} Rehearsed</div>`;
  return `<div class="meta">${pips(n)} ${n} of ${GOAL} reps</div>`;
}

const tapRow = t => `<button class="row" data-a="open" data-id="${t.id}">${sentence(t)}${t.status === 'active' ? repMeta(t) : ''}</button>`;

const ideaRows = () => IDEAS.map((d, i) =>
  `<button class="row" data-a="idea" data-i="${i}">${sentence({ when: d[0], will: d[1] })}</button>`).join('');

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

  if (!state.taps.length) {
    return h + `<p class="sub">When this happens, I will do that.</p>
      <p class="body" style="margin-top:26px">A plan ties one clear moment to one small action. Start with a thing you keep meaning to do and keep not doing.</p>
      <h2>Ideas to start from</h2><div class="list">${ideaRows()}</div>`;
  }

  h += `<p class="sub">${a.length ? `${a.length} active` : 'None active'}${paused.length ? ` · ${paused.length} paused` : ''}</p>`;
  if (reviewDue()) h += `<p class="note go">Weekly review is due. <button data-a="tab" data-tab="review">Do it now</button></p>`;
  if (a.length > MAX_ACTIVE) h += `<p class="note">${a.length} active is a lot to hold at once. About three is what tends to stick. Pause one and bring it back later.</p>`;

  if (a.length) h += `<h2>Active</h2><div class="list">${a.map(tapRow).join('')}</div>`;
  else h += `<p class="body" style="margin-top:26px">Nothing active. Make a paused plan active, or add a new one.</p>`;

  if (paused.length) h += `<details${a.length ? '' : ' open'}><summary>Paused · ${paused.length}</summary><div class="list">${paused.map(tapRow).join('')}</div></details>`;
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
    <p class="body" style="margin-top:26px">Once a week, go through each active plan and say what happened. A plan that fails is telling you which half to fix: the trigger or the action.</p>
    <div style="margin-top:26px"><button class="btn${due ? ' primary' : ''}" data-a="rv-start">${due ? 'Start review' : 'Review early'}</button></div>
    <p class="body" style="margin-top:14px;font-size:14px">${a.length} plan${a.length > 1 ? 's' : ''}, about ${a.length > 1 ? 'a minute each' : 'a minute'}.</p>`;
  return h;
}

function reviewStep() {
  const t = byId(session.queue[session.i]);
  const head = `<p class="step">${session.i + 1} of ${session.queue.length}</p><div class="big">${sentence(t)}</div>`;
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
  let fix, acts;
  if (k === 'worked') {
    fix = "Keep it running. If it happens without thinking now, archive it and free the slot for another.";
    acts = nextBtn(last ? 'Keep it and finish' : 'Keep it', 'primary') + `<button class="btn" data-a="rv-archive">It's a habit now. Archive it.</button>`;
  } else if (k === 'nofire') {
    fix = "The cue isn't catching. Make it something you physically see, hear or touch, then rehearse it again from zero.";
    acts = `<button class="btn primary" data-a="rv-edit" data-f="when">Change the trigger</button><button class="btn" data-a="rv-reset">Same trigger, rehearse again</button>` + `<button class="link center" data-a="rv-next">Leave it as is</button>`;
  } else if (k === 'noact') {
    fix = "The action is too big for that moment. Shrink it to the first physical movement, something that takes under a minute.";
    acts = `<button class="btn primary" data-a="rv-edit" data-f="will">Shrink the action</button>` + `<button class="link center" data-a="rv-next">Leave it as is</button>`;
  } else {
    fix = "Nothing to fix. If it keeps not coming up, the trigger is too rare to practise. Pick a moment that happens most days.";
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
      <button class="row line" data-a="export">Export backup <small>${state.taps.length} plan${state.taps.length === 1 ? '' : 's'}</small></button>
      <button class="row line" data-a="import">Import backup ${chev}</button>
    </div>
    <p class="body" style="margin-top:16px;font-size:14px">Your plans live on this phone only. No account, nothing uploaded. Export now and then so a lost phone doesn't lose them.</p>
    ${standalone ? '' : `<p class="body" style="font-size:14px">To install: open this page in Safari, tap Share, then Add to Home Screen.</p>`}`;
}

/* ---------- sheet ---------- */

function openSheet(html, tall) {
  const s = $('#sheet'), sc = $('#scrim');
  s.innerHTML = html;
  s.className = tall ? 'tall' : '';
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
  const cb = sheetClosed; sheetClosed = null;
  setTimeout(() => { if (!s.classList.contains('on')) { s.hidden = sc.hidden = true; s.innerHTML = ''; } }, 270);
  if (cb) cb();
}

const bar = (title, left = '', right = `<button class="link" data-a="close">Done</button>`) =>
  `<div class="bar">${left || '<span class="spacer"></span>'}<h3>${title}</h3>${right || '<span class="spacer"></span>'}</div>`;

/* ---------- add / edit ---------- */

let form = null; // { id, focus }

function formSheet(opts = {}) {
  const t = opts.id ? byId(opts.id) : null;
  form = { id: t ? t.id : null };
  const when = t ? t.when : opts.when || '';
  const will = t ? t.will : opts.will || '';
  const why = t ? t.why : '';
  const crowded = !t && active().length >= MAX_ACTIVE;
  openSheet(
    bar(t ? 'Edit plan' : 'New plan', `<button class="link" data-a="close">Cancel</button>`, '') +
    `<div class="field"><label for="f-when">When</label>
       <textarea id="f-when" rows="1" maxlength="300" enterkeyhint="next" autocapitalize="none" placeholder="I close my laptop for lunch">${esc(when)}</textarea>
       <p class="hint" id="h-when" hidden></p></div>
     <div class="field"><label for="f-will">I will</label>
       <textarea id="f-will" rows="1" maxlength="300" enterkeyhint="done" autocapitalize="none" placeholder="fill my water bottle">${esc(will)}</textarea>
       <p class="hint" id="h-will" hidden></p></div>
     ${crowded ? `<label class="check"><input type="checkbox" id="f-paused" checked> Start paused. You already have ${active().length} active.</label>` : ''}
     <div style="margin-top:18px"><button class="btn primary" data-a="save" id="f-save">${t ? 'Save' : 'Save plan'}</button></div>
     <details class="why"${why ? ' open' : ''}><summary>Why it matters (optional)</summary>
       <textarea id="f-why" rows="2" maxlength="1000" placeholder="For you to look back on. Kept out of the plan itself.">${esc(why)}</textarea></details>
     ${!t && !when ? `<div id="f-ideas"><h2>Or start from an idea</h2><div class="list">${ideaRows()}</div></div>` : ''}`,
    true);
  ['when', 'will'].forEach(k => grow($('#f-' + k)));
  updateForm();
  const f = $('#f-' + (opts.focus || 'when'));
  f.focus({ preventScroll: true });
  f.setSelectionRange(f.value.length, f.value.length);
}

function grow(el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }

function updateForm() {
  const w = $('#f-when'), a = $('#f-will');
  if (!w) return;
  const hw = triggerHint(w.value), ha = actionHint(a.value);
  $('#h-when').textContent = hw; $('#h-when').hidden = !hw;
  $('#h-will').textContent = ha; $('#h-will').hidden = !ha;
  $('#f-save').disabled = !(w.value.trim() && a.value.trim());
  const ideas = $('#f-ideas');
  if (ideas) ideas.hidden = !!(w.value.trim() || a.value.trim());
}

const tidy = (s, lead) => s.replace(/\s+/g, ' ').trim().replace(lead, '').replace(/[.,;:]+$/, '').trim();

function saveForm() {
  const when = tidy($('#f-when').value, /^when\s+/i);
  const will = tidy($('#f-will').value, /^(then\s+)?(i\s+will|i'll|i’ll)\s+/i);
  const why = $('#f-why').value.trim();
  if (!when || !will) return;
  let t = form.id ? byId(form.id) : null;
  const isNew = !t;
  if (t) {
    if (t.when !== when) t.reps = [];   // a new trigger has to be practised again
    Object.assign(t, { when, will, why });
  } else {
    const paused = $('#f-paused') && $('#f-paused').checked;
    t = { id: uid(), when, will, why, status: paused ? 'paused' : 'active', created: Date.now(), reps: [], reviews: [] };
    state.taps.unshift(t);
  }
  save(); render();
  if (sheetClosed) { closeSheet(); return; }   // inside a review: carry on with the review
  if (isNew && t.status === 'active') tapSheet(t.id, true);
  else closeSheet();
}

/* ---------- plan detail / rehearse ---------- */

function tapSheet(id, fresh) {
  const t = byId(id);
  if (!t) return closeSheet();
  const n = t.reps.length;
  const real = t.reps.filter(r => r.kind === 'real').length;
  let h = bar(fresh ? 'Saved. Now rehearse it.' : 'Plan') + `<div class="big" style="margin-top:6px">${sentence(t)}</div>`;

  if (t.status === 'active') {
    let coach;
    if (n === 0) coach = `Do it for real, right now if you can: set off the trigger, then do the action straight away. Three to five times and it starts to run on its own.`;
    else if (n < ENOUGH) coach = `Again. Reset, set off the trigger, do the action.`;
    else if (n < GOAL) coach = `Three is enough to start. Five makes it stick.`;
    else coach = `Rehearsed. Let it run and see what happens at the weekly review.`;
    h += `<div class="count"><strong>${n}</strong><span>of ${GOAL} reps${n && real < n ? ` · ${n - real} imagined` : ''}</span>${pips(n)}</div>
      <p class="body">${coach}</p>
      <div style="margin-top:18px"><button class="btn primary huge" data-a="rep" data-id="${t.id}" data-kind="real">I did a rep</button></div>
      <button class="link center" data-a="rep" data-id="${t.id}" data-kind="imagined">Can't do it here. I pictured it instead.</button>`;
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
      ${n ? `<button class="link" data-a="reset" data-id="${t.id}">Reset reps</button>` : ''}
      <button class="link danger" data-a="delete" data-id="${t.id}">Delete</button>
    </div>`;
  openSheet(h);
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
      <li><b>Review weekly.</b> Did the trigger not fire, or did you notice and not act? Each has a different fix.</li>
      <li><b>Keep few.</b> About three active at a time. Pause the rest.</li>
    </ol>
    <p class="body" style="margin-top:16px;font-size:14px">Heavy planning and pre-mortems are for high-stakes goals. Most plans just need a good trigger and a few reps.</p>`);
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
    <p class="body" style="margin-top:16px;font-size:14px">Everything here is free except NFC tags, which cost very little. Treat the notification as training wheels: once the real cue fires on its own, turn the automation off.</p>`);
}

function ideasSheet() {
  openSheet(bar('Starter ideas') + `<p class="body" style="margin-top:8px">Tap one to make it yours. You can change the wording before saving.</p><div class="list" style="margin-top:14px">${ideaRows()}</div>`);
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

const actions = {
  tab(el) {
    view = el.dataset.tab;
    if (session && session.done) session = null;
    render(); $('#main').scrollTop = 0;
  },
  close() { closeSheet(); },
  new() { formSheet(); },
  idea(el) { const d = IDEAS[+el.dataset.i]; formSheet({ when: d[0], will: d[1], focus: 'will' }); },
  open(el) { tapSheet(el.dataset.id); },
  edit(el) { formSheet({ id: el.dataset.id }); },
  save() { saveForm(); },

  rep(el) {
    const t = byId(el.dataset.id); if (!t) return;
    t.reps.push({ at: Date.now(), kind: el.dataset.kind });
    save(); render();
    if (navigator.vibrate) navigator.vibrate(10);
    const y = $('#sheet').scrollTop;
    tapSheet(t.id); $('#sheet').scrollTop = y;
  },
  reset(el) { const t = byId(el.dataset.id); t.reps = []; save(); render(); tapSheet(t.id); },
  status(el) {
    const t = byId(el.dataset.id); if (!t) return;
    t.status = el.dataset.s;
    save(); render(); closeSheet();
    if (t.status === 'active' && active().length > MAX_ACTIVE) toast(`That makes ${active().length} active.`);
  },
  delete(el) {
    if (el.dataset.armed) {
      state.taps = state.taps.filter(t => t.id !== el.dataset.id);
      save(); render(); closeSheet(); return;
    }
    el.dataset.armed = '1'; el.textContent = 'Tap again to delete';
    setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.textContent = 'Delete'; } }, 3000);
  },

  how: howSheet, shortcuts: shortcutsSheet, ideas: ideasSheet,
  export() { exportData(); },
  import() { $('#file').click(); },

  'rv-start'() {
    session = { queue: active().map(t => t.id), i: 0, picked: null, results: [] };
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
    const before = t.when + '\n' + t.will;
    formSheet({ id: t.id, focus: el.dataset.f });
    sheetClosed = () => {
      // Cancelled without changing anything: stay on this step. Changed: fresh reps, move on.
      if (t.when + '\n' + t.will === before) { render(); return; }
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
  if (e.target.id === 'f-when' || e.target.id === 'f-will') { grow(e.target); updateForm(); }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') return closeSheet();
  if (e.key !== 'Enter' || e.isComposing) return;
  if (e.target.id === 'f-when') { e.preventDefault(); $("#f-will").focus({ preventScroll: true }); }
  else if (e.target.id === 'f-will') { e.preventDefault(); if (!$('#f-save').disabled) saveForm(); }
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
