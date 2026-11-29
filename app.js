'use strict';

/* =========================================================
   Perfect Peace — memorize Bible verses, pray breath prayers,
   and be led through centering prayer.
   All data lives in this phone's browser storage.
   ========================================================= */

/* ---------- Storage ---------- */

const STORE_KEY = 'perfect-peace';
const DEFAULT_SETTINGS = {
  inhale: 4, hold: 4, exhale: 4, length: '3m', vibrate: true, chime: false, lastBackup: null,
  // Centering prayer: opening ('none', 'lords' or a breath prayer id), breaths, minutes of silence, sacred word, bells.
  cpOpening: 'lords', cpBreaths: 5, cpMinutes: 20, cpWord: 'God', cpBells: true,
};
const ISAIAH = {
  reference: 'Isaiah 26:3',
  text: 'Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee. (KJV)',
};
const LORDS_PRAYER = [
  'Our Father, who art in heaven, hallowed be thy name.',
  'Thy kingdom come, thy will be done, on earth as it is in heaven.',
  'Give us this day our daily bread;',
  'and forgive us our debts, as we forgive our debtors;',
  'and lead us not into temptation, but deliver us from evil.',
  'For thine is the kingdom and the power and the glory, forever.',
  'Amen.',
];
const SACRED_WORDS = ['God', 'Jesus', 'Abba', 'Love', 'Peace', 'Mercy', 'Trust', 'Yes'];

let db = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch (e) {
    console.error(e);
  }
  return normalize({});
}

function normalize(d) {
  const saved = { ...(d.settings || {}) };
  // Settings saved before the hold step existed: if the pace was never changed
  // from the old 4s in / 6s out default, move it to the new 4 / 4 / 4 default.
  if (saved.hold === undefined && saved.inhale === 4 && saved.exhale === 6) delete saved.exhale;
  return {
    version: 1,
    verses: Array.isArray(d.verses) ? d.verses : [],
    prayers: Array.isArray(d.prayers) ? d.prayers : [],
    words: Array.isArray(d.words) ? d.words : [...SACRED_WORDS],
    settings: { ...DEFAULT_SETTINGS, ...saved },
  };
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(db));
  } catch (e) {
    tell('Could not save', 'Your phone may be out of storage.');
  }
  // Ask the browser not to clear our data when space runs low.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
}

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

const byNewest = (a, b) => b.createdAt - a.createdAt;

function addVerse(reference, text) {
  const now = Date.now();
  db.verses.push({ id: uid(), reference, text, createdAt: now, updatedAt: now });
  ui.verseIndex = 0;
  save();
}

function categories() {
  const set = new Set(db.prayers.map(p => (p.category || '').trim()).filter(Boolean));
  return [...set].sort((a, b) => a.localeCompare(b));
}

/* ---------- Helpers ---------- */

const app = document.getElementById('app');
const $ = (sel, root = document) => root.querySelector(sel);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const ICON = {
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
};

const iconBtn = (icon, label, id) => `<button class="icon-btn" id="${id}" aria-label="${label}" title="${label}">${ICON[icon]}</button>`;
const iconLink = (icon, label, href) => `<a class="icon-btn" href="${href}" aria-label="${label}" title="${label}">${ICON[icon]}</a>`;

function topbar(title, left = '', right = '') {
  return `<header class="topbar">${left}<h1>${esc(title)}</h1><div class="actions">${right}</div></header>`;
}

/* ---------- Dialogs ---------- */
// In-app replacements for the browser's confirm/alert/prompt, which show the
// site's web address and look out of place. Each returns a Promise.

function dialog({ title, message = '', input = null, ok = 'OK', cancel = 'Cancel', danger = false }) {
  return new Promise(resolve => {
    const d = document.createElement('dialog');
    d.className = 'dialog';
    d.innerHTML = `
      <form method="dialog">
        ${title ? `<h2>${esc(title)}</h2>` : ''}
        ${message ? `<p>${esc(message).replace(/\n/g, '<br>')}</p>` : ''}
        ${input ? `<input name="value" autocomplete="off" maxlength="${input.max || 200}" placeholder="${esc(input.placeholder || '')}">` : ''}
        <div class="row">
          ${cancel ? `<button class="btn" value="cancel" formnovalidate>${esc(cancel)}</button>` : ''}
          <button class="btn ${danger ? 'danger-fill' : 'primary'}" value="ok">${esc(ok)}</button>
        </div>
      </form>`;
    document.body.append(d);
    const field = $('input', d);
    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      if (d.open) d.close();
      d.remove();
      resolve(value);
    };
    // Back button or Esc closes it as Cancel.
    d.addEventListener('cancel', e => { e.preventDefault(); finish(input ? null : false); });
    d.addEventListener('close', () => {
      if (d.returnValue !== 'ok') return finish(input ? null : false);
      finish(input ? field.value.trim() : true);
    });
    // Tapping outside the box cancels too.
    d.addEventListener('click', e => { if (e.target === d && cancel) finish(input ? null : false); });
    onLeave(() => finish(input ? null : false));
    d.showModal();
    if (field) field.focus();
  });
}

const askConfirm = (title, message, ok = 'OK', danger = false) => dialog({ title, message, ok, danger });
const tell = (title, message) => dialog({ title, message, cancel: '' });
const askText = (title, placeholder, max) => dialog({ title, input: { placeholder, max }, ok: 'Add' });

/* ---------- Routing ---------- */
// Screens live in the URL hash (#/verses, #/prayers/pray/<id>, ...) so the
// Android back button moves between them naturally.

const ui = {
  navCount: 0,
  verseOrder: null, // array of ids while shuffled
  verseIndex: 0,
  prayerCategory: '',
  prayReady: '', // set by tapping a prayer, so a reload doesn't start a session by itself
  query: { verses: '', prayers: '' },
  centeringReady: false, // set by Begin, so a reload doesn't start a session by itself
};

let cleanups = [];
const onLeave = fn => cleanups.push(fn);

window.addEventListener('hashchange', () => {
  ui.navCount++;
  route();
});

function goBack(fallback) {
  if (ui.navCount > 0) history.back();
  else location.replace(fallback);
}

function route() {
  cleanups.forEach(fn => fn());
  cleanups = [];

  const [section = 'verses', action = '', id = ''] = location.hash.replace(/^#\/?/, '').split('/');
  document.body.classList.toggle('notabs', ['new', 'edit', 'memorize', 'pray'].includes(action));
  document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('active', a.dataset.tab === section));
  app.scrollTop = 0;

  if (section === 'settings') return renderSettings();
  if (section === 'centering') {
    if (action === 'pray') return startCentering();
    return renderCentering();
  }
  if (section === 'prayers') {
    if (action === 'list') return location.replace('#/prayers'); // the old separate list; search is on the main list now
    if (action === 'new') return renderPrayerForm(null);
    if (action === 'edit') return renderPrayerForm(id);
    if (action === 'pray') return renderPray(id);
    return renderPrayerList();
  }
  if (action === 'list') return renderList('verses');
  if (action === 'new') return renderVerseForm(null);
  if (action === 'edit') return renderVerseForm(id);
  if (action === 'memorize') return renderMemorize(id);
  return renderVerseCards();
}

/* ---------- Swipeable cards ---------- */

function carousel(items, renderCard) {
  return `
    <div class="carousel" id="carousel">${items.map(it => `<div class="slide">${renderCard(it)}</div>`).join('')}</div>
    <div class="pager">
      ${iconBtn('back', 'Previous', 'prev')}
      <span id="pos"></span>
      ${iconBtn('next', 'Next', 'next')}
    </div>`;
}

function wireCarousel(count, indexKey) {
  const el = $('#carousel');
  ui[indexKey] = Math.max(0, Math.min(ui[indexKey], count - 1));

  const show = () => {
    $('#pos').textContent = `${ui[indexKey] + 1} of ${count}`;
    $('#prev').disabled = ui[indexKey] === 0;
    $('#next').disabled = ui[indexKey] === count - 1;
  };
  const jump = () => { el.scrollLeft = ui[indexKey] * el.clientWidth; };
  const goTo = i => el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });

  el.addEventListener('scroll', () => {
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== ui[indexKey]) {
      ui[indexKey] = i;
      show();
    }
  }, { passive: true });
  $('#prev').onclick = () => goTo(ui[indexKey] - 1);
  $('#next').onclick = () => goTo(ui[indexKey] + 1);

  window.addEventListener('resize', jump);
  onLeave(() => window.removeEventListener('resize', jump));

  show();
  requestAnimationFrame(jump);
}

/* ---------- Verses ---------- */

function orderedVerses() {
  const newest = [...db.verses].sort(byNewest);
  if (!ui.verseOrder) return newest;
  const byId = new Map(db.verses.map(v => [v.id, v]));
  const added = newest.filter(v => !ui.verseOrder.includes(v.id)); // added since shuffling
  return [...added, ...ui.verseOrder.map(id => byId.get(id)).filter(Boolean)];
}

function renderVerseCards() {
  const verses = orderedVerses();
  const right =
    (verses.length > 1 ? iconBtn('shuffle', 'Shuffle', 'shuffle') : '') +
    iconLink('list', 'All verses', '#/verses/list') +
    iconLink('plus', 'Add a verse', '#/verses/new') +
    iconLink('gear', 'Settings and backup', '#/settings');

  if (!verses.length) {
    app.innerHTML = topbar('Verses', '', right) + `
      <section class="empty">
        <p class="epigraph">“${esc(ISAIAH.text.replace(' (KJV)', ''))}”</p>
        <p class="epigraph-ref">${ISAIAH.reference} (KJV)</p>
        <a class="btn primary" href="#/verses/new">Add your first verse</a>
        <button class="btn" id="add-isaiah">Start with Isaiah 26:3</button>
      </section>`;
    $('#add-isaiah').onclick = () => { addVerse(ISAIAH.reference, ISAIAH.text); route(); };
    return;
  }

  app.innerHTML = topbar('Verses', '', right) +
    (ui.verseOrder ? `<div class="subbar">Shuffled · <button class="link" id="unshuffle">Newest first</button></div>` : '') +
    carousel(verses, v => `
      <article class="card">
        <div class="card-head">
          <h2 class="ref">${esc(v.reference)}</h2>
          ${iconLink('edit', 'Edit verse', `#/verses/edit/${v.id}`)}
        </div>
        <div class="card-body verse-text">${esc(v.text)}</div>
        <a class="btn primary block" href="#/verses/memorize/${v.id}">Memorize</a>
      </article>`);

  const shuffleBtn = $('#shuffle');
  if (shuffleBtn) shuffleBtn.onclick = () => {
    ui.verseOrder = shuffle(db.verses.map(v => v.id));
    ui.verseIndex = 0;
    renderVerseCards();
  };
  const unshuffle = $('#unshuffle');
  if (unshuffle) unshuffle.onclick = () => {
    ui.verseOrder = null;
    ui.verseIndex = 0;
    renderVerseCards();
  };
  wireCarousel(verses.length, 'verseIndex');
}

function renderVerseForm(id) {
  const v = id ? db.verses.find(x => x.id === id) : null;
  if (id && !v) return location.replace('#/verses');

  app.innerHTML = topbar(v ? 'Edit verse' : 'New verse', iconBtn('close', 'Cancel', 'cancel')) + `
    <form class="form" id="form" novalidate>
      <label>Reference
        <input name="reference" placeholder="e.g. Isaiah 26:3" autocomplete="off" value="${esc(v?.reference)}">
      </label>
      <label>Text
        <textarea name="text" rows="8" placeholder="Type, paste, or tap the microphone on your keyboard to speak it.">${esc(v?.text)}</textarea>
      </label>
      <p class="error" id="err" hidden></p>
      <button class="btn primary block" type="submit">Save</button>
      ${v ? '<button class="btn danger block" type="button" id="del">Delete verse</button>' : ''}
    </form>`;

  const guard = guardForm($('#form'), '#/verses');
  $('#cancel').onclick = () => guard.cancel();
  $('#form').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const reference = f.get('reference').trim();
    const text = f.get('text').trim();
    if (!reference || !text) return showError('Please enter both the reference and the text.');
    if (v) {
      Object.assign(v, { reference, text, updatedAt: Date.now() });
      save();
    } else {
      addVerse(reference, text);
    }
    guard.leave();
  };
  if (v) $('#del').onclick = async () => {
    if (!(await askConfirm(`Delete ${v.reference}?`, 'This verse will be removed from this phone.', 'Delete', true))) return;
    db.verses = db.verses.filter(x => x !== v);
    save();
    guard.leave();
  };
}

// Keeps a form from losing typed changes by accident. Once something changes,
// an extra history entry is added, so the phone's Back button lands here first
// and can ask "Discard changes?" instead of leaving.
function guardForm(form, fallback) {
  let dirty = false, armed = false, returning = false;

  const markDirty = () => {
    if (dirty) return;
    dirty = true;
    history.pushState({ guard: true }, '');
    armed = true;
  };
  form.addEventListener('input', markDirty);

  const askDiscard = () => askConfirm('Discard changes?', 'Your changes have not been saved.', 'Discard', true);

  const onPop = async () => {
    if (returning) { // our own step forward after "Keep editing"
      returning = false;
      armed = true;
      return;
    }
    if (!armed) return;
    armed = false; // Back stepped off the extra entry; we are still on the form
    if (await askDiscard()) leave();
    else {
      // Step forward onto the extra entry again (adding a new one could be
      // skipped by Chrome's back button).
      returning = true;
      history.forward();
    }
  };
  window.addEventListener('popstate', onPop);
  onLeave(() => window.removeEventListener('popstate', onPop));

  // Leave the form, stepping back over the extra entry if there is one.
  function leave() {
    window.removeEventListener('popstate', onPop);
    if (!armed) return goBack(fallback);
    armed = false;
    if (ui.navCount > 0) history.go(-2);
    else {
      // Opened directly (no earlier screen): drop the extra entry, then go home.
      window.addEventListener('popstate', () => location.replace(fallback), { once: true });
      history.back();
    }
  }

  return {
    markDirty,
    leave,
    // For × / Cancel: ask first only when there are changes.
    async cancel() {
      if (!dirty || await askDiscard()) leave();
    },
  };
}

function showError(msg) {
  const err = $('#err');
  err.textContent = msg;
  err.hidden = false;
}

/* ---------- Memorize: Read → Fade → First letters → Recite ---------- */

const STEPS = ['Read', 'Fade', 'First letters', 'Recite'];

// Split text into words, spaces and punctuation so words can be hidden
// while line breaks and punctuation stay put.
function tokenize(text) {
  return text.split(/(\s+)/).filter(t => t !== '').map(t => {
    if (/^\s+$/.test(t)) return { space: t };
    const m = t.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
    if (!m[2]) return { punct: t };
    return { lead: m[1], core: m[2], trail: m[3] };
  });
}

function renderMemorize(id) {
  const v = db.verses.find(x => x.id === id);
  if (!v) return location.replace('#/verses');

  const tokens = tokenize(v.text);
  const wordIdx = tokens.map((t, i) => (t.core ? i : -1)).filter(i => i >= 0);
  const hideOrder = shuffle([...wordIdx]);
  const chunk = Math.max(1, Math.ceil(wordIdx.length / 6)); // about six taps to fade it all
  const st = { step: 0, hiddenCount: 0, peek: new Set(), revealed: false };

  function wordsHtml(mode) {
    const hidden = new Set(hideOrder.slice(0, st.hiddenCount));
    return tokens.map((t, i) => {
      if (t.space) return esc(t.space);
      if (t.punct) return esc(t.punct);
      const peeked = st.peek.has(i);
      let cls = 'w', shown = t.core;
      if (mode === 'fade' && hidden.has(i)) cls += peeked ? ' tap peeked' : ' tap blank';
      if (mode === 'letters') {
        cls += peeked ? ' tap peeked' : ' tap letter';
        if (!peeked) shown = [...t.core][0];
      }
      return `${esc(t.lead)}<span class="${cls}" data-i="${i}">${esc(shown)}</span>${esc(t.trail)}`;
    }).join('');
  }

  function draw() {
    const s = st.step;
    const allHidden = st.hiddenCount >= wordIdx.length;
    let body = '', hint = '', controls = '';

    if (s === 0) {
      body = `<div class="verse-text">${esc(v.text)}</div>`;
      hint = 'Read it slowly, out loud if you can.';
    } else if (s === 1) {
      body = `<div class="verse-text" id="words">${wordsHtml('fade')}</div>`;
      hint = st.hiddenCount
        ? 'Say it aloud, filling in the blanks. Tap a blank to peek.'
        : 'Tap “Hide words” to start fading the verse away.';
      controls = `<div class="controls row">
        <button class="btn" id="reset" ${st.hiddenCount ? '' : 'disabled'}>Show all</button>
        <button class="btn ${allHidden ? '' : 'primary'}" id="hide" ${allHidden ? 'disabled' : ''}>Hide words</button>
      </div>`;
    } else if (s === 2) {
      body = `<div class="verse-text" id="words">${wordsHtml('letters')}</div>`;
      hint = 'Recite it from the first letters. Tap a letter to see the word.';
    } else {
      body = `<p class="recite-ref">${esc(v.reference)}</p>` +
        (st.revealed ? `<div class="verse-text">${esc(v.text)}</div>` : '<button class="btn primary" id="reveal">Reveal</button>');
      hint = st.revealed ? 'How did it go? Practice again anytime.' : 'Say the whole verse from memory, then reveal to check.';
    }

    const nextPrimary = s !== 1 || allHidden;
    const forward = s < 3
      ? `<button class="btn ${nextPrimary ? 'primary' : ''}" id="nextstep">Next: ${STEPS[s + 1]}</button>`
      : `${st.revealed ? '<button class="btn" id="again">Start over</button>' : ''}<button class="btn ${st.revealed ? 'primary' : ''}" id="done">Done</button>`;

    app.innerHTML = topbar(v.reference, iconBtn('close', 'Close', 'close')) + `
      <nav class="steps">${STEPS.map((name, i) =>
        `<button class="step${i === s ? ' current' : ''}${i < s ? ' done' : ''}" data-step="${i}">${name}</button>`).join('')}
      </nav>
      <section class="practice">${body}</section>
      <p class="hint">${hint}</p>
      ${controls}
      <footer class="step-nav">
        ${s > 0 ? '<button class="btn" id="prevstep">Back</button>' : ''}
        ${forward}
      </footer>`;

    $('#close').onclick = () => goBack('#/verses');
    app.querySelectorAll('[data-step]').forEach(b => { b.onclick = () => setStep(+b.dataset.step); });
    const on = (sel, fn) => { const el = $(sel); if (el) el.onclick = fn; };
    on('#prevstep', () => setStep(s - 1));
    on('#nextstep', () => setStep(s + 1));
    on('#again', () => setStep(0));
    on('#done', () => goBack('#/verses'));
    on('#reveal', () => { st.revealed = true; draw(); });
    on('#hide', () => {
      st.hiddenCount = Math.min(wordIdx.length, st.hiddenCount + chunk);
      st.peek.clear();
      draw();
    });
    on('#reset', () => {
      st.hiddenCount = 0;
      st.peek.clear();
      draw();
    });

    const words = $('#words');
    if (words) words.onclick = e => {
      const w = e.target.closest('.w.tap');
      if (!w) return;
      const i = +w.dataset.i;
      if (st.peek.has(i)) st.peek.delete(i);
      else st.peek.add(i);
      words.innerHTML = wordsHtml(s === 1 ? 'fade' : 'letters');
    };
  }

  function setStep(n) {
    st.step = n;
    st.peek.clear();
    st.revealed = false;
    draw();
  }

  draw();
}

/* ---------- Breath prayers ---------- */

// A search box appears once there are this many prayers.
const SEARCH_FROM = 6;

// Saved prayers in a list. Tapping one starts the practice; the pencil edits it.
function renderPrayerList() {
  const cats = categories();
  if (ui.prayerCategory && !cats.includes(ui.prayerCategory)) ui.prayerCategory = '';
  const right =
    iconLink('plus', 'Add a breath prayer', '#/prayers/new') +
    iconLink('gear', 'Settings and backup', '#/settings');

  if (!db.prayers.length) {
    app.innerHTML = topbar('Breath Prayers', '', right) + `
      <section class="empty">
        <p class="label">Inhale</p><p class="breath-line">Be still</p>
        <p class="label">Exhale</p><p class="breath-line">and know that I am God</p>
        <a class="btn primary" href="#/prayers/new">Add your first breath prayer</a>
      </section>`;
    return;
  }

  const chips = cats.length
    ? `<div class="chips">${['', ...cats].map(c =>
        `<button class="chip${c === ui.prayerCategory ? ' on' : ''}" data-cat="${esc(c)}">${esc(c || 'All')}</button>`).join('')}</div>`
    : '';

  const len = LENGTHS.find(l => l.id === db.settings.length) || LENGTHS[1];
  const search = db.prayers.length >= SEARCH_FROM;
  if (!search) ui.query.prayers = '';

  app.innerHTML = topbar('Breath Prayers', '', right) + `
    <a class="pace" href="#/settings" aria-label="Pace ${paceText()}, ${len.label}. Change in Settings.">
      <span>${paceText()} · ${len.label}</span><strong>Change</strong>
    </a>
    ${search ? `<div class="search"><input type="search" id="q" placeholder="Search breath prayers" value="${esc(ui.query.prayers)}"></div>` : ''}
    ${chips}
    <ul class="pray-list" id="items"></ul>`;

  // Only the list redraws while typing, so the search box keeps the keyboard.
  const draw = () => {
    const q = ui.query.prayers.trim().toLowerCase();
    const prayers = db.prayers
      .filter(p => !ui.prayerCategory || p.category === ui.prayerCategory)
      .filter(p => `${p.inhale} ${p.exhale} ${p.reference || ''} ${p.category || ''}`.toLowerCase().includes(q))
      .sort(byNewest);
    $('#items').innerHTML = prayers.length ? prayers.map(p => `
      <li>
        <button type="button" class="pray-item" data-pray="${p.id}">
          <span class="pray-inhale">${esc(p.inhale)}</span>
          <span class="pray-exhale">${esc(p.exhale)}</span>
          ${p.reference || p.category ? `<span class="pray-meta">
            ${p.reference ? `<span class="muted">${esc(p.reference)}</span>` : ''}
            ${p.category ? `<span class="tag">${esc(p.category)}</span>` : ''}
          </span>` : ''}
        </button>
        ${iconLink('edit', 'Edit breath prayer', `#/prayers/edit/${p.id}`)}
      </li>`).join('') : '<li class="none">No matches.</li>';

    app.querySelectorAll('[data-pray]').forEach(b => {
      b.onclick = () => {
        ui.prayReady = b.dataset.pray;
        location.hash = `#/prayers/pray/${b.dataset.pray}`;
      };
    });
  };

  app.querySelectorAll('[data-cat]').forEach(b => {
    b.onclick = () => {
      ui.prayerCategory = b.dataset.cat;
      app.querySelectorAll('[data-cat]').forEach(c => c.classList.toggle('on', c === b));
      draw();
    };
  });
  if (search) $('#q').oninput = e => { ui.query.prayers = e.target.value; draw(); };
  draw();
}

function renderPrayerForm(id) {
  const p = id ? db.prayers.find(x => x.id === id) : null;
  if (id && !p) return location.replace('#/prayers');
  const cats = categories();

  app.innerHTML = topbar(p ? 'Edit breath prayer' : 'New breath prayer', iconBtn('close', 'Cancel', 'cancel')) + `
    <form class="form" id="form" novalidate>
      <label>Inhale
        <input name="inhale" placeholder="e.g. Be still" autocomplete="off" value="${esc(p?.inhale)}">
      </label>
      <label>Exhale
        <input name="exhale" placeholder="e.g. and know that I am God" autocomplete="off" value="${esc(p?.exhale)}">
      </label>
      <label><span>Reference <span class="opt">(optional)</span></span>
        <input name="reference" placeholder="e.g. Psalm 46:10" autocomplete="off" value="${esc(p?.reference)}">
      </label>
      <label><span>Category <span class="opt">(optional)</span></span>
        <input name="category" id="category" placeholder="e.g. Anxiety" autocomplete="off" value="${esc(p?.category)}">
      </label>
      ${cats.length ? `<div class="chips wrap">${cats.map(c => `<button type="button" class="chip" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
      <p class="error" id="err" hidden></p>
      <button class="btn primary block" type="submit">Save</button>
      ${p ? '<button class="btn danger block" type="button" id="del">Delete breath prayer</button>' : ''}
    </form>`;

  const catInput = $('#category');
  const markChips = () => app.querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('on', b.dataset.cat === catInput.value.trim()));
  app.querySelectorAll('[data-cat]').forEach(b => {
    b.onclick = () => {
      catInput.value = catInput.value.trim() === b.dataset.cat ? '' : b.dataset.cat;
      markChips();
      guard.markDirty();
    };
  });
  catInput.oninput = markChips;
  markChips();

  const guard = guardForm($('#form'), '#/prayers');
  $('#cancel').onclick = () => guard.cancel();
  $('#form').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const inhale = f.get('inhale').trim();
    const exhale = f.get('exhale').trim();
    const reference = f.get('reference').trim();
    let category = f.get('category').trim();
    if (!inhale || !exhale) return showError('Please enter both the inhale and the exhale.');
    // Reuse an existing category's spelling so "anxiety" and "Anxiety" stay one category.
    category = cats.find(c => c.toLowerCase() === category.toLowerCase()) || category;

    const now = Date.now();
    if (p) Object.assign(p, { inhale, exhale, reference, category, updatedAt: now });
    else db.prayers.push({ id: uid(), inhale, exhale, reference, category, createdAt: now, updatedAt: now });
    save();
    guard.leave();
  };
  if (p) $('#del').onclick = async () => {
    if (!(await askConfirm('Delete this breath prayer?', 'It will be removed from this phone.', 'Delete', true))) return;
    db.prayers = db.prayers.filter(x => x !== p);
    save();
    guard.leave();
  };
}

/* ---------- Pray: guided breathing ---------- */

const LENGTHS = [
  { id: '1m', label: '1 minute', secs: 60 },
  { id: '3m', label: '3 minutes', secs: 180 },
  { id: '5m', label: '5 minutes', secs: 300 },
  { id: '10m', label: '10 minutes', secs: 600 },
  { id: '10b', label: '10 breaths', breaths: 10 },
  { id: '20b', label: '20 breaths', breaths: 20 },
];

// [min, max] for each stepper setting. A hold of 0 skips it.
const LIMITS = { inhale: [2, 10], hold: [0, 10], exhale: [2, 12], cpBreaths: [1, 10], cpMinutes: [5, 20] };

const secs = n => (n ? `${n} sec` : 'Off');
const SHOW = { cpBreaths: n => `${n} breath${n === 1 ? '' : 's'}`, cpMinutes: n => `${n} min` };
const showSetting = key => (SHOW[key] || secs)(db.settings[key]);

function stepper(key, label) {
  return `
    <div class="setting"><span>${label}</span>
      <div class="stepper">
        <button type="button" data-key="${key}" data-d="-1" aria-label="${label}: less">−</button>
        <output id="${key}-val" aria-live="polite">${showSetting(key)}</output>
        <button type="button" data-key="${key}" data-d="1" aria-label="${label}: more">+</button>
      </div>
    </div>`;
}

function wireSteppers() {
  const s = db.settings;
  app.querySelectorAll('[data-key]').forEach(b => {
    b.onclick = () => {
      const key = b.dataset.key;
      const [min, max] = LIMITS[key];
      s[key] = Math.max(min, Math.min(max, s[key] + Number(b.dataset.d)));
      $(`#${key}-val`).textContent = showSetting(key);
      save();
    };
  });
}

// "4s in · 4s hold · 4s out · 4s hold"
function paceText() {
  const s = db.settings;
  const hold = s.hold ? `${s.hold}s hold` : '';
  return [`${s.inhale}s in`, hold, `${s.exhale}s out`, hold].filter(Boolean).join(' · ');
}

// Pace, length and cue settings, shown on the Settings page.
function breathSettingsHtml() {
  const s = db.settings;
  return `
    <div class="settings">
      ${stepper('inhale', 'Breathe in')}
      ${stepper('hold', 'Hold')}
      ${stepper('exhale', 'Breathe out')}
      <label class="setting"><span>Length</span>
        <select id="length">${LENGTHS.map(l => `<option value="${l.id}" ${l.id === s.length ? 'selected' : ''}>${l.label}</option>`).join('')}</select>
      </label>
      <label class="setting"><span>Vibrate</span><input type="checkbox" class="switch" id="vibrate" ${s.vibrate ? 'checked' : ''}></label>
      <label class="setting"><span>Soft chime</span><input type="checkbox" class="switch" id="chime" ${s.chime ? 'checked' : ''}></label>
    </div>`;
}

function wireBreathSettings() {
  const s = db.settings;
  wireSteppers();
  $('#length').onchange = e => { s.length = e.target.value; save(); };
  $('#vibrate').onchange = e => { s.vibrate = e.target.checked; save(); };
  $('#chime').onchange = e => { s.chime = e.target.checked; save(); };
}

// Starts the practice right away, using the pace from Settings.
function renderPray(id) {
  const p = db.prayers.find(x => x.id === id);
  const ready = ui.prayReady === id;
  ui.prayReady = '';
  if (!p || !ready) return location.replace('#/prayers');
  startSession(p);
}

/* ---------- Sessions: screen, sound and timers ---------- */

// Keeps the screen on, makes the sounds, and tracks timers so that leaving
// the screen (Stop, Back, or a new route) stops everything at once.
function sessionKit(withSound) {
  let wakeLock = null, audio = null, stopped = false;
  const timers = new Set(), intervals = new Set();

  async function lockScreen() {
    try {
      if ('wakeLock' in navigator) {
        const lock = await navigator.wakeLock.request('screen');
        if (stopped) lock.release().catch(() => {});
        else wakeLock = lock;
      }
    } catch (e) { /* not supported or denied */ }
  }
  const onVisible = () => { if (document.visibilityState === 'visible' && !stopped) lockScreen(); };
  document.addEventListener('visibilitychange', onVisible);
  lockScreen();

  if (withSound) {
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; }
  }

  function tone(freq, volume, length) {
    if (!audio) return;
    const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + length + 0.1);
  }

  const kit = {
    later(fn, ms) {
      const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
      timers.add(t);
      return t;
    },
    every(fn, ms) {
      intervals.add(setInterval(fn, ms));
    },
    cancel(t) {
      clearTimeout(t);
      timers.delete(t);
    },
    chime: freq => tone(freq, 0.12, 1.6),
    // A soft bell: a low tone with two fainter overtones, fading slowly.
    bell() {
      tone(220, 0.14, 5);
      tone(594, 0.05, 3.5);
      tone(1122, 0.025, 2.5);
    },
    buzz(pattern) {
      if (navigator.vibrate) navigator.vibrate(pattern);
    },
    stop() {
      stopped = true;
      timers.forEach(clearTimeout);
      intervals.forEach(clearInterval);
      timers.clear();
      intervals.clear();
      document.removeEventListener('visibilitychange', onVisible);
      if (wakeLock) wakeLock.release().catch(() => {});
      if (audio) audio.close().catch(() => {});
      wakeLock = audio = null;
    },
  };
  onLeave(kit.stop);
  return kit;
}

// Breathes in → hold → out → hold on the session screen until done(breaths so far) is true.
function breathe(kit, p, { done, onBreath = () => {}, onFinish }) {
  const s = db.settings;
  const circle = $('#circle'), phase = $('#phase'), words = $('#words');
  // One pulse for inhale, a short tap for hold, two for exhale, so you can pray with eyes closed.
  const buzz = pattern => { if (s.vibrate) kit.buzz(pattern); };
  const chime = freq => { if (s.chime) kit.chime(freq); };
  let breaths = 0;

  function inhale() {
    phase.textContent = 'Breathe in';
    words.textContent = p.inhale;
    circle.style.transitionDuration = `${s.inhale}s`;
    circle.classList.add('full');
    buzz(80);
    chime(392);
    onBreath(breaths);
    kit.later(s.hold ? () => hold(exhale) : exhale, s.inhale * 1000);
  }

  // The circle and the words stay as they are while holding: full after the inhale, small after the exhale.
  function hold(then) {
    phase.textContent = 'Hold';
    buzz(30);
    chime(349);
    kit.later(then, s.hold * 1000);
  }

  function exhale() {
    phase.textContent = 'Breathe out';
    words.textContent = p.exhale;
    circle.style.transitionDuration = `${s.exhale}s`;
    circle.classList.remove('full');
    buzz([60, 120, 60]);
    chime(294);
    const next = () => {
      breaths++;
      if (done(breaths)) onFinish();
      else inhale();
    };
    kit.later(s.hold ? () => hold(next) : next, s.exhale * 1000);
  }

  inhale();
}

const sessionHtml = (extra = '') => `
  ${iconBtn('close', 'Stop', 'stop').replace('icon-btn', 'icon-btn session-close')}
  <p class="remaining" id="remaining"></p>
  <div class="breath-stage" aria-hidden="true"><span class="ring"></span><div class="circle" id="circle"></div></div>
  <p class="phase" id="phase" aria-live="polite"></p>
  <p class="breath-words" id="words" aria-live="polite"></p>
  ${extra}`;

function startSession(p) {
  const s = db.settings;
  const len = LENGTHS.find(l => l.id === s.length) || LENGTHS[1];

  app.innerHTML = `<section class="session">${sessionHtml()}</section>`;
  $('#phase').textContent = 'Get comfortable…';

  const remaining = $('#remaining');
  const kit = sessionKit(s.chime);
  let startedAt = 0, breaths = 0;

  function showRemaining() {
    if (len.breaths) {
      remaining.textContent = `Breath ${Math.min(breaths + 1, len.breaths)} of ${len.breaths}`;
    } else {
      const left = Math.max(0, Math.ceil(len.secs - (Date.now() - startedAt) / 1000));
      remaining.textContent = clock(left);
    }
  }

  function finish() {
    kit.stop();
    if (s.vibrate) kit.buzz(200);
    app.innerHTML = `
      <section class="amen">
        <p class="amen-word">Amen.</p>
        <p class="breath-line">${esc(p.inhale)}</p>
        <p class="breath-line">${esc(p.exhale)}</p>
        <div class="row">
          <button class="btn" id="again">Pray again</button>
          <button class="btn primary" id="done">Done</button>
        </div>
      </section>`;
    $('#again').onclick = () => startSession(p);
    $('#done').onclick = () => goBack('#/prayers');
  }

  $('#stop').onclick = () => { kit.stop(); goBack('#/prayers'); };

  kit.later(() => {
    startedAt = Date.now();
    kit.every(showRemaining, 1000);
    breathe(kit, p, {
      done: n => (len.breaths ? n >= len.breaths : (Date.now() - startedAt) / 1000 >= len.secs),
      onBreath: n => { breaths = n; showRemaining(); },
      onFinish: finish,
    });
  }, 2500);
}

const clock = secsLeft => `${Math.floor(secsLeft / 60)}:${String(secsLeft % 60).padStart(2, '0')}`;

/* ---------- Centering prayer ---------- */

function renderCentering() {
  const s = db.settings;
  const breath = db.prayers.some(p => p.id === s.cpOpening);
  if (!breath && s.cpOpening !== 'none') s.cpOpening = 'lords';
  if (!db.words.includes(s.cpWord)) s.cpWord = db.words[0] || '';
  const pace = paceText();
  const prayers = [...db.prayers].sort(byNewest);

  app.innerHTML = topbar('Centering Prayer', '', iconLink('gear', 'Settings and backup', '#/settings')) + `
    <section class="pray-setup">
      <div class="settings">
        <label class="setting"><span>Opening prayer</span>
          <select id="opening">
            <option value="none" ${s.cpOpening === 'none' ? 'selected' : ''}>None</option>
            <option value="lords" ${s.cpOpening === 'lords' ? 'selected' : ''}>The Lord’s Prayer</option>
            ${prayers.length ? `<optgroup label="Breath prayers">${prayers.map(p =>
              `<option value="${p.id}" ${p.id === s.cpOpening ? 'selected' : ''}>${esc(p.inhale)} / ${esc(p.exhale)}</option>`).join('')}</optgroup>` : ''}
          </select>
        </label>
        ${breath ? stepper('cpBreaths', 'Breaths') : ''}
      </div>
      ${breath ? `<p class="muted note">At your breath prayer pace: ${pace}.</p>` : ''}
      <div class="settings word-box">
        <h2>Sacred word</h2>
        <p class="muted">The symbol of your intention to consent to God’s presence and action within.</p>
        <div class="chips wrap">
          ${db.words.map(w => `
            <span class="chip word-chip${w === s.cpWord ? ' on' : ''}">
              <button type="button" class="pick" data-word="${esc(w)}" aria-pressed="${w === s.cpWord}">${esc(w)}</button>
              <button type="button" class="remove" data-remove="${esc(w)}" aria-label="Remove ${esc(w)}">×</button>
            </span>`).join('')}
          <button type="button" class="chip add" id="add-word">+ Add</button>
        </div>
      </div>
      <div class="settings">
        ${stepper('cpMinutes', 'Silent prayer')}
        <label class="setting"><span>Bells</span><input type="checkbox" class="switch" id="bells" ${s.cpBells ? 'checked' : ''}></label>
      </div>
      <button class="btn primary block" id="begin" ${s.cpWord ? '' : 'disabled'}>Begin</button>
    </section>`;

  wireSteppers();
  $('#opening').onchange = e => { s.cpOpening = e.target.value; save(); renderCentering(); };
  $('#bells').onchange = e => { s.cpBells = e.target.checked; save(); };

  app.querySelectorAll('[data-word]').forEach(b => {
    b.onclick = () => {
      s.cpWord = b.dataset.word;
      save();
      renderCentering();
    };
  });
  app.querySelectorAll('[data-remove]').forEach(b => {
    b.onclick = async () => {
      const w = b.dataset.remove;
      if (!(await askConfirm(`Remove “${w}”?`, 'It will no longer be one of your sacred words.', 'Remove', true))) return;
      db.words = db.words.filter(x => x !== w);
      save();
      renderCentering();
    };
  });

  $('#add-word').onclick = async () => {
    const w = ((await askText('Add a sacred word', 'e.g. Shalom', 40)) || '').slice(0, 40);
    if (!w) return;
    const existing = db.words.find(x => x.toLowerCase() === w.toLowerCase());
    if (!existing) db.words.push(w);
    s.cpWord = existing || w;
    save();
    renderCentering();
  };

  $('#begin').onclick = () => {
    ui.centeringReady = true;
    location.hash = '#/centering/pray';
  };
}

// Opening prayer → sacred word → silence with a glowing circle → bells → Amen.
function startCentering() {
  if (!ui.centeringReady) return location.replace('#/centering');
  ui.centeringReady = false;

  const s = db.settings;
  const opening = db.prayers.find(p => p.id === s.cpOpening); // a breath prayer, if one was chosen
  const word = s.cpWord;
  const FADE = 900; // matches the .cp-text fade in styles.css

  app.innerHTML = `
    <section class="session cp quiet" id="session">
      ${sessionHtml(`
        <p class="stop-hint hidden" id="stop-hint" aria-live="polite"></p>
        <div class="cp-overlay" aria-live="polite"><p class="label cp-label" id="cp-label">Get comfortable…</p><p class="cp-text" id="cp-text"></p></div>`)}
    </section>`;

  const session = $('#session'), label = $('#cp-label'), text = $('#cp-text');
  const circle = $('#circle'), phase = $('#phase'), words = $('#words'), remaining = $('#remaining');
  const kit = sessionKit(s.cpBells || (opening && s.chime));
  const mode = m => { session.className = `session cp ${m}`; };
  let onTap = null;

  session.onclick = e => { if (onTap && !e.target.closest('#stop')) onTap(); };

  // Ending takes two taps on ×, so a stray touch during the silence doesn't end the prayer.
  const stopHint = $('#stop-hint');
  let stopArmed = null;
  $('#stop').onclick = () => {
    if (stopArmed) {
      kit.stop();
      return goBack('#/centering');
    }
    stopHint.textContent = 'Tap × again to end';
    stopHint.classList.remove('hidden');
    stopArmed = kit.later(() => {
      stopArmed = null;
      stopHint.classList.add('hidden');
    }, 3000);
  };

  // Each phrase stays about 5 seconds, longer ones a little more. A tap moves on sooner.
  function lordsPrayer(i) {
    if (i >= LORDS_PRAYER.length) {
      onTap = null;
      return sacredWord();
    }
    const line = LORDS_PRAYER[i];
    text.textContent = line;
    text.classList.remove('hidden');
    const next = () => {
      kit.cancel(t);
      onTap = null;
      text.classList.add('hidden');
      if (i === LORDS_PRAYER.length - 1) label.classList.add('hidden');
      kit.later(() => lordsPrayer(i + 1), FADE);
    };
    const t = kit.later(next, Math.max(5000, 2500 + line.split(' ').length * 450));
    onTap = next;
  }

  function breathOpening() {
    mode('breathing');
    breathe(kit, opening, {
      done: n => n >= s.cpBreaths,
      onBreath: n => { remaining.textContent = `Breath ${n + 1} of ${s.cpBreaths}`; },
      onFinish: () => {
        mode('quiet');
        kit.later(sacredWord, 1500);
      },
    });
  }

  function sacredWord() {
    phase.textContent = words.textContent = '';
    label.textContent = 'Sacred Word';
    text.textContent = word;
    text.classList.add('word');
    label.classList.remove('hidden');
    text.classList.remove('hidden');
    // The word stays about 10 seconds. A tap moves on to the silence sooner.
    const t = kit.later(silence, FADE + 10000);
    onTap = () => { kit.cancel(t); silence(); };
  }

  // The word fades as the circle fades in. Tapping shows the word and time left for a moment.
  function silence() {
    text.classList.add('hidden');
    label.classList.add('hidden');
    words.classList.add('hidden');
    words.textContent = word;
    circle.classList.remove('full');
    circle.style.transitionDuration = '4s';
    circle.classList.add('glow');
    mode('silence');
    if (s.cpBells) kit.bell();

    const endAt = Date.now() + s.cpMinutes * 60000;
    let hideTimer = null;
    onTap = () => {
      remaining.textContent = `${clock(Math.max(0, Math.ceil((endAt - Date.now()) / 1000)))} left`;
      remaining.classList.add('shown');
      words.classList.remove('hidden');
      kit.cancel(hideTimer);
      hideTimer = kit.later(() => {
        remaining.classList.remove('shown');
        words.classList.add('hidden');
      }, 4000);
    };
    kit.later(end, s.cpMinutes * 60000);
  }

  function end() {
    onTap = null;
    remaining.classList.remove('shown');
    words.classList.add('hidden');
    mode('ending');
    kit.buzz(200);
    if (s.cpBells) [0, 2500, 5000].forEach(ms => kit.later(() => kit.bell(), ms));
    kit.later(amen, s.cpBells ? 9000 : 5000);
  }

  function amen() {
    kit.stop();
    app.innerHTML = `
      <section class="amen">
        <p class="amen-word">Amen.</p>
        <div class="row"><button class="btn primary" id="done">Done</button></div>
      </section>`;
    $('#done').onclick = () => goBack('#/centering');
  }

  kit.later(() => {
    if (opening) {
      label.textContent = '';
      breathOpening();
    } else if (s.cpOpening === 'none') {
      sacredWord();
    } else {
      label.textContent = 'The Lord’s Prayer';
      lordsPrayer(0);
    }
  }, 2500);
}

/* ---------- Lists (manage, search) ---------- */

const LISTS = {
  verses: {
    title: 'All verses',
    addLabel: 'Add a verse',
    search: 'Search verses',
    empty: 'No verses yet.',
    items: () => db.verses,
    text: v => `${v.reference} ${v.text}`,
    row: v => `<strong>${esc(v.reference)}</strong><span class="snippet">${esc(v.text)}</span>`,
  },
};

function renderList(kind) {
  const cfg = LISTS[kind];
  app.innerHTML = topbar(cfg.title, iconBtn('back', 'Back', 'back'), iconLink('plus', cfg.addLabel, `#/${kind}/new`)) + `
    <div class="search"><input type="search" id="q" placeholder="${cfg.search}" value="${esc(ui.query[kind])}"></div>
    <ul class="list" id="items"></ul>`;

  $('#back').onclick = () => goBack(`#/${kind}`);
  const draw = () => {
    const q = ui.query[kind].trim().toLowerCase();
    const items = cfg.items().filter(x => cfg.text(x).toLowerCase().includes(q)).sort(byNewest);
    $('#items').innerHTML = items.length
      ? items.map(x => `<li><a href="#/${kind}/edit/${x.id}">${cfg.row(x)}</a></li>`).join('')
      : `<li class="none">${cfg.items().length ? 'No matches.' : cfg.empty}</li>`;
  };
  $('#q').oninput = e => { ui.query[kind] = e.target.value; draw(); };
  draw();
}

/* ---------- Settings & backup ---------- */

function renderSettings() {
  const last = db.settings.lastBackup ? new Date(db.settings.lastBackup).toLocaleDateString() : 'never';
  app.innerHTML = topbar('Settings', iconBtn('back', 'Back', 'back')) + `
    <section class="panel">
      <h2>Backup</h2>
      <p>Your verses and prayers are saved only on this phone. Save a backup file now and then, and keep a copy in Google Drive, so you never lose them.</p>
      <p class="muted">${db.verses.length} verses · ${db.prayers.length} breath prayers · Last backup: ${last}</p>
      <button class="btn primary block" id="export">Save backup file</button>
      <label class="btn block">Restore from backup file<input type="file" id="import" accept="application/json,.json" hidden></label>
      <p class="muted" id="status" hidden></p>
    </section>
    <section class="panel">
      <h2>Breath prayer</h2>
      ${breathSettingsHtml()}
    </section>
    <section class="panel">
      <h2>Install</h2>
      <p class="muted">In Chrome, open the ⋮ menu and tap “Add to Home screen” or “Install app.” Perfect Peace then opens like any other app and works offline.</p>
    </section>
    <section class="panel">
      <p class="epigraph">“${esc(ISAIAH.text.replace(' (KJV)', ''))}”</p>
      <p class="muted">${ISAIAH.reference} (KJV)</p>
    </section>`;

  $('#back').onclick = () => goBack('#/verses');
  wireBreathSettings();
  $('#export').onclick = exportBackup;
  $('#import').onchange = e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) importBackup(file);
  };
}

async function exportBackup() {
  const json = JSON.stringify({
    app: 'perfect-peace',
    version: 1,
    exportedAt: new Date().toISOString(),
    verses: db.verses,
    prayers: db.prayers,
    words: db.words,
  }, null, 2);
  const name = `perfect-peace-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([json], name, { type: 'application/json' });

  // Prefer the Android share sheet (Drive, email...) when the browser allows it.
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Perfect Peace backup' });
      return markBackedUp('Backup saved.');
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  markBackedUp('Backup saved to your Downloads folder.');
}

function markBackedUp(message) {
  db.settings.lastBackup = Date.now();
  save();
  renderSettings();
  const status = $('#status');
  status.textContent = message;
  status.hidden = false;
}

async function importBackup(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
    if (!Array.isArray(data.verses) || !Array.isArray(data.prayers)) throw new Error('not a backup');
  } catch (e) {
    return tell('Not a backup file', "That file doesn't look like a Perfect Peace backup.");
  }

  const str = x => (typeof x === 'string' ? x : '');
  const time = x => (Number.isFinite(x) ? x : Date.now());
  const verses = data.verses
    .filter(v => v && v.id && str(v.reference) && str(v.text))
    .map(v => ({ id: String(v.id), reference: v.reference, text: v.text, createdAt: time(v.createdAt), updatedAt: time(v.updatedAt) }));
  const prayers = data.prayers
    .filter(p => p && p.id && str(p.inhale) && str(p.exhale))
    .map(p => ({
      id: String(p.id), inhale: p.inhale, exhale: p.exhale, reference: str(p.reference), category: str(p.category),
      createdAt: time(p.createdAt), updatedAt: time(p.updatedAt),
    }));

  const ok = await askConfirm(
    `Restore ${verses.length} verses and ${prayers.length} breath prayers?`,
    'Entries already on this phone are kept. Any that are also in the backup are replaced by the backup copy.',
    'Restore');
  if (!ok) return;

  const merge = (current, incoming) => {
    const byId = new Map(current.map(x => [x.id, x]));
    incoming.forEach(x => byId.set(x.id, x));
    return [...byId.values()];
  };
  db.verses = merge(db.verses, verses);
  db.prayers = merge(db.prayers, prayers);
  // Sacred words: add any from the backup that aren't here yet.
  if (Array.isArray(data.words)) {
    data.words.filter(w => str(w).trim() && !db.words.some(x => x.toLowerCase() === w.trim().toLowerCase()))
      .forEach(w => db.words.push(w.trim()));
  }
  ui.verseOrder = null;
  save();
  renderSettings();
  const status = $('#status');
  status.textContent = 'Backup restored.';
  status.hidden = false;
}

/* ---------- Start ---------- */

if ('serviceWorker' in navigator) {
  // When a new version of the app takes over, reload once so it shows right away.
  // (Skipped on the very first install, when there was no earlier version.)
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline support unavailable', e));
}

route();
