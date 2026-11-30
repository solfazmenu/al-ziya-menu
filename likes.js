/* Likes + "Most loved" for the Al Ziya Fathima menu.
 *
 * Counts live in Firebase Firestore (document stats/likes). Visitors are
 * signed in anonymously (no name or email), each visitor can like a dish
 * once, and firestore.rules checks every like/unlike.
 * If Firebase can't be reached, the menu keeps working without hearts.
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged, connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, onSnapshot, writeBatch, increment,
  collection, query, where, getDocs, FieldPath, connectFirestoreEmulator
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

// Public web config of the Firebase project (safe to publish; access is
// controlled by firestore.rules, not by hiding these values).
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyApdq2kSdVYz0_DHlRzLOztCHnkvrpyG88',
  authDomain: 'al-ziya-menu.firebaseapp.com',
  projectId: 'al-ziya-menu',
  appId: '1:136389846053:web:febe22d5295f9e8f688bcc'
};

// Local testing only: http://localhost:8080/?emulator uses the Firebase
// emulators (npx firebase-tools emulators:start) instead of the real database.
const USE_EMULATOR = location.hostname === 'localhost' &&
  new URLSearchParams(location.search).has('emulator');
const EMULATOR_CONFIG = { apiKey: 'demo-key', projectId: 'demo-alziya', appId: 'demo-app', authDomain: 'localhost' };

const TOP_N = 6;               // how many dishes "Most loved" shows
const MIN_LIKES = 1;           // a dish needs at least this many likes to appear
const LOVED_ID = 'most-loved';
const LOVED_TITLE = 'MOST LOVED';

const HEART = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
  '<path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.4h2c.7-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>';

let counts = {};               // dishId -> likes
const mine = new Set();        // dishIds this visitor liked
let uid = null;
let db = null;
let statsRef = null;
let ready = false;
let lastFiltered = false;
const busy = new Set();

const grid = document.getElementById('grid');
const rail = document.getElementById('rail');

function api() { return window.alziyaMenu; }

function allItems() {
  const out = new Map();
  const cats = api() ? api().categories() : [];
  cats.forEach(c => c.items.forEach(item => { if (item.id) out.set(item.id, item); }));
  return out;
}

/* ---------- hearts on every row ---------- */

function heartFor(dish, name) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'like-btn';
  btn.dataset.dish = dish;
  btn.dataset.name = name;
  btn.innerHTML = HEART + '<span class="like-count"></span>';
  paintHeart(btn);
  return btn;
}

function paintHeart(btn) {
  const dish = btn.dataset.dish;
  const n = counts[dish] || 0;
  const on = mine.has(dish);
  btn.classList.toggle('liked', on);
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.setAttribute('aria-label', (on ? 'Unlike ' : 'Like ') + btn.dataset.name +
    (n ? ' (' + n + (n === 1 ? ' like)' : ' likes)') : ''));
  btn.querySelector('.like-count').textContent = n ? String(n) : '';
  btn.disabled = !ready;
}

function decorateRows(root) {
  root.querySelectorAll('.row[data-dish]').forEach(row => {
    if (row.querySelector('.like-btn')) { return; }
    const text = row.querySelector('.row-text');
    const name = row.querySelector('.row-name');
    if (!text || !name) { return; }
    text.appendChild(heartFor(row.dataset.dish, name.textContent.replace(/​/g, '')));
  });
}

function repaintAll() {
  grid.querySelectorAll('.like-btn').forEach(paintHeart);
}

/* ---------- "Most loved" section ---------- */

function topDishes() {
  const items = allItems();
  return Object.keys(counts)
    .filter(id => (counts[id] || 0) >= MIN_LIKES && items.has(id))
    .sort((a, b) => (counts[b] - counts[a]) || items.get(a).name.localeCompare(items.get(b).name))
    .slice(0, TOP_N)
    .map(id => items.get(id));
}

function renderLoved() {
  const old = document.getElementById('cat-' + LOVED_ID);
  if (old) { old.remove(); }
  const oldRail = rail.querySelector('.rail-item[data-cat="' + LOVED_ID + '"]');
  if (oldRail) { oldRail.remove(); }
  if (!api() || lastFiltered || !grid.firstElementChild) { return; }
  const top = topDishes();
  if (top.length === 0) { return; }

  const section = document.createElement('section');
  section.className = 'cat-section loved-section';
  section.id = 'cat-' + LOVED_ID;
  const head = api().buildHeading(LOVED_TITLE, top.length);
  head.classList.add('loved-heading');
  section.appendChild(head);
  const rows = document.createElement('div');
  rows.className = 'rows';
  top.forEach(item => rows.appendChild(api().buildRow(item)));
  section.appendChild(rows);
  grid.insertBefore(section, grid.firstElementChild);
  decorateRows(section);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'rail-item rail-loved';
  btn.dataset.cat = LOVED_ID;
  btn.textContent = '♥ ' + LOVED_TITLE;
  rail.insertBefore(btn, rail.firstChild);
  api().refreshSpy();
}

function lovedOrderKey() {
  return topDishes().map(i => i.id + ':' + counts[i.id]).join(',');
}

/* ---------- like / unlike ---------- */

async function toggle(btn) {
  const dish = btn.dataset.dish;
  if (!ready || busy.has(dish)) { return; }
  busy.add(dish);
  const liking = !mine.has(dish);
  // optimistic update
  if (liking) { mine.add(dish); } else { mine.delete(dish); }
  counts[dish] = Math.max(0, (counts[dish] || 0) + (liking ? 1 : -1));
  repaintAll();
  try {
    const likeRef = doc(db, 'likes', uid + '~' + dish);
    const batch = writeBatch(db);
    if (liking) { batch.set(likeRef, { uid: uid, dish: dish }); } else { batch.delete(likeRef); }
    batch.update(statsRef, new FieldPath('counts', dish), increment(liking ? 1 : -1), 'last', dish);
    await batch.commit();
  } catch (err) {
    console.warn('[likes] could not save', err && err.code);
    // roll back; the live snapshot will correct the count
    if (liking) { mine.delete(dish); } else { mine.add(dish); }
    await reloadMine();
  } finally {
    busy.delete(dish);
    repaintAll();
  }
}

async function reloadMine() {
  const snap = await getDocs(query(collection(db, 'likes'), where('uid', '==', uid)));
  mine.clear();
  snap.forEach(d => { const dish = d.get('dish'); if (dish) { mine.add(dish); } });
}

/* ---------- start ---------- */

document.addEventListener('menu:rendered', e => {
  lastFiltered = !!(e.detail && e.detail.filtered);
  decorateRows(grid);
  renderLoved();
});

grid.addEventListener('click', e => {
  const btn = e.target.closest('.like-btn');
  if (btn) { toggle(btn); }
});

async function start() {
  const config = USE_EMULATOR ? EMULATOR_CONFIG : FIREBASE_CONFIG;
  if (!config) { return; }
  try {
    const app = initializeApp(config);
    const auth = getAuth(app);
    db = getFirestore(app);
    if (USE_EMULATOR) {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', 8085);
    }
    statsRef = doc(db, 'stats', 'likes');
    uid = await new Promise((resolve, reject) => {
      const stop = onAuthStateChanged(auth, user => {
        if (user) { stop(); resolve(user.uid); }
      }, reject);
      signInAnonymously(auth).catch(reject);
    });
    const first = await getDoc(statsRef);
    if (!first.exists()) {
      try { await setDoc(statsRef, { counts: {}, last: '' }); } catch (_) { /* someone else created it */ }
    }
    await reloadMine();
    ready = true;
    let lovedKey = '';
    onSnapshot(statsRef, snap => {
      counts = Object.assign({}, (snap.exists() && snap.get('counts')) || {});
      repaintAll();
      const key = lovedOrderKey();
      if (key !== lovedKey) { lovedKey = key; renderLoved(); }
    }, err => console.warn('[likes] live updates stopped', err && err.code));
  } catch (err) {
    console.warn('[likes] likes are off', err && (err.code || err.message));
  }
}

decorateRows(grid);
start();
