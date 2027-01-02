// Admin area: data and corrections, draw, sheets and results. Everything shown here comes from admin/data.json, which only the admin login can open.
import { h, plural, groupsText, birdsText, fold, when, toast, ask, button, pick, step } from './ui.js?v=20270102z';
import { runDraw, groupSizes, review, insert, BETWEEN } from './draw.js?v=20270102z';
import { people, pairKey } from './kin.js?v=20270102z';
import { FIELDS, NEW, OWNER, personOf, compose, applyEdits, warnings, tidy, isNumber, chips, lacks, ringTwins, teamFirst, learnOwners, holdsOwner, visible, outside, hushNotes, inLog, derive, called, whoOf, setWho } from './records.js?v=20270102z';
import { findBirds, directory, findPeople, samePerson, boughtBy } from './transfer.js?v=20270102z';
import { knownBox, calmEnter } from './known.js?v=20270102z';
import { scan, listen, refIn, digits } from './scan.js?v=20270102z';
import { check, renew, versionLine } from './fresh.js?v=20270102z';
import { needsLook, wasLooked, setLook, lookView, CUT, cutIcon, EARLY, turned, setTurned } from './look.js?v=20270102z';
import { moveTurn, STATUS, RULES, readTime, byTime, through, winners, tally, withRepeats, numberOf, birdOf, overall, saidOf, runs, did, regrouped } from './outcome.js?v=20270102z';
import { SPACE, join, forget, same, full, zip, unzip, space, Refused, LATE, AGAIN } from './sync.js?v=20270102z';
import { againView, repeatsOf, countOf } from './again.js?v=20270102z';
import { findings } from './review.js?v=20270102z';
import { teamList, teamGroups, teamLike, teamEdits, LAST } from './teams.js?v=20270102z';
import { sheetPages, dataPages, teamForm, transferForm, toSvg, toPdf, IMAGES, LARGE } from './sheets.js?v=20270102z';
import { personView } from './person.js?v=20270102z';
import './edition.js?v=20270102z'; // <marmi-edition>, the same file as marmi.live
import { envelopePages, INSIDE, insideField, envelopeSet, envelopeFields, onEnvelope } from './envelope.js?v=20270102z';
import { boxesView } from './boxes.js?v=20270102z';
import { shiftsView, shiftId, moved, settled, MOVE, UNMOVE, unstruck } from './shifts.js?v=20270102z';
import { moveBird } from './move.js?v=20270102z';
import { openPurse } from './purse.js?v=20270102z';
import { financeView, leaveFinance } from './finance.js?v=20270102z';
import { NOTES, brief, unbrief } from './notes.js?v=20270102z';
import { veilKeys, veilWork, lastCopy, leaveCopy, nameless, copyOf, approved, secret, unveil, openParts, phoneBook, withPhones, heldCuts, sureEdits, cutId, wasSure } from './veil.js?v=20270102z';
import { guard, shut, prints, HINT, prizesView } from './viewer.js?v=20270102z';
import { teamKeys, bossKeys, keysOf, adminKeys, firm, shut as shutBox, unshut, writes, covers, mayWrite, parted, whole, keepSure, keepOwn, sureParts, partKey, folded, envelopeOf as sealFor, phonesKey, sees as seesPhones, userOf, call, desk, Gone } from './crew.js?v=20270102z';
import { usersView, teamTitles } from './users.js?v=20270102z';
import { shell, turn, between, appCard, slider } from './shell.js?v=20270102z';
import { countUp, rings, welcome, soonCard, cheer, cheerPicture, endParty } from './touches.js?v=20270102z';
import { talaPages, talaTables } from './tala.js?v=20270102z';
import { harvestView, reportPages, rate } from './harvest.js?v=20270102z';
import { dayReport } from './report.js?v=20270102z';
import { sizesOf, sizesView, sizesDoor } from './sizes.js?v=20270102z';
import { story, capsule, longPress, holdMenu, shrink, skeleton } from './live.js?v=20270102z';
import { startBar, meetBar, firstOrder, holdBar, barCard } from './bar.js?v=20270102z';
import { startPass, passCard, passOffer, enter as byFace } from './pass.js?v=20270102z';
import { startBell, stopBell, bellCard, bellOffer, badge } from './push.js?v=20270102z';
import { nightButton } from './night.js?v=20270102z';
import { figures, statsView, statsSheets } from './stats.js?v=20270102z';

const YEAR = 'مرمي 2027', DEVICE = 'marmi-device', SESSION = 'marmi-admin', STAY = 'marmi-stay', STAFF = 'marmi-staff-device', JOIN = 'marmi-staff-join';
let STORE = 'marmi-admin-v1', SEALED = 'marmi-admin-sealed';
const url = p => new URL(p, document.baseURI);
const clean = s => s.trim().toLowerCase();

// ---------- login
const store = (kind, key, value) => { try { return value === undefined ? kind.getItem(key) : value === null ? kind.removeItem(key) : (kind.setItem(key, value), true); } catch { return null; } };
export const activated = () => !!store(localStorage, DEVICE);
export function activate(code) {
  // The link for the icon on a phone carries the way to the other devices as well. It is read after the login, as when such a link is opened.
  const m = /#(staff|sync)=/.test(code) ? null : code.trim().match(/#admin=([\w-]{22})(?:\.([\w-]+))?$/) || code.trim().match(/([\w-]{22})$/);
  if (!m || !store(localStorage, DEVICE, m[1])) return false;
  if (m[2]) history.replaceState(null, '', `${location.pathname}#sync=${m[2]}`); return true;
}
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), text64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
// Who is signed in. Staff do the day's work, but do not delete participants, change a draw, or put an old copy back.
// These limits are kept by the site itself, not by a server.
let me = { name: 'admin', staff: false }, veil = null, crew = null, shared; // shared: the key of what admin and staff devices exchange, worked out from the admin secret
const bytesOf = hex => Uint8Array.from(hex.match(/../g), x => parseInt(x, 16)), aes = hex => crypto.subtle.importKey('raw', bytesOf(hex), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function shareKey(secret) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hex = [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode('marmi-work-v1')))].map(x => x.toString(16).padStart(2, '0')).join('');
  veil = await veilKeys(hex); crew = { ...await teamKeys(hex), ...await bossKeys(secret) }; crew.key = crew.boss; return aes(hex);
}
async function sealShared(value, key = shared) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(value)));
  return { w: 1, iv: text64(iv), box: text64(box) };
}
let vault; // the key that opened the data; it also seals corrections on this device and in the backup file
async function keyFor(secret, { salt, iterations }) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: raw(salt), iterations }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const opened = async (key, box) => { const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(box.iv) }, key, raw(box.box)).catch(() => null); return plain && JSON.parse(new TextDecoder().decode(plain)); };
async function unlock(secret) {
  const box = await (await fetch(url('admin/data.json'), { cache: 'no-cache' })).json(), key = await keyFor(secret, box), data = await opened(key, box);
  if (data) { vault = { secret, key, salt: box.salt, iterations: box.iterations }; shared = await shareKey(secret); }
  return data;
}
async function seal(value) {
  if (me.staff || me.view) return sealShared(value);
  const iv = crypto.getRandomValues(new Uint8Array(12)), box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, vault.key, new TextEncoder().encode(JSON.stringify(value)));
  return { salt: vault.salt, iterations: vault.iterations, iv: text64(iv), box: text64(box) };
}
// The salt changes with every publication, so an older box needs its key worked out again from the same password and device key.
const oldKeys = new Map(), oldKey = box => { const id = box.salt + box.iterations; if (!oldKeys.has(id)) oldKeys.set(id, keyFor(vault.secret, box)); return oldKeys.get(id); };
const unseal = async box => box.w ? opened(shared, box) : me.staff || me.view ? null : opened(box.salt === vault.salt && box.iterations === vault.iterations ? vault.key : await oldKey(box), box);
// ---------- staff accounts: admin/staff.json holds the data under the shared key, and that key once for each account
export const staffReady = () => !!store(localStorage, STAFF);
// The link admin sends to a staff device: the device key, and the way to the other devices sealed under the shared key.
export function invite(text) {
  const m = text.trim().match(/(?:#staff=|^)([\w-]{22})(?:\.([\w-]+))?$/); if (!m || !store(localStorage, STAFF, m[1])) return false;
  if (m[2]) store(localStorage, JOIN, m[2]); return true;
}
const apart = x => { for (const f of [() => STORE += x, () => SEALED += x, () => LINK += x, () => BASE += x, () => HUB += x, () => CLASH += x, () => TRASH += x, () => BEFORE += x, () => BIN += x]) f(); };
async function unlockStaff(secret) {
  const r = await fetch(url('admin/staff.json'), { cache: 'no-cache' }); if (!r.ok) return null;
  const file = await r.json(), key = await keyFor(secret, file); let who = null;
  for (const u of file.users) if (who ||= await opened(key, u)) break;
  if (!who) return null;
  shared = await aes(who.w); veil = await veilKeys(who.w); crew = await teamKeys(who.w); crew.key = crew.work; const data = await opened(shared, file); if (!data) return null;
  // Work done under a staff account never mixes with what admin keeps on the same device.
  if (!me.staff) apart('-staff');
  me = { name: who.name, staff: true }; return data;
}
export async function staffLogin(user, password) {
  const secret = `${clean(user)}\n${clean(password)}\n${store(localStorage, STAFF)}`, data = await unlockStaff(secret);
  if (!data) return false;
  store(sessionStorage, SESSION, 'staff:' + secret); await open(data); return true;
}
// ---------- the viewing accounts: admin/view.json holds what they may see (veil.js), under a key of its own. They open with a name and a password alone, see every page, and change nothing.
// The device gets no key that writes: neither the one of the private repository nor the one the working devices share.
async function unlockView(secret) {
  const r = await fetch(url('admin/view.json'), { cache: 'no-cache' }); if (!r.ok) return null;
  const file = await r.json(), key = await keyFor(secret, file); let who = null;
  for (const u of file.users) if (who = await opened(key, u)) break;
  if (!who) return null;
  shared = await aes(who.w); const data = await opened(shared, file); if (!data) return null;
  await openPrizes(data, who.m); if (!me.view) apart('-view'); me = { name: who.title, staff: false, view: true }; return data;
}
// The prizes are a file of their own, for who was given the menu of money.
async function openPrizes(data, key) { if (!key) return; const r = await fetch(url('admin/prizes.json'), { cache: 'no-cache' }).catch(() => null), x = r?.ok && await opened(await aes(key), await r.json()); if (x?.length) data.prizes = x; }
export async function viewLogin(user, password) {
  const secret = `${clean(user)}\n${clean(password)}`, data = await unlockView(secret);
  if (!data) return false;
  store(sessionStorage, SESSION, 'view:' + secret); await open(data); return true;
}
// ---------- the accounts admin makes on the page of users (crew.js): a name and a password, from any device. Who only looks gets what the viewing accounts get. Who works gets the team's data, and its work goes to the server as it is entered.
// Its results wait for admin: nothing it records is final, and what is final it does not change.
// An account that only records one section gets a site of two pages: the day's groups, and the names of the days that are left.
const easy = () => !!me.team && !me.view && me.may.every(x => ['p:enter', 'p:names', 'p:look', 'look', 'results', 'wait', 'swap', 'print', 'hadad', 'tala', 'saluki', 'dawo'].includes(x)) && me.may.includes('results') && ['hadad', 'tala', 'saluki', 'dawo'].filter(x => me.may.includes(x)).length === 1;
// The two accounts of the committee of هدد التحدي work with the site as they know it: the later touches are for every account but these.
const asBefore = () => ['marmi01', 'marmi02'].includes(me.user);
// What an account that only looks keeps of the results: the approved ones, also from a copy an older device left.
const onlySure = x => { x.results = Object.fromEntries(Object.entries(x.results || {}).map(([k, r]) => [k, approved(r, asBefore())])); return x; };
const waits = () => !!me.team && me.may.includes('wait');
const may = x => !me.team || me.may.includes(x);
// An account can be given some of the sections only. It does not see the others, and nothing it does reaches them.
const inScope = c => !me.team || covers(me.may, c.kind);
// The menus it was given. The home page and the saving page are everyone's; the users and the review of the data are admin's.
const sees = k => k === 'past' ? isBoss() && !!past : k === 'harvest' ? isBoss() || isOffice() && (me.may.includes('p:enter') || me.may.includes('p:day')) : k === 'sizes' ? !asBefore() && (!me.team || covers(me.may, 'hadad')) : !(me.view && k === 'staff') && (!me.team || ['home', 'keep'].includes(k) || me.may.includes(`p:${['results', 'again'].includes(k) ? 'enter' : k}`) && (k !== 'again' || covers(me.may, 'hadad')));
// So do the two offices that look at everything.
const OFFICES = ['chairman', 'director'];
// A committee that only records signs in once: its device opens by itself until it signs out, or admin stops it or changes its password.
const keepIn = x => { const t = 'team:' + JSON.stringify(x); store(sessionStorage, SESSION, t); store(localStorage, STAY, easy() || OFFICES.includes(x.user) ? t : null); };
// The phones, for an office that was given them: from the server at every sign-in, and kept in the open page alone.
let book = { sha: '', map: {}, key: '', token: '' };
async function newPhones() { const x = await call(`/api/team/phones?have=${book.sha}`, { key: book.token }); if (!x.box) return false; const map = await unshut(book.key, x); if (!map) throw new Error('the phones did not open'); book.sha = x.sha; book.map = map; return true; }
async function unlockTeam(x) {
  const own = await unshut(x.wrap, x.box); if (!own) return null; const sees = !writes(x.may), take = async (f, key) => { const r = await fetch(url(f), { cache: 'no-cache' }); return r.ok ? opened(await aes(key), await r.json()) : null; };
  let data; if (own.s) data = together(await Promise.all(Object.entries(own.s).map(([k, key]) => take(`admin/team-${k}.json`, key)))); else data = await take(sees ? 'admin/view.json' : 'admin/team.json', own.w);
  if (!data) return null; await openPrizes(data, own.m); shared = await aes(own.k || own.w); book = { sha: '', map: {}, key: own.p && seesPhones(x.may) ? own.p : '', token: x.token };
  if (book.key) { await newPhones().catch(() => newPhones()).catch(e => { if (e instanceof Gone) throw e; console.warn(e); }); data = withPhones(data, book.map); }
  if (!me.team) apart(`${sees ? '-view' : '-team'}-${x.user}`); me = { name: x.title, staff: !sees, ...(sees ? { view: true } : {}), team: true, user: x.user, may: x.may };
  veil = own.veil ? { view: own.veil.view, mask: raw(own.veil.mask), post: x.token } : null; crew = { key: x.token, team: own.s ? '' : own.w, s: own.s, b: own.b }; return data;
}
// The sections an account was given, as one festival again. In the order of the whole.
function together(list) {
  if (!list.length || list.some(x => !x)) return null; const all = k => list.flatMap(x => x[k] || []), comps = list.flatMap(x => x.comps.map((c, i) => [x.order[i], c])).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return { ...list[0], comps, draws: Object.assign({}, ...list.map(x => x.draws)), transfers: all('transfers'), struck: all('struck'), teams: [...new Map(all('teams').map(t => [t.t, t])).values()] };
}
// The key of a part, as far as this device holds it.
const keyOfPart = part => { const [what, kind] = part.split(':'); return crew.team ? partKey(crew.team, part) : kind ? crew.s?.[kind] : what === 'boxes' ? crew.b : ''; };
// Returns '' when the account opened, or what to tell.
export async function teamLogin(name, password) {
  const user = userOf(name), k = await keysOf(user, password); let x; try { x = await call('/api/team/login', { body: { user, proof: k.proof, device: innerWidth < 760 ? 'phone' : 'computer' } }); } catch (e) { return e.message; }
  const ins = { ...x, wrap: k.wrap }, data = await unlockTeam(ins); if (!data) return 'الحساب صحيح، لكن بيانات الموقع ما انفتحت. جرب بعد دقيقة أو راجع admin';
  keepIn(ins); await open(data); return '';
}
async function resumeTeam(text) {
  let x = JSON.parse(text); try { x = { ...x, ...await call('/api/team/me', { key: x.token }) }; } catch (e) { if (e instanceof Gone) { store(sessionStorage, SESSION, null); store(localStorage, STAY, null); return null; } }
  const data = await unlockTeam(x); if (data) keepIn(x); return data;
}
// Stopped, or given a new password: the page closes, and what the site kept on the device is removed. Only what was not sent yet stays, sealed, and goes out when the same account comes back.
function signedOut() {
  if (!lost.saved && !lost.sealed && !pending().length) for (const k of [STORE, SEALED, BASE, HUB, CLASH, TRASH, BEFORE, BIN]) store(localStorage, k, null); store(sessionStorage, SESSION, null); store(localStorage, STAY, null); store(sessionStorage, 'marmi-gone', '1'); location.reload();
}
// Given other work by admin: the page opens again as the account now is.
const given2 = x => JSON.stringify([x.title, [...x.may].sort()]);
function changedWork(x) { if (!x.may || given2(x) === given2({ title: me.name, may: me.may }) || lost.saved || lost.sealed) return false; location.reload(); return true; }
export async function login(password) {
  const secret = `admin\n${clean(password)}\n${store(localStorage, DEVICE)}`, data = await unlock(secret);
  if (!data) return false;
  store(sessionStorage, SESSION, secret); if (brought && !store(localStorage, LINK)) await keepSealed(LINK, brought); brought = '';
  await open(data);
  return true;
}
// Admin from a device that was never activated: the password brings the key of an activated device, and the way to the shared space, from the server of marmi.live. Returns '' when it opened, or what to tell.
let brought = '';
export async function anywhere(password) {
  const k = await adminKeys(password); let x; try { x = await call('/api/team/admin', { body: { proof: k.proof, device: innerWidth < 760 ? 'phone' : 'computer' } }); } catch (e) { return e.message; }
  const own = await unshut(k.wrap, x.box), had = store(localStorage, DEVICE); if (!own) return 'كلمة المرور غير صحيحة'; if (!store(localStorage, DEVICE, own.d)) return 'المتصفح منع حفظ الدخول. افتح الموقع في متصفح عادي بدون الوضع الخاص.';
  brought = own.l || ''; if (await login(password)) return ''; brought = ''; store(localStorage, DEVICE, had); return 'كلمة مرور admin تغيرت. افتح الموقع من جهازك المفعل مرة واحدة، وبعدها جرب.';
}
// With the face or the finger of the phone (pass.js). The envelope holds what the password would have brought. Returns '' when it opened, or what to tell.
export async function faceLogin() {
  let x; try { x = await byFace(); } catch (e) { return e.message; } const { own, sealed: _, ...given } = x;
  if (x.user === 'admin') { const had = store(localStorage, DEVICE); store(localStorage, DEVICE, own.d); brought = own.l || ''; if (await login(own.p)) return ''; brought = ''; store(localStorage, DEVICE, had); return 'كلمة مرور admin تغيرت. ادخل بها مرة، وفعل البصمة من جديد.'; }
  const ins = { ...given, wrap: own.w }, data = await unlockTeam(ins); if (!data) return 'البيانات ما انفتحت. ادخل بكلمة المرور وفعل البصمة من جديد'; keepIn(ins); await open(data); return '';
}
const faceKeys = () => { if (me.team) return { w: JSON.parse(store(sessionStorage, SESSION).slice(5)).wrap }; const [, p, d] = vault.secret.split('\n'); return { p, d, ...(link ? { l: link } : {}) }; };
// For the accounts the server knows: admin and the team. The two that keep the site as it was have none of it.
const face = () => { if (asBefore() || !crew?.key || !isBoss() && !me.team) return; startPass({ key: () => crew.key, user: me.user || 'admin', title: me.name || 'admin', own: faceKeys, again: () => { if (['home', 'keep'].includes(page) && !document.querySelector('dialog[open]') && !view.contains(document.activeElement?.closest('input,select,textarea'))) { const y = scrollY; render(); scrollTo(0, y); } } }); };
// An activated device leaves the envelope for the others by itself, once, and again when the login changed. Turned off on the page of users, it stays off until it is turned on there.
async function leaveKey(on) {
  const [, password, d] = vault.secret.split('\n'); if (!firm(password)) { if (on) throw new Error('كلمة مرور admin قصيرة على الدخول بدون رابط'); return null; }
  if (!on) { const x = await call('/api/team/door', { key: crew.boss }); if (x.off || x.fits && (x.link || !link)) return null; }
  const k = await adminKeys(password); return call('/api/team/door', { key: crew.boss, body: { proof: k.proof, box: await shutBox(k.wrap, { d, ...(link ? { l: link } : {}) }), link: !!link, ...(on ? { on: true } : {}) } });
}
export async function resume() {
  const secret = store(sessionStorage, SESSION), data = secret && await (secret.startsWith('team:') ? resumeTeam(secret.slice(5)) : secret.startsWith('staff:') ? unlockStaff(secret.slice(6)) : secret.startsWith('view:') ? unlockView(secret.slice(5)) : unlock(secret));
  if (!data) { store(sessionStorage, SESSION, null); return false; }
  await open(data);
  return true;
}

// ---------- state
let DATA, comp, tabName = 'draw', stage = 'main', root, view, saved;
const ui = { type: 'names', fees: true, search: '', group: {}, report: 'main' };
const byKey = new Map();
// The date in Qatar, which every report carries at its foot as the day it is issued. The day a report is about stands in its band.
const today = () => new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const dateText = s => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return `${DAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1]} ${y}`; };
const blank = () => ({ v: 1, draws: {}, finalists: {}, archive: [], results: {}, set: {} });
const none = () => ({ edits: {}, log: [], kin: {}, added: {}, gone: {}, moves: [], teams: {}, boxes: {}, whys: {}, swaps: {}, seen: {} });
const teamsNow = () => teamList(DATA.comps, DATA.teams, sealed.teams);
let sealed = none(), clash = [];
function load() { try { const s = JSON.parse(localStorage.getItem(STORE)); if (s?.v === 1) return { ...blank(), ...s }; } catch {} return blank(); }
// The browser can refuse to store (its space is full). What was entered then stays in the open page and is tried again, instead of being lost with the next entry.
const lost = { saved: false, sealed: false }; let again = 0, system = 0;
const quietly = fn => { system++; try { return fn(); } finally { system--; } };
const latest = () => lost.saved ? saved : load();
function kept(which, ok) {
  const was = lost[which]; lost[which] = !ok; clearTimeout(again);
  if (lost.saved || lost.sealed) { if (!was && !ok) toast('المتصفح رفض الحفظ. شغلك باقي في الصفحة، لا تقفلها ونزل نسخة الآن.', true); again = setTimeout(retry, 5000); }
  else if (was) toast('انحفظ كل شيء');
  paintLost();
}
async function retry() { if (lost.saved) kept('saved', !!store(localStorage, STORE, JSON.stringify(saved))); if (lost.sealed) kept('sealed', !!store(localStorage, SEALED, JSON.stringify(await seal(sealed)))); }
function paintLost() {
  const on = lost.saved || lost.sealed, bar = document.querySelector('.lost'); if (!on) return bar?.remove(); if (bar || !root) return;
  root.append(h('div', { class: 'lost', role: 'alert' }, h('span', {}, 'فيه شغل ما انحفظ على هذا الجهاز. لا تقفل الصفحة.'), button('تنزيل نسخة', () => sendWork(false), 'btn gold small'), button('حفظ الآن', retry, 'btn light small')));
}
addEventListener('beforeunload', e => { if (lost.saved || lost.sealed) e.preventDefault(); });
function save(change) {
  if (me.view && !system) return toast(HINT, true);
  // Read again first, so that two open tabs do not overwrite each other's draws.
  saved = latest(); const before = me.staff && !system ? structuredClone({ draws: saved.draws, results: saved.results, set: saved.set, finalists: saved.finalists, shifts: (saved.shifts || []).length }) : null;
  change(saved); if (before) { if (me.team) onlyMine(before); if (waits()) hold(before); keepShut(before); record(before); }
  kept('saved', !!store(localStorage, STORE, JSON.stringify(saved)));
  paintWork(); syncSoon();
}
// What a staff account changed in results and dates, written down one by one. Corrections, transfers, new participants and trades carry the name in their own lists.
const NOTMINE = 'هذا الشغل مش من صلاحيات حسابك';
// An account of the team changes only what it was given: whatever else moved goes back before it is stored.
function onlyMine(before) {
  let back = false; const mine = (id, part) => { const c = DATA.comps.find(c => c.name === String(id).split('|')[0]); return !!c && mayWrite(me.may, `${part === 'set' ? 'set' : 'race'}:${c.kind}`); };
  for (const part of ['draws', 'results', 'set', 'finalists']) for (const id of new Set([...Object.keys(before[part] || {}), ...Object.keys(saved[part] || {})])) if (!same(before[part]?.[id], saved[part]?.[id]) && !mine(id, part)) { back = true; if (before[part]?.[id] === undefined) delete saved[part][id]; else saved[part][id] = before[part][id]; }
  const list = saved.shifts || [], kept = list.filter((x, i) => i < before.shifts || mine(x.slot)); if (kept.length !== list.length) { back = true; saved.shifts = kept; }
  if (back) toast(NOTMINE, true);
}
// Every result of such an account is marked as waiting, whichever button it came from. What admin approved goes back as it was.
function hold(before) {
  const q = { by: me.name, at: new Date().toISOString() }, traded = (saved.shifts || []).length > before.shifts; let back = false;
  for (const id of Object.keys({ ...before.results, ...saved.results })) {
    const a = before.results[id], b = saved.results[id]; if (same(a, b)) continue;
    if (a?.done && (before.draws[id] || DATA.draws[id])?.groups?.length < 2) { saved.results[id] = a; back = true; continue; } if (!b) { saved.results[id] = a; continue; } if (b.done) { b.done = false; back = true; }
    if (!traded) for (const k of Object.keys({ ...a?.marks, ...b.marks })) { const was = a?.marks?.[k], now = b.marks[k]; if (same(was, now)) continue; if (regrouped(was, now) && now.to && (was.q || !was.to && (was.s === 'ع' || k.includes('@'))) && !(was.to && b.marks[`${birdOf(k)}@${was.to}`])) { const { q: _, ...m } = now; b.marks[k] = was.q ? { ...m, q: was.q } : m; continue; } if (was && !was.q) { b.marks[k] = was; back = true; } else if (now) b.marks[k] = { ...now, q }; }
  }
  if (back) toast(SETTLED, true);
}
// A group that is closed, and a competition that admin closed, stay as they were, whichever button the change came from.
function keepShut(before) {
  const { draws, results, set } = keepSure(saved, sureParts(before, () => 'x', DATA.draws)); if (same([draws, results, set], [saved.draws, saved.results, saved.set])) return;
  Object.assign(saved, { draws, results, set }); toast(SETTLED, true);
}
// What admin approved, or recorded: no longer waiting. A group whose every bird is so is closed to the account that recorded it.
const final1 = m => !!m && !m.q, CLOSED = 'تم اعتماد النتائج';
// Admin is told on every phone when an approved result is opened. Without internet it waits here and goes with the next exchange.
const OPENED = 'marmi-admin-opened';
function tellOpened(name) { const l = JSON.parse(store(localStorage, OPENED) || '[]'); store(localStorage, OPENED, JSON.stringify([...l, { name, at: Date.now(), device: matchMedia('(pointer: coarse)').matches ? 'phone' : 'computer' }].slice(-20))); sayOpened(); }
async function sayOpened() { const l = JSON.parse(store(localStorage, OPENED) || '[]'); if (!l.length || !approves() || !navigator.onLine) return; store(localStorage, OPENED, null); for (const x of l) try { await call('/api/team/opened', { key: crew.boss, body: x }); } catch (e) { console.warn(e); if (e.status !== 400) store(localStorage, OPENED, JSON.stringify([...JSON.parse(store(localStorage, OPENED) || '[]'), x])); } }
// Group `n` is closed: every bird of it has an approved result. That holds for admin too, until the group is opened with its button; for everyone else it stays closed meanwhile. A stage of one group is closed by its own approval.
const aloneOf = (c, s) => (drawOf(c, s)?.groups || []).length < 2, doneOf = (c, s) => aloneOf(c, s) && !!saved.results[slot(c, s)]?.done, openOf = (c, s, n) => !!saved.results[slot(c, s)]?.gate?.[n]?.open;
function closedAt(c, s, n) {
  if (me.view) return false; const g = drawOf(c, s)?.groups?.[n - 1] || [], M = marksOf(c, s), full = g.length > 0 && g.every(k => final1(M[k])), open = openOf(c, s, n);
  return me.staff ? doneOf(c, s) || full || open : aloneOf(c, s) ? doneOf(c, s) : full && !open;
}
// What admin does to a group is stamped, so that no other device of admin undoes it.
function stamp(r, n, open = !!r.gate?.[n]?.open) { if (!me.staff && !me.view) r.gate = { ...r.gate, [n]: { at: new Date().toISOString(), ...(open ? { open: true } : {}) } }; }
const SETTLED = 'هذه النتيجة اعتمدها admin. لو فيها خطأ كلمه يصححها';
function notMine(was, now) {
  const notes = x => Object.fromEntries(Object.entries(x).map(([k, e]) => [k, Object.fromEntries(Object.entries(e).filter(([col]) => col !== 'الملاحظات'))]).filter(([, e]) => Object.keys(e).length));
  return HIDDEN.some(k => !same(was[k], now[k]) && !(k === 'log' ? may('data') || may('look') : k === 'edits' ? may('data') || may('look') && same(notes(was.edits), notes(now.edits)) : k === 'swaps' ? may('data') || mayFirst() && Object.keys({ ...was.swaps, ...now.swaps }).every(id => same(was.swaps[id], now.swaps[id]) || canFirst(id, was.swaps[id]) && now.swaps[id]?.f && !now.swaps[id].was) : ['teams', 'boxes'].includes(k) && may(k)));
}
function record(before) {
  const at = new Date().toISOString(), out = [], add = x => out.push({ at, by: me.name, ...x }), ids = (a, b) => new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  const traded = (saved.shifts || []).length > before.shifts && [TRADE, UNTRADE].includes(saved.shifts.at(-1).why);
  if (!traded) { let held = false; for (const id of ids(before.draws, saved.draws)) if (!same(before.draws[id], saved.draws[id])) { held = true; if (before.draws[id]) saved.draws[id] = before.draws[id]; else delete saved.draws[id]; } if (held) toast('القرعة يغيرها admin فقط', true); }
  for (const id of ids(before.results, saved.results)) {
    const a = before.results[id] || {}, b = saved.results[id] || {}, groups = (saved.draws[id] || DATA.draws[id])?.groups || [], g = k => +k.split('@')[1] || groups.findIndex(x => x.includes(k)) + 1;
    if (!traded) for (const k of ids(a.marks, b.marks)) { const from = saidOf(a.marks?.[k]), to = saidOf(b.marks?.[k]); if (from !== to) add({ slot: id, g: g(k), k, col: regrouped(a.marks?.[k], b.marks?.[k]) ? AGAIN : 'نتيجة', from, to }); }
    if (!a.done !== !b.done) add({ slot: id, k: '', col: 'اعتماد', from: a.done ? 'معتمدة' : 'غير معتمدة', to: b.done ? 'معتمدة' : 'غير معتمدة' });
  }
  for (const id of ids(before.set, saved.set)) {
    const a = before.set[id] || {}, b = saved.set[id] || {}, day = (z, n) => [z.days?.[n] && dateText(z.days[n]), PERIOD[z.periods?.[n]]].filter(Boolean).join('، ') || 'حسب الجدول';
    for (const n of new Set([...ids(a.days, b.days), ...ids(a.periods, b.periods)])) if (day(a, n) !== day(b, n)) add({ slot: id, g: +n, k: '', col: `موعد ${n}`, from: day(a, n), to: day(b, n) });
    const bare = ({ days, periods, ...x }) => x; if (!same(bare(a), bare(b))) add({ slot: id, k: '', col: 'إعدادات', from: '', to: '' });
  }
  if (out.length) (saved.acts ||= []).push(...out);
}
// A bird of هدد التحدي that is marked for inspection and was registered without a chip gets one from the committee that inspects it. Every other chip stays with admin.
const noteOf = (c, v) => String(v[c.cols.indexOf('الملاحظات')] || ''), firstChip = (c, base, v, chip) => c.kind === 'hadad' && [base, v].some(x => needsLook(noteOf(c, x)) || wasLooked(noteOf(c, x))) && !!chipOf1(chip);
const mayFirst = () => !!me.team && !me.view && may('look') && may('results') && covers(me.may, 'hadad');
// Until admin approves it, a wrong number can be put right.
const canFirst = (id, z) => { const [name, k] = id.split('|'), c = DATA.comps.find(x => x.name === name), r = c?.kind === 'hadad' && c.rows.find(x => x.k === k); return !!r && (needsLook(noteOf(c, r.v)) || wasLooked(noteOf(c, r.v))) && (z ? !!z.f && (!!z.off || !!z.q) : !chips(r).length); };
// The draw is changed by admin alone: who takes part, and what its sheets show of them. A staff account fills in phones, personal numbers and notes, and trades a participant's birds where results are entered.
const OPEN = /الجوال|الشخصي|الهوية|ملاحظات|الجنسية|الميلاد/, ONLY = 'القرعة وبيانات المشاركين يغيرها admin فقط', locked = col => !!me.staff && !OPEN.test(col);
const heldOf = x => ({ added: x.added, moves: x.moves, kin: x.kin, shown: Object.fromEntries(Object.entries(x.edits).map(([k, e]) => [k, Object.fromEntries(Object.entries(e).filter(([col]) => locked(col)))]).filter(([, e]) => Object.keys(e).length)) });
// Corrections and family links carry names and phones, so they are kept encrypted on the device.
async function saveSealed(change) {
  if (me.view && !system) throw new Error(HINT);
  const all = me.staff && !system ? structuredClone(sealed) : null;
  const gone = me.staff && !system ? { ...sealed.gone } : null, cut = gone && Object.entries(sealed.teams).map(([k, x]) => [k, x.gone]); change(sealed);
  if (cut) for (const [k, was] of cut) if (sealed.teams[k]?.gone !== was) sealed.teams[k].gone = was;
  if (gone && !same(gone, sealed.gone)) { sealed.gone = gone; toast('الحذف والإرجاع من صلاحيات admin فقط', true); }
  if (all && !same(heldOf(all), heldOf(sealed))) { sealed = all; toast(ONLY, true); }
  if (all && me.team && notMine(all, sealed)) { sealed = all; toast(NOTMINE, true); }
  setUp(); kept('sealed', !!store(localStorage, SEALED, JSON.stringify(await seal(sealed))));
  paintWork(); syncSoon();
}
async function loadSealed() {
  const box = store(localStorage, SEALED); if (!box) { sealed = none(); return; }
  const x = await unseal(JSON.parse(box)).catch(() => null);
  if (x) sealed = { ...none(), ...x };
  else { store(localStorage, SEALED + '-' + Date.now(), box); toast('ما قدرت أفتح التعديلات المحفوظة على هذا الجهاز. احتفظت بنسخة منها.', true); }
}
const crowd = new Map();
// ---------- work on this device that was not sent yet
const hasWork = () => !!(Object.keys(saved.draws).length || Object.keys(saved.results).length || sealed.log.length || Object.keys(sealed.kin).length || Object.values(sealed.added).flat().length || Object.keys(sealed.gone).length || Object.keys(sealed.teams).length || Object.keys(sealed.boxes).length || Object.keys(sealed.whys).length || Object.keys(sealed.swaps).length);
const work = () => ({ draws: saved.draws, finalists: saved.finalists, results: saved.results, set: saved.set, shifts: saved.shifts || [], acts: saved.acts || [], ...sealed });
const print32 = () => { const t = JSON.stringify(work()); let n = 5381; for (let i = 0; i < t.length; i++) n = (n * 33 ^ t.charCodeAt(i)) | 0; return `${t.length}.${n}`; };
function pending() {
  if (me.view) return [];
  if (joined() ? spots().length && spots().every(x => docs[x] && same(full(snapshot()), docs[x])) : !hasWork() || saved.print === print32()) return [];
  const since = (joined() ? cloud.at : saved.kept) || '', after = list => list.filter(x => (x.at || '') > since).length, out = [], title = id => { const [n, st] = id.split('|'), c = DATA.comps.find(x => x.name === n); return c ? nice(c) + (st ? ` (${STAGE[st]})` : '') : n; };
  for (const [id, x] of Object.entries(saved.results)) if ((x.at || '') > since) out.push(`نتائج ${title(id)}`);
  for (const [id, d] of Object.entries(saved.draws)) if ((d.edited || d.at || '') > since) out.push(`قرعة ${title(id)}`);
  const edits = after(sealed.log), added = after(Object.values(sealed.added).flat()), gone = after(Object.values(sealed.gone)), teams = after(Object.values(sealed.teams));
  if (teams) out.push(`بيانات الفرق: ${teams}`);
  const boxes = after(Object.values(sealed.boxes)); if (boxes) out.push(`أسماء الصناديق: ${boxes}`);
  const whys = after(Object.values(sealed.whys)); if (whys) out.push(`أسباب التحويل: ${whys}`);
  const swaps = after(Object.values(sealed.swaps)); if (swaps) out.push(`شرائح جديدة: ${swaps}`);
  if (edits) out.push(`تعديل البيانات: ${plural(edits, 'تعديل واحد', 'تعديلين', 'تعديلات', 'تعديل')}`);
  if (added) out.push(`مشاركين جدد: ${added}`);
  if (gone) out.push(`سجلات محذوفة: ${gone}`);
  return out.length || (since && !saved.print) ? out : ['اعتماد أو إعدادات'];
}
let dock;
function paintWork() {
  if (!root) return; const n = pending().length;
  if (dock) dock.querySelector('[data-work] span:not(.ic)').textContent = me.view ? 'التحديث' : !joined() ? 'إرسال' : cloud.bad ? 'مشكلة' : !navigator.onLine ? 'بدون نت' : n ? 'يتزامن' : 'متزامن';
  for (const b of root.querySelectorAll('[data-work]')) { b.classList.toggle('due', !!n); const i = b.querySelector('i'); i.textContent = n || ''; i.hidden = !n; b.setAttribute('aria-label', n ? `${b.dataset.work}، ${n} ما انرسلت` : b.dataset.work); }
}
// ---------- the same work on every device
let LINK = 'marmi-admin-link', BASE = 'marmi-admin-base', HUB = 'marmi-admin-hub', CLASH = 'marmi-admin-clash';
const EVERY = 15000, LOOKS = 10000, HIDDEN = ['edits', 'log', 'kin', 'added', 'gone', 'moves', 'teams', 'boxes', 'whys', 'swaps', 'seen'];
// The work meets in two places: the private repository, for devices that were linked to it, and the server of marmi.live, which every device of admin, the staff and the team reaches by its own login. A device that reaches both carries each one's news to the other.
let link = '', hub = false, hubSha = '', hubAsked = 0; const docs = { git: null, hub: null }, spots = () => [link && !me.team && 'git', hub && 'hub'].filter(Boolean), joined = () => !!link || hub;
let cloud = { at: '', bad: '' }, crossed = [], busy = false, quiet = false, timer = 0, stale = false;
const snapshot = () => ({ draws: saved.draws, finalists: saved.finalists, results: saved.results, set: saved.set, shifts: saved.shifts || [], wiped: saved.wiped || {}, acts: saved.acts || [], ...sealed });
const keepSealed = async (k, v) => store(localStorage, k, v == null ? null : JSON.stringify(await seal(v))), readSealed = async k => { const x = store(localStorage, k); return x ? unseal(JSON.parse(x)).catch(() => null) : null; };
function syncSoon(ms = 2500) { if (!joined() || quiet) return; clearTimeout(timer); timer = setTimeout(syncNow, ms); }
async function syncNow() {
  if (me.view) return follow();
  if (!link && !crew || !navigator.onLine) return paintWork();
  if (busy || document.querySelector('dialog[open]')) return syncSoon(3000);
  busy = true;
  const both = async () => {
    if (link && !me.team) await exchange({ at: 'git', base: BASE, far: space(link) });
    if (crew && hub) try { await exchange({ at: 'hub', base: HUB, far: desk(crew.key) }); } catch (e) { if (!(e instanceof Gone)) throw e; if (me.team) return signedOut(); hub = false; }
    // Until the accounts are put to use on the server, it knows none of these keys, and the devices go on as before. It is asked every few minutes, beside the work and never in its way.
    else if (crew && Date.now() - hubAsked > 3e5) { hubAsked = Date.now(); desk(crew.key).read('').then(() => { hub = true; if (crew.boss) leaveKey().catch(e => console.warn(e)); if (!stale && !document.querySelector('dialog[open]') && !view.contains(document.activeElement?.closest('input,select,textarea'))) render(); syncSoon(0); }, () => {}); }
    if (docs.git && docs.hub && !same(docs.git, docs.hub)) syncSoon();
  };
  try { await (navigator.locks ? navigator.locks.request('marmi-sync', both) : both()); if (joined()) cloud = { at: new Date().toISOString(), bad: '' }; showViewers(); showPhones(); sayOpened(); if (hub) meetBar(); }
  catch (e) { if (e instanceof Refused) cloud = { ...cloud, bad: e.message }; else { console.warn(e); syncSoon(20000); } }
  finally { busy = false; paintWork(); const s = view.querySelector('.link-state'); if (s) s.textContent = linkState(); }
}
// What the viewing accounts see is sent after the work itself is safe, and never holds it up. Whoever finds a newer state of the private repository sends it, so a copy that was missed is sent by the next device that looks.
let reached = null, given = '', giving = false;
async function showViewers() {
  if (!DATA.viewers && !hub || !veil || !reached || given === reached.sha || giving) return; giving = true;
  try {
    const { doc } = reached, work = reached.sha, sha = copyOf(work), was = (await lastCopy(sha)).sha; if (was === sha) { given = work; return; }
    const seen = await veilWork(doc, name => DATA.comps.find(c => c.name === name)?.cols || [], veil.mask), key = await aes(veil.view), iv = crypto.getRandomValues(new Uint8Array(12));
    const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await zip(seen)); if (await leaveCopy(veil.post, { sha, was, box: { iv: text64(iv), box: text64(box) } })) given = work;
  } catch (e) { console.warn(e); } finally { giving = false; }
}
// The phones go to the server by themselves, under a key of their own, when one of them changed. A device of a team account does not send them.
let toldPhones = '', telling = false;
async function showPhones() {
  if (me.view || me.team || !hub || !crew?.team || !veil || !reached || telling || toldPhones === reached.sha) return; telling = true;
  try { const work = reached.sha, map = await phoneBook(DATA.comps, [DATA.teams, DATA.transfers, reached.doc], veil.mask), sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([await phonesKey(crew.team), map]))))].map(b => b.toString(16).padStart(2, '0')).join(''); if (sha !== store(sessionStorage, 'marmi-tels')) { await call('/api/team/phones', { key: crew.key, body: { sha, ...await shutBox(await phonesKey(crew.team), map) } }); store(sessionStorage, 'marmi-tels', sha); } toldPhones = work; }
  catch (e) { console.warn(e); } finally { telling = false; }
}
// A viewing account takes the newest copy as it is. There is nothing of its own to join.
let copy = '', copyAt = '', following = false, askedAt = 0;
async function follow() {
  if (!navigator.onLine || following) return paintWork(); if (document.querySelector('dialog[open]')) return; following = true;
  try {
    // Whether the account itself changed, and its phones, are asked about less often than the work.
    const all = Date.now() - askedAt > 35e3; if (all) askedAt = Date.now();
    if (me.team && all) try { if (changedWork(await call('/api/team/me', { key: crew.key }))) return; } catch (e) { if (e instanceof Gone) return signedOut(); throw e; }
    if (crew?.s) { await followParts(); return; }
    if (book.key && all) { const first = !book.sha; if (await newPhones().catch(e => { if (e instanceof Gone) throw e; console.warn(e); return false; })) { if (first && !store(sessionStorage, 'marmi-tel')) { store(sessionStorage, 'marmi-tel', '1'); return location.reload(); } copy = ''; } }
    const x = await lastCopy(copy);
    if (x.box) { const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(x.box.iv) }, shared, raw(x.box.box)), doc = onlySure(full(withPhones(nameless(await unzip(plain)), book.map))), news = !same(doc, full(snapshot())); if (news) await adopt(doc, []); copy = x.sha; }
    copyAt = x.at || ''; cloud = { at: new Date().toISOString(), bad: '' };
  } catch (e) { console.warn(e); cloud = { ...cloud, bad: 'تعذر جلب آخر تحديث، ونجرب مرة ثانية تلقائيًا' }; }
  finally { following = false; paintWork(); const s = view.querySelector('.link-state'); if (s) s.textContent = linkState(); }
}
// One that looks at some of the sections takes their parts from the server. What admin did not approve yet is left out.
async function followParts() {
  const got = await desk(crew.key).read(hubSha); if (got.parts) { const parts = await openedParts(got.parts), x = full(keepSure(whole(parts, true), parts)); onlySure(x); if (!same(x, full(snapshot()))) await adopt(x, []); hubSha = got.sha; }
  copyAt = new Date().toISOString(); cloud = { at: copyAt, bad: '' };
}
async function openedParts(parts) { const out = {}; for (const [k, x] of Object.entries(parts)) { const key = await keyOfPart(k); if (!key) continue; const y = await unshut(key, x); if (!y) throw new Refused('المحفوظ على السيرفر بكلمة مرور admin ثانية'); out[k] = await unpacked(y); } return out; }
// The section of a participant, by its key: the published ones and those added since.
const rowsOf = doc => { const m = new Map(); for (const c of DATA.comps) for (const r of c.source || c.rows) m.set(r.k, c.kind); for (const [n, l] of Object.entries(doc.added || {})) for (const r of l) m.set(r.k, kindOf(n)); return k => m.get(k) || ''; };
// What a section wrote comes without what it was not shown. Here, where everything is, a phone inside a note goes back in its place.
function restored(parts) {
  const rows = new Map(DATA.comps.flatMap(c => (c.source || c.rows).map(r => [r.k, [c, r.base || r.v]]))), raw = (k, col) => { const [c, v] = rows.get(k) || []; return [parts.edits?.edits?.[k]?.[col]?.to, c && v[c.cols.indexOf(col)]]; };
  for (const [n, p] of Object.entries(parts)) { if (/^(edits|fixes):/.test(n)) { const fix = (k, col, x) => { if (NOTES.test(col)) { const [now, had] = raw(k, col); if (brief(had) === x.from) x.from = String(had ?? ''); x.to = unbrief(x.to, now ?? had); } x.from = unveil(x.from, raw(k, col)[1]); x.to = unveil(x.to, ...raw(k, col)); }; for (const [k, e] of Object.entries(p.edits || {})) for (const [col, x] of Object.entries(e)) fix(k, col, x); for (const x of p.log || []) fix(x.k, x.col, x); } }
  return parts;
}
// The work in parts, as this device may send it. What the sections get of the rest is made after it (`open`), because that takes a moment.
function partsOf(doc, was) {
  const row = rowsOf(doc), of = { kind: kindOf, row };
  if (crew.team) return parted(doc, { ...of, secret, boss: approves(), draws: DATA.draws });
  const now = parted(doc, { ...of, secret: () => false });
  // A correction that came with its number hidden is not this device's to send back.
  for (const [n, p] of Object.entries(now)) if (n.startsWith('edits:')) for (const [k, e] of Object.entries(p.edits || {})) { for (const col of Object.keys(e)) if (same(e[col], was[`open:${n.slice(6)}`]?.edits?.[k]?.[col]) && !same(e[col], was[n]?.edits?.[k]?.[col])) delete e[col]; if (!Object.keys(e).length) delete p.edits[k]; }
  return folded(now, was);
}
let openAt = null, hubParts = {}; // the parts as the server last had them
const kindOf = id => DATA.comps.find(c => c.name === String(id).split('|')[0])?.kind || 'other', packed = async doc => typeof CompressionStream === 'function' ? { z: text64(await zip(doc)) } : { doc }, unpacked = async x => x.z ? unzip(raw(x.z)) : x.doc;
const approves = () => !!crew?.boss && isBoss(); // this device holds the key of admin at the server
async function exchange({ at, base: BASE, far }) {
  const hubs = at === 'hub';
  // What is remembered of the other side is a copy of its own: the work on the page goes on changing, and must not change it too.
  for (let i = 0; i < 12; i++) {
    const got = await far.read(hubs && docs.hub ? hubSha : ''), { sha, box } = got; if (me.team && changedWork(got)) return; let theirs = null;
    if (hubs) { if (got.parts) { hubParts = await openedParts(got.parts); theirs = full(keepSure(whole(crew.team ? restored(structuredClone(hubParts)) : hubParts, !crew.team), hubParts)); } else if (sha && sha === hubSha) theirs = docs.hub; }
    else if (box) { const x = await unseal(box); if (!x) throw new Refused(me.staff ? 'افتح الموقع من جهاز admin مرة واحدة حتى تبدأ المزامنة' : 'المحفوظ في المزامنة بكلمة مرور ثانية'); theirs = full(await unpacked(x)); }
    // The first meeting at the server starts from what this device last shared in the other place, so old values do not come back as new ones.
    const base = await readSealed(BASE) || (hubs ? docs.git : null), undo = theirs && !base && hasWork() ? await seal({ saved, sealed }) : null;
    // From here to the end of taking the other device's work in, nothing waits, so no tap is lost in between.
    if (document.querySelector('dialog[open]')) { syncSoon(3000); return; }
    saved = latest(); const mine = full(snapshot()); let { doc, clash: cross } = theirs ? join(base, mine, theirs) : { doc: mine, clash: [] }, send = null;
    // Whatever this device holds of an approved group, only admin changes it.
    if (hubs && theirs && !approves()) { doc = full(keepSure(doc, hubParts)); cross = cross.filter(x => !(x.path[0] === 'results' && hubParts[`sure:${kindOf(x.path[1])}`]?.sure?.[x.path[1]]?.marks[x.path[3]])); }
    else if (hubs && theirs) doc = full(keepOwn(doc, hubParts));
    if (hubs) {
      const was = theirs ? hubParts : {}, now = partsOf(doc, was), moved = [...new Set([...Object.keys(now), ...Object.keys(was)])].filter(k => !(crew.team && k.startsWith('open:')) && !(k.startsWith('sure:') && !approves()) && !same(now[k] || {}, was[k] || {}));
      // What is not this account's work stays as the server has it: it would be refused there.
      const off = me.team ? moved.filter(k => !mayWrite(me.may, k)) : []; if (off.length) { for (const k of off) if (was[k]) now[k] = was[k]; else delete now[k]; doc = full(keepSure(whole(now, !crew.team), hubParts)); cross = cross.filter(x => !off.includes(partOf(x.path))); }
      send = moved.filter(k => !off.includes(k)).map(k => [k, now[k] || {}]);
    }
    if (theirs && !same(doc, mine)) { if (undo) store(localStorage, TRASH, JSON.stringify(undo)); await adopt(doc, cross); }
    if (theirs && theirs !== docs[at]) { await keepSealed(BASE, theirs); docs[at] = structuredClone(theirs); if (hubs) hubSha = sha; }
    if (cross.length) await keepCrossed(cross);
    if (hubs && crew.team && (send.length || openAt !== sha)) { const open = await openParts(doc, DATA.comps, rowsOf(doc), veil.mask); openAt = sha; for (const [k, x] of Object.entries(open)) if (!same(x, hubParts[k] || {})) send.push([k, x]); }
    if (hubs ? !send.length : theirs && box.w && same(doc, theirs)) { if (hubs) { docs.hub = structuredClone(doc); hubSha = sha; } if (hubs ? sha : !hub) reached = { sha, doc }; return; }
    const wrote = await far.write(hubs ? Object.fromEntries(await Promise.all(send.map(async ([k, x]) => [k, await shutBox(await keyOfPart(k), await packed(x))]))) : await sealShared(await packed(doc)), sha);
    if (wrote) { await keepSealed(BASE, doc); docs[at] = structuredClone(doc); if (hubs) { hubSha = wrote; hubParts = { ...hubParts, ...structuredClone(Object.fromEntries(send)) }; } if (hubs || !hub) reached = { sha: wrote, doc }; return; }
    // Many at once: each waits a different moment before it joins again.
    await new Promise(ok => setTimeout(ok, 60 + Math.random() * 200 * (i + 1)));
  }
  throw new Error('busy');
}
// The part of the work a path belongs to.
const partOf = ([k, id]) => ['draws', 'results', 'finalists', 'swaps'].includes(k) ? `race:${kindOf(id)}` : k === 'shifts' ? 'race' : k === 'set' ? `set:${kindOf(id)}` : ['edits', 'log'].includes(k) ? 'edits' : ['teams', 'boxes', 'acts'].includes(k) ? k : 'base';
let told = new Date().toISOString();
async function adopt(doc, cross) {
  quiet = true;
  try {
    const done = quietly(() => saveSealed(() => { sealed = Object.fromEntries(HIDDEN.map(k => [k, doc[k]])); }));
    quietly(() => save(s => { for (const k of ['draws', 'finalists', 'results', 'set', 'shifts', 'wiped', 'acts']) s[k] = structuredClone(doc[k]); for (const x of cross) if (x.draw) s.archive.unshift({ ...x.lose, slot: x.path[1], closed: new Date().toISOString() }); }));
    await done; if (waitsCut()) setUp(); followDraws();
  } finally { quiet = false; }
  if (view.contains(document.activeElement?.closest('input,select'))) stale = true; else { const y = scrollY; render(); scrollTo(0, y); }
  if (me.view) return; const last = !me.staff && lookNews()[0]; if (last && last.at > told) { told = last.at; return toast(last.held ? `قرض ${last.r.n}: بانتظار اعتمادك` : `قرض ${last.r.n}: ${last.to}`, !last.held); }
  toast(me.team ? 'وصل جديد من الفريق' : 'وصل جديد من جهازك الثاني');
}
// The same thing changed on both devices in different ways: this device's value stands until the user says otherwise.
async function keepCrossed(list) {
  const at = new Date().toISOString(); crossed = [...list.map(x => ({ at, path: x.path, mine: x.mine, theirs: x.theirs, draw: !!x.draw })), ...crossed.filter(o => !list.some(x => same(x.path, o.path)))].slice(0, 60);
  await keepSealed(CLASH, crossed); if (!stale) render();
}
const dropCrossed = async x => { crossed = crossed.filter(o => o !== x); await keepSealed(CLASH, crossed.length ? crossed : null); render(); };
function crossText(x) {
  const [part, id, , k] = x.path, [name, st] = String(id).split('|'), c = DATA.comps.find(y => y.name === name), where = c ? nice(c) + (st ? ` (${STAGE[st]})` : '') : '', say = m => !m ? 'بدون تسجيل' : [m.s ? STATUS[m.s] + (m.to ? ` في المجموعة ${m.to}` : '') : '', m.t, m.w ? ['', 'الأول', 'الثاني', 'الثالث'][m.w] : ''].filter(Boolean).join('، ') || 'بدون تسجيل';
  if (x.draw) return [`قرعة ${where} تغيرت على الجهازين`, 'اعتمدنا الأحدث، والثانية محفوظة في سجل القرعات السابقة', ''];
  if (part === 'results') { const r = byKey.get(name)?.get(birdOf(k)); return [`نتيجة ${r ? shownName(r) : ''}، ${where}`, say(x.mine), say(x.theirs)]; }
  if (part === 'edits') { const r = DATA.comps.map(y => byKey.get(y.name).get(id)).find(Boolean); return [`${x.path[2]}: ${r?.n || ''}`, ...[x.mine, x.theirs].map(y => r ? inLog(r, x.path[2], y?.to) : y?.to || 'فاضي')]; }
  if (part === 'teams') { const say = v => typeof v === 'object' || v == null ? 'فاضي' : String(v); return [`بيانات ${sealed.teams[id]?.t || 'فريق'}`, say(x.mine), say(x.theirs)]; }
  return [where ? `إعدادات ${where}` : 'بيانات مشارك', 'قيمة هذا الجهاز', 'قيمة الجهاز الثاني'];
}
async function takeTheirs(x) {
  const [part, ...rest] = x.path, set = o => { const last = rest.at(-1); let at = o[part]; for (const k of rest.slice(0, -1)) at = at[k] ||= {}; if (Array.isArray(at)) at.splice(at.findIndex(y => y.k === last), 1, x.theirs); else if (x.theirs === undefined) delete at[last]; else at[last] = x.theirs; };
  if (HIDDEN.includes(part)) await saveSealed(set); else save(s => { set(s); if (part === 'results') s.results[rest[0]].at = new Date().toISOString(); });
  await dropCrossed(x);
}
const crossCard = () => crossed.length > 0 && h('section', { class: 'card' }, h('h2', {}, `تغيرت على الجهازين (${crossed.length})`), h('p', { class: 'muted' }, 'نفس الشيء انكتب بشكل مختلف على الجهازين. اختر الصح.'),
  h('ul', { class: 'log' }, crossed.map(x => { const [t, a, b] = crossText(x); return h('li', {}, h('span', {}, h('b', {}, t), x.draw && h('small', { class: 'lines' }, a)), h('div', { class: 'row' }, x.draw ? button('تمام', () => dropCrossed(x), 'btn ghost small') : [button(`هذا الجهاز: ${a}`, () => dropCrossed(x), 'btn small'), button(`الجهاز الثاني: ${b}`, () => takeTheirs(x), 'btn ghost small')])); })));
const viewState = () => cloud.bad || (!navigator.onLine ? 'بدون إنترنت. المعروض آخر تحديث وصل لهذا الجهاز.' : !cloud.at ? 'جاري جلب آخر تحديث...' : !copyAt ? 'المعروض البيانات المنشورة. النتائج تظهر أول ما ينفتح جهاز admin.' : `آخر تحديث وصل من أجهزة الإدارة: ${when(copyAt)}`);
const linkState = () => me.view ? viewState() : cloud.bad || (!navigator.onLine ? 'بدون إنترنت. شغلك محفوظ هنا وينتقل أول ما يرجع النت.' : !cloud.at ? 'جاري المزامنة...' : pending().length ? 'جاري إرسال آخر تعديل...' : `كل شيء متزامن، آخر مرة ${new Date(cloud.at).toLocaleTimeString('ar-QA-u-nu-latn', { timeZone: 'Asia/Qatar', hour: 'numeric', minute: '2-digit' })}`);
async function connect(token) {
  if (!/^(github_pat_|ghp_)\w{20,}$/.test(token)) throw new Error('المفتاح يبدأ بـ github_pat_، انسخه كامل من GitHub');
  await space(token).read(); link = token; await keepSealed(LINK, token); cloud = { at: '', bad: '' }; await syncNow(); if (cloud.bad) throw new Error(cloud.bad); render(); toast('انربط هذا الجهاز');
}
// The same site is also served at marmi.live/admin. A browser keeps its activation and its work for each address on its own, so this device takes both along: what is not sent yet goes to the shared space first, and the link carries the activation, with the way to that space still sealed.
const TWIN = 'https://marmi.live/admin/', urlSafe = x => btoa(JSON.stringify(x)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function toTwin() {
  if (!navigator.onLine) throw new Error('ما في إنترنت. جرب لما يرجع.');
  await syncNow(); for (let i = 0; i < 20 && (busy || pending().length); i++) { await new Promise(ok => setTimeout(ok, 500)); if (!busy && pending().length) await syncNow(); }
  if (cloud.bad) throw new Error(cloud.bad); if (busy || pending().length || !cloud.at) throw new Error('فيه شغل لسه ما انرسل. انتظر لين يكتب «متزامن» وجرب مرة ثانية.');
  location.href = await deviceLink(TWIN);
}
// The activation of this device, with the way to the shared space still sealed: for the other address, and for the icon on a phone, which has a memory of its own. An account that opens with a name and a password alone gets the address, with no key in it.
const nameOnly = () => !!(me.team || me.view), deviceLink = async at => nameOnly() ? at : `${at}#${me.staff ? 'staff' : 'admin'}=${store(localStorage, me.staff ? STAFF : DEVICE)}${link ? `.${urlSafe(me.staff ? await sealShared(link) : await seal(link))}` : ''}`, iconLink = () => deviceLink(location.origin + location.pathname);
// The pull of a finger: a newer site opens by itself, and otherwise the work of the other devices comes.
async function pulled() {
  if (!navigator.onLine) throw new Error('offline'); if (await renew()) return new Promise(() => {}); if (!joined()) return;
  const was = cloud.at; for (let i = 0; i < 20 && busy; i++) await new Promise(ok => setTimeout(ok, 250)); if (cloud.at === was) await syncNow(); if (cloud.at === was) throw new Error('not synced');
}
const twinCard = () => !me.view && link && location.host !== new URL(TWIN).host && h('section', { class: 'card' }, h('h2', {}, 'الموقع على marmi.live'), h('p', {}, 'نفس الموقع ونفس الحسابات، وأي شغل هنا يظهر هناك والعكس. اضغط مرة واحدة على كل جهاز، وبعدها ادخل بنفس اسمك وكلمة مرورك.'), h('div', { class: 'row' }, button('فتح marmi.live/admin على هذا الجهاز', toTwin, 'btn gold big')));
function linkCard() {
  if (me.team) return h('section', { class: 'card' }, h('h2', {}, me.view ? 'حساب للعرض فقط' : 'الحفظ على السيرفر'), h('p', { class: 'note link-state', role: 'status' }, linkState()), h('p', {}, me.view ? 'تشوف النتائج والكشوف أول بأول.' : 'شغلك ينحفظ على السيرفر خلال ثواني ويظهر لباقي الفريق. لو انقطع النت يبقى على جهازك وينتقل لوحده لما يرجع.'), h('div', { class: 'row' }, button('تحديث الآن', async () => { await syncNow(); render(); }, 'btn ghost')));
  if (hub && !link) return h('section', { class: 'card' }, h('h2', {}, 'الحفظ على السيرفر'), h('p', { class: 'note link-state', role: 'status' }, linkState()), h('p', {}, 'هذا الجهاز متصل بالسيرفر بدخولك مباشرة، بدون رابط ربط. شغلك وشغل الفريق يظهر على كل الأجهزة خلال ثواني.'), h('div', { class: 'row' }, button('مزامنة الآن', async () => { await syncNow(); render(); }, 'btn ghost')));
  if (me.view) return h('section', { class: 'card' }, h('h2', {}, 'حساب للعرض فقط'), h('p', { class: 'note link-state', role: 'status' }, linkState()), h('p', {}, 'تشوف الكشوف والقرعة والنتائج أول بأول، وتبحث وتطبع. التعديل من حساب admin.'), h('div', { class: 'row' }, button('تحديث الآن', async () => { await syncNow(); render(); }, 'btn ghost')));
  if (me.staff) return h('section', { class: 'card' }, h('h2', {}, 'المزامنة'), h('p', { class: `note link-state${link ? '' : ' bad'}`, role: 'status' }, link ? linkState() : 'هذا الجهاز غير مربوط، وشغلك ما يوصل لجهاز admin. اطلب رابط تفعيل جديد وافتحه هنا.'),
    link && h('p', {}, 'شغلك يوصل لجهاز admin خلال ثواني. لازم يكون الموقع مفتوح والنت شغال.'), link && h('div', { class: 'row' }, button('مزامنة الآن', async () => { await syncNow(); render(); }, 'btn ghost')));
  if (link) return h('section', { class: 'card' }, h('h2', {}, 'أجهزتك المربوطة'), h('p', { class: 'note link-state', role: 'status' }, linkState()),
    h('p', {}, 'أي قرعة أو نتيجة أو تعديل على جهاز يظهر على الثاني خلال ثواني. لازم يكون الموقع مفتوح والنت شغال.'),
    h('div', { class: 'row' }, button('ربط جهاز ثاني', async () => { const code = btoa(JSON.stringify(await seal(link))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); await shareText(`${location.origin}${location.pathname}#sync=${code}`); }, 'btn gold big'), button('مزامنة الآن', async () => { await syncNow(); render(); }, 'btn ghost'),
      button('فك ربط هذا الجهاز', async () => { if (await ask({ title: 'فك ربط هذا الجهاز', body: 'شغلك يبقى على الجهاز، لكن ما ينتقل منه ولا إليه شيء.', yes: 'فك الربط' })) { link = ''; docs.git = null; cloud = { at: '', bad: '' }; store(localStorage, LINK, null); store(localStorage, BASE, null); render(); } }, 'btn ghost')),
    h('p', { class: 'muted' }, 'رابط الجهاز الثاني مشفر، وما يشتغل إلا على جهاز مفعل وبكلمة مرور admin.'));
  const input = h('input', { type: 'password', autocomplete: 'off', placeholder: 'github_pat_...', 'aria-label': 'مفتاح المزامنة', dir: 'ltr' });
  const paste = h('input', { type: 'text', name: 'sync', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'الصق رابط الربط هنا', 'aria-label': 'رابط الربط' });
  return [h('section', { class: 'card' }, h('h2', {}, 'ربط هذا الجهاز بجهازك الأول'), h('ol', { class: 'due' }, h('li', {}, 'على جهازك المربوط افتح «الحفظ والمزامنة» واضغط «ربط جهاز ثاني»'), h('li', {}, 'أرسل الرابط لنفسك وانسخه، بدون ما تفتحه'), h('li', {}, 'الصقه هنا واضغط «ربط الجهاز»')),
    h('div', { class: 'row' }, h('div', { class: 'grow' }, paste), button('ربط الجهاز', () => joinBy(paste.value), 'btn gold'))),
  h('section', { class: 'card' }, h('h2', {}, 'ما عندك جهاز مربوط؟'), h('p', {}, 'مرة وحدة فقط على جهاز واحد، والثاني ينربط برابط.'),
    h('ol', { class: 'due' }, h('li', {}, h('a', { href: `https://github.com/settings/personal-access-tokens/new?name=marmi-sync&description=Marmi+devices&target_name=${SPACE.owner}&expires_in=366&contents=write`, target: '_blank', rel: 'noopener' }, 'افتح صفحة المفتاح في GitHub')), h('li', {}, 'تحت ', h('bdi', {}, 'Repository access'), ' اختر ', h('bdi', {}, 'Only select repositories'), '، وبعدها ', h('bdi', {}, 'marmi-sync')), h('li', {}, 'اضغط ', h('bdi', {}, 'Generate token'), ' وانسخ المفتاح'), h('li', {}, 'الصقه هنا واضغط «ربط»')),
    h('div', { class: 'row' }, h('div', { class: 'grow' }, input), button('ربط', () => connect(input.value.trim()), 'btn gold')))];
}
// One link for any staff device. The account and its password are still needed after it.
const staffCard = () => !me.staff && DATA.staff && h('section', { class: 'card' }, h('h2', {}, 'أجهزة الموظفين'), h('p', {}, `الحسابات: ${DATA.staff.names.join('، ')}. كل جهاز يفتح رابط التفعيل مرة واحدة، وبعدها يدخل الموظف باسمه وكلمة مروره.`),
  link ? h('div', { class: 'row' }, button('رابط تفعيل جهاز موظف', async () => shareText(`${location.origin}${location.pathname}#staff=${DATA.staff.key}.${btoa(JSON.stringify(await sealShared(link))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`), 'btn gold big')) : h('p', { class: 'note bad' }, 'اربط هذا الجهاز بالمزامنة أولًا، حتى يوصلك شغلهم.'),
  h('p', { class: 'muted' }, 'أرسل الرابط للموظف نفسه فقط.'));
async function acceptInvite() {
  const code = me.staff && store(localStorage, JOIN); if (!code) return;
  try { const token = await unseal(JSON.parse(atob(code.replace(/-/g, '+').replace(/_/g, '/')))); if (!token) { store(localStorage, JOIN, null); return; } await connect(token); store(localStorage, JOIN, null); } catch (e) { console.warn(e); if (e instanceof Refused) toast(e.message, true); }
}
// A link made on a joined device carries the key, sealed under the admin password.
async function acceptLink() {
  if (me.staff || !/^#sync=/.test(location.hash)) return; const text = location.hash; history.replaceState(null, '', location.pathname);
  try { await joinBy(text); } catch (e) { toast(e.message, true); }
}
// The same link by hand: a site saved on the home screen of a phone keeps its own memory, and links open in the browser beside it.
async function joinBy(text) {
  const m = text.match(/#sync=([\w-]+)/); if (!m) throw new Error(/#(admin|staff)=/.test(text) ? 'هذا رابط تفعيل. المطلوب هنا الرابط من زر «ربط جهاز ثاني» على جهازك المربوط.' : 'الصق الرابط كامل من زر «ربط جهاز ثاني».');
  let token = null; try { token = await unseal(JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))); } catch {} if (!token) throw new Error('رابط الربط ما اشتغل. اعمل رابط جديد من الجهاز الأول.');
  await connect(token); visit('keep');
}
async function startSync() {
  if (me.view) { link = 'view'; render(); syncNow(); setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, LOOKS); document.addEventListener('visibilitychange', () => syncNow()); addEventListener('online', () => syncNow()); return; }
  link = await readSealed(LINK) || ''; docs.git = link ? await readSealed(BASE) : null; if (me.team) hub = true; crossed = await readSealed(CLASH) || [];
  if (crossed.length) render(); if (!me.team) { await acceptLink(); await acceptInvite(); } syncNow();
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, EVERY);
  document.addEventListener('visibilitychange', () => syncNow()); addEventListener('online', () => syncNow()); addEventListener('hashchange', acceptLink);
  view.addEventListener('focusout', () => setTimeout(() => { if (stale && !view.contains(document.activeElement?.closest('input,select')) && !document.querySelector('dialog[open]')) { stale = false; const y = scrollY; render(); scrollTo(0, y); } }, 300));
}

// One tap: the encrypted copy goes to the phone's share sheet, or is downloaded where files cannot be shared.
async function sendWork(share = true) {
  if (!hasWork()) throw new Error('ما في قرعات أو نتائج أو تعديلات على هذا الجهاز بعد');
  const at = new Date(), print = print32(), text = JSON.stringify({ kind: VERSION, v: 2, at: at.toISOString(), box: await seal(work()) }), name = `نسخة إدارة ${YEAR} ${today()} ${new Date(+at + 3 * 36e5).toISOString().slice(11, 16).replace(':', '')}`;
  const files = share && handheld ? [['.json', 'application/json'], ['.txt', 'text/plain']].map(([e, type]) => [new File([text], name + e, { type })]).find(x => navigator.canShare?.({ files: x })) : null;
  if (files) { try { await navigator.share({ files }); } catch (e) { if (e.name === 'AbortError') return; download(files[0].name, files[0]); } } else download(name + '.json', text, 'application/json');
  save(s => { s.kept = at.toISOString(); s.print = print; }); render(); toast(files ? 'انحفظت النسخة' : 'نزلت النسخة على الجهاز');
}
async function shareCard(x) {
  const file = new File([await cheerPicture(x)], `${x.title} ${x.name} ${YEAR}.png`, { type: 'image/png' });
  if (handheld && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  download(file.name, file); toast('نزلت البطاقة على الجهاز');
}
async function shareText(text) {
  if (handheld && navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  await navigator.clipboard.writeText(text).catch(() => { throw new Error('المتصفح منع النسخ'); }); toast('انتسخ النص، الصقه في الواتساب');
}
// A cut counts after admin approves it. The account of a section sees its own work as it did it, and what reaches a viewing account is only what was approved.
const waitsCut = () => !me.view && !crew?.s, allWork = () => ({ acts: saved.acts, seen: sealed.seen, edits: sealed.edits }), heldNow = () => waitsCut() ? heldCuts(allWork()) : [];
function setUp() {
  hushNotes(!!me.team || !!me.view);
  compose(DATA.comps, sealed.added, sealed.gone);
  for (const c of DATA.comps) byKey.set(c.name, new Map(c.rows.map(r => [r.k, r])));
  for (const c of DATA.comps) c.full.forEach(teamFirst);
  clash = applyEdits(DATA.comps, waitsCut() ? sureEdits(allWork()) : sealed.edits, sealed.swaps, firstChip); crowd.clear(); learnOwners(DATA.comps);
  for (const c of DATA.comps) { const at = c.cols.indexOf('الجنسية'); for (const r of c.rows) { if (at >= 0) r.nat = r.v[at]; if (c.kind === 'hadad') r.b = r.v[0]; } }
}
// Participants of a competition and who is related to whom.
function crowdWith(c, rows) {
    const id = c.cols.indexOf({ tala: 'رقم الهوية', dawo: 'رقم الهوية', hadad: 'الرقم الشخصي' }[c.kind]), owner = c.cols.indexOf('مالك الفريق'), k = sealed.kin[c.name] || {};
    return people(rows.map(r => ({ k: r.k, n: r.o, t: r.t, owner: owner < 0 ? '' : r.v[owner], pid: id < 0 ? '' : r.v[id] })), { links: k.links, off: new Set(k.off) });
}
function crowdOf(c = comp) {
  if (!crowd.has(c.name)) crowd.set(c.name, crowdWith(c, c.rows));
  return crowd.get(c.name);
}

// Rounds. A small دعو competition is decided in one round, as in Katara 2026.
const setting = (s = slot()) => saved.set[s] || {};
const setSetting = (k, v, s = slot()) => { save(x => { x.set[s] = { ...x.set[s], [k]: v }; }); render(); };
const direct = (c = comp) => c.kind === 'dawo' && (setting(c.name).direct ?? (c.rows.length <= 20 && !DATA.schedule?.plan[`${c.name}|final`]));
const stagesOf = (c = comp) => direct(c) ? ['main'] : c.kind === 'tala' ? ['main', 'semi', 'final'] : ['main', 'final'];
const STAGE = { main: 'التصفيات', semi: 'نصف النهائي', final: 'النهائي' };
const slot = (c = comp, s = stage) => s === 'main' ? c.name : `${c.name}|${s}`;
const isFinal = (c = comp, s = stage) => s === 'final' || direct(c);
// A draw published after the one kept on this device takes its place, and so does a correction to a published draw that was only approved here; the older one stays in the log.
// Where results are recorded on the older draw, or it was changed by hand after the new one was published, the user chooses.
const surpassed = () => Object.entries(DATA.draws).filter(([k, d]) => { const x = saved.draws[k]; return x && d.run && x.passed !== d.at && (d.at > x.at || d.at === x.at && !x.edited && !same(d.groups, x.groups)); }).map(([k]) => k);
const marked = k => Object.keys(saved.results[k]?.marks || {}).length, held = k => marked(k) > 0 || (saved.draws[k].edited || '') > DATA.draws[k].at;
function takeDraw(s, k) { const { [k]: old } = s.draws; if (!same(old.groups, DATA.draws[k].groups)) s.archive.unshift({ ...old, slot: k, closed: new Date().toISOString() }); delete s.draws[k]; if (s.results[k]?.done) s.results[k].done = false; }
// A cancelled trade that is still in force on some device: the two birds go back to where the published draw has them, each with its result. One traded or moved again on a later day is left alone.
const laterShift = x => (saved.shifts || []).some(y => y.slot === x.slot && x.keys.includes(y.k) && workday(y.at) > x.day);
function undoStruck() {
  for (const x of DATA.struck || []) {
    const pub = DATA.draws[x.slot], d = saved.draws[x.slot], [a, b] = x.keys; if (!pub || !d || laterShift(x)) continue;
    const at = (z, k) => String((placeIn(z.groups, k, z) || []).slice(0, 2)); if (!at(pub, a) || !at(pub, b) || at(d, a) !== at(pub, b) || at(d, b) !== at(pub, a)) continue;
    const swap = z => z === a ? b : z === b ? a : z;
    quietly(() => save(s => {
      s.draws[x.slot] = { ...d, groups: d.groups.map(g => g.map(swap)), edited: new Date().toISOString() };
      const R = s.results[x.slot], M = R?.marks; if (M?.[a] || M?.[b]) { const [p, q] = [M[a], M[b]]; delete M[a]; delete M[b]; if (p) M[b] = p; if (q) M[a] = q; R.at = new Date().toISOString(); }
    }));
  }
}
function followDraws() { try { return takePublished(); } finally { undoStruck(); } }
function takePublished() { const go = surpassed().filter(k => !held(k)); if (go.length) quietly(() => save(s => { for (const k of go) takeDraw(s, k); })); return go.length > 0; }
function drawChoice(only) {
  if (me.staff || me.view) return null;
  return surpassed().filter(k => held(k) && (!only || k === only)).map(k => { const c = DATA.comps.find(x => x.name === k), n = marked(k); return h('section', { class: 'card note-card' }, h('h2', {}, `قرعة جديدة: ${nice(c)}`), h('p', {}, `نزلت قرعة أحدث من اللي على هذا الجهاز، و${n ? `عندك ${plural(n, 'نتيجة واحدة', 'نتيجتين', 'نتائج', 'نتيجة')} على القديمة` : 'القديمة عليها تعديل منك'}. القديمة تبقى في سجل القرعات السابقة، والنتائج ما تنمسح.`),
    h('div', { class: 'row' }, button('الانتقال للقرعة الجديدة', () => { save(s => takeDraw(s, k)); render(); toast('انتقلت للقرعة الجديدة'); }), button('البقاء على القديمة', () => { save(s => { s.draws[k].passed = DATA.draws[k].at; }); render(); }, 'btn ghost'))); });
}
// `DATA.approved` is the moment the user approved every main draw at once: a draw kept on a device since before it counts as approved there too, and one changed later needs approval again. Nothing kept is rewritten.
const passedAll = d => d && !d.approved && DATA.approved && (d.edited || d.at || '') <= DATA.approved ? { ...d, approved: true } : d;
const drawOf = (c = comp, s = stage) => (s === 'main' ? passedAll(saved.draws[c.name] || DATA.draws[c.name]) : saved.draws[slot(c, s)]) || null;
// Only what is final: what waits for admin is left out of the winners, those who go through, the reports and the files. A bird that runs again stays, because the sheet of its other group needs it.
const official = (c = comp, s = stage) => { const M = marksOf(c, s); return Object.values(M).some(m => m.q) ? Object.fromEntries(Object.entries(M).filter(([k, m]) => !m.q || runs(k, m))) : M; };
// The numbers of a summary come from what is approved and nothing else.
const sureOf = (c = comp, s = stage) => Object.fromEntries(Object.entries(marksOf(c, s)).filter(([, m]) => !m.q));
const marksOf = (c = comp, s = stage) => saved.results[slot(c, s)]?.marks || {};
const known = (c, keys) => { const m = byKey.get(c.name); return keys.map(k => m.get(k)).filter(Boolean); };
const seated = new WeakMap(); // the groups that number their places in their own way
// The order the birds run in: the draw, or the registration order while there is no draw.
function orderOf(c = comp, s = stage) {
  const map = byKey.get(c.name), groups = drawOf(c, s)?.groups.map(g => g.filter(k => map.has(k))) || [pool(c, s).map(r => r.k)];
  if (c.kind !== 'hadad') return groups;
  // Numbers belong to the birds of the draw as it was made, so a bird that is no longer registered takes its number with it.
  const d = drawOf(c, s), seats = d?.seats && Object.fromEntries(Object.keys(d.seats).filter(g => d.groups[g - 1]).map(g => [g, d.groups[g - 1].flatMap((k, i) => map.has(k) ? [numberOf(d.seats, g, i)] : [])])), x = withRepeats(groups, marksOf(c, s), seats); if (seats) x.groups.forEach((g, i) => seated.set(g, [seats, i + 1]));
  for (const [id, t] of x.turns) map.set(id, { ...map.get(birdOf(id)), k: id, again: true, ...t });
  return x.groups;
}
// The numbers of a group's turns: 1, 2, 3, «3 مكرر», 4.
const turnIn = (c, s, g, k) => drawOf(c, s) ? numbers(c, g)[g.indexOf(k)] : '--';
const numbers = (c, g) => { let n = 0; const [seats, at] = seated.get(g) || []; return g.map(k => k.includes('@') ? `${byKey.get(c.name).get(k).turn} مكرر` : numberOf(seats, at, n++)); };
const passCount = (c = comp, s = stage) => setting(slot(c, s)).through ?? (s === 'semi' ? 1 : RULES[c.kind].through);
const passed = (c, s) => through(c.kind, orderOf(c, s), official(c, s), passCount(c, s));
function pool(c = comp, s = stage) {
  if (s === 'main') return setting(c.name).fees === false ? c.rows.filter(r => !r.fee) : c.rows;
  const before = stagesOf(c)[stagesOf(c).indexOf(s) - 1]; if (!before) return [];
  const keys = [...new Set(passed(c, before).keys.map(birdOf))];
  return known(c, keys.length || s !== 'final' ? keys : saved.finalists[c.name] || []);
}
const nice = c => c.kind === 'dawo' ? 'ال' + called(c.name) : c.kind === 'saluki' ? 'سباق ' + c.name : c.name;
const noun = c => c.kind === 'saluki' ? 'عدد السلق' : 'عدد الطيور';
const stageWord = (s = stage) => s === 'final' ? 'نهائي ' : s === 'semi' ? 'نصف نهائي ' : '';
const shownName = r => r.n;

// ---------- small pieces
const libs = {};
const lib = (file, name) => libs[file] ||= new Promise((ok, no) => { const s = h('script', { src: url('admin/lib/' + file).href, onload: () => ok(window[name]), onerror: () => { delete libs[file]; no(new Error('تعذر تحميل ملف التصدير، تأكد من الإنترنت')); } }); document.head.append(s); });
// A phone has a share menu with WhatsApp and mail in it. On a computer that menu refuses Excel files, so there the files are downloaded.
const handheld = navigator.userAgentData?.mobile ?? (/Android|iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
async function downloadAll(files) { for (const [i, f] of files.entries()) { if (i) await new Promise(ok => setTimeout(ok, 400)); download(f.name, f); } }
// On a computer no page may attach files to a WhatsApp chat. The files are downloaded and the WhatsApp app opens with the text ready, so that they only need to be dragged in.
function laptopSend(jobs, title) {
  const make = async () => { const files = []; for (const [, one] of jobs) files.push(await one()); return files; }, open = (href, text) => h('a', { href, ...(href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) }, text);
  const note = h('div', { class: 'note', hidden: true }), app = `whatsapp://send?text=${encodeURIComponent(`${title}\nمهرجان ${YEAR}`)}`, both = jobs.length === 2 ? 'PDF وإكسل مع بعض' : `كل الملفات مع بعض (${jobs.length})`;
  const alone = navigator.canShare?.({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] });
  return [h('div', { class: 'row' }, button('إرسال لواتساب', async () => {
    const files = await make(); await downloadAll(files);
    note.replaceChildren(h('b', {}, 'الملفات نزلت وواتساب يفتح الحين'), h('ol', {}, h('li', {}, 'اختر المحادثة في واتساب.'), h('li', {}, `اسحب ${files.length === 2 ? 'الملفين' : 'الملفات'} من مجلد التنزيلات وأفلتها في المحادثة.`)), h('p', {}, 'ما فتح واتساب؟ ', open(app, 'افتح التطبيق'), ' أو ', open('https://web.whatsapp.com/', 'واتساب ويب'), '.')); note.hidden = false;
    note.querySelector('a').click();
  }, 'btn gold big'), button(`تنزيل ${both}`, async () => { const files = await make(); await downloadAll(files); toast(`نزلت الملفات (${files.length}) في مجلد التنزيلات`); }, 'btn big'), alone && jobs[0][0] === 'PDF' && button('مشاركة PDF فقط من قائمة ويندوز', async () => { const files = []; for (const [t, one] of jobs) if (t === 'PDF') files.push(await one()); await sendFiles(files); }, 'btn ghost')), note];
}
async function sendFiles(files) {
  if (navigator.canShare?.({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  await downloadAll(files); toast('نزلت الملفات على جهازك، أرفقها من هناك');
}
// Arabic names in plain letters, numbers and spaces: a sign that a file name may not hold would come out as a line or a question mark in WhatsApp.
const fileSafe = name => name.normalize('NFC').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/،\s*/g, ' و').replace(/[\\/:*?"<>|_·()«»–]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\s+(?=\.\w+$)/, '');
const dayName = day => { const [, m, d] = day.split('-').map(Number); return `${d} ${MONTHS[m - 1]}`; };
function download(name, data, type) {
  const a = h('a', { href: URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), download: fileSafe(name) });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
// ---------- checks on chips and rings
function checks(c) {
  const out = [], who = r => `${r.n} (${c.kind === 'hadad' ? r.b + ' ' : ''}${r.no})`, same = new Map();
  for (const other of DATA.comps.filter(x => x.kind === c.kind)) for (const r of other.rows) for (const chip of new Set(chips(r))) if (!DATA.accepted.includes(chip)) same.set(chip, [...(same.get(chip) || []), { r, other }]);
  for (const [chip, list] of same) if (list.length > 1 && list.some(x => x.other === c)) out.push([c.kind === 'saluki' ? 'تنبيه: شريحة مكررة' : 'شريحة مكررة', chip, list.map(x => who(x.r) + (x.other === c ? '' : ` في ${nice(x.other)}`)).join('، '), new Set(list.map(x => x.r.o)).size > 1 ? 'مالك مختلف' : 'نفس المالك']);
  const none = new Map(); for (const r of c.rows) for (const t of lacks(c, r.v)) none.set(t, [...none.get(t) || [], r]);
  for (const [t, list] of none) if (list.length > 5) out.push([t, '', plural(list.length, '', '', 'مسجلين', 'مسجل')]); else for (const r of list) out.push([t, '', who(r)]);
  for (const l of ringTwins(DATA.comps)) if (l.some(x => x.c === c)) out.push(['حجل مكرر', l[0].ring, l.map(x => `${who(x.r)} ${x.type} في ${nice(x.c)}`).join('، '), new Set(l.map(x => x.r.o)).size > 1 ? 'مالك مختلف' : 'نفس المالك']);
  for (const r of c.rows) {
    const all = chips(r);
    if (new Set(all).size < all.length) out.push(['شريحة مكررة في نفس الخانة', r.c, who(r)]);
    else if (all.length > 1 && !DATA.both?.includes(`${r.k}|${r.c}`)) out.push(['أكثر من شريحة', r.c, who(r)]);
    for (const x of new Set(all)) if (!/^\d{15}$/.test(x)) out.push(['شريحة ليست 15 رقم', x, who(r)]);
    if (r.hr) out.push(['حجل القناص جوال أو اسم', r.hr, who(r), `المستخدم حجل المزرعة ${r.r}`]);
    if (/^(\+?974)?[3-7]\d{7}$/.test((r.r || '').replace(/\s/g, ''))) out.push(['الحجل يشبه رقم جوال', r.r, who(r)]);
    else if (r.r && /[\u0600-\u06ff]/.test(r.r) && !/\d/.test(r.r)) out.push(['الحجل اسم شخص', r.r, who(r)]);
  }
  return out;
}

// ---------- groups for the sheets
// Which sheets go out: the names, the تفريغ, or both, each group's names followed by its تفريغ.
const SHEETS = [['names', 'كشف الأسماء'], ['taf', 'كشف التفريغ'], ['both', 'الأسماء والتفريغ معًا']], SHEET = { names: 'كشف أسماء', taf: 'كشف تفريغ', both: 'كشف أسماء وتفريغ', env: 'أظرف' };
const ENVELOPES = ['env', 'طباعة الأظرف'], PAPER = 'marmi-envelope';
// Asked for by name: `split` puts a long race on that many pages instead of the usual two at most, `birds` puts that many on each page and `even` shares them over that many pages, both with taller rows. `first` fills one page with that many and leaves the rest for about half a page.
const LAYOUT = { 'دعو فرخ جير شاهين': { split: 3 }, 'دعو قرناس جير': { birds: 17 }, 'دعو قرناس جير شاهين': { even: 3 }, 'دعو فرخ جير': { even: 3 }, 'دعو قرناس حر': { first: 18 }, 'دعو قرناس شاهين': { first: 18 } };
const layoutOf = n => { const x = LAYOUT[comp.name]; return stage !== 'main' || !x ? {} : x.first ? n > x.first + 2 && n <= x.first + 13 ? { first: x.first } : {} : x.even ? n > 34 ? { even: x.even } : {} : x.split ? n > 40 ? { split: x.split } : {} : n > x.birds ? { even: Math.max(2, Math.round(n / x.birds)) } : {}; };
// The date at the foot of the names and تفريغ sheets is the day the group takes part.
const TAKES_PART = 'تاريخ المشاركة';
function sheetGroups(type = ui.type === 'taf' ? 'taf' : 'names') {
  const d = drawOf(), rows = byKey.get(comp.name), kind = type === 'names' ? 'كشف أسماء' : 'كشف تفريغ';
  const base = `${kind} ${stageWord()}${nice(comp)}`;
  if (!d) return [{ title: base, tab: nice(comp), rows: pool(), date: groupDate(1), dateName: TAKES_PART }];
  const many = d.groups.length > 1;
  return orderOf().map((g, i) => ({ n: i + 1, ...many ? {} : layoutOf(g.length), title: base, badge: { label: d.label, n: i + 1 }, tab: many ? `${d.label} ${i + 1}` : nice(comp), rows: g.map((k, j) => ({ ...rows.get(k), pos: numbers(comp, g)[j] })), date: groupDate(i + 1), dateName: TAKES_PART })).filter(g => g.rows.length);
}
// The groups to print or export. هدد التحدي starts with its first group, the others with every group.
const wanted = () => { const n = drawOf()?.groups.length || 1; return n < 2 ? [1] : ui.only?.[slot()] || (comp.kind === 'hadad' ? [1] : Array.from({ length: n }, (_, i) => i + 1)); };
const chosen = type => { const all = sheetGroups(type), on = wanted(); return all.length > 1 ? all.filter(g => on.includes(g.n)) : all; };
const runsText = (on, all, label) => {
  if (all < 2 || on.length === all) return '';
  const many = label === 'الشوط' ? 'الأشواط' : 'المجموعات', runs = [];
  for (const n of on) runs.at(-1)?.[1] === n - 1 ? runs.at(-1)[1] = n : runs.push([n, n]);
  return on.length === 1 ? `${label} ${on[0]}` : runs.length > 6 ? `${groupsText(on.length)}` : `${many} ${runs.map(([a, b]) => a === b ? a : `${a}-${b}`).join('، ')}`;
};
const wantedText = () => { const d = drawOf(); return runsText(wanted(), d?.groups.length || 1, d?.label); };
// The day and period of each group: the festival's approved schedule, unless the admin moved the group. Without a day the sheet leaves room to write it.
const PERIOD = { am: 'الفترة الصباحية', pm: 'الفترة المسائية' };
const planned = (c, s, n) => { const p = DATA.schedule?.plan[slot(c, s)]; return p?.[n] || p?.['*'] || ['', '']; };
// The festival runs from its first day to its last. A day outside it, kept from a trial or a slip of the hand, is shown nowhere; what is saved stays as it is.
const inFest = d => !DATA.schedule?.first || d >= DATA.schedule.first && d <= DATA.schedule.last, FEST = () => DATA.schedule?.first ? { min: DATA.schedule.first, max: DATA.schedule.last } : {};
const festDay = d => { if (!d || inFest(d)) return true; toast(`أيام المهرجان من ${dateText(DATA.schedule.first)} إلى ${dateText(DATA.schedule.last)}`, true); return false; };
const dayBefore = (c, s, n) => { const id = slot(c, s), d = saved.set[id]?.days?.[n] ?? (planned(c, s, n)[0] || saved.results[id]?.on?.[n] || ''); return d && !inFest(d) ? planned(c, s, n)[0] || '' : d; };
const periodOf = (c, s, n) => saved.set[slot(c, s)]?.periods?.[n] ?? planned(c, s, n)[1];
// The groups that were put off, as the public site tells them: one list, at /api/day of marmi.live. The list here is the last one known, for where that cannot be read. Such a group has no day anywhere until it is given a new one: then it no longer meets its line.
let lateList = [{ date: '2027-01-02', period: 'pm', comp: 'هدد التحدي', groups: [3] }, { date: '2027-01-03', period: 'am', comp: 'هدد التحدي', groups: [4] }, { date: '2027-01-03', period: 'am', comp: 'الطلع', groups: [6, 7, 8, 9, 10] }];
const readLate = async () => { if (location.hostname !== 'marmi.live' || asBefore()) return false; try { const r = await fetch('/api/day', { cache: 'no-store' }), x = r.ok && await r.json(), was = JSON.stringify(lateList); if (Array.isArray(x?.late)) lateList = x.late; return was !== JSON.stringify(lateList); } catch { return false; } };
const lateFor = (c, s, n) => { return s === 'main' && lateList.find(x => (x.comp === c.name || x.comp === nice(c)) && (x.groups || []).includes(n) && dayBefore(c, s, n) === x.date && periodOf(c, s, n) === x.period) || null; };
const lateOf = (c, s, n) => asBefore() ? null : lateFor(c, s, n);
const dayOf = (c, s, n) => lateOf(c, s, n) ? '' : dayBefore(c, s, n);
const THEN = 'على أن يتم الإعلان عن المواعيد الجديدة لاحقًا';
// The ones of a day, or all that wait for a new day.
const putOff = day => [...everyGroup()].map(g => ({ ...g, was: lateOf(g.c, g.s, g.n) })).filter(g => g.was && (!day || g.was.date === day)).map(g => ({ ...g, period: g.was.period }));
const offTitle = (gone, rest = []) => new Set(gone.map(g => g.period)).size === 1 && PERIOD[gone[0].period] && !rest.some(g => g.period === gone[0].period) ? `تأجلت ${PERIOD[gone[0].period]}` : 'منافسات مؤجلة';
const putHere = (day, name) => racesOf(putOff(day)).filter(x => x.name === name).map(x => `${x.part || x.name} تأجلت`);
const offNotes = () => { const all = putOff(); return [...new Set(all.map(g => g.was.date))].sort().map(d => { const l = all.filter(g => g.was.date === d); return h('section', { class: 'card put-off' }, h('h2', {}, offTitle(l, onDay(d))), h('p', {}, `كان موعدها ${dateText(d)}`), h('ul', {}, racesOf(l).map(x => h('li', {}, h('b', {}, x.name), x.part && ` ${x.part}`))), h('p', {}, THEN)); }); };
const dayLine = (day, period) => [dateText(day), PERIOD[period]].filter(Boolean).join('، ');
const groupDate = n => { const day = dayOf(comp, stage, n); return day ? dayLine(day, periodOf(comp, stage, n)) : '.......... / .......... / 2027'; };
// The day of the whole competition when its groups all run on one day, otherwise nothing.
const sharedDay = () => { const all = [...new Set((drawOf()?.groups || [0]).map((_, i) => dayOf(comp, stage, i + 1)))]; return all.length === 1 ? all[0] : ''; };
const moveTo = (x, id, ns, day, period) => { const z = x.set[id] = { ...x.set[id] }; z.days = { ...z.days, ...Object.fromEntries(ns.map(n => [n, day])) }; if (period !== undefined) z.periods = { ...z.periods, ...Object.fromEntries(ns.map(n => [n, period])) }; };
const qualify = () => comp.kind === 'hadad' && setting().through == null ? 0 : comp.kind === 'dawo' && setting().box == null ? 0 : comp.kind === 'dawo' ? setting().box : passCount();
const options = () => ({ date: dateText(today()), fees: ui.fees, name: `${stageWord()}${nice(comp)} ${YEAR}`, noun: noun(comp), stage: isFinal() ? 'final' : 'main', qualify: isFinal() ? 0 : qualify(), birdHead: { saluki: 'اسم السلوقي', hadad: 'ملاحظات' }[comp.kind] || 'اسم الطير', ringHead: comp.kind === 'hadad' ? 'الشريحة' : 'الحجل' });
const inName = groups => groups && ' ' + groups.replace(/(\d+)-(\d+)/g, '$1 إلى $2');
const fileName = (what = SHEET[ui.type]) => `${what} ${stageWord()}${nice(comp)} ${YEAR}${inName(wantedText())}`;
const drift = () => {
  const d = drawOf(); if (!d) return null;
  const inDraw = new Set(d.groups.flat()), now = new Set(pool().map(r => r.k));
  return { added: pool().filter(r => !inDraw.has(r.k)), gone: [...inDraw].filter(k => !now.has(k)) };
};
// Corrections made after a draw keep its order; the sheets show the new values.
const since = () => { const d = drawOf(); if (!d) return []; const inDraw = new Set(d.groups.flat()); return [...new Set(sealed.log.filter(x => inDraw.has(x.k) && x.at > d.at && sealed.edits[x.k]).map(x => x.k))]; };
const editNote = () => { const n = since().length; return n ? h('div', { class: 'note' }, `${plural(n, 'سجل واحد تعدلت بياناته', 'سجلين تعدلت بياناتهم', 'سجلات تعدلت بياناتها', 'سجل تعدلت بياناته')} بعد هذه القرعة: ${known(comp, since()).map(r => r.n).join('، ')}. ترتيب القرعة ما تغير، والكشوف المطبوعة قبل التعديل تحتاج إعادة طباعة.`) : null; };
const driftNote = () => { const x = drift(); return x && (x.added.length || x.gone.length) ? h('div', { class: 'note bad', role: 'alert' }, x.added.length ? `${x.added.length} مسجل غير موجود في هذه القرعة: ${x.added.map(r => r.n).join('، ')}. ` : '', x.gone.length ? `${x.gone.length} من القرعة لم يعد في القائمة.` : '') : null; };

const picture = id => { const i = new Image(); i.src = url(IMAGES[id][0]).href; return i.decode(); };
// The page takes the sheet's name while it prints, so that saving it as a PDF from the print window keeps that name. Tells whether the window was already closed on return.
function print(pages, name) {
  document.querySelector('.print')?.remove();
  const css = h('style', {}, `@page{size:${pages[0].paper ? pages[0].paper.map(n => n + 'mm').join(' ') : `${Math.min(pages[0].w, pages[0].h) < 500 ? 'A5' : 'A4'} ${pages[0].w > pages[0].h ? 'landscape' : 'portrait'}`};margin:0}`), box = h('div', { class: 'print' }, css), title = print.title ??= document.title;
  for (const p of pages) { const d = h('div', { class: 'sheet' }); d.innerHTML = toSvg(p); box.append(d); }
  document.body.append(box); if (name) document.title = fileSafe(name);
  return new Promise(ok => setTimeout(() => { let closed = false; addEventListener('afterprint', () => { closed = true; document.title = title; }, { once: true }); window.print(); ok(closed); }, 150));
}
// Each competition is a print job of its own. Where the page cannot tell that the print window was closed, the next one waits for a tap.
async function printEach(files) {
  for (const [i, f] of files.entries()) {
    const closed = await print(f.pages, f.name), next = files[i + 1]; if (!next) return;
    if ((handheld || !closed) && !await ask({ title: `التالي: ${next.title}`, body: `انطبع ${i + 1} من ${files.length}. كل مسابقة تنطبع لوحدها.`, yes: 'طباعة', no: 'إيقاف' })) return;
  }
}
const pdfFile = async (pages, title) => { const name = fileSafe(title); const [PDFLib, fontkit] = await Promise.all([lib('pdf-lib.min.js', 'PDFLib'), lib('fontkit.umd.min.js', 'fontkit')]); return new File([await toPdf(pages, { PDFLib, fontkit, title: name })], name + '.pdf', { type: 'application/pdf' }); };
const pdf = async (pages, name) => { const f = await pdfFile(pages, name); download(f.name, f); };
const pdfFiles = async list => { const files = []; for (const x of list) files.push(await pdfFile(x.pages, x.name)); return files; };
// Sends the sheet itself, as a PDF, straight from this device: nothing is uploaded to any link. A phone opens its share menu with the file in it.
// A computer has no way to put a file in a chat, so there it is downloaded and WhatsApp opens with the text ready.
const whats = (pages, name) => whatsAll([{ pages, name }], name);
const whatsAll = async (list, title) => sendAll(await pdfFiles(list), title);
async function sendAll(files, title) {
  const name = fileSafe(title), several = files.length > 1, fetch1 = () => downloadAll(files), names = () => several ? h('ul', {}, files.map(f => h('li', {}, f.name.replace(/\.\w+$/, '')))) : h('p', {}, h('b', {}, name)), can = !!navigator.canShare?.({ files });
  const share = async () => { try { await navigator.share({ files, ...(handheld ? {} : { title: name }) }); return true; } catch (e) { return e.name === 'AbortError' ? true : e.name === 'NotAllowedError' ? 'tap' : false; } };
  const box = (title, ...x) => { const d = h('dialog', { class: 'ask wa-box' }, h('h2', {}, title), ...x); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d; }, shut = () => h('button', { type: 'button', class: 'btn ghost', onclick: e => e.target.closest('dialog').close() }, 'إغلاق');
  if (handheld && can) {
    // Phones only open the menu shortly after a tap. When a long sheet took more time than that, one more tap opens it.
    const done = await share(); if (done === true) return;
    if (done === 'tap') return void box(several ? `الملفات جاهزة (${files.length})` : 'الملف جاهز', names(), h('p', { class: 'muted' }, 'اضغط إرسال، ثم اختر واتساب والمحادثة.'), h('div', { class: 'row' }, button('إرسال', async () => { const d = document.querySelector('.wa-box'), x = await share(); d.close(); if (x !== true) { await fetch1(); toast(several ? 'نزلت الملفات على جهازك، أرفقها في واتساب من هناك' : 'نزل الملف على جهازك، أرفقه في واتساب من هناك'); } }, 'btn wa-on big'), shut()));
  }
  const link = (href, text, o = {}) => h('a', { href, ...o }, text), app = link(`whatsapp://send?text=${encodeURIComponent(`${name}\nمهرجان ${YEAR}`)}`, 'افتح التطبيق');
  const byHand = async () => {
    await fetch1();
    box(several ? 'الملفات نزلت وواتساب يفتح الحين' : 'الملف نزل وواتساب يفتح الحين', names(), h('ol', {}, h('li', {}, 'اختر المحادثة في واتساب.'), h('li', {}, several ? handheld ? 'أرفق الملفات من مجلد التنزيلات.' : 'اسحب الملفات من مجلد التنزيلات وأفلتها في المحادثة.' : handheld ? 'أرفق الملف من مجلد التنزيلات.' : 'اسحب الملف من مجلد التنزيلات وأفلته في المحادثة.')), h('p', {}, 'ما فتح واتساب؟ ', app, ' أو ', link('https://web.whatsapp.com/', 'واتساب ويب', { target: '_blank', rel: 'noopener' }), '.'), h('div', { class: 'row' }, shut()));
    app.click();
  };
  if (!can) return byHand();
  // The computer's own share menu takes the file with it. WhatsApp may be missing from that menu, and the menu may fail without saying so, so the other way stays on screen.
  const d = box(several ? 'إرسال الملفات لواتساب' : 'إرسال الملف لواتساب', names(), h('ol', {}, h('li', {}, 'من قائمة المشاركة اللي تفتح، اختر واتساب.'), h('li', {}, `حدد الأشخاص أو المجموعة وأرسل، ${several ? 'والملفات مرفقة' : 'والملف مرفق'}.`)), h('p', { class: 'muted' }, several ? 'ما ظهر واتساب في القائمة؟ نزل الملفات واسحبها في المحادثة.' : 'ما ظهر واتساب في القائمة؟ نزل الملف واسحبه في المحادثة.'),
    h('div', { class: 'row' }, button('فتح قائمة المشاركة', async () => { if (await share() !== true) { d.close(); byHand(); } }, 'btn wa-on'), button(several ? 'تنزيل الملفات وفتح واتساب' : 'تنزيل الملف وفتح واتساب', () => { d.close(); byHand(); }, 'btn ghost'), shut()));
  if (await share() === false && d.open) { d.close(); byHand(); }
}
const waButton = (get, text = 'واتساب') => button(text, async () => { const [pages, name] = await get(); await whats(pages, name); }, 'btn wa');
const office = () => import('./office.js?v=20270102z');

// ---------- data tab
const usedCols = c => c.cols.map((t, i) => [t, i]).filter(([t, i]) => t !== 'مالك الفريق' && c.rows.some(r => String(r.v[i] ?? '').trim()));
const table = (c, rows, say = visible) => { const cols = usedCols(c); return { heads: cols.map(x => x[0]), rows: rows.map(r => cols.map(([t, i]) => say(r, t, r.v[i]))) }; };
const phone = matchMedia('(max-width:860px)');
const fee = r => r.fee && h('span', { class: 'fee' }, 'رسوم');
const compsOf = k => DATA.comps.filter(c => byKey.get(c.name).has(k));
const recordOf = k => { const c = compsOf(k)[0]; return c && [c, byKey.get(c.name).get(k)]; };

// People who are already registered, so that a returning name fills in its own phone and ID.
function peopleKnown() {
  const all = new Map();
  for (const c of DATA.comps) for (const r of c.rows) { const x = personOf(c, r.v), nat = r.v[c.cols.indexOf('الجنسية')] || '', old = all.get(x.n) || {}; if (x.n) all.set(x.n, { p: old.p || x.p, id: old.id || x.id, nat: old.nat || nat }); }
  return all;
}
const common = (c, i) => { const n = new Map(); for (const r of c.rows) n.set(r.v[i], (n.get(r.v[i]) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] || ''; };
function addRecord(c = comp, kept) {
  if (me.staff) return toast(ONLY, true);
  const day = today().split('-').reverse().join('/'), count = Object.values(sealed.added).flat().length + 1;
  const v = c.cols.map((t, i) => ({ 'الكشف': c.source.at(-1)?.v[i], 'رقم الطلب': `جديد ${count}`, 'رقم التسجيل': `جديد ${count}`, 'تاريخ التسجيل': day, 'نوع الصقر': common(c, i), 'نوع السباق': called(c.name) }[t] ?? ''));
  editRecord({ k: `N${Date.now().toString(36)}`, no: '', c: '', v, base: v, fresh: true }, c, kept);
}
// After the list changes, the draw that was already made is brought up to date from its own tab.
async function toDraw(c, text) {
  if (!drawOf(c, 'main')) return toast(text); if (me.staff) return toast(`${text}. القرعة يحدثها admin`);
  if (await ask({ title: text, body: 'القرعة منفذة لهذه المسابقة، فتحتاج تحديث حتى يدخل التغيير فيها. ترتيب باقي الطيور ما يتغير.', yes: 'فتح القرعة' })) { go(c); tabName = 'draw'; render(); }
}
async function removeRecord(row, c) {
  if (me.staff) return false;
  const others = compsOf(row.k).filter(x => x !== c);
  if (!await ask({ title: `حذف ${row.n}`, body: [`ينشال من ${nice(c)} فقط، من القائمة والكشوف والنتائج.${others.length ? ` ويبقى في ${others.map(nice).join('، ')}.` : ''}`, 'تقدر ترجعه في أي وقت من تبويب «البيانات».'], yes: 'حذف', danger: true })) return false;
  await saveSealed(s => { s.gone[`${c.name}|${row.k}`] = { at: new Date().toISOString(), n: row.n, no: row.no, from: placeIn(orderOf(c, 'main'), row.k, drawOf(c, 'main')) }; });
  render(); await toDraw(c, 'انحذف المشارك'); return true;
}
function editRecord(row, c = comp, kept) {
  const fresh = !!row.fresh, fields = [...fresh ? NEW[c.kind] : [], ...FIELDS[c.kind]].map(col => [col, c.cols.indexOf(col)]).filter(([, i]) => i >= 0), inputs = {};
  const form = h('form', { method: 'dialog' }), warn = h('ul', { class: 'found', role: 'alert' }), ok = h('button', { type: 'submit', class: 'btn' }, 'حفظ');
  const rest = usedCols(c).filter(([t, i]) => !FIELDS[c.kind].includes(t) && row.v[i]);
  let agreed = false;
  const same = fresh ? peopleKnown() : new Map(), touched = () => { agreed = false; warn.replaceChildren(); ok.textContent = fresh ? 'إضافة' : 'حفظ'; const v = values(); why.hidden = fresh || !fields.some(([col, i]) => OWNER.includes(col) && v[i] !== row.v[i]); };
  const fill = name => { const x = same.get(tidy('', name)); if (x) for (const [col] of fields) { const to = /الجوال/.test(col) ? x.p : /الشخصي|الهوية/.test(col) ? x.id : col === 'الجنسية' ? x.nat : ''; if (to && !inputs[col].value) inputs[col].value = to; } };
  const moved = h('input', { type: 'radio', name: 'why', checked: true }), why = h('fieldset', { class: 'why', hidden: true }, h('legend', {}, 'سبب تغيير الاسم'), h('label', { class: 'check' }, moved, 'نقل ملكية، ينكتب في كشف نقل الملكية'), h('label', { class: 'check' }, h('input', { type: 'radio', name: 'why' }), 'تصحيح كتابة الاسم'));
  const owes = h('input', { type: 'checkbox' }), first = c.kind === 'hadad' ? 'الاسم' : 'اسم المالك';
  // One name and one team are asked for. The person of a team is kept as its owner, and the sheets show the team alone. A note shown without the owner's name keeps its full text unless it is changed.
  const WHO = c.kind === 'hadad' ? { 'الاسم': 'person', 'اسم الفريق': 'team', 'مالك الفريق': '' } : {}, asked = fields.filter(([col]) => WHO[col] !== ''), read = (col, i, v) => WHO[col] ? whoOf(c.cols, v)[WHO[col]] : v[i];
  const plain = (col, i) => /ملاحظات/.test(col) ? visible(row, col, row.v[i]) : read(col, i, row.v), isOwner = ([col, i]) => OWNER.includes(col) && (WHO[col] === 'person' || holdsOwner(row, col, row.v[i])), before = (col, i) => read(col, i, row.v) !== read(col, i, row.base) && h('small', {}, `قبل: ${isOwner([col, i]) || WHO[col] ? read(col, i, row.base) || 'فاضي' : inLog(row, col, row.base[i])}`);
  // Whether the bird still needs an inspection: two words in the notes, chosen from a list. A bird that needs one is an early registration.
  const NOTE = 'الملاحظات', note = c.kind === 'hadad' && fields.find(([col]) => col === NOTE), was = note ? plain(...note) || '' : '', lookTo = (text, need) => need === needsLook(was) ? text : setLook(text, need, fresh ? '' : dayDigits());
  const state = note && h('select', { disabled: me.staff && needsLook(was), onchange: () => { inputs[NOTE].value = lookTo(was, !!state.value); early(); touched(); } }, [['', 'تم القرض'], ['1', 'يحتاج قرض']].map(([v, t]) => h('option', { value: v, selected: !!v === needsLook(was) }, t)));
  const early = () => { const x = fresh && inputs['الكشف']; if (!x) return; if (state.value) x.value = EARLY; x.disabled = !!state.value; };
  const box = (col, i) => col === 'الكشف' ? h('select', { onchange: touched }, [...new Set([...c.source.map(r => r.v[i]), ...note ? [EARLY] : []])].map(x => h('option', { selected: x === row.v[i] }, x)))
    : h('input', { value: plain(col, i), inputMode: isNumber(col) ? 'numeric' : 'text', dir: isNumber(col) ? 'ltr' : 'auto', autocomplete: 'off', ...(fresh && col === first ? { list: 'people', onchange: e => fill(e.target.value) } : {}), oninput: () => { if (note && col === NOTE) { state.value = needsLook(inputs[NOTE].value) ? '1' : ''; early(); } touched(); } });
  const values = () => { const v = [...row.v]; if (WHO['الاسم']) setWho(c.cols, v, tidy('', inputs['الاسم'].value), tidy('', inputs['اسم الفريق'].value)); for (const [col, i] of asked.filter(([col]) => !WHO[col])) { const t = tidy(col, inputs[col].value); if (t !== tidy(col, plain(col, i))) v[i] = note && col === NOTE && t === tidy(col, lookTo(was, !!state.value)) ? lookTo(row.v[i], !!state.value) : me.team && NOTES.test(col) ? unbrief(t, row.v[i]) : t; } for (const [col, i] of fields) if (locked(col)) v[i] = row.v[i]; return v; };
  const cell = ([col, i]) => h('label', {}, col, inputs[col] = Object.assign(box(col, i), locked(col) ? { disabled: true } : {}), /الفريق$/.test(col) && h('small', {}, 'لو مكتوب، الكشوف تظهر اسم الفريق فقط'), before(col, i));
  // The parts of a participant under one name in every competition, for the search above the form and for a change of competition.
  const PART = { person: first, team: /الفريق$/, id: /الشخصي|الهوية/, p: /الجوال/, nat: 'الجنسية', chip: /^(رقم الشريحة|الشريحة 1)$/ }, partBox = k => inputs[asked.find(([col]) => PART[k] === col || PART[k].test?.(col))?.[0]];
  const part = { get: () => Object.fromEntries(Object.keys(PART).map(k => [k, partBox(k)?.value.trim() || ''])), put: x => { for (const [k, v] of Object.entries(x)) { const b = partBox(k); if (b) b.value = k === 'p' && ['tala', 'dawo'].includes(c.kind) && /^\d{8}$/.test(v) ? '974' + v : k === 'p' && !['tala', 'dawo'].includes(c.kind) ? v.replace(/^974(?=\d{8}$)/, '') : v; } touched(); } };
  ok.textContent = fresh ? 'إضافة' : 'حفظ'; calmEnter(form);
  form.append(h('h2', {}, fresh ? 'مشارك جديد' : ['تعديل السجل ', h('bdi', {}, row.no)]),
    fresh ? knownBox({ comps: DATA.comps, form: part, scan, focus: !handheld, where: (c, r) => `${nice(c)}، ${placeOf(c, r.k)}` }) : '',
    fresh ? h('label', { class: 'field' }, 'المسابقة', h('select', { onchange: e => { const now = part.get(); d.close(); addRecord(DATA.comps.find(x => x.name === e.target.value), now); } }, DATA.comps.map(x => h('option', { value: x.name, selected: x === c }, nice(x))))) : h('p', { class: 'muted' }, compsOf(row.k).map(nice).join('، ')),
    !fresh && row.t ? h('p', { class: 'who-team' }, row.t) : '',
    me.staff ? h('p', { class: 'muted' }, 'الاسم والفريق والشريحة والحجل يغيرها admin فقط.') : '', note ? h('label', { class: 'field look-state' }, 'قرض الطير', state) : '',
    h('div', { class: 'fields' }, asked.map(cell)),
    fresh ? h('datalist', { id: 'people' }, [...same.keys()].sort().map(x => h('option', { value: x }))) : '',
    fresh && ['tala', 'dawo'].includes(c.kind) ? h('label', { class: 'check' }, owes, 'عليه رسوم لم تُدفع') : '', why,
    rest.length && !fresh ? h('details', {}, h('summary', {}, 'باقي بيانات السجل'), h('dl', {}, rest.map(([t, i]) => [h('dt', {}, t), h('dd', {}, h('bdi', {}, row.v[i]))]))) : '',
    warn, h('div', { class: 'row end' }, ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء'), !fresh && !me.staff && h('button', { type: 'button', class: 'btn ghost remove', onclick: async () => { if (await removeRecord(row, c)) d.close(); } }, 'حذف المشارك')));
  const d = h('dialog', { class: 'ask wide' }, form);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const v = values(), diff = fields.filter(([, i]) => v[i] !== row.v[i]); if (!diff.length && !fresh) return d.close();
    if (fresh && !v[c.cols.indexOf(first)]) { warn.replaceChildren(h('li', {}, 'اكتب اسم المشارك')); inputs[first].focus(); return; }
    if (me.staff && !fresh) { const next = derive(c.kind, c.cols, v); if (!next.n || !chips({ c: next.c }).length && chips(row).length) { warn.replaceChildren(h('li', {}, !next.n ? 'ما ينفع الاسم يكون فاضي' : 'ما ينفع تشيل الشريحة. اكتب الشريحة الصحيحة')); return; } }
    const found = warnings(DATA.comps, c, row, v, DATA.accepted);
    if (found.length && !agreed) { warn.replaceChildren(...found.map(x => h('li', {}, x))); ok.textContent = fresh ? 'إضافة رغم التنبيه' : 'حفظ رغم التنبيه'; agreed = true; return; }
    ok.disabled = true;
    const at = new Date().toISOString();
    if (fresh) { await saveSealed(s => { (s.added[c.name] ||= []).push({ k: row.k, v, at, by: me.name, ...(owes.checked ? { fee: 1 } : {}) }); }); d.close(); go(c); tabName = 'data'; render(); await toDraw(c, 'انضاف المشارك'); return; }
    const move = !why.hidden && moved.checked && { at, by: me.name, comp: c.name, k: row.k, no: row.no, chip: chips(row).join(' / '), ring: row.r || '', from: personOf(c, row.v), to: personOf(c, v) };
    await saveSealed(s => { for (const [col, i] of diff) change(s, row, col, i, v[i], at); if (move) s.moves.unshift(move); });
    d.close(); render(); toast('انحفظ التعديل');
  });
  if (kept) part.put(kept);
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
function change(s, row, col, i, to, at) {
  s.log.unshift({ at, by: me.name, k: row.k, col, from: row.v[i], to });
  const e = s.edits[row.k] ||= {};
  if (to === row.base[i]) { delete e[col]; if (!Object.keys(e).length) delete s.edits[row.k]; } else e[col] = { from: row.base[i], to, at };
}
function changes() {
  const mine = sealed.log.filter(x => byKey.get(comp.name).has(x.k)), now = Object.entries(sealed.edits).filter(([k]) => byKey.get(comp.name).has(k));
  const bad = clash.filter(x => byKey.get(comp.name).has(x.k));
  const extra = (sealed.added[comp.name] || []).map(x => byKey.get(comp.name).get(x.k)).filter(r => r?.added), out = comp.full.filter(r => sealed.gone[`${comp.name}|${r.k}`]);
  const line = (r, note, act) => h('li', {}, h('span', {}, h('b', {}, r.n), ` (${r.no})`, h('small', {}, ` ${note}`)), act);
  return [extra.length + out.length ? h('details', { class: 'card', open: true }, h('summary', {}, `المضافون والمحذوفون (${extra.length + out.length})`), h('ul', { class: 'log' },
      extra.map(r => line(r, `مضاف ${when(r.added)}`, button('تعديل', () => editRecord(r), 'btn ghost small'))),
      out.map(r => line(r, `محذوف ${when(sealed.gone[`${comp.name}|${r.k}`].at)}`, !me.staff && button('إرجاع', async () => { await saveSealed(s => { delete s.gone[`${comp.name}|${r.k}`]; }); render(); await toDraw(comp, 'رجع المشارك'); }, 'btn ghost small'))))) : null,
    bad.length ? h('section', { class: 'card' }, h('h2', {}, 'تعديلات تحتاج قرارك'), h('p', {}, 'هذه القيم تغيرت في كشف التسجيل الجديد بعد ما عدلتها أنت، فما طبقت تعديلك عليها.'), h('ul', { class: 'log' }, bad.map(x => h('li', {}, h('span', {}, `${recordOf(x.k)[1].n}، ${x.col}: في الكشف الجديد «${inLog(recordOf(x.k)[1], x.col, x.now)}»، وتعديلك «${inLog(recordOf(x.k)[1], x.col, x.to)}»`), !locked(x.col) && h('div', { class: 'row' },
      button('اعتمد تعديلي', async () => { await saveSealed(s => { s.edits[x.k][x.col] = { ...s.edits[x.k][x.col], from: x.now }; }); render(); }, 'btn small'), button('خل الكشف الجديد', async () => { await saveSealed(s => { delete s.edits[x.k][x.col]; }); render(); }, 'btn ghost small')))))) : null,
    mine.length ? h('details', { class: 'card' }, h('summary', {}, `سجل التعديلات (${mine.length})`), h('ul', { class: 'log' }, mine.map((x, n) => { const [c, r] = recordOf(x.k), i = c.cols.indexOf(x.col), live = mine.findIndex(y => y.k === x.k && y.col === x.col) === n && r.v[i] === x.to;
      return h('li', {}, h('span', {}, h('b', {}, r.n), ` (${r.no}) ${x.col}: `, h('bdi', {}, inLog(r, x.col, x.from)), ' صار ', h('bdi', {}, inLog(r, x.col, x.to)), h('small', {}, ` ${when(x.at)}`)), live && !locked(x.col) && button('رجوع للقديم', async () => { await saveSealed(s => change(s, r, x.col, i, x.from, new Date().toISOString())); render(); toast('رجعت القيمة القديمة'); }, 'btn ghost small')); }))) : null,
    now.length && !me.staff ? h('p', { class: 'note' }, `${plural(now.length, 'سجل واحد معدل', 'سجلين معدلين', 'سجلات معدلة', 'سجل معدل')} على هذا الجهاز. حتى تظهر التعديلات على باقي الأجهزة وفي عرض marmi2027، نزل النسخة الكاملة من تبويب «الحفظ» وأرسلها لي لأنشرها.`) : null];
}
function dataTab() {
  const { heads } = table(comp, []), list = h(phone.matches ? 'div' : 'tbody', { class: phone.matches && 'cards' }), count = h('span', { class: 'muted' }), more = h('button', { type: 'button', class: 'btn ghost wide' });
  let limit = phone.matches ? 40 : 100;
  const shown = () => { const q = fold(ui.search).split(/\s+/).filter(Boolean); return comp.rows.filter(r => { const t = fold(r.v.join(' ')) + (r.fee ? ' رسوم' : ''); return q.every(w => t.includes(w)); }); };
  const card = r => h('button', { type: 'button', class: 'record', 'data-k': r.k, onclick: () => editRecord(r) }, h('b', {}, r.n, fee(r), r.added && h('span', { class: 'fee ok' }, 'جديد'), r.edited && h('span', { class: 'fee ok' }, 'معدل')), h('small', {}, [r.r, r.c, r.p, r.b].filter(Boolean).map((x, i) => [i ? ' · ' : '', h('bdi', {}, x)])), h('i', {}, 'تعديل'));
  const line = (r, v) => h('tr', { class: r.edited && 'edited' }, h('td', { class: 'act' }, h('button', { type: 'button', class: 'btn ghost small', onclick: () => editRecord(r) }, 'تعديل')), v.map((x, i) => h('td', { class: /اسم/.test(heads[i]) && 'name' }, h('bdi', {}, x), i === 0 && fee(r))));
  const fillRows = () => {
    const rows = shown(), part = rows.slice(0, limit);
    list.replaceChildren(...phone.matches ? part.map(card) : table(comp, part).rows.map((v, i) => line(part[i], v)));
    if (!rows.length) list.append(phone.matches ? h('p', { class: 'empty' }, 'لا توجد نتائج') : h('tr', {}, h('td', { colSpan: heads.length + 1, class: 'empty' }, 'لا توجد نتائج')));
    count.textContent = ui.search ? `${rows.length} من ${comp.rows.length}` : `${comp.rows.length} سجل`;
    more.hidden = rows.length <= limit; more.textContent = `عرض المزيد (${rows.length - limit})`;
  };
  more.onclick = () => { limit += 300; fillRows(); };
  const name = `بيانات ${nice(comp)} ${YEAR}`, o = { name: `${nice(comp)} ${YEAR}`, date: dateText(today()) }, warn = checks(comp);
  const full = c => { const t = table(c, c.rows, outside), at = t.heads.findIndex(x => NOTES.test(x)); if (at >= 0 && t.rows.every(v => !v[at])) { t.heads.splice(at, 1); t.rows.forEach(v => v.splice(at, 1)); } return c.rows.some(r => r.fee) ? { heads: [...t.heads, 'الحالة'], rows: t.rows.map((v, i) => [...v, c.rows[i].fee ? 'رسوم' : 'معتمد']) } : t; };
  const part = c => ({ name: nice(c), title: `بيانات ${nice(c)}`, ...full(c) }), t = full(comp);
  fillRows();
  return [
    h('section', { class: 'card bar' }, h('label', { class: 'grow' }, h('span', { class: 'sr' }, 'بحث'), h('input', { type: 'search', placeholder: 'ابحث بالاسم أو الجوال أو الشريحة أو الحجل', value: ui.search, oninput: e => { ui.search = e.target.value; limit = 100; fillRows(); } })), count, !me.staff && button('إضافة مشارك', () => addRecord(comp))),
    ...changes(),
    warn.length && !me.view ? h('details', { class: 'card warn' }, h('summary', {}, `${warn.length} تنبيه على الشرائح والحجول يحتاج مراجعة`), h('ul', {}, warn.map(([t, v, w, x]) => h('li', {}, h('b', {}, t), v && h('bdi', { class: 'num' }, v), h('span', {}, w), x && h('em', {}, x))))) : null,
    h('section', { class: 'card flush' }, phone.matches ? list : h('div', { class: 'scroll', tabIndex: 0 }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, h('span', { class: 'sr' }, 'تعديل')), heads.map(x => h('th', { scope: 'col' }, x)))), list)), more),
    h('details', { class: 'card' }, h('summary', {}, 'تصدير كل البيانات'), h('div', { class: 'row exports' },
      button('إكسل', async () => download(name + '.xlsx', await (await office()).dataXlsx(await lib('exceljs.min.js', 'ExcelJS'), [part(comp)], o), XLSX)),
      button('PDF', () => pdf(dataPages(`بيانات ${nice(comp)}`, t.heads, t.rows, o), name)), waButton(() => [dataPages(`بيانات ${nice(comp)}`, t.heads, t.rows, o), name]),
      button('Word', async () => download(name + '.docx', await (await office()).dataDocx(await lib('docx.min.js', 'docx'), `بيانات ${nice(comp)}`, t.heads, t.rows, o))),
      button('كل المسابقات في ملف إكسل واحد', async () => download(`بيانات كل المسابقات ${YEAR}.xlsx`, await (await office()).dataXlsx(await lib('exceljs.min.js', 'ExcelJS'), DATA.comps.map(part), { name: `بيانات المسابقات ${YEAR}`, date: dateText(today()) }), XLSX), 'btn ghost'))),
  ];
}

// ---------- draw tab
const stageBar = () => stagesOf().length > 1 && pick('المرحلة', stagesOf().map(s => [s, STAGE[s]]), stage, v => { stage = v; render(); });
const noPool = () => h('section', { class: 'card empty' }, h('p', {}, `ما في متأهلين إلى ${STAGE[stage]} بعد. سجل نتائج ${STAGE[stagesOf()[stagesOf().indexOf(stage) - 1]]} أولًا، والمتأهلون يوصلون هنا تلقائيًا.`), h('div', { class: 'row center' }, button('فتح النتائج', () => { stage = stagesOf()[stagesOf().indexOf(stage) - 1]; tabName = 'results'; render(); })));
function usual(n) {
  if (stage === 'semi') return Math.min(5, n);
  if (stage === 'final') return 1;
  return { hadad: Math.max(1, Math.floor(n / 35)), tala: Math.min(n, Math.max(25, Math.ceil(n / 5))) }[comp.kind] || 1;
}
const feesLast = () => comp.kind === 'tala' && stage === 'main';
function sizesText(z) {
  const runs = []; for (const n of z) runs.at(-1)?.n === n ? runs.at(-1).c++ : runs.push({ n, c: 1 });
  let at = 1; return runs.map(({ n, c }) => { const t = `${c > 1 ? `من ${at} إلى ${at + c - 1}` : `رقم ${at}`} فيها ${birdsText(n)}`; at += c; return t; }).join('، و');
}
// What the finished draw does against each rule, in plain words.
function verdict(d) {
  const P = crowdOf(), rows = d.groups.map(g => known(comp, g)), v = review(rows, P, { feesLast: feesLast() }), G = rows.length, L = p => P.list[p].label, on = (g, n = 1) => `${d.label} ${g + 1}`;
  const good = [], bad = [], uniq = (list, key) => [...Map.groupBy ? Map.groupBy(list, key) : list.reduce((m, x) => m.set(key(x), [...(m.get(key(x)) || []), x]), new Map())];
  if (G > 1) good.push(`${groupsText(G)}: ${sizesText(v.sizes)}`);
  if (feesLast() && v.feeGroups.length) (v.feesOk ? good : bad).push(v.feesOk ? `طيور الرسوم كلها في آخر المجموعات (${v.feeGroups.map(g => g + 1).join('، ')})` : 'فيه طيور رسوم خارج آخر المجموعات');
  if (G > 1) {
    if (!v.family.length) good.push('ما في إخوة أو أولاد عم في مجموعة واحدة');
    for (const [, list] of uniq(v.family, x => x.p + '-' + x.q)) { const { p, q } = list[0], big = [p, q].find(x => rows.every(g => g.some(r => P.of.get(r.k) === x))); bad.push(`${L(p)} و${L(q)} في مجموعة واحدة (${list.map(x => x.g + 1).join('، ')})${big != null ? `، لأن ${L(big)} عنده طير في كل المجموعات` : ''}`); }
    for (const { p, n } of v.twice) { const c = rows.map(g => g.filter(r => P.of.get(r.k) === p).length), most = Math.max(...c); (most > Math.ceil(n / G) ? bad : good).push(`${L(p)} عنده ${birdsText(n)}: ${[...new Set(c)].sort((a, b) => b - a).map(x => `${birdsText(x)} في ${groupsText(c.filter(y => y === x).length)}`).join('، و')}`); }
    for (const [p, list] of uniq(v.crowded, x => x.p)) bad.push(`${L(p)} له طيرين في مجموعة واحدة (${list.map(x => x.g + 1).join('، ')})${feesLast() && rows.flat().filter(r => r.fee && P.of.get(r.k) === p).length > v.feeGroups.length ? '، لأن طيور الرسوم عنده أكثر من مجموعات الرسوم' : ''}`);
    if (!v.crowded.length && !v.twice.length) good.push('ما في مشارك له طيرين في مجموعة واحدة');
    if (v.gaps.length) good.push(`أقل مسافة بين طيرين لنفس المشارك في المجموعة: ${birdsText(Math.min(...v.gaps.map(x => x.min)))}`);
  } else {
    const tight = v.gaps.filter(x => x.min < BETWEEN);
    if (v.gaps.length > tight.length) good.push(`بين كل طيرين لنفس المشارك ${birdsText(Math.min(...v.gaps.filter(x => x.min >= BETWEEN).map(x => x.min)))} على الأقل، وتوصل ${birdsText(Math.max(...v.gaps.map(x => x.max)))}`);
    for (const x of tight) bad.push(`${L(x.p)}: ${birdsText(x.n)} من ${rows[0].length}، أقل مسافة بينها ${x.min ? birdsText(x.min) : 'صفر'}${x.can <= x.min ? '، وهذه أوسع مسافة ممكنة' : `، والممكن له وحده ${birdsText(x.can)}`}`);
    if (!v.near.length) good.push('الإخوة وأولاد العم متباعدين 5 طيور أو أكثر'); else for (const x of v.near) bad.push(`${L(x.p)} و${L(x.q)}: المسافة بينهم ${x.min ? birdsText(x.min) : 'صفر'}`);
  }
  return h('ul', { class: 'verdict' }, good.map(x => h('li', {}, x)), bad.map(x => h('li', { class: 'no' }, x)));
}
function familyList() {
  const P = crowdOf(), on = P.pairs.filter(x => x.on), k = sealed.kin[comp.name] || {}, list = h('ul', { class: 'log' });
  const keep = fn => saveSealed(s => { const z = s.kin[comp.name] = { links: [], off: [], ...s.kin[comp.name] }; fn(z); }).then(render);
  const fillIn = q => list.replaceChildren(...P.pairs.filter(x => !q || fold(x.key).includes(fold(q))).map(x => h('li', {}, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: x.on, onchange: () => keep(z => { if (x.given) z.links = z.links.filter(l => pairKey(...l) !== x.key); else z.off = x.on ? [...z.off, x.key] : z.off.filter(y => y !== x.key); }) }), h('span', {}, `${P.list[x.i].label} و${P.list[x.j].label}`, h('small', {}, ` ${x.why}`))))));
  fillIn('');
  const names = 'names-' + comp.name.replace(/\s/g, '-'), a = h('input', { list: names, 'aria-label': 'المشارك الأول', placeholder: 'المشارك الأول' }), b = h('input', { list: names, 'aria-label': 'المشارك الثاني', placeholder: 'المشارك الثاني' });
  return h('details', { open: ui.kin, ontoggle: e => { ui.kin = e.target.open; } }, h('summary', {}, on.length ? `الإخوة وأولاد العم والعائلات: ${on.length}` : 'ما لقيت إخوة أو أولاد عم'),
    h('p', { class: 'muted' }, 'عرفتهم من الأسماء. شيل العلامة عن أي اثنين ليسوا أقارب، أو أضف قرابة ناقصة.'), P.pairs.length > 8 && h('input', { type: 'search', placeholder: 'ابحث باسم', 'aria-label': 'بحث في الأقارب', oninput: e => fillIn(e.target.value) }), h('div', { class: 'short' }, list),
    h('div', { class: 'fields' }, a, b, button('إضافة قرابة', async () => { const has = new Set(P.list.map(p => p.label)); if (!has.has(a.value) || !has.has(b.value) || a.value === b.value) return toast('اختر اسمين من القائمة', true); await keep(z => { z.links.push([a.value, b.value]); }); }, 'btn ghost')), h('datalist', { id: names }, P.list.map(p => h('option', { value: p.label }))));
}
const shutTool = () => toast(HINT, true);
function drawTab() {
  const d = drawOf(), list = pool(), n = list.length, map = byKey.get(comp.name), out = [stageBar()];
  // A viewing account sees the outcome and the tools that change it, closed. How the draw is made (its conditions, its settings, who counts as family, earlier draws) is neither shown to it nor sent to it.
  if (me.staff || me.view) return [...out, !n ? noPool() : !d ? h('section', { class: 'card empty' }, h('p', {}, 'القرعة ما انعملت بعد، ويعملها admin.')) : h('section', { class: 'card result' }, h('div', { class: 'row between' }, h('h2', {}, 'القرعة'), h('span', { class: 'tag' + (d.approved ? ' ok' : '') }, d.approved ? 'معتمدة' : 'غير معتمدة')),
    me.view && h('div', { class: 'row' }, !d.approved && button('اعتماد القرعة', shutTool, 'btn gold'), comp.kind === 'hadad' && stage === 'main' && button('نقل طير لمجموعة ثانية', shutTool, 'btn gold'), button('تعديل القرعة يدويًا', shutTool, 'btn ghost')),
    h('div', { class: 'groups' }, d.groups.map((g, i) => h('article', {}, h('h3', {}, d.groups.length > 1 ? `${d.label} ${i + 1}` : nice(comp), g.some(k => toCut(map.get(k))) && h('span', { class: 'names-cut' }, cutIcon(14), ' ', g.filter(k => toCut(map.get(k))).length), h('span', {}, g.length)), h('ol', {}, g.map((k, n) => { const r = map.get(k); return h('li', { 'data-n': numberOf(d.seats, i + 1, n) }, r ? [h('span', {}, r.n, fee(r), toCut(r) && h('span', { class: 'sure no' }, cutIcon(13), 'قرض الطير')), h('bdi', {}, comp.kind === 'saluki' ? r.b : r.r || chips(r)[0] || '')] : h('em', {}, 'لم يعد مسجلًا')); }))))))];
  if (!n) return [...out, noPool(), backup()];
  const cfg = setting(), groups = Math.min(n, cfg.groups || d?.groups.length || usual(n)), auto = usual(n), sizes = groupSizes(n, cfg.groups ? groups : auto), label = cfg.label ?? d?.label ?? 'المجموعة', fees = list.filter(r => r.fee).length, spread = cfg.spread !== false;
  const locked = d?.approved;
  const go = async () => {
    if (!locked && d?.run && !await ask({ title: 'إعادة القرعة', body: 'القرعة المنشورة تنحفظ في سجل القرعات وتقدر ترجعها، وتحل محلها قرعة جديدة على هذا الجهاز.', yes: 'إعادة القرعة' })) return;
    if (locked && !await ask({ title: 'هذه القرعة معتمدة', body: [`لو عملت قرعة جديدة، ترتيب ${nice(comp)} يتغير وأي كشوف مطبوعة من القرعة القديمة ما عادت صحيحة.`, 'القرعة القديمة تنحفظ في سجل القرعات وتقدر ترجعها.'], yes: 'اعمل قرعة جديدة', danger: true, check: 'فاهم، وأبغى أستبدل القرعة المعتمدة' })) return;
    await new Promise(ok => setTimeout(ok, 30));
    // هدد التحدي keeps the dates agreed with some participants, and at least 10 birds between two birds of one participant.
    const pins = d?.pins, result = runDraw(list, { sizes, people: crowdOf(), feesLast: feesLast(), spread, ...(comp.kind === 'hadad' && stage === 'main' ? { apart: 11 } : {}), pins: new Map(Object.entries(pins || {}).filter(([, [g]]) => g <= sizes.length).map(([k, [g, n]]) => [k, [g - 1, n ? n - 1 : null]])) });
    save(s => { if (d) { archive(s, d); shift(s, 'إعادة القرعة'); } s.draws[slot()] = { groups: result.map(g => g.map(r => r.k)), label, at: new Date().toISOString(), ...(pins ? { pins } : {}) }; });
    if (ui.only) delete ui.only[slot()];
    ui.fix = null; ui.fresh = true; render(); navigator.storage?.persist?.().catch(() => {});
  };
  // Changes by hand: the draw as it was goes to the log first, and a changed draw needs approval again.
  const rewrite = fn => save(s => { const x = structuredClone(drawOf()); fn(x); delete x.official; delete x.run; x.approved = false; x.edited = new Date().toISOString(); s.draws[slot()] = x; });
  const startFix = async () => {
    if (locked && !await ask({ title: 'هذه القرعة معتمدة', body: ['أي تبديل يغير الترتيب، والكشوف المطبوعة منها ما عادت صحيحة.', 'القرعة الحالية تنحفظ في سجل القرعات وتقدر ترجعها.'], yes: 'تعديل القرعة', danger: true, check: 'فاهم، وأبغى أعدل القرعة المعتمدة' })) return;
    save(s => archive(s, d)); ui.fix = slot(); ui.held = null; ui.seek = ''; render(); view.querySelector('.result').scrollIntoView({ block: 'start' });
  };
  const tapBird = k => {
    if (!ui.held || ui.held === k) { ui.held = ui.held === k ? null : k; return paintFix(); }
    const a = ui.held, y = scrollY; ui.held = null;
    const was = [a, k].map(z => placeIn(drawOf().groups, z));
    rewrite(x => { x.groups = x.groups.map(g => g.map(z => z === a ? k : z === k ? a : z)); }); save(s => { shift(s, 'تبديل', a, was[0], was[1]); shift(s, 'تبديل', k, was[1], was[0]); });
    render(); scrollTo(0, y); toast(`تبدل ${map.get(a)?.n} مع ${map.get(k)?.n}`);
  };
  const paintFix = () => {
    const q = fold(ui.seek || ''), say = view.querySelector('.fixbar b'); if (!say) return;
    say.textContent = ui.held ? `اضغط الطير اللي يتبدل مع ${map.get(ui.held)?.n}` : 'اضغط الطير اللي تبي تنقله';
    for (const g of view.querySelectorAll('.result article')) { let any = false; for (const b of g.querySelectorAll('.bird')) { const r = map.get(b.dataset.k), hit = !q || fold(`${r?.n} ${r?.o} ${r?.r} ${r?.c} ${r?.no}`).includes(q) || b.dataset.k === ui.held; b.closest('li').hidden = !hit; any ||= hit; b.setAttribute('aria-pressed', String(b.dataset.k === ui.held)); } g.hidden = !any; }
  };
  const late = d && drift(), catchUp = async () => {
    if (!await ask({ title: 'تحديث القرعة بدون إعادتها', body: [late.added.length ? `ينضاف ${birdsText(late.added.length)} في مجموعات مناسبة حسب الشروط، وباقي الترتيب ما يتغير.` : '', late.gone.length ? `ينشال من القرعة ${birdsText(late.gone.length)} ما عاد في القائمة.` : ''].filter(Boolean), yes: 'تحديث القرعة', ...(locked ? { danger: true, check: 'فاهم إن هذه القرعة معتمدة' } : {}) })) return;
    save(s => archive(s, d)); const gone = new Set(late.gone);
    rewrite(x => { const rows = x.groups.map(g => known(comp, g.filter(k => !gone.has(k)))); const old = x.groups, seats = x.seats; x.groups = insert(rows, late.added, crowdOf(), { feesLast: feesLast() }).map(g => g.map(z => z.k));
      // A group with numbers of its own keeps them, and a late bird goes to its end.
      for (const g of Object.keys(seats || {})) { const i = g - 1, was = new Set(old[i]), left = old[i].filter(k => !gone.has(k)); seats[g] = old[i].flatMap((k, j) => gone.has(k) ? [] : [numberOf(seats, g, j)]); x.groups[i] = [...left, ...x.groups[i].filter(k => !was.has(k))]; }
    });
    save(s => { for (const r of late.added) shift(s, 'إضافة', r.k, null, placeIn(s.draws[slot()].groups, r.k)); });
    render(); toast('تحدثت القرعة');
  };
  const G = sizes.length;
  out.push(step(1, 'المشاركون', !!d, h('p', {}, fees ? `${birdsText(n)}: ${n - fees} معتمد و${fees} رسوم` : birdsText(n)),
    comp.rows.some(r => r.fee) && stage === 'main' && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: cfg.fees !== false, onchange: e => setSetting('fees', e.target.checked) }), 'إدخال طيور الرسوم في القرعة'), comp.kind !== 'saluki' && familyList()));
  out.push(step(2, 'القرعة', !!d,
    h('ul', { class: 'rules' }, [G > 1 ? `${groupsText(G)}: ${sizesText(sizes)}` : 'قائمة واحدة لكل المسابقة',
      spread && (G > 1 ? 'الإخوة وأولاد العم في مجموعات مختلفة، وطيور المشارك موزعة على المجموعات' : 'مسافة 5 طيور أو أكثر بين طيور نفس المشارك، وتزيد لمن طيوره أقل'),
      feesLast() && fees > 0 && 'طيور الرسوم في آخر المجموعات'].filter(Boolean).map(x => h('li', {}, x))),
    h('div', { class: 'row' }, button(d ? 'إعادة القرعة' : 'ابدأ القرعة', go, d ? 'btn ghost' : 'btn big')),
    h('details', {}, h('summary', {}, 'تغيير الإعدادات'), h('div', { class: 'fields' },
      h('label', {}, 'عدد المجموعات', h('input', { type: 'number', min: 1, max: n, value: G, inputMode: 'numeric', onchange: e => { const v = Math.max(1, Math.min(n, Math.round(+e.target.value) || auto)); setSetting('groups', v === auto ? undefined : v); } }), h('small', {}, `المعتاد ${auto}`)),
      h('label', {}, 'التسمية', h('select', { onchange: e => setSetting('label', e.target.value) }, ['المجموعة', 'الشوط'].map(x => h('option', { selected: x === label }, x))))),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: spread, onchange: e => setSetting('spread', e.target.checked) }), 'تطبيق شروط الأقارب والمسافات'),
      comp.kind === 'dawo' && stage === 'main' && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: direct(), onchange: e => setSetting('direct', e.target.checked, comp.name) }), 'نهائي مباشر بدون تصفيات'))));
  if (d) {
    const fresh = ui.fresh, fixing = ui.fix === slot(); ui.fresh = false;
    out.push(driftNote(), late.added.length || late.gone.length ? h('div', { class: 'row' }, button('تحديث القرعة بدون إعادتها', catchUp)) : null, editNote(), step(3, 'المراجعة والاعتماد', locked, h('span', { class: 'tag' + (locked ? ' ok' : '') }, d.official && locked ? `القرعة الرسمية ${dateText(new Date(+new Date(d.at) + 3 * 36e5).toISOString().slice(0, 10))}` : locked ? 'معتمدة' : d.edited ? 'معدلة يدويًا، غير معتمدة' : d.run ? `نفذت ${dateText(new Date(+new Date(d.at) + 3 * 36e5).toISOString().slice(0, 10))}` : 'غير معتمدة'), !d.official && verdict(d),
      h('div', { class: 'row' }, !locked && button('اعتماد القرعة', async () => { if (await ask({ title: 'اعتماد القرعة', body: 'بعد الاعتماد تنقفل القرعة، ولا تتغير إلا بتأكيد منك.', yes: 'اعتماد' })) { save(s => { s.draws[slot()] = { ...structuredClone(drawOf()), approved: true }; }); ui.fix = null; render(); toast('اعتمدت القرعة'); } }, 'btn gold'), button('طباعة الكشوف', () => { tabName = 'sheets'; render(); scrollTo(0, 0); }, locked ? 'btn' : 'btn ghost'))),
      h('section', { class: 'card result' }, h('div', { class: 'row between' }, h('h2', {}, 'نتيجة القرعة'), !fixing && h('div', { class: 'row' }, moved(movements()).some(x => x.slot === slot()) && button('كشف التحركات', () => visit('shifts'), 'btn ghost'), comp.kind === 'hadad' && stage === 'main' && button('نقل طير لمجموعة ثانية', () => startMove(), 'btn gold'), button('تعديل القرعة يدويًا', startFix, 'btn ghost'))),
      fixing && h('div', { class: 'fixbar' }, h('b', {}), h('div', { class: 'row' }, h('input', { type: 'search', placeholder: 'ابحث بالاسم أو الشريحة أو الحجل', 'aria-label': 'بحث في القرعة', value: ui.seek || '', oninput: e => { ui.seek = e.target.value; paintFix(); } }), button('انتهيت', () => { ui.fix = null; ui.held = null; render(); }))),
      h('div', { class: 'groups' + (fresh ? ' fresh' : '') }, d.groups.map((g, i) => h('article', { style: `--i:${Math.min(i, 24)}` }, h('h3', {}, d.groups.length > 1 ? `${d.label} ${i + 1}` : nice(comp), h('span', {}, g.length)), h('ol', {}, g.map((k, n) => { const r = map.get(k), bird = fixing && r; return h('li', { 'data-n': numberOf(d.seats, i + 1, n) }, r ? [bird ? h('button', { type: 'button', class: 'bird', 'data-k': k, onclick: () => tapBird(k) }, 'تبديل') : '', h('span', {}, r.n, fee(r)), h('bdi', {}, comp.kind === 'saluki' ? r.b : r.r || chips(r)[0] || '')] : h('em', {}, 'لم يعد مسجلًا')); })))))));
  }
  out.push(oldDraws());
  if (ui.fix === slot()) queueMicrotask(paintFix);
  return out;
}
const archive = (s, d) => { s.archive.unshift({ ...d, slot: slot(), closed: new Date().toISOString() }); s.archive.length = Math.min(s.archive.length, 60); };
function oldDraws() {
  const old = saved.archive.map((a, i) => [a, i]).filter(([a]) => a.slot === slot());
  return old.length ? h('details', { class: 'card' }, h('summary', {}, `سجل القرعات السابقة (${old.length})`), h('ul', { class: 'log' }, old.map(([a, i]) => h('li', {}, h('span', {}, `${when(a.at)}، ${groupsText(a.groups.length)}${a.approved ? '، معتمدة' : ''}`), button('رجوع لها', async () => {
    if (!await ask({ title: 'الرجوع لقرعة سابقة', body: 'القرعة الحالية تنحفظ في السجل، وتحل هذه محلها.', yes: 'رجوع', danger: true })) return;
    const now = drawOf(); save(s => { const [back] = s.archive.splice(i, 1), { slot: _, closed: __, ...d } = back; if (now) archive(s, now); shift(s, 'الرجوع لقرعة سابقة'); s.draws[slot()] = { ...d, ...(DATA.draws[slot()] ? { passed: DATA.draws[slot()].at } : {}) }; }); render();
  }, 'btn ghost small'))))) : null;
}

// ---------- sheets tab
const planOf = (groups, pages) => groups.map((_, i) => pages.filter(p => p.group === i));
function exportsRow(kind, type, groups, o, pages, name, extra) {
  return h('div', { class: 'row exports' }, button('طباعة', () => print(pages, name), 'btn big'), button('PDF', () => pdf(pages, name)), waButton(() => [pages, name]),
    button('إكسل', async () => download(name + '.xlsx', await (await office()).sheetsXlsx(await lib('exceljs.min.js', 'ExcelJS'), kind, type, groups, o, planOf(groups, pages)), XLSX)),
    button('Word', async () => download(name + '.docx', await (await office()).sheetsDocx(await lib('docx.min.js', 'docx'), kind, type, groups, o, planOf(groups, pages)))), extra);
}
function preview(pages) {
  const shown = h('div', { class: 'preview' }), rest = h('button', { type: 'button', class: 'btn ghost wide' });
  const add = n => { const at = shown.children.length; for (const p of pages.slice(at, at + n)) { const x = h('div', { class: 'sheet' }); x.innerHTML = toSvg(p); shown.append(x); } const left = pages.length - shown.children.length; rest.hidden = !left; rest.textContent = `عرض باقي الصفحات (${left})`; };
  rest.onclick = () => add(40); add(phone.matches ? 2 : 6);
  return [h('p', { class: 'muted center' }, 'معاينة ' + plural(pages.length, 'صفحة واحدة', 'صفحتين', 'صفحات', 'صفحة')), shown, rest];
}
// One date for all the chosen groups.
function whenField(on) {
  const days = [...new Set(on.map(n => dayOf(comp, stage, n)))], periods = [...new Set(on.map(n => periodOf(comp, stage, n)))], day = days.length === 1 ? days[0] : '', all = on.length > 1 ? 'لكل المجموعات المختارة' : '';
  const keep = (d, p) => { save(x => { for (const n of on) moveTo(x, slot(), [n], d ?? dayOf(comp, stage, n), p); }); render(); };
  return [h('label', {}, 'تاريخ المنافسة', h('input', { type: 'date', ...FEST(), value: day, onchange: e => festDay(e.target.value) ? keep(e.target.value) : render() }), h('small', {}, days.length > 1 ? 'للمجموعات المختارة تواريخ مختلفة، وكل كشف عليه تاريخه. اختيار تاريخ هنا يوحدها.' : day ? [dateText(day), all].filter(Boolean).join('، ') : 'ما لها موعد في الجدول. تبقى الخانة فاضية للكتابة باليد.')),
    h('label', {}, 'الفترة', h('select', { onchange: e => keep(null, e.target.value) }, periods.length > 1 && h('option', { selected: true, disabled: true, value: '' }, 'فترات مختلفة'), [['', 'بدون'], ['am', 'الصباحية'], ['pm', 'المسائية']].map(([v, t]) => h('option', { value: v, selected: periods.length === 1 && (periods[0] || '') === v }, t))))];
}
// One envelope for each group, with the day it takes part. A group without a day leaves room to write it.
const paperSet = () => envelopeSet(store(localStorage, PAPER));
const envelopeKind = () => INSIDE[ui.inside] ? ui.inside : 'names', envelopeWord = () => `أظرف ${INSIDE[envelopeKind()].replace(' - ', ' ')}`, envelopeField = () => insideField(envelopeKind(), v => { const y = scrollY; ui.inside = v; render(); scrollTo(0, y); });
const envelopeOf = (c, s, ns, inside = envelopeKind()) => { const d = drawOf(c, s), n = ns[0], day = dayOf(c, s, n), many = ns.length > 1; return { inside, name: stageWord(s) + nice(c), label: many ? d?.label === 'الشوط' ? 'الأشواط' : 'المجموعات' : d?.label || 'المجموعة', n: d?.groups.length > 1 ? ns.join('، ') : 0, day: day ? dateText(day) : '.......... / .......... / 2027', period: day ? PERIOD[periodOf(c, s, n)] : '' }; };
// The groups that share one envelope, as [competition, stage, groups]: in الطلع the chosen groups of the same day and time go together, and elsewhere each group has its own.
const envelopeSets = list => { const out = new Map(); for (const [c, s, n] of list) { const id = c.kind === 'tala' ? [c.name, s, dayOf(c, s, n), periodOf(c, s, n)].join('|') : `${c.name}|${s}|#${n}`; if (out.has(id)) out.get(id)[2].push(n); else out.set(id, [c, s, [n]]); } for (const x of out.values()) x[2].sort((a, b) => a - b); return [...out.values()]; };
// Every kind for each group, one after the other, so that the envelopes of a group come out together.
const everyEnvelope = list => envelopePages(envelopeSets(list).flatMap(([c, s, ns]) => Object.keys(INSIDE).map(k => envelopeOf(c, s, ns, k))), paperSet());
function envelopeCard(tag, choose, on) {
  const set = paperSet(), pages = envelopePages(envelopeSets(on.map(n => [comp, stage, n])).map(x => envelopeOf(...x)), set), name = fileName(envelopeWord()), every = () => [everyEnvelope(on.map(n => [comp, stage, n])), fileName('جميع الأظرف')], redo = () => { const y = scrollY; render(); scrollTo(0, y); };
  return [h('section', { class: 'card' }, tag, choose, h('div', { class: 'fields' }, envelopeField(), whenField(on)), envelopeFields(set, x => { store(localStorage, PAPER, JSON.stringify(envelopeSet(JSON.stringify(x)))); redo(); }),
    h('div', { class: 'row exports' }, button('طباعة', () => print(pages, name), 'btn big'), button('PDF', () => pdf(pages, name)), waButton(() => [pages, name])),
    h('div', { class: 'row exports env-all' }, button('طباعة جميع الأظرف', () => print(...every()), 'btn gold big'), button('PDF لجميع الأظرف', () => pdf(...every()), 'btn ghost'), h('small', { class: 'muted' }, `${comp.kind === 'tala' ? 'الأنواع الثلاثة مع بعض للمجموعات المختارة' : 'الأنواع الثلاثة مع بعض لكل مجموعة مختارة'} (${pages.length * Object.keys(INSIDE).length})`)),
    comp.kind === 'tala' && on.length > 1 && h('p', { class: 'note' }, 'المجموعات المختارة من نفس اليوم والفترة تطلع في ظرف واحد مكتوب عليه أرقامها.'),
    h('p', { class: 'muted' }, 'صورة الظرف للمعاينة فقط. الطباعة تطلع الكتابة لوحدها على ظرف الجمعية.')), ...preview(onEnvelope(pages))];
}
function sheetsTab() {
  const d = drawOf(), out = [stageBar()];
  if (!pool().length && !d) return [...out, noPool()];
  if (!d && comp.kind === 'hadad') return [...out, h('section', { class: 'card empty' }, h('p', {}, 'كشوف هدد التحدي تنطبع لكل مجموعة على حدة، فاعمل القرعة أولًا.'), h('div', { class: 'row center' }, button('فتح القرعة', () => { tabName = 'draw'; render(); })))];
  const all = sheetGroups(), groups = chosen(), o = options(), name = fileName(), on = wanted(), types = ui.type === 'both' ? ['names', 'taf'] : ui.type === 'env' ? [] : [ui.type];
  const set = (k, v) => { ui[k] = v; render(); }, show = list => { const y = scrollY; (ui.only ||= {})[slot()] = list.sort((a, b) => a - b); render(); scrollTo(0, y); };
  // With every group chosen, a tap starts a new choice with that group alone; after that each tap adds or removes one.
  const tap = n => show(on.length === all.length ? [n] : on.includes(n) ? on.length > 1 ? on.filter(x => x !== n) : on : [...on, n]);
  const head = h('div', { class: 'row between' }, pick('نوع الكشف', [...SHEETS, ENVELOPES], ui.type, v => set('type', v)), h('span', { class: 'tag' + (d?.approved ? ' ok' : '') }, !d ? 'بترتيب التسجيل، بدون قرعة' : d.approved ? 'من القرعة المعتمدة' : 'من قرعة غير معتمدة'));
  const choose = all.length > 1 && h('fieldset', { class: 'choose' }, h('legend', {}, 'اختر مجموعة أو أكثر'), h('div', { class: 'chips' }, h('button', { type: 'button', 'aria-pressed': String(on.length === all.length), onclick: () => show(on.length === all.length ? [1] : all.map(g => g.n)) }, 'الكل'), all.map(g => h('button', { type: 'button', 'aria-label': `${d.label} ${g.n}`, 'aria-pressed': String(on.length < all.length && on.includes(g.n)), onclick: () => tap(g.n) }, g.n))),
    h('p', { class: 'muted' }, `المختار: ${wantedText() || `كل المجموعات (${all.length})`}`));
  if (ui.type === 'env') return [...out, ...envelopeCard(head, choose, on)];
  const parts = types.map(type => { const groups = chosen(type), pages = sheetPages(comp.kind, type, groups, o); return { type, groups, pages, plan: planOf(groups, pages), name: fileName(SHEET[type]) }; });
  const pages = parts.length < 2 ? parts[0].pages : parts[0].plan.flatMap((p, i) => [...p, ...parts[1].plan[i]]);
  // Excel and Word keep a file for each kind, since their columns differ.
  const each = make => async () => { const files = []; for (const x of parts) files.push(await make(x)); await downloadAll(files); };
  out.push(h('section', { class: 'card' },
    head, choose,
    h('div', { class: 'fields' }, whenField(on),
      ui.type !== 'names' && !isFinal() && ['tala', 'saluki'].includes(comp.kind) && h('label', {}, 'عدد المتأهلين', h('input', { type: 'number', min: 0, max: 8, value: qualify(), inputMode: 'numeric', onchange: e => setSetting('through', Math.max(0, Math.min(8, Math.round(+e.target.value) || 0))) }), h('small', {}, 'صفر يخفي الخانة'))),
    groups.some(g => g.rows.some(r => r.fee)) && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.fees, onchange: e => set('fees', e.target.checked) }), 'كتابة «رسوم» بجانب الأسماء اللي عليها رسوم'),
    h('div', { class: 'row exports' }, button('طباعة', () => print(pages, name), 'btn big'), button('PDF', () => pdf(pages, name)), waButton(() => [pages, name]),
      button('إكسل', each(async x => new File([await (await office()).sheetsXlsx(await lib('exceljs.min.js', 'ExcelJS'), comp.kind, x.type, x.groups, o, x.plan)], fileSafe(x.name) + '.xlsx', { type: XLSX }))),
      button('Word', each(async x => new File([await (await office()).sheetsDocx(await lib('docx.min.js', 'docx'), comp.kind, x.type, x.groups, o, x.plan)], fileSafe(x.name) + '.docx'))),
      ui.type !== 'taf' && button('إكسل للسنسور', async () => download(`${fileName(SHEET.names)} بدون تنسيق.xlsx`, await (await office()).sensorXlsx(await lib('exceljs.min.js', 'ExcelJS'), groups, o), XLSX), 'btn ghost'))), driftNote(), editNote(), ...preview(pages));
  return out;
}

// ---------- results tab
const REPORTS = { main: 'المتأهلون', win: 'الفائزون', groups: 'ملخص المجموعات', full: 'النتائج كاملة' };
const nextStage = () => stagesOf()[stagesOf().indexOf(stage) + 1];
function resultTable(type) {
  const rule = RULES[comp.kind], groups = orderOf(), marks = official(), map = byKey.get(comp.name), place = new Map(), many = groups.length > 1, label = drawOf()?.label || 'المجموعة';
  groups.forEach((g, i) => numbers(comp, g).forEach((n, j) => place.set(g[j], [i + 1, n])));
  const rows = keys => keys.map((k, i) => k && map.get(k) && { ...map.get(k), key: k, at: i }).filter(Boolean), fixed = sureOf(), t = overall(groups.flat(), fixed);
  const num = { head: 'م', w: 6, pad: 2, size: 11, bold: false, get: (r, i) => i + 1 }, name = w => ({ head: 'الاسم', w, size: 12, align: 'r', pad: 5, whole: true, get: shownName });
  const who = comp.kind === 'saluki' ? [name(36), { head: 'اسم السلق', w: 15, size: 12, get: r => r.b }, { head: 'اللون', w: 10, size: 11, get: r => r.l }, { head: 'رقم الشريحة', w: 21, size: 10.5, ltr: true, get: r => r.c }]
    : comp.kind === 'hadad' ? [name(44), { head: 'الشريحة', w: 22, size: 10.5, ltr: true, get: r => chips(r).join('\n') }]
      : [name(38), { head: 'الحجل', w: 24, size: 11.5, ltr: true, get: r => r.r }];
  const time = rule.clock ? [{ head: 'التوقيت', w: 14, size: 12, ltr: true, get: r => marks[r.key]?.t || '' }] : [], turn = { head: 'ترتيب القرعة', headSize: 10, w: 10, size: 12, get: r => place.get(r.key)[1] }, from = { head: 'متأهل من المجموعة', headSize: 10, w: 13, size: 12, get: r => place.get(r.key)[0] };
  const foot = `إجمالي المشاركين: ${t.all}     الحضور: ${t.here}     الغياب: ${t.away}     المستبعد: ${t.out}${t.blank ? `     لم يُسجل: ${t.blank}` : ''}`;
  if (type === 'win') return { title: `الفائزون في مسابقة ${nice(comp)}`, rows: rows(winners(comp.kind, groups, marks).keys), foot: '', cols: [{ head: 'المركز', w: 12, size: 12, get: r => ['الأول', 'الثاني', 'الثالث'][r.at] }, ...who, ...time, turn] };
  if (type === 'main') { const next = nextStage(); return { title: `المتأهلون إلى ${next === 'semi' ? 'تصفيات' : next === 'final' ? 'نهائي' : ''} ${nice(comp)}`, rows: rows(passed(comp, stage).keys), foot, cols: [num, ...who, ...time, ...many ? [from] : [], turn] }; }
  if (type === 'groups') return { title: `ملخص نتائج ${stageWord()}${nice(comp)}`, foot, rows: groups.map((g, i) => ({ i, t: tally(g, fixed), win: g.filter(k => fixed[k]?.s === 'ت') })), cols: [{ head: label, w: 12, size: 12, get: r => r.i + 1 }, ...groups.some((_, i) => dayOf(comp, stage, i + 1)) ? [{ head: 'التاريخ', w: 13, size: 11, get: r => { const d = dayOf(comp, stage, r.i + 1); return d ? short(d) : '--'; } }] : [], ...[['المشاركون', 'all'], ['الحضور', 'here'], ['الغياب', 'away'], ['المستبعد', 'out']].map(([head, k]) => ({ head, w: 11, size: 12, get: r => r.t[k] })), ...comp.kind === 'hadad' ? [{ head: 'المتأهلون', w: 14, size: 12, get: r => r.win.length }] : [{ head: 'النتيجة / اسم المتأهل', w: 44, size: 12, get: r => r.win.map(k => map.get(k)).filter(Boolean).map(shownName).join('\n') || 'لم يتأهل' }]] };
  const say = k => { const m = marks[k] || {}; return m.s === 'غ' ? 'غائب' : m.s === 'م' ? 'مستبعد' : m.s === 'ع' ? m.to ? `يعاد في ${label} ${m.to}` : 'يعاد' : passes.has(k) ? 'متأهل' : m.s || m.t || m.w ? 'حضر' : ''; }, passes = new Set(isFinal() ? [] : passed(comp, stage).keys);
  const sorted = rule.timed ? byTime(groups.flat(), marks) : [], rest = groups.flat().filter(k => !sorted.includes(k));
  return { title: `نتائج ${stageWord()}${nice(comp)}`, rows: rows([...sorted, ...rest]), foot, cols: [...rule.timed ? [num] : [], ...many ? [{ head: label, w: 11, size: 11, get: r => place.get(r.key)[0] }] : [], turn, ...who, ...time, { head: 'الحالة', w: comp.kind === 'hadad' ? 17 : 11, size: 11.5, get: r => say(r.key) }] };
}
const resultGroup = y => { const day = sharedDay(); return { title: y.title, tab: 'النتائج', ...(day ? { badge: { label: dateText(day), n: '' } } : {}), rows: y.rows, foot: y.foot }; };
// الطلع: the approved report of who goes through (tala.js), for one day or for every day so far. Only a group whose every bird has a final result is in it.
const wentReport = () => comp.kind === 'tala' && !isFinal();
function talaDays() {
  const M = sureOf(), map = byKey.get(comp.name), all = orderOf().map((keys, i) => ({ g: i + 1, day: dayOf(comp, stage, i + 1), period: periodOf(comp, stage, i + 1), t: tally(keys, M), wins: keys.filter(k => M[k]?.s === 'ت' && map.get(k)).map(k => ({ name: shownName(map.get(k)), ring: map.get(k).r || '', time: M[k].t || '' })) }));
  const ready = all.filter(x => x.t.all && !x.t.blank), days = [...new Set(ready.map(x => x.day))].sort().reverse(), day = ui.talaDay === 'all' && days.length > 1 ? 'all' : days.includes(ui.talaDay) ? ui.talaDay : days[0];
  return { days, day, on: ready.filter(x => day === 'all' || x.day === day), late: all.filter(x => x.t.blank && x.t.blank < x.t.all && (day === 'all' || x.day === day || !ready.length)).map(x => x.g) };
}
function talaReport() {
  const { on, day } = talaDays(), title = resultTable('main').title, periods = [...new Set(on.map(x => x.period))], when = [day && day !== 'all' ? dateText(day) : '', day !== 'all' && periods.length === 1 && PERIOD[periods[0]]].filter(Boolean).join('، '), badge = day && day !== 'all' ? dateText(day) : 'كل المجموعات';
  const m = { title, badge, when, issued: dateText(today()), groups: on.map(x => ({ g: x.g, all: x.t.all, here: x.t.here, away: x.t.away, out: x.t.out, wins: x.wins })) }, opts = { ...options(), noun: '', cols: [] };
  return { rows: on, pages: on.length ? talaPages(m) : [], groups: on.length ? talaTables(m) : [], opts, name: `${title} ${YEAR}${day && day !== 'all' ? ` ${dateText(day)}` : ''}` };
}
// Clearing one group's results, to enter them again. The last cleared result of each group is kept and can be put back.
// A bird that was sent to run again leaves the other group too, together with the result of that second turn.
function clearedKeys(g, marks) {
  const out = new Set(g.filter(k => marks[k]));
  for (const k of out) { const again = runs(k, marks[k]) && marks[k].to && `${birdOf(k)}@${marks[k].to}`; if (again && marks[again]) out.add(again); }
  return [...out];
}
function swapGroup(n, g, back) {
  save(s => {
    const r = s.results[slot()] ||= { marks: {} }, keys = clearedKeys(g, r.marks), old = { at: new Date().toISOString(), group: g.filter(k => !k.includes('@')), marks: Object.fromEntries(keys.map(k => [k, r.marks[k]])), on: r.on?.[n] };
    for (const k of keys) delete r.marks[k]; for (const z of new Set([n, ...keys.map(k => +k.split('@')[1]).filter(Boolean)])) stamp(r, z);
    if (r.on) delete r.on[n];
    if (back) { Object.assign(r.marks, back.marks); if (back.on) (r.on ||= {})[n] = back.on; }
    r.undo ||= {}; if (keys.length) r.undo[n] = old; else delete r.undo[n];
    r.done = false; r.at = new Date().toISOString();
  });
  render(); view.querySelector('.entry')?.scrollIntoView({ block: 'start' });
}
// The last cleared result of a group, for the birds that are still in it. After a new draw it belongs to other birds, so it is not offered.
function clearedOf(c, s, n, g) {
  const old = saved.results[slot(c, s)]?.undo?.[n], has = new Set(g.map(birdOf)); if (!old || old.group.filter(k => has.has(k)).length * 2 < old.group.length) return null;
  const marks = Object.fromEntries(Object.entries(old.marks).filter(([k]) => has.has(birdOf(k))));
  return Object.keys(marks).length ? { ...old, marks, lost: Object.keys(old.marks).length - Object.keys(marks).length } : null;
}
const CLEAR = 'مسح وإعادة الإدخال', RESTORE = 'ترجيع النتيجة الممسوحة', NOTHING = { redo: 'ما في نتيجة مسجلة عشان تنمسح', restore: 'ما في نتيجة ممسوحة عشان ترجع. الزر يشتغل بعد ما تمسح نتيجة.' };
// Both buttons stay in sight on the entry page as well: they ask which group, open it and carry on there.
function fixButtons(list) {
  const start = (x, kind) => { openGroup({ c: x.c, s: x.s, ns: [x.n] }); view.querySelector(`.entry .${kind}`).click(); };
  const one = (text, kind, title, some, line) => button(text, () => {
    if (!some.length) return toast(NOTHING[kind], true);
    if (some.length === 1) return start(some[0], kind);
    const d = h('dialog', { class: 'ask finder' }, h('div', { class: 'row between' }, h('h2', {}, title), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إغلاق')), h('div', { class: 'cards' }, some.map(x => h('button', { type: 'button', class: 'record', onclick: () => { d.close(); start(x, kind); } }, h('b', {}, x.name), h('small', {}, line(x))))));
    d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
  }, `btn ghost ${kind}${some.length ? '' : ' idle'}`);
  const at = x => clearedOf(x.c, x.s, x.n, x.keys);
  return h('div', { class: 'row fix' }, one('مسح نتيجة وإعادة الإدخال', 'redo', 'أي نتيجة تنمسح؟', list.filter(x => stateOf(x).state && !closedAt(x.c, x.s, x.n)), x => `مسجل ${birdsText(x.keys.length - stateOf(x).left)}`), one(RESTORE, 'restore', 'أي نتيجة ترجع؟', list.filter(x => at(x) && !closedAt(x.c, x.s, x.n)), x => `انمسحت ${when(at(x).at)}`));
}
function resultsTab() {
  const rule = RULES[comp.kind], groups = orderOf(), final = isFinal(), d = drawOf(), out = [stageBar()], map = byKey.get(comp.name);
  if (!groups.flat().length) return [...out, noPool()];
  if (comp.kind === 'dawo' && stage === 'main' && !direct()) out[0] ||= null;
  const shut = doneOf(comp, stage), G = groups.length, at = Math.min(ui.group[slot()] ?? 0, G - 1), g = groups[at];
  const put = (k, x) => save(s => { const r = s.results[slot()] ||= { marks: {} }, m = { ...r.marks[k], ...x }; delete m.q; for (const z of Object.keys(m)) if (m[z] === '' || m[z] == null) delete m[z]; if (Object.keys(m).length) r.marks[k] = m; else delete r.marks[k]; r.at = new Date().toISOString(); stamp(r, at + 1); (r.on ||= {})[at + 1] ??= nightDay(); });
  // The committee records a group from the start of its own day, not before (the user's word, 2 January 2027).
  const off1 = waits() && lateFor(comp, stage, at + 1), early = waits() && comp.kind === 'hadad' && (off1 || (dayOf(comp, stage, at + 1) || '') > today()), sealed1 = closedAt(comp, stage, at + 1), opened = !me.staff && !me.view && openOf(comp, stage, at + 1), some1 = waits() && g.some(k => final1(marksOf()[k])), waiting = g.filter(k => marksOf()[k]?.q), back = saved.results[slot()]?.back?.[at + 1];
  const total = h('div', { class: 'tally' }), here = h('div', { class: 'tally small' }), outcome = h('div'), lines = h('ol', { class: 'marks' });
  const counts = t => [['المشاركون', t.all], ['الحضور', t.here], ...rule.timed || final ? [] : [['المتأهلون', t.through]], ...comp.kind === 'hadad' && !final ? [['يعاد', t.again]] : [], ['الغياب', t.away], ['المستبعد', t.out], ...t.wait ? [['بانتظار الاعتماد', t.wait]] : [], ['لم يُسجل', t.blank]].map(([x, n]) => h('div', {}, h('b', {}, n), h('span', {}, x)));
  const word = G > 1 ? `نتيجة ${d?.label || 'المجموعة'} ${at + 1}` : 'النتيجة', undo = clearedOf(comp, stage, at + 1, g);
  const later = () => { const next = nextStage(); return next && (drawOf(comp, next) || Object.keys(marksOf(comp, next)).length) ? `${STAGE[next]} له قرعة أو نتائج مسجلة. راجعه بعد التعديل لأن المتأهلين ممكن يتغيرون.` : ''; };
  // It stays in sight above the list, also while the group is still empty.
  const redo = button(`مسح ${word} وإعادة الإدخال`, async () => {
    if (!g.some(k => marksOf()[k])) return toast(NOTHING.redo, true); if (sealed1 || waits() && (g.some(k => marksOf()[k] && !marksOf()[k].q))) return toast(SETTLED, true);
    const M = marksOf(), keys = clearedKeys(g, M), away = keys.filter(k => !g.includes(k)).length;
    if (await ask({ title: `إعادة إدخال ${word}`, body: [`ينمسح تسجيل ${birdsText(keys.length - away)}${G > 1 ? '، وباقي المجموعات ما تتغير' : ''}. تقدر ترجعه بعدها بزر «${RESTORE}».`, away && `تنمسح معها نتيجة ${birdsText(away)} أعاد في مجموعة ثانية.`, shut && 'النتيجة معتمدة، وبتنفتح للتعديل وتحتاج اعتماد من جديد.', later()].filter(Boolean), yes: CLEAR, danger: true })) { swapGroup(at + 1, g); toast(`انمسحت ${word}، سجلها من جديد`); }
  }, 'btn ghost redo');
  const putBack = button(RESTORE, async () => {
    if (!undo) return toast(saved.results[slot()]?.undo?.[at + 1] ? 'طيور المجموعة تغيرت بعد المسح، فالنتيجة القديمة ما تنطبق عليها.' : NOTHING.restore, true);
    const over = clearedKeys(g, marksOf()).length, body = [over && 'النتيجة القديمة ترجع وتحل محل المسجل الحين، وتقدر تبدل بينهم مرة ثانية.', undo.lost && `ما ترجع نتيجة ${birdsText(undo.lost)} لأن مكانهم تغير بعد المسح.`, shut && 'النتيجة معتمدة، وبتنفتح للتعديل وتحتاج اعتماد من جديد.'].filter(Boolean);
    if (!body.length || await ask({ title: RESTORE, body, yes: 'ترجيع' })) { swapGroup(at + 1, g, undo); toast(`رجعت ${word}`); }
  }, `btn ghost restore${undo ? '' : ' idle'}`);
  // A closed result is opened by admin alone, and for admin alone.
  const unlock = async () => { if (!await ask({ title: 'فتح النتيجة المعتمدة', body: [`تنفتح ${word} لك وحدك للتعديل، وتبقى مقفولة عند باقي الحسابات.`, 'بعد التعديل اضغط «اعتماد النتيجة» لتنقفل من جديد.', later()].filter(Boolean), yes: 'فتح' })) return; save(s => { const R = s.results[slot()]; if (G < 2) R.done = false; stamp(R, at + 1, true); R.at = new Date().toISOString(); }); tellOpened(label1({ c: comp, s: stage, n: at + 1 })); render(); };
  const relock = async () => {
    const M = marksOf(), base = g.filter(k => !k.includes('@')), n = base.filter(k => !M[k]).length; if (G > 1 && n) return toast(`باقي ${birdsText(n)} بدون تسجيل`, true);
    if (G < 2 && n && !await ask({ title: 'اعتماد النتيجة', body: `باقي ${birdsText(n)} بدون تسجيل. تعتمد النتيجة بدونهم؟`, yes: 'اعتماد' })) return;
    save(s => { const R = s.results[slot()]; for (const k of base) if (R.marks[k]?.q) { R.marks[k] = { ...R.marks[k] }; delete R.marks[k].q; } if (R.back) { R.back = { ...R.back }; delete R.back[at + 1]; } if (G < 2) R.done = true; stamp(R, at + 1, false); R.at = new Date().toISOString(); }); render(); toast('اعتمدت النتيجة وانقفلت');
  };
  // Every group at a glance: finished, started or still empty.
  const day = dayOf(comp, stage, at + 1), mates = day ? onDay(day) : [], strip = h('div', { class: 'strip', role: 'group', 'aria-label': 'مجموعات هذا اليوم' }), here1 = x => x.c === comp && x.s === stage && x.n === at + 1;
  const paintStrip = () => { if (mates.length < 2) return; strip.replaceChildren(...mates.map(x => { const { left, state } = stateOf(x); return h('button', { type: 'button', class: state, 'aria-current': String(here1(x)), 'aria-label': `${x.name}، ${left ? `باقي ${left}` : 'انتهت'}`, onclick: () => { openGroup({ c: x.c, s: x.s, ns: [x.n] }); } }, x.name); })); requestAnimationFrame(() => { const on = strip.querySelector('[aria-current=true]'); if (on) strip.scrollLeft += on.getBoundingClientRect().right - strip.getBoundingClientRect().right + 8; }); };
  // Leaves the birds that match the draw number, name, ring or last digits of the chip.
  const only = h('input', { type: 'checkbox', onchange: () => sift() }), seek = h('input', { type: 'search', inputMode: 'search', placeholder: 'رقم أو اسم أو شريحة', 'aria-label': 'بحث في المجموعة', oninput: () => sift() }), none1 = h('p', { class: 'muted center', hidden: true }, 'ما في طير بهذا البحث');
  const sift = () => {
    const q = fold(seek.value.trim()), M = marksOf(); let n = 0;
    [...lines.children].forEach((li, i) => { const r = map.get(g[i]), m = M[g[i]], hit = (!q || (/^\d{1,2}$/.test(q) ? String(nums[i]).split(' ')[0] === q : [r.n, r.r, r.b, ...chips(r)].some(x => fold(x || '').includes(q)))) && (!only.checked || !(m?.s || m?.t || m?.w)); li.hidden = !hit; n += hit; });
    none1.hidden = n > 0;
  };
  const map1 = h('div', { class: 'gmap', role: 'group', 'aria-label': 'حالة المجموعات' }), follow = h('span', { hidden: true }), done1 = h('small');
  const paintMap = () => {
    paintStrip(); const from = mates.findIndex(here1), near = [...mates.slice(from + 1), ...mates.slice(0, Math.max(from, 0))].find(x => stateOf(x).left), done = !tally(g, marksOf()).blank;
    if (done && near) { follow.hidden = false; follow.replaceChildren(button(`التالي: ${near.name}`, () => openGroup({ c: near.c, s: near.s, ns: [near.n] }), 'btn gold')); } else if (G < 2) follow.hidden = true;
    if (G < 2) return; const M = marksOf(), left = groups.map(x => tally(x, M).blank), state = left.map((n, i) => !n ? 'full' : n < groups[i].length ? 'some' : ''), next = [...left.keys()].map(i => (at + 1 + i) % G).find(i => left[i]);
    done1.textContent = `اكتمل ${left.filter(n => !n).length} من ${G}`;
    map1.replaceChildren(...left.map((n, i) => h('button', { type: 'button', class: state[i], 'aria-current': String(i === at), 'aria-label': `${label} ${i + 1}، ${!n ? 'انتهت' : `باقي ${n}`}`, onclick: () => move(i) }, i + 1)));
    if (done && near) return;
    follow.hidden = !!left[at] || next == null; follow.replaceChildren(follow.hidden ? '' : button(`التالي: ${label} ${next + 1}`, () => move(next)));
  };
  const asText = () => {
    const M = official(), whole = G < 2 || rule.timed || final, keys = whole ? final ? winners(comp.kind, groups, M).keys : passed(comp, stage).keys : g.filter(k => M[k]?.s === 'ت'), t = whole ? overall(groups.flat(), sureOf()) : tally(g, sureOf()), day = whole ? (new Set(groups.map((_, i) => dayOf(comp, stage, i + 1))).size === 1 ? dayOf(comp, stage, 1) : '') : dayOf(comp, stage, at + 1);
    if (!keys.some(Boolean)) throw new Error(waiting.length ? 'النتيجة بانتظار اعتماد admin' : 'ما تسجل متأهل أو فائز بعد');
    const row = (k, i) => k && map.has(k) ? `${final ? ['الأول', 'الثاني', 'الثالث'][i] + ':' : `${i + 1}.`} ${shownName(map.get(k))}${M[k]?.t ? ` (${M[k].t})` : comp.kind === 'saluki' && map.get(k).b ? ` (${map.get(k).b})` : ''}` : '';
    return [`*${stageWord()}${nice(comp)}${whole ? '' : ` · ${label} ${at + 1}`}*`, dateText(day), '', final ? 'الفائزون:' : keys.length === 1 ? 'المتأهل:' : `المتأهلون (${keys.length}):`, ...keys.map(row), '', `الحضور ${t.here} · الغياب ${t.away}${t.out ? ` · المستبعد ${t.out}` : ''}`, `مهرجان ${YEAR}`].filter((x, i, a) => x || a[i - 1]).join('\n');
  };
  const paint = () => {
    paintMap();
    const marks = marksOf(), all = groups.flat().filter(k => map.has(k));
    total.replaceChildren(...counts((t => ({ ...t, wait: t.blank - overall(all, marks).blank, blank: overall(all, marks).blank }))(overall(all, sureOf())))); here.replaceChildren(...G > 1 ? counts(tally(g, marks)) : []);
    const w = final ? winners(comp.kind, groups, official()) : passed(comp, stage), names = w.keys.map((k, i) => k && map.has(k) && h('li', { value: i + 1 }, h('span', {}, map.get(k).n), h('bdi', {}, marks[k]?.t || (comp.kind === 'saluki' ? map.get(k).b : map.get(k).r || chips(map.get(k)).join(' / '))))).filter(Boolean);
    outcome.replaceChildren(h('h3', {}, final ? 'الفائزون' : `المتأهلون إلى ${STAGE[nextStage()]}${names.length ? ` (${names.length})` : ''}`), names.length ? h('ol', { class: 'top3' }, names) : h('p', { class: 'muted' }, 'ما تسجل أحد بعد'), w.tie ? h('p', { class: 'note bad' }, final ? 'فيه تعادل في التوقيت بين أصحاب المراكز، راجع اللجنة.' : 'فيه تعادل على آخر مركز متأهل، دخلوا كلهم في القائمة. راجع اللجنة.') : '');
  };
  // The three places are given by hand where the clock does not decide.
  // Said to who recorded it. Only an account whose results are final at once, and that may print, can send the card.
  const joy = (k, w) => { const r = map.get(k); if (!r || asBefore()) return; const x = { title: w ? ['', 'المركز الأول', 'المركز الثاني', 'المركز الثالث'][w] : 'متأهل', name: shownName(r), where: `${stageWord()}${nice(comp)}${G > 1 ? ` · ${label} ${at + 1}` : ''}`, ring: comp.kind === 'hadad' ? '' : comp.kind === 'saluki' ? r.b : r.r, day: day ? dateText(day) : '' };
    cheer({ ...x, note: waits() ? 'بانتظار اعتماد الإدارة' : '', share: !waits() && may('print') && (() => shareCard(x)) }); };
  const row = (k, i) => {
    const r = map.get(k), li = h('li', { 'data-k': k }), draw = () => {
      const m = marksOf()[k] || {}, now = m.s || (m.t || m.w ? 'ح' : ''), fixed = (shut || sealed1) && !(r.again && !shut && !final1(marksOf()[k])) || early || waits() && !!now && !m.q, old = !r.again && tradedWith(k);
      const tap = (v, t) => h('button', { type: 'button', 'data-s': v, 'aria-pressed': String(now === v), disabled: fixed, onclick: () => {
        const on = now !== v; if (on && v === 'ت' && rule.each) { const has = g.filter(x => x !== k && marksOf()[x]?.s === 'ت'), max = passCount(); if (max === 1 && has.length) { for (const x of has) put(x, { s: 'ح' }); put(k, { s: v }); lines.replaceChildren(...g.map(row)); paint(); joy(k); return; } if (max > 1 && has.length >= max) return toast(`عدد المتأهلين في المجموعة ${max}، شيل واحد أولًا`, true); }
        put(k, { s: on ? v : '', to: '', at: '', ...(on && (v === 'غ' || v === 'م') ? { w: '' } : {}) }); draw(); paint(); if (on && v === 'ت') joy(k); } }, t);
      const input = rule.clock && h('input', { type: 'text', inputMode: 'decimal', dir: 'ltr', value: m.t || '', disabled: fixed || now === 'غ', placeholder: rule.clock === 's' ? '19.525' : '00:34:10', 'aria-label': `توقيت ${r.n}`, enterKeyHint: 'next',
        onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); const f = [...lines.querySelectorAll('input:not(:disabled)')]; (f[f.indexOf(e.target) + 1] || e.target).focus(); if (document.activeElement === e.target) e.target.blur(); } }, onfocus: e => e.target.select(),
        onchange: e => { const t = readTime(e.target.value, rule.clock); e.target.classList.toggle('wrong', t === null); if (t === null) return toast(rule.clock === 's' ? 'اكتب التوقيت مثل 19.525' : 'اكتب التوقيت مثل 00:34:10', true); put(k, { t }); e.target.value = t; const b = li.querySelector('[data-s="ح"]'), x = marksOf()[k] || {}; if (!x.s) b.setAttribute('aria-pressed', String(!!t)); paint(); } });
      const place = final && !rule.timed && h('select', { 'aria-label': `مركز ${r.n}`, disabled: fixed || now === 'غ' || now === 'م', onchange: e => { const w = +e.target.value; if (w) for (const x of g) if (x !== k && marksOf()[x]?.w === w) put(x, { w: '' }); put(k, { w: w || '' }); lines.replaceChildren(...g.map(row)); paint(); if (w) joy(k, w); } }, [['', 'المركز'], [1, 'الأول'], [2, 'الثاني'], [3, 'الثالث']].map(([v, t]) => h('option', { value: v, selected: (m.w || '') === v }, t)));
      // The group a bird runs again in. It takes its own number there, after the bird that has that number.
      const again = now === 'ع' && h('label', { class: 'again' }, 'يعاد في', h('select', { 'aria-label': `مجموعة إعادة ${r.n}`, disabled: fixed, onchange: e => { put(k, { to: +e.target.value || '', at: e.target.value ? new Date().toISOString() : '' }); draw(); paint(); if (e.target.value) toast(`انضاف إلى ${label} ${e.target.value} بترتيب ${r.turn || nums[i]} مكرر`); } },
        h('option', { value: '' }, 'الموعد بعدين، من «الإعادات»'), groups.map((x, j) => j + 1).filter(n => n === m.to || n !== at + 1 && !groups[n - 1].includes(`${birdOf(k)}@${n}`)).map(n => h('option', { value: n, selected: n === m.to }, `${label} ${n}${dayOf(comp, stage, n) ? ` (${short(dayOf(comp, stage, n))})` : ''}`))));
      li.replaceChildren(h('i', {}, nums[i]), h('div', { class: 'who' }, h('b', {}, r.n), h('small', {}, r.again ? `إعادة من المجموعة ${r.from} · ` : '', h('bdi', {}, comp.kind === 'saluki' ? r.b : r.r || ''), comp.kind !== 'saluki' && comp.kind !== 'hadad' && r.c ? [r.r ? ' · ' : '', h('bdi', {}, chips(r).length > 1 ? chips(r).join(' / ') : chips(r)[0].slice(-5))] : ''), comp.kind === 'hadad' && h('span', { class: 'chip-line' }, h('bdi', { dir: 'ltr' }, chipText(r)), sureMark(r, comp), !fixed && !r.again && now !== 'ع' && may('swap') && stage === 'main' && d && h('button', { type: 'button', class: 'btn ghost small', 'aria-label': `تبديل شريحة ${r.n}`, onclick: () => chooseBird(k, async z => { const y = scrollY; if (z.chip) { const was = chipText(r); if (!await newChip(k, z.chip)) return; render(); scrollTo(0, y); return toast(`انحفظت الشريحة ${z.chip} بدل ${was}`); } trade(k, z, TRADE); render(); scrollTo(0, y); toast(`دخل الطير ${chipText(map.get(z))} مكان ${chipText(r)}`); }) }, 'تبديل'), !fixed && now !== 'ع' && old && may('swap') && h('button', { type: 'button', class: 'btn ghost small', onclick: () => { const y = scrollY; trade(k, old, UNTRADE); render(); scrollTo(0, y); toast('رجعت الشريحة السابقة'); } }, 'تراجع')), r.swap && h('span', { class: 'swapped' }, r.swap.was ? ['شريحة جديدة بدل ', h('bdi', { dir: 'ltr' }, r.swap.was)] : 'شريحة مضافة', !fixed && mayNew() && h('button', { type: 'button', class: 'btn ghost small', onclick: async () => { const y = scrollY; await oldChip(comp, k); render(); scrollTo(0, y); toast('رجعت الشريحة السابقة'); } }, 'تراجع عن الشريحة')), m.q ? h('span', { class: 'mark-state' }, 'بانتظار اعتماد admin') : waits() && now && h('span', { class: 'mark-state ok' }, 'معتمدة')), h('div', { class: 'set' }, input || '', place || '', h('div', { class: 'state', role: 'group', 'aria-label': `حالة ${r.n}` }, tap('ح', 'حضر'), !final && !rule.timed && tap('ت', 'متأهل'), comp.kind === 'hadad' && !final && G > 1 && tap('ع', 'يعاد'), tap('غ', 'غائب'), tap('م', 'مستبعد')), again || ''));
      li.classList.toggle('repeat', !!r.again);
    };
    draw(); return li;
  };
  const nums = numbers(comp, g), label = d?.label || 'المجموعة';
  lines.append(...g.map(row)); paint();
  const move = n => { ui.group[slot()] = n; render(); view.querySelector('.entry')?.scrollIntoView({ block: 'start' }); };
  if (!d) out.push(h('p', { class: 'note' }, 'هذه المرحلة ما لها قرعة بعد، والأسماء بترتيب التسجيل. الأفضل تعمل القرعة قبل النتائج.'));
  else if (!d.approved) out.push(h('p', { class: 'note' }, 'القرعة غير معتمدة. لو عدتها بعد إدخال النتائج، النتائج تبقى مع الطيور لكن المجموعات تتغير.'));
  out.push(h('section', { class: `card entry${sealed1 ? ' is-closed' : ''}` }, day && h('div', { class: 'row between' }, h('b', {}, `مجموعات ${short(day)}`), button('كل اليوم', () => { visit(easy() ? 'home' : 'enter'); ui.enter = day; render(); }, 'btn ghost small')), mates.length > 1 && strip, h('p', { class: 'when' }, dayOf(comp, stage, at + 1) ? groupDate(at + 1) : lateOf(comp, stage, at + 1) ? `تأجلت، كان موعدها ${dayLine(dayBefore(comp, stage, at + 1), periodOf(comp, stage, at + 1))}` : 'بدون موعد في الجدول', ' ', !sealed1 && button('تغيير الموعد', () => reschedule(comp, stage, [at + 1]), 'btn ghost small')), G > 1 && h('div', { class: 'row between pager' }, h('button', { type: 'button', class: 'btn ghost', disabled: !at, onclick: () => move(at - 1) }, 'السابقة'), h('select', { 'aria-label': 'المجموعة', onchange: e => move(+e.target.value) }, groups.map((_, i) => h('option', { value: i, selected: i === at }, `${label} ${i + 1}`))), h('button', { type: 'button', class: 'btn ghost', disabled: at === G - 1, onclick: () => move(at + 1) }, 'التالية')), G > 1 && here,
      sealed1 && h('div', { class: 'closed', role: 'status' }, h('b', {}, CLOSED), h('span', {}, me.staff ? 'المجموعة مقفلة وللعرض فقط. لو فيها خطأ كلم admin.' : 'النتيجة مقفلة عند الكل، وعندك أيضًا.'), !me.staff && button('فتح النتيجة المعتمدة', unlock, 'btn ghost')),
      opened && h('div', { class: 'note wait-bar', role: 'status' }, h('p', {}, 'النتيجة مفتوحة لك وحدك، وباقي الحسابات مقفولة عندهم. بعد التعديل اعتمدها لتنقفل من جديد.'), h('div', { class: 'row' }, button('اعتماد النتيجة', relock, 'btn gold small'))), early && h('p', { class: 'note', role: 'status' }, off1 ? 'هذه المجموعة مؤجلة. التسجيل ينفتح في موعدها الجديد.' : `التسجيل في هذه المجموعة ينفتح يوم ${dateText(dayOf(comp, stage, at + 1))}.`), ...sealed1 && !waiting.length || opened ? [] : waitNote({ c: comp, s: stage, n: at + 1, keys: g }, waiting, back), h('div', { class: 'row fix' }, !some1 && !sealed1 && !early && [redo, putBack], !me.staff && !me.view && !!crew?.boss && !sealed1 && !waiting.length && !back && doneBy(g).length > 0 && button('إرجاع للتصحيح', () => sendBack({ c: comp, s: stage, n: at + 1, keys: g, name: label1({ c: comp, s: stage, n: at + 1 }), open: true }), 'btn ghost'), ...deleteButtons(comp)), undo && !sealed1 && h('p', { class: 'note' }, `انمسحت ${word} ${when(undo.at)}، وتقدر ترجعها.`), g.length > 8 && h('div', { class: 'sift' }, seek, h('label', { class: 'check' }, only, 'الباقي فقط')), lines, none1,
      h('div', { class: 'row' }, !shut && !sealed1 && !early && button('الباقي حضر', () => { for (const k of g) { const m = marksOf()[k] || {}; if (!m.s && !m.t && !m.w) put(k, { s: 'ح' }); } render(); }, 'btn ghost'),
        me.staff || shut || opened || G > 1 ? '' : button('اعتماد النتيجة', async () => { const M = marksOf(), t = tally(groups.flat(), M), lost = groups.flat().filter(k => M[k]?.s === 'ع' && !M[k].to).length; if (lost) return toast(`باقي ${birdsText(lost)} «يعاد» بدون موعد، حددها من صفحة «الإعادات» أولًا`, true); if (await ask({ title: 'اعتماد النتيجة', body: t.blank ? `باقي ${birdsText(t.blank)} بدون تسجيل. تعتمد النتيجة بدونهم؟` : 'تنقفل النتيجة عند الكل، ولا تتغير إلا لو فتحتها أنت بزر «فتح النتيجة المعتمدة».', yes: 'اعتماد' })) { save(s => { const R = s.results[slot()] ||= { marks: {} }; for (const m of Object.values(R.marks)) delete m.q; delete R.back; R.done = true; stamp(R, 1, false); }); render(); toast('اعتمدت النتيجة'); } }, 'btn gold'), follow, button('مشاركة النتيجة نصًا', () => shareText(asText()), 'btn ghost share')),
      G > 1 && h('div', { class: 'row between' }, h('b', {}, `كل مجموعات ${nice(comp)}`), done1), G > 1 && map1,
      rule.timed && !final && h('details', {}, h('summary', {}, 'تغيير الإعدادات'), h('div', { class: 'fields' }, h('label', {}, 'عدد المتأهلين إلى النهائي', h('input', { type: 'number', min: 1, max: 30, value: passCount(), inputMode: 'numeric', onchange: e => setSetting('through', Math.max(1, Math.min(30, Math.round(+e.target.value) || 10))) }), h('small', {}, 'الأسرع توقيتًا'))))), h('section', { class: 'card' }, h('h2', {}, G > 1 ? 'ملخص المسابقة' : 'الملخص'), total, outcome));
  const kinds = final ? ['win', 'full'] : wentReport() ? ['main', 'full'] : G > 1 ? ['main', 'groups', 'full'] : ['main', 'full'], type = kinds.includes(ui.report) ? ui.report : kinds[0], x = resultTable(type), box = h('section', { class: 'card' }, h('h2', {}, 'طباعة النتائج'), pick('نوع التقرير', kinds.map(k => [k, REPORTS[k]]), type, v => { ui.report = v; render(); view.querySelector('.reports').scrollIntoView({ block: 'start' }); }));
  const held1 = Object.values(marksOf()).filter(m => m.q).length; if (held1) box.append(h('p', { class: 'note' }, `${marksText(held1)} بانتظار اعتماد admin، وما تدخل في التقارير قبل الاعتماد.`));
  box.classList.add('reports');
  if (type === 'main' && wentReport()) { const { days, day, late } = talaDays(), again = v => { ui.talaDay = v; render(); view.querySelector('.reports').scrollIntoView({ block: 'start' }); };
    if (days.length > 1) box.append(pick('اليوم', [...days.map(d => [d, d ? dateText(d) : 'بدون موعد']), ['all', 'كل الأيام']], day, again));
    if (late.length) box.append(h('p', { class: 'note' }, `${late.length === 1 ? 'المجموعة' : 'المجموعات'} ${late.join(' و')} نتائجها المعتمدة ناقصة، وما تدخل في التقرير قبل اكتمالها.`)); }
  // The report is worked out when it is opened or printed, so that it always holds the last entries.
  const went = type === 'main' && wentReport(), make = () => { if (went) { const m = talaReport(); return { ...m, plan: planOf(m.groups, sheetPages('tala', 'names', m.groups, m.opts)) }; } const y = resultTable(type), groups = [resultGroup(y)], opts = { ...options(), noun: '', cols: y.cols }; return { groups, opts, pages: sheetPages(comp.kind, 'names', groups, opts), name: `${y.title} ${YEAR}` }; };
  const see = h('div', { class: 'previews' }), act = (t, fn, cls) => button(t, () => { const m = make(); if (!(m.rows || m.groups[0].rows).length) throw new Error('ما في نتائج مسجلة لهذا التقرير بعد'); return fn(m); }, cls);
  box.append(h('div', { class: 'row exports' }, act('طباعة', m => print(m.pages, went ? m.name : undefined), 'btn big'), act('PDF', m => pdf(m.pages, m.name)), act('واتساب', m => whats(m.pages, m.name), 'btn wa'),
    act('إكسل', async m => download(m.name + '.xlsx', await (await office()).sheetsXlsx(await lib('exceljs.min.js', 'ExcelJS'), comp.kind, 'names', m.groups, m.opts, m.plan || planOf(m.groups, m.pages)), XLSX)), act('Word', async m => download(m.name + '.docx', await (await office()).sheetsDocx(await lib('docx.min.js', 'docx'), comp.kind, 'names', m.groups, m.opts, m.plan || planOf(m.groups, m.pages)))),
    act('معاينة', m => { see.replaceChildren(...preview(m.pages)); }, 'btn ghost'), button('كل الفائزين في ملف واحد', () => allWinners(), 'btn ghost'), button('كل الفائزين واتساب', () => allWinners(whats), 'btn wa'), button('التقرير اليومي', openDay, 'btn ghost')), see);
  out.push(box);
  return out;
}
// هدد التحدي: a participant may run any of their own birds that is ready. The two birds trade places in the draw, so none runs twice and the
// total stays; a result already entered stays with the turn: a bird that was absent in its own turn is still free for another one, and the one it replaces takes that past turn. The draw keeps its approval, and the trade goes to the movements.
// A bird whose result admin approved, or whose group is closed, is not traded by anyone else.
const shutBird = (k, c = comp, s = stage) => waits() && final1(marksOf(c, s)[k]) || closedAt(c, s, (drawOf(c, s)?.groups || []).findIndex(g => g.includes(k)) + 1);
function trade(k, other, why) {
  if (!may('swap')) return toast(NOTMINE, true);
  if (shutBird(k) || shutBird(other) || waits() && tookPart(marksOf()[other])) return toast(SETTLED, true);
  const d = drawOf(), was = [k, other].map(z => placeIn(d.groups, z)), swap = z => z === k ? other : z === other ? k : z;
  save(s => {
    s.draws[slot()] = { ...structuredClone(d), groups: d.groups.map(g => g.map(swap)), edited: new Date().toISOString() };
    const M = s.results[slot()]?.marks; if (M?.[k] || M?.[other]) { const [a, b] = [M[k], M[other]]; delete M[k]; delete M[other]; if (a) M[other] = a; if (b) M[k] = b; s.results[slot()].at = new Date().toISOString(); }
    // A cleared result stays with the turn too, so it can still be put back after the trade.
    const swapKey = z => [swap(birdOf(z)), ...z.split('@').slice(1)].join('@');
    for (const u of Object.values(s.results[slot()]?.undo || {})) if (u.group.some(z => z === k || z === other)) { u.group = u.group.map(swap); u.marks = Object.fromEntries(Object.entries(u.marks).map(([z, m]) => [swapKey(z), m])); }
    shift(s, why, other, was[1], was[0]); shift(s, why, k, was[0], was[1]);
  });
}
const TRADE = 'تبديل الشريحة', UNTRADE = 'تراجع عن التبديل', chipText = r => chips(r).join(' / ') || 'بدون شريحة';
const otherBirds = k => { const P = crowdOf(), p = P.of.get(k); return comp.kind === 'hadad' && stage === 'main' && drawOf() ? drawOf().groups.flat().filter(z => z !== k && P.of.get(z) === p && byKey.get(comp.name).has(z)) : []; };
// The bird this one traded places with, while the trade is still the last one of both.
function tradedWith(k) {
  const mine = (saved.shifts || []).filter(x => x.slot === slot() && (x.why === TRADE || x.why === UNTRADE)), last = z => mine.findLast(x => x.k === z), a = last(k), G = drawOf()?.groups;
  if (a?.why !== TRADE) return null;
  const b = mine.find(x => x.at === a.at && x.k !== k && x.from[0] === a.to[0] && x.from[1] === a.to[1]), here = placeIn(G, k); if (!b || last(b.k) !== b) return null;
  const there = placeIn(G, b.k); return here && there && here[0] === a.to[0] && here[1] === a.to[1] && there[0] === a.from[0] && there[1] === a.from[1] && !tookPart(marksOf()[b.k]) ? b.k : null;
}
// A bird with any result but absent has taken part. It is not offered again. Where the participant registered one chip twice, the other entry stays until it has a result too.
const tookPart = m => !!m && m.s !== 'غ';
function chooseBird(k, done) {
  const map = byKey.get(comp.name), r = map.get(k), label = drawOf().label, M = marksOf(), groups = drawOf().groups;
  // All his birds stand in the list, the present one first. One that took part, or has no place in the draw, is there to see and cannot be picked.
  const others = otherBirds(k), over = z => tookPart(M[z]), shut1 = z => shutBird(z), gone = others.filter(over).map(z => chipText(map.get(z))), P = crowdOf(), mine = P.of.get(k), loose = comp.rows.map(x => x.k).filter(z => z !== k && P.of.get(z) === mine && !others.includes(z));
  const list = [k, ...others, ...loose].map((z, i) => { const at = placeIn(groups, z), [g, n] = at || [], day = at && dayOf(comp, stage, g), no = z === k ? 'الطير الحالي' : !at ? 'ما دخل القرعة، راجع admin' : over(z) ? 'شارك، ما ينفع للتبديل' : shut1(z) ? 'مجموعته معتمدة، التبديل من admin فقط' : ''; return { z, i, no, r: map.get(z), rank: z === k ? 0 : no ? 2 : 1, away: z !== k && M[z]?.s === 'غ' && !shut1(z), where: at ? `${label} ${g}، الترتيب ${n}${day ? ` · ${dateText(day).replace(/ \d{4}$/, '')}` : ''}` : '' }; }).sort((a, b) => a.rank - b.rank || a.i - b.i), free = list.filter(x => !x.no).length;
  const cards = h('div', { class: 'cards' }), look = q => { const w = fold(q).trim(), hits = list.filter(x => !w || fold(`${x.r.c} ${x.r.no} ${x.where}`).includes(w));
    cards.replaceChildren(...hits.map(x => h('button', { type: 'button', class: 'record bird-pick', disabled: !!x.no, onclick: () => { d.close(); done(x.z); } }, h('b', {}, h('bdi', { dir: 'ltr' }, chipText(x.r)), ' ', sureMark(x.r, comp)), x.where && h('span', {}, x.where), h('small', {}, [x.no, x.r.b, `طلب ${x.r.no}`, x.away && 'غاب في دوره، ويقدر يشارك'].filter(Boolean).join(' · ')))), hits.length ? '' : fresh1(w) || h('p', { class: 'muted center' }, 'ما في شريحة بهذا الرقم لنفس المشارك')); };
  // A chip that is none of his registered birds: the one he brought today.
  const fresh1 = w => { const v = chipOf1(w); return v && !gone.some(x => x.includes(v)) && v !== chipText(r) ? !mayNew() ? h('p', { class: 'note bad' }, 'الشريحة ', h('bdi', { dir: 'ltr' }, v), ' مش من طيوره المسجلة. الطير غير المسجل يضيفه admin فقط.') : h('div', { class: 'fresh-chip' }, h('p', { class: 'note' }, 'الشريحة ', h('bdi', { dir: 'ltr' }, v), ' مش من طيوره المسجلة. لو هو الطير اللي معاه اليوم، تنحط مكان شريحته هنا في نفس المجموعة والترتيب.'), h('button', { type: 'button', class: 'btn', onclick: () => { d.close(); done({ chip: v }); } }, 'اعتماد هذه الشريحة بدل الحالية')) : ''; };
  const input = h('input', { type: 'search', inputMode: 'numeric', placeholder: 'رقم الشريحة أو آخر أرقامها', 'aria-label': 'بحث في طيور المشارك', oninput: e => look(e.target.value) });
  const d = h('dialog', { class: 'ask finder swap-box' }, h('div', {}, h('h2', {}, r.n), h('p', { class: 'muted' }, free ? `اختار الطير اللي معاه اليوم. المتاح للتبديل: ${free}. الطير اللي تختاره يشارك هنا، والحالي ياخذ مكانه في القرعة.` : 'ما في طير ثاني متاح لهذا المشارك.', mayNew() ? ' لو جاب طير غير مسجل، اكتب رقم شريحته كامل.' : ''), h('div', { class: 'row' }, (mayNew() || list.length > 8) && input, h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إغلاق'))), cards);
  d.addEventListener('close', () => d.remove()); document.body.append(d); look(''); d.showModal(); if (!handheld && input.isConnected) input.focus();
}
// A bird that was never registered is added by admin, or by an account that corrects the data. The committee of a section only trades registered ones.
const mayNew = () => !me.team || may('data');
// The whole number of a chip, as typed or read by the scanner.
const chipOf1 = w => { const v = digits(w).replace(/\s/g, '').toUpperCase(); return /^[\dA-Z]{8,20}$/.test(v) && /\d{6}/.test(v) ? v : ''; };
// A bird that was never registered takes the turn: the same participant, group and number, and another chip. What it stood for is kept beside it. Nothing of anybody else changes, so a chip that stands elsewhere is said before it is kept.
// Where else this chip is registered, in words.
function twinsOf(k, v, c) {
  const P = crowdOf(c), G = drawOf(c, 'main')?.groups;
  return DATA.comps.flatMap(x => x.rows.map(y => [x, y])).filter(([x, y]) => (x !== c || y.k !== k) && chips(y).some(z => z.toUpperCase() === v.toUpperCase())).map(([x, y]) => { const p = x === c && G && placeIn(G, y.k); return `${x === c && P.of.get(y.k) === P.of.get(k) ? 'مسجلة لنفس المشارك' : `مسجلة باسم ${shownName(y)}`} في ${nice(x)}${p ? `، المجموعة ${p[0]} الترتيب ${p[1]}` : ''}.`; });
}
async function newChip(k, v, c = comp) {
  const r = byKey.get(c.name).get(k), G = drawOf(c, 'main')?.groups, now = chipText(r), at = G && placeIn(G, k), say = twinsOf(k, v, c), twins = say, other = chips(r)[0], id = `${c.name}|${k}`, f = !mayNew();
  if (f && !(mayFirst() && canFirst(id, sealed.swaps[id]))) { toast(NOTMINE, true); return false; } if (shutBird(k, c, 'main')) { toast(SETTLED, true); return false; }
  if (!await ask({ title: twins.length ? 'الشريحة مسجلة من قبل' : other ? 'شريحة جديدة' : 'إضافة شريحة', body: [`${shownName(r)}${at ? `، المجموعة ${at[0]} الترتيب ${at[1]}` : ''}.`, other ? `من ${now} إلى ${v}.` : `الشريحة ${v}.`, ...say, !other && !/^\d{15}$/.test(v) && `عدد أرقامها ${v.length}، والمعتاد 15. راجع الرقم.`, other && /^\d+$/.test(other) && other.length !== v.length && `عدد أرقامها ${v.length}، والشريحة الحالية ${other.length}. راجع الرقم.`, waits() && (f ? 'الشريحة تنضاف للطير على طول، وتظهر عند admin للمراجعة.' : 'التبديل يشتغل على طول ويظهر عند admin للمراجعة.')].filter(Boolean), yes: 'اعتماد الشريحة', danger: twins.length > 0 })) return false;
  const old = sealed.swaps[id]; await keepChip(c, k, { ...(f ? { f: 1 } : {}), c: v, was: r.swap ? r.swap.was : r.v[c.cols.indexOf('رقم الشريحة')] || '', ...(twins.length ? { twin: say.join(' ') } : {}), ...(old ? { hist: [...old.hist || [], { c: old.c, at: old.at, by: old.by }] } : {}) }, now, v); return true;
}
const oldChip = (c, k) => { if (shutBird(k, c, 'main')) return toast(SETTLED, true); const z = sealed.swaps[`${c.name}|${k}`]; return keepChip(c, k, { ...z, off: true }, z.c, z.was); };
async function keepChip(c, k, x, from, to) {
  if (!mayNew() && !x.f) return toast(NOTMINE, true); const at = new Date().toISOString(), { q, ...z } = x, p = placeIn(drawOf(c, 'main')?.groups || [], k);
  await saveSealed(s => { s.swaps = { ...s.swaps, [`${c.name}|${k}`]: { ...z, at, by: me.name, ...(waits() && !z.off ? { q: 1 } : {}) } }; });
  if (me.staff) save(s => { (s.acts ||= []).push({ at, by: me.name, slot: c.name, g: p?.[0], k, col: 'شريحة', from, to }); });
}
// ---------- what waits for admin: the results and the birds changed by an account whose work is reviewed
const waitingGroups = () => [...everyGroup()].map(x => ({ ...x, M: marksOf(x.c, x.s), back: saved.results[slot(x.c, x.s)]?.back?.[x.n] })).map(x => ({ ...x, wait: x.keys.filter(k => x.M[k]?.q) })).filter(x => x.wait.length);
const changedBirds = () => {
  const S = saved.shifts || [], out = [];
  S.forEach((x, i) => {
    if (!x.q || x.why !== TRADE || sealed.seen[`${x.slot}|${x.at}`]) return; const y = S.slice(i + 1).find(z => z.slot === x.slot && z.by === x.by && z.why === TRADE && String(z.to) === String(x.from) && Math.abs(new Date(z.at) - new Date(x.at)) < 50); if (!y) return;
    if (S.some(z => z.at > y.at && z.slot === x.slot && z.why === UNTRADE && (z.k === x.k || z.k === y.k))) return;
    const c = DATA.comps.find(z => z.name === x.slot.split('|')[0]), map = c && byKey.get(c.name); if (map?.has(x.k) && map.has(y.k)) out.push({ at: x.at, by: x.by, c, k: x.k, other: y.k, id: `${x.slot}|${x.at}`, r: map.get(x.k), from: chipText(map.get(y.k)), to: chipText(map.get(x.k)), place: x.to, gone: y.to });
  });
  for (const [id, z] of Object.entries(sealed.swaps)) { if (!z.q || z.off) continue; const [name, k] = id.split('|'), c = DATA.comps.find(x => x.name === name), r = c && byKey.get(name).get(k); if (r) out.push({ at: z.at, by: z.by, c, k, r, from: z.was || 'بدون شريحة', to: z.c, place: placeIn(drawOf(c, 'main')?.groups || [], k), fresh: true, first: !!z.f, twin: z.f ? twinsOf(k, z.c, c).join(' ') : z.twin, swap: id }); }
  return out.sort((a, b) => a.at < b.at ? 1 : -1);
};
// A cut that waits for admin (`held`), and one that was taken back after admin had approved it.
const lookNews = () => { const held = new Set(heldNow()), past = x => saved.acts.some(y => y.col === x.col && y.k === x.k && y.to === 'اعتماد' && y.at < x.at && wasSure(y, sealed.seen)); return (saved.acts || []).filter(x => x.col === 'معاينة' && (held.has(x) || x.to !== 'اعتماد' && past(x))).map(x => ({ ...x, held: held.has(x) })).map(x => { const c = DATA.comps.find(z => z.name === x.slot), r = c && byKey.get(c.name).get(x.k); return { ...x, r, id: cutId(x), place: r && placeIn(drawOf(c, 'main')?.groups || [], x.k) }; }).filter(x => x.r && !sealed.seen[x.id]).sort((a, b) => a.at < b.at ? 1 : -1); };
// Approved, it is sent at once, and the open pages of the other accounts show it by themselves.
async function approveCuts(list) { const at = new Date().toISOString(), y = scrollY; await saveSealed(s => { s.seen = { ...s.seen, ...Object.fromEntries(list.map(x => [cutId(x), { at }])) }; }); syncSoon(200); render(); scrollTo(0, y); toast(list.length > 1 ? `انعتمد قرض ${birdsText(list.length)}` : 'انعتمد القرض، والطير مؤكد عند الكل'); }
// What reached the work after admin had approved: nothing of it was applied (sync.js), and admin is told.
const lateNews = () => (saved.acts || []).filter(x => x.col === LATE).map(x => { const c = DATA.comps.find(z => z.name === x.slot.split('|')[0]), r = c && byKey.get(c.name).get(birdOf(x.k)), st = x.slot.split('|')[1] || 'main'; return { ...x, c, r, id: `late|${x.at}|${x.k}`, place: r && placeIn(drawOf(c, st)?.groups || [], birdOf(x.k)) }; }).filter(x => x.r && !sealed.seen[x.id]).sort((a, b) => a.at < b.at ? 1 : -1);
// The groups given to repeats, the newest word on each bird.
const againNews = () => { const seen = new Set(); return [...saved.acts || []].filter(x => x.col === AGAIN).sort((a, b) => a.at < b.at ? 1 : -1).filter(x => !seen.has(x.slot + x.k) && seen.add(x.slot + x.k)).map(x => { const c = DATA.comps.find(z => z.name === x.slot), r = c && byKey.get(c.name).get(birdOf(x.k)), to = c && marksOf(c, 'main')[x.k]?.to; return { ...x, c, r, n: to, id: `again|${x.at}|${x.k}` }; }).filter(x => x.r && x.n && !sealed.seen[x.id]); };
const inGroup = (x, fn) => save(s => { const r = s.results[slot(x.c, x.s)]; if (!r) return; fn(r); stamp(r, x.n, false); r.at = new Date().toISOString(); });
// Only the results that were on the screen are approved: one that changed in the meantime goes on waiting.
function approveGroup(x) {
  inGroup(x, r => { for (const k of x.wait) if (same(r.marks[k], x.M[k])) { r.marks[k] = { ...r.marks[k] }; delete r.marks[k].q; } if (r.back) { r.back = { ...r.back }; delete r.back[x.n]; } }); render(); toast(`اعتمدت نتائج ${x.name}`);
}
// Who recorded the results of these birds: an approved one no longer carries the name, the record of the work does.
const doneBy = keys => keys.map(k => { const m = marksOf()[k]; return final1(m) && [k, (saved.acts || []).findLast(x => x.slot === slot() && x.k === k && x.col === 'نتيجة')?.by]; }).filter(x => x && x[1]);
// `open`: an approved group goes back to who recorded it, and waits for admin again. Only admin has the way to it.
function sendBack(x) {
  const own = x.open ? doneBy(x.keys) : [];
  const why = h('textarea', { rows: 3, required: true, maxLength: 300, 'aria-label': 'المطلوب تصحيحه', placeholder: 'مثال: راجع رقم 7، الحضور مش مطابق للكشف' });
  const d = h('dialog', { class: 'ask' }, h('form', { onsubmit: e => { e.preventDefault(); const t = why.value.trim(); if (!t) return; d.close(); inGroup(x, r => { const at = new Date().toISOString(); for (const [k, by] of own) if (r.marks[k]) r.marks[k] = { ...r.marks[k], q: { by, at } }; r.back = { ...r.back, [x.n]: { why: t, at: new Date().toISOString(), by: me.name } }; }); render(); toast('رجعت للتصحيح'); } }, h('h2', {}, `إرجاع ${x.name}`), h('p', { class: 'muted' }, x.open ? 'النتائج المعتمدة تنفتح عند اللي سجلها وترجع «بانتظار الاعتماد». ما ينحذف شيء، وملاحظتك تظهر له.' : 'النتائج تبقى كما هي وما تنحذف، وملاحظتك تظهر فوق المجموعة عند اللي سجلها.'), why, h('div', { class: 'row end' }, h('button', { type: 'submit', class: 'btn' }, 'إرجاع للتصحيح'), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء'))));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); why.focus();
}
function waitNote(x, wait, back) {
  const g = { ...x, M: marksOf(x.c, x.s), wait, back, name: `${label1(x)}` }, n = wait.length;
  if (me.view || !n && !back && !waits() || doneOf(x.c, x.s)) return []; if (me.staff && !waits()) return n ? [h('p', { class: 'note' }, `${marksText(n)} بانتظار اعتماد admin.`)] : [];
  if (!me.staff) return n ? [h('div', { class: 'note wait-bar' }, h('p', {}, `${marksText(n)} بانتظار اعتمادك.`, back && ` رجعت للتصحيح: ${back.why}`), h('div', { class: 'row' }, button('اعتماد نتائج المجموعة', () => approveGroup(g), 'btn gold small'), !back && button('إرجاع للتصحيح', () => sendBack(g), 'btn ghost small')))] : [];
  return [back ? h('div', { class: 'note bad', role: 'status' }, h('p', {}, `رجعها admin للتصحيح: ${back.why}`), button('صححتها، إرسال للمراجعة', () => { inGroup(g, r => { r.back = { ...r.back }; delete r.back[x.n]; }); render(); toast('وصلت لـ admin للمراجعة'); }, 'btn small')) : h('p', { class: 'note' }, 'اللي تسجله يوصل لـ admin على طول، ويصير رسمي بعد ما يعتمده.')];
}
const label1 = x => `${stageWord(x.s)}${nice(x.c)} المجموعة ${x.n}`;
const marked1 = m => [m.s ? STATUS[m.s] + (m.s === 'ع' ? m.to ? ` في المجموعة ${m.to}` : '، بدون موعد' : '') : 'حضر', m.t, m.w ? `المركز ${['', 'الأول', 'الثاني', 'الثالث'][m.w]}` : ''].filter(Boolean).join('، ');
function approvePage() {
  const all = waitingGroups(), list = all.filter(x => !x.back), sent = all.filter(x => x.back), birds = changedBirds(), looks = lookNews(), cuts = looks.filter(x => x.held), news = looks.filter(x => !x.held), late = lateNews(), turns1 = againNews(), n = list.reduce((a, x) => a + x.wait.length, 0), see = x => openGroup({ c: x.c, s: x.s, ns: [x.n] });
  const card = x => { const map = byKey.get(x.c.name), nums = numbers(x.c, orderOf(x.c, x.s)[x.n - 1]), g = orderOf(x.c, x.s)[x.n - 1], t = tally(x.wait, x.M), left = x.keys.filter(k => !x.M[k]).length, last = x.wait.map(k => x.M[k].q).sort((a, b) => a.at < b.at ? 1 : -1)[0];
    return h('section', { class: 'card approve' }, h('div', { class: 'row between' }, h('h2', {}, x.name), h('small', {}, `${last.by} · ${when(last.at)}`)), x.back && h('p', { class: 'note bad' }, `رجعت للتصحيح: ${x.back.why}`),
      h('p', { class: 'muted' }, [`${marksText(x.wait.length)} للمراجعة`, `حضور ${t.here}`, `غياب ${t.away}`, t.again && `يعاد ${t.again}`, t.out && `مستبعد ${t.out}`, left && `باقي ${left} ما تسجلوا`].filter(Boolean).join(' · ')),
      h('details', { open: list.length + sent.length < 4 }, h('summary', {}, 'النتائج المسجلة'), h('ol', { class: 'look-over' }, x.wait.map(k => { const r = map.get(k), m = x.M[k]; return h('li', { 'data-s': m.s || 'ح' }, h('i', {}, nums[g.indexOf(k)]), h('span', {}, h('b', {}, r.n), h('bdi', { dir: 'ltr' }, x.c.kind === 'hadad' ? chipText(r) : r.r || chipText(r))), h('em', {}, marked1(m))); }))),
      h('div', { class: 'row' }, button('اعتماد', () => approveGroup(x), 'btn gold'), button('تعديل', () => see(x), 'btn ghost'), !x.back && button('إرجاع للتصحيح', () => sendBack(x), 'btn ghost'))); };
  const opens = [...everyGroup()].filter(g => openOf(g.c, g.s, g.n)).map(g => ({ ...g, at: saved.results[slot(g.c, g.s)].gate[g.n].at }));
  const bird = x => h('li', {}, h('div', { class: 'row between' }, h('b', {}, x.r.n), h('small', {}, `${x.by} · ${when(x.at)}`)), h('p', { class: 'chip-move' }, h('bdi', { dir: 'ltr' }, x.from), h('span', {}, 'صار'), h('bdi', { dir: 'ltr' }, x.to)), h('p', { class: 'muted' }, [nice(x.c), x.place && `المجموعة ${x.place[0]} الترتيب ${x.place[1]}`, x.first ? 'أضافتها اللجنة لطير بدون شريحة' : x.fresh ? 'شريحة غير مسجلة من قبل' : x.gone && `الطير السابق أخذ مكانه في المجموعة ${x.gone[0]} الترتيب ${x.gone[1]}`].filter(Boolean).join(' · ')), x.twin && h('p', { class: 'note bad' }, `انتبه: ${x.twin}`),
    h('div', { class: 'row' }, button('موافق', async () => { const at = new Date().toISOString(); await saveSealed(s => { if (x.swap) { const { q, f, ...z } = s.swaps[x.swap]; s.swaps = { ...s.swaps, [x.swap]: { ...z, at, ok: at } }; } else s.seen = { ...s.seen, [x.id]: { at } }; }); render(); toast('تمت المراجعة'); }, 'btn gold small'),
      button(x.first ? 'إلغاء الشريحة' : 'إرجاع الشريحة السابقة', async () => {
        if (!await ask({ title: x.first ? 'إلغاء الشريحة' : 'إرجاع الشريحة السابقة', body: [x.first ? `${x.r.n}: يرجع بدون شريحة، واللجنة تقدر تضيف الصحيحة.` : `${x.r.n}: ترجع ${x.from} بدل ${x.to}.`], yes: x.first ? 'إلغاء الشريحة' : 'إرجاع' })) return;
        if (x.swap) await oldChip(x.c, x.k); else { const ok = during(x.c, 'main', () => { const o = tradedWith(x.k); if (!o) return false; trade(x.k, o, UNTRADE); return true; }); if (!ok) return toast('الطيرين تحركوا أو تسجلت لهم نتيجة بعد التبديل. راجع المجموعة بنفسك.', true); } render(); toast(x.first ? 'انلغت الشريحة' : 'رجعت الشريحة السابقة'); }, 'btn ghost small')));
  return [h('div', { class: 'head' }, h('h1', {}, 'اعتماد النتائج')), !n && !birds.length && !sent.length && !looks.length && !late.length && !turns1.length && !opens.length && h('section', { class: 'card empty' }, h('p', {}, 'ما في شيء بانتظار اعتمادك.')),
    opens.length > 0 && h('section', { class: 'card opened-news' }, h('h2', {}, 'نتائج معتمدة مفتوحة الآن'), h('p', { class: 'muted' }, 'مفتوحة لك وحدك. اعتمدها بعد التعديل لتنقفل من جديد.'), h('ul', { class: 'log' }, opens.map(x => h('li', {}, h('div', { class: 'row between' }, h('b', {}, label1(x)), h('small', {}, when(x.at))), h('div', { class: 'row' }, button('فتح المجموعة', () => see(x), 'btn small')))))),
    late.length > 0 && h('section', { class: 'card late-news' }, h('h2', {}, `وصلت بعد الاعتماد (${late.length})`), h('p', { class: 'muted' }, 'النتيجة المعتمدة ما تغيرت. لو التعديل صحيح، افتح المجموعة وصححها.'), h('ul', { class: 'log' }, late.map(x => h('li', {}, h('div', { class: 'row between' }, h('b', {}, x.r.n), h('small', {}, `${x.by} · ${when(x.at)}`)), h('p', {}, x.from ? `المعتمد: ${x.from}. اللي وصل: ${x.to || 'مسح النتيجة'}.` : x.to), h('p', { class: 'muted' }, h('bdi', { dir: 'ltr' }, chipText(x.r)), x.place && ` · المجموعة ${x.place[0]} الترتيب ${x.place[1]}`), x.place && button('فتح المجموعة', () => openGroup({ c: x.c, s: x.slot.split('|')[1] || 'main', ns: [x.place[0]] }), 'btn ghost small')))), button('تمام، شفتها', async () => { const at = new Date().toISOString(); await saveSealed(s => { s.seen = { ...s.seen, ...Object.fromEntries(late.map(x => [x.id, { at }])) }; }); render(); }, 'btn small')),
    turns1.length > 0 && h('section', { class: 'card again-news' }, h('h2', {}, `مواعيد الإعادات (${turns1.length})`), h('ul', { class: 'log' }, turns1.map(x => h('li', {}, h('div', { class: 'row between' }, h('b', {}, x.r.n), h('small', {}, `${x.by} · ${when(x.at)}`)), h('p', {}, `يعاد في المجموعة ${x.n}${dayOf(x.c, 'main', x.n) ? ` · ${dateText(dayOf(x.c, 'main', x.n))}` : ''}`), h('p', { class: 'muted' }, h('bdi', { dir: 'ltr' }, chipText(x.r)))))), h('div', { class: 'row' }, button('تمام، شفتها', async () => { const at = new Date().toISOString(); await saveSealed(s => { s.seen = { ...s.seen, ...Object.fromEntries(turns1.map(x => [x.id, { at }])) }; }); render(); }, 'btn small'), button('فتح الإعادات', () => visit('again'), 'btn ghost small'))),
    cuts.length > 0 && h('section', { class: 'card cut-wait' }, h('h2', {}, `قرض الطير بانتظار اعتمادك (${cuts.length})`), h('p', { class: 'muted' }, 'بعد اعتمادك يصير الطير مؤكد وينحسب عند كل الحسابات.'), h('ul', { class: 'log birds-changed' }, cuts.map(x => h('li', { 'data-k': x.k }, h('div', { class: 'row between' }, h('b', {}, x.r.n), h('small', {}, `${x.by} · ${when(x.at)}`)), h('p', { class: 'muted' }, h('bdi', { dir: 'ltr' }, chipText(x.r)), x.place && ` · المجموعة ${x.place[0]} الترتيب ${x.place[1]}`), h('div', { class: 'row' }, button('اعتماد القرض', () => approveCuts([x]), 'btn gold small'))))), cuts.length > 1 && button(`اعتماد الكل (${cuts.length})`, () => approveCuts(cuts), 'btn gold')),
    news.length > 0 && h('section', { class: 'card' }, h('h2', {}, `إشعارات قرض الطير (${news.length})`), h('ul', { class: 'log birds-changed look-news' }, news.map(x => h('li', {}, h('div', { class: 'row between' }, h('b', {}, x.r.n), h('small', {}, `${x.by} · ${when(x.at)}`)), h('p', { class: 'verdict' }, x.to.replace('رفض:', 'مرفوض:')), h('p', { class: 'muted' }, h('bdi', { dir: 'ltr' }, chipText(x.r)), x.place && ` · المجموعة ${x.place[0]} الترتيب ${x.place[1]}`)))), h('div', { class: 'row' }, button('تمام، شفتها', async () => { const at = new Date().toISOString(); await saveSealed(s => { s.seen = { ...s.seen, ...Object.fromEntries(news.map(x => [x.id, { at }])) }; }); render(); }, 'btn small'), button('فتح المعاينة', () => visit('look'), 'btn ghost small'))),
    birds.length > 0 && h('section', { class: 'card' }, h('h2', {}, `شرائح تبدلت (${birds.length})`), h('ul', { class: 'log birds-changed' }, birds.map(bird))),
    list.length > 1 && h('div', { class: 'row' }, button(`اعتماد الكل (${n})`, async () => { if (!await ask({ title: 'اعتماد كل النتائج', body: [`${marksText(n)} في ${groupsText(list.length)}.`], yes: 'اعتماد الكل' })) return; for (const x of list) approveGroup(x); }, 'btn gold')), ...list.map(card), sent.length > 0 && h('h2', {}, 'رجعت للتصحيح'), ...sent.map(card)];
}
// Winners of every competition whose final has a result, one after the other on the same pages.
async function allWinners(send = pdf) {
  const was = [comp, stage], rows = [];
  for (const c of DATA.comps) { comp = c; stage = stagesOf(c).at(-1); const w = winners(c.kind, orderOf(), official()).keys; w.forEach((k, i) => { const r = k && byKey.get(c.name).get(k); if (r) rows.push([nice(c), ['الأول', 'الثاني', 'الثالث'][i], shownName(r), c.kind === 'saluki' ? r.b : r.r || chips(r).join('\n'), marksOf()[k]?.t || '']); }); }
  [comp, stage] = was;
  if (!rows.length) throw new Error('ما في فائزين مسجلين بعد');
  const o = { ...options(), cols: [['المسابقة', 30], ['المركز', 10], ['الاسم', 34, 'r'], ['الحجل / السلق', 20], ['التوقيت', 12]].map(([head, w, align], i) => ({ head, w, size: 11.5, align, ltr: i === 4, whole: i === 2, get: r => r[i] })) }, title = 'الفائزون في كل المسابقات';
  await send(sheetPages('dawo', 'names', [{ title, tab: 'الفائزون', rows, foot: '' }], o), `${title} ${YEAR}`);
}

// ---------- the day's report: attendance of every group that ran on one day
// The festival's day turns at midnight in Qatar, whatever the device is set to (the user's rule, 2 Jan 2027). `nightDay` is the older count, where the hours before five belong to the day before: it stays for what was dated by it, the sheet of movements and the groups without a date in the schedule, and for the two accounts that keep the site as it was.
const nightDay = (at = Date.now()) => new Date(+new Date(at) - 2 * 36e5).toISOString().slice(0, 10), workday = (at = Date.now()) => asBefore() ? nightDay(at) : new Date(+new Date(at) + 3 * 36e5).toISOString().slice(0, 10);
const setDay = (c, s, n, day) => save(x => moveTo(x, slot(c, s), [n], day));
// Every group of every round, in the order of the festival's report.
function* everyGroup() {
  for (const kind of ['tala', 'dawo', 'saluki', 'hadad']) for (const c of DATA.comps.filter(x => x.kind === kind && inScope(x))) for (const s of stagesOf(c)) {
    const groups = drawOf(c, s) ? orderOf(c, s) : (s === 'main' && c.kind !== 'hadad' || pool(c, s).length ? [pool(c, s).map(r => r.k)] : []), label = drawOf(c, s)?.label || 'المجموعة';
    for (const [i, g] of groups.entries()) { const keys = g.filter(k => byKey.get(c.name).has(k)); if (keys.length) yield { c, s, n: i + 1, keys, name: stageWord(s) + nice(c) + (groups.length > 1 ? ` ${label} ${i + 1}` : '') }; }
  }
}
// Every change in the groups: repeats, birds swapped by hand, late additions, removals and new draws.
const placeIn = (groups, k, d = drawOf()) => { const g = groups.findIndex(x => x.includes(k)); return g < 0 ? null : [g + 1, numberOf((seated.get(groups[g]) || [d?.seats])[0], g + 1, groups[g].filter(x => !x.includes('@')).indexOf(k)), drawOf()?.label]; };
function shift(s, why, k = '', from = null, to = null) { (s.shifts ||= []).push({ at: new Date().toISOString(), by: me.name, slot: slot(), why, k, from, to, ...(waits() ? { q: 1 } : {}) }); }
// A repeat belongs to the day its group runs; every other change to the day it was made.
const movedOn = x => x.day || workday(x.at);
const struckHome = (x, first) => { const d = saved.draws[x.slot] || DATA.draws[x.slot]; return !!d && !laterShift(x) && x.keys.every(k => String((placeIn(d.groups, k, d) || []).slice(0, 2)) === String(first(k))); };
function movements(day) {
  const out = [], full = (c, k) => c.full.find(r => r.k === birdOf(k)), at = id => DATA.comps.find(c => c.name === id.split('|')[0]);
  for (const x of saved.shifts || []) { const c = at(x.slot); if (c) out.push({ ...x, c, r: x.k && full(c, x.k) }); }
  // Changes published with the draw itself.
  for (const [name, d] of Object.entries(DATA.draws)) for (const x of d.moves || []) { const c = at(name); if (c) out.push({ ...x, slot: name, c, r: full(c, x.k) }); }
  for (const [id, x] of Object.entries(sealed.gone)) { const [name, k] = id.split('|'), c = DATA.comps.find(y => y.name === name); if (c) out.push({ at: x.at, slot: name, c, r: full(c, k), why: 'حذف', from: x.from, to: null }); }
  for (const c of DATA.comps.filter(x => x.kind === 'hadad')) for (const s of stagesOf(c)) {
    const groups = orderOf(c, s), marks = marksOf(c, s);
    groups.forEach((g, i) => numbers(c, g).forEach((n, j) => { const m = marks[g[j]]; if (runs(g[j], m) && m.to && m.at) out.push({ at: m.at, day: dayOf(c, s, i + 1), again: slot(c, s), c, r: full(c, g[j]), why: 'إعادة', from: [i + 1, n], to: [m.to, `${String(n).split(' ')[0]} مكرر`] }); }));
  }
  // A chip traded for another of the same participant is no movement of the draw (the user's rule, 1 January 2027). It stays in the log of the staff's work.
  return unstruck(out, DATA.struck, [TRADE, UNTRADE], workday, struckHome).filter(x => ![TRADE, UNTRADE].includes(x.why) && (!day || movedOn(x) === day)).sort((a, b) => a.at < b.at ? -1 : 1);
}
// A bird of هدد التحدي taken to another group by hand. The draw keeps its approval, as with a trade, and the reason goes to the movements.
async function relocate(k, to, n, why, reason) {
  if (me.staff) return toast(ONLY, true);
  const c = DATA.comps[0], id = c.name, at = new Date().toISOString();
  save(s => {
    const d = structuredClone(drawOf(c, 'main')), from = placeIn(d.groups, k, d), x = moveTurn(d.groups, d.seats, k, to, n), label = d.label || 'المجموعة'; delete d.seats;
    s.draws[id] = { ...d, groups: x.groups, ...(x.seats ? { seats: x.seats } : {}), edited: at }; (s.shifts ||= []).push({ at, by: me.name, slot: id, why, k, from: [from[0], from[1], label], to: [to, n, label] });
  });
  if (reason) await saveSealed(s => { s.whys = { ...s.whys, [shiftId({ at, slot: id, k })]: { t: reason, at, by: me.name } }; });
}
function startMove(first) {
  if (me.staff) return toast(ONLY, true);
  const c = DATA.comps[0], d = drawOf(c, 'main'), map = byKey.get(c.name), marks = marksOf(c, 'main'), P = crowdOf(c), lead = n => `${d.label || 'المجموعة'} ${n}`; if (!d) return toast('القرعة ما انعملت بعد', true);
  const groups = d.groups.map((g, i) => ({ n: i + 1, title: lead(i + 1), when: [dayWord(dayOf(c, 'main', i + 1)), PERIOD[periodOf(c, 'main', i + 1)]].filter(Boolean).join('، '), birds: g.map((k, j) => ({ k, n: numberOf(d.seats, i + 1, j), r: map.get(k) })).filter(x => x.r).map(x => ({ ...x, name: x.r.n, chip: chipText(x.r) })) }));
  const birds = groups.flatMap(g => g.birds.map(b => ({ ...b, group: g.n, no: b.r.no, lock: marks[b.k] ? 'له نتيجة مسجلة' : '' }))); if (birds.find(b => b.k === first)?.lock) return toast('هذا الطير له نتيجة مسجلة، امسحها أول وبعدها انقله', true);
  const check = (b, to) => {
    const g = groups[to - 1], mine = chips(b.r), same = g.birds.filter(x => chips(x.r).some(z => mine.includes(z))), own = g.birds.filter(x => !same.includes(x) && P.of.get(x.k) === P.of.get(b.k)), day = dayOf(c, 'main', to);
    return [...same.map(x => `نفس الشريحة موجودة في ${g.title}: الترتيب ${x.n}، ${x.name}`), ...own.map(x => `لنفس المشارك طير ثاني في ${g.title}: الترتيب ${x.n}، الشريحة ${x.chip}`), g.birds.some(x => marks[x.k]) && `${g.title} مسجل فيها نتائج`, day && day < workday() && `موعد ${g.title} فات`].filter(Boolean);
  };
  moveBird({ birds, groups, first, check, linked: joined(), link: () => visit('keep'), reasons: [...new Set([...Object.values(sealed.whys).map(x => x.t), ...(DATA.draws[c.name]?.moves || []).map(x => x.reason)].filter(Boolean))], done: async (b, to, n, why) => { await relocate(b.k, to, n, MOVE, why); render(); toast(`انتقل ${b.name} إلى ${lead(to)} برقم ${n}`); } });
}
// Takes the last move of a bird back, while it still stands where that move left it and has no result.
function takeBack(x) {
  const c = DATA.comps[0], d = drawOf(c, 'main'); if (me.staff || x.slot !== c.name || x.from[3] || !/^نقل/.test(x.why) || !d || marksOf(c, 'main')[x.k]) return null;
  const now = placeIn(d.groups, x.k, d); if (!now || now[0] !== x.to[0] || now[1] !== x.to[1]) return null;
  return async () => { if (!await ask({ title: 'تراجع عن النقل', body: `يرجع ${x.r.n} إلى المجموعة ${x.from[0]} برقم ${x.from[1]}، وينشال هذا النقل من الكشف.`, yes: 'تراجع' })) return; await relocate(x.k, x.from[0], x.from[1], UNMOVE); render(); toast('رجع الطير لمكانه'); };
}
// The movements alone, as they are shown: from where, to where, the reason and the date, the newest first. A place in another competition carries its name.
const SHIFTS_FROM = '2026-12-27'; // the sheet starts on this day, as the user asked; what came before stays in the daily report
const dayWord = d => d ? dateText(d).replace(/ \d{4}$/, '') : '';
function shiftRows() {
  const place = (p, c, s) => { const from = DATA.comps.find(x => x.name === p[3]) || c; return { n: p[1], group: `${p[2] || 'المجموعة'} ${p[0]}`, comp: stageWord(s) + nice(from), period: PERIOD[periodOf(from, s, p[0])] || '', day: dayWord(dayOf(from, s, p[0])) }; };
  const all = settled(movements()), last = new Map(all.filter(x => x.k && x.from && x.to).map(x => [x.slot + x.k, x]));
  return moved(all).filter(x => nightDay(x.at) >= SHIFTS_FROM).map(x => { const s = x.slot.split('|')[1] || 'main', id = shiftId(x), day = nightDay(x.at); return { id, at: x.at, name: x.r.n, chip: chips(x.r).join(' / ') || x.r.r || '', comp: nice(x.c), from: place(x.from, x.c, s), to: place(x.to, x.c, s), why: sealed.whys[id]?.t ?? x.reason ?? '', day, date: dateText(day).replace(' ', '\n'), undo: last.get(x.slot + x.k) === x && takeBack(x) }; }).reverse();
}
const shiftsPage = () => shiftsView(shiftRows(), { linked: joined(), changed: Object.keys(sealed.whys).length > 0 || (saved.shifts || []).some(x => x.why === MOVE), move: !me.staff && drawOf(DATA.comps[0], 'main') && (() => startMove()), link: () => visit('keep'), keep: async (id, t) => { await saveSealed(s => { s.whys = { ...s.whys, [id]: { t, at: new Date().toISOString(), by: me.name } }; }); render(); } }, () => page === 'shifts' && render(), { today: dateText(today()), year: YEAR, exportsRow, preview });
// ---------- the birds of هدد التحدي that need an inspection
const dayDigits = () => today().split('-').reverse().join('-');
// What stands beside a bird of هدد التحدي: confirmed by the inspection, or still waiting for it.
const toCut = r => !!r && !!me.view && !!me.team && comp.kind === 'hadad' && needsLook(r.v[comp.cols.indexOf('الملاحظات')]);
const sureMark = (r, c) => { const n = c.kind === 'hadad' ? r.v[c.cols.indexOf('الملاحظات')] : ''; return wasLooked(n) ? h('span', { class: 'sure' }, 'مؤكد ✓') : needsLook(n) ? h('span', { class: 'sure no' }, turned(n) ? 'مرفوض' : [cutIcon(14), 'قرض الطير']) : ''; };
function lookLists() {
  const c = DATA.comps.find(x => x.kind === 'hadad'), at = c ? c.cols.indexOf('الملاحظات') : -1; if (at < 0) return { c, at, rows: [], done: [] };
  const one = r => { const p = placeIn(drawOf(c, 'main')?.groups || [], r.k, drawOf(c, 'main')), day = p && dayOf(c, 'main', p[0]), x = personOf(c, r.v), more = visible(r, 'الملاحظات', r.v[at]); return { r, k: r.k, at: p, n: r.n, no: r.no, nat: x.nat, p: r.p, c: chips(r).join(' / '), when: more.match(/تمت المعاينة ([\d-]+)/)?.[1] || '', more: setTurned(setLook(more, false), ''), no1: turned(more), place: p ? [`المجموعة ${p[0]}، الترتيب ${p[1]}`, day && dateText(day), PERIOD[periodOf(c, 'main', p[0])]].filter(Boolean).join('، ') : '' }; };
  const held = new Map(heldNow().map(x => [x.k, { ...x, time: when(x.at) }]));
  return { c, at, rows: c.rows.filter(r => needsLook(r.v[at])).map(r => ({ ...one(r), held: held.get(r.k) })), done: c.rows.filter(r => wasLooked(r.v[at])).map(one) };
}
// Who cuts sees the birds of one day alone: today's, or the day he picks. A bird without a group is always there.
function lookGroups({ c, rows, done }) {
  const groups = [...everyGroup()].filter(g => g.c === c && g.s === 'main'), days = [...new Set(groups.map(g => dayOf(c, 'main', g.n)).filter(Boolean))].sort(), now = workday(), day = days.includes(ui.lookDay) ? ui.lookDay : days.find(x => x >= now) || days.at(-1) || '', on = d => new Set(groups.filter(g => (dayOf(c, 'main', g.n) || '') === d).flatMap(g => g.keys)), has = on(day), placed = new Set(groups.flatMap(g => g.keys)), left = d => { const z = on(d); return rows.filter(x => z.has(x.k)).length; }, mine = x => has.has(x.k) || !placed.has(x.k), order = l => l.filter(mine).sort((a, b) => (a.at?.[0] ?? 99) - (b.at?.[0] ?? 99) || (a.at?.[1] ?? 0) - (b.at?.[1] ?? 0));
  const pick = otherDay(day, dayStrip(days, day, d => { ui.lookDay = d; ui.cut = ''; render(); scrollTo(0, 0); }, d => left(d) ? 'some' : '', d => left(d) ? String(left(d)) : d === now ? 'اليوم' : '✓'));
  return { pick, rows: order(rows), done: order(done) };
}
const otherDay = (day, strip) => h('details', { class: 'card ez-day', ontoggle: e => { const x = e.target.open && strip.querySelector('[aria-pressed=true]'); x?.scrollIntoView({ block: 'nearest', inline: 'center' }); } }, h('summary', {}, day === workday() ? 'يوم ثاني' : `${dateText(day)} · تغيير اليوم`), strip);
// ---------- the repeats of هدد التحدي
const hadadOf = () => DATA.comps.find(c => c.kind === 'hadad' && inScope(c)), repeatsNow = () => { const c = hadadOf(); return c && drawOf(c, 'main') ? repeatsOf(orderOf(c, 'main'), marksOf(c, 'main')) : []; };
function againPage() {
  const c = hadadOf(), id = c && slot(c, 'main'); if (!c || !drawOf(c, 'main')) return [h('section', { class: 'card empty' }, h('p', {}, 'الإعادات تظهر بعد قرعة هدد التحدي.'))]; const groups = orderOf(c, 'main');
  return againView(ui.again ||= {}, { groups, marks: marksOf(c, 'main'), rows: byKey.get(c.name), numbers: g => numbers(c, g), dayOf: n => dayOf(c, 'main', n), period: n => PERIOD[periodOf(c, 'main', n)], now: workday(), dateText, dayStrip, chip: chipText, name: shownName, head: nice(c), say: t => toast(t, true), can: !me.view && may('results'), fixed: x => !!x.to && me.staff && shutBird(x.k, c, 'main'),
    again: () => { render(); scrollTo(0, 0); }, give: (x, n) => {
      const m = marksOf(c, 'main')[x.k], M = marksOf(c, 'main'); if (!m || m.s !== (x.missed ? 'غ' : 'ع') || m.to && did(M[`${birdOf(x.k)}@${m.to}`])) return toast('الإعادة تغيرت على جهاز ثاني، راجعها.', true);
      save(s => { const r = s.results[id]; r.marks[x.k] = { ...r.marks[x.k], to: n, at: new Date().toISOString() }; r.at = new Date().toISOString(); }); if (marksOf(c, 'main')[x.k]?.to === n) toast(`انضافت إلى المجموعة ${n}`);
    } });
}
function lookPage() {
  const all = lookLists(), { c, at } = all, { rows, done, pick } = easy() && c ? lookGroups(all) : all;
  // One press: the bird is confirmed. Done by an account of the team, admin is told of it: the bird, by whom and when. Taking it back is told too.
  const put = async (x, need) => { const y = scrollY, now = new Date().toISOString(), told1 = me.team || me.staff, wait = me.staff && waitsCut() && !need; if (told1) save(s => { (s.acts ||= []).push({ at: now, by: me.name, slot: c.name, k: x.k, col: 'معاينة', from: '', to: need ? 'تراجع عن القرض' : 'اعتماد' }); }); await saveSealed(s => change(s, x.r, 'الملاحظات', at, setLook(x.r.v[at], need, dayDigits()), now)); ui.cut = need || wait ? '' : x.k; render(); scrollTo(0, y); toast(need ? 'رجع الطير إلى القرض' : wait ? 'تم القرض، بانتظار اعتماد admin' : 'تم القرض، والطير مؤكد'); };
  const chip = me.team && mayFirst() && { can: x => canFirst(`${c.name}|${x.k}`, sealed.swaps[`${c.name}|${x.k}`]), read: scan, valid: chipOf1, add: async (x, v) => { const y = scrollY; if (!await newChip(x.k, v, c)) return false; render(); scrollTo(0, y); return true; } };
  // The offices that look at everything see it by the groups.
  const offices = me.view && me.team, byPlace = l => [...l].sort((a, b) => (a.at?.[0] ?? 999) - (b.at?.[0] ?? 999) || (a.at?.[1] ?? 0) - (b.at?.[1] ?? 0));
  return lookView(offices ? byPlace(rows) : rows, offices ? byPlace(done) : done, { ...offices ? { byGroup: n => [dayOf(c, 'main', n) && dateText(dayOf(c, 'main', n)), PERIOD[periodOf(c, 'main', n)]].filter(Boolean).join(' · ') } : {}, plain: easy(), pick, last: ui.cut, chip, ...!me.team || may('look') ? { done: x => put(x, false), reopen: x => put(x, true) } : {}, approve: !me.staff && !me.view && approveCuts, edit: !me.team && (x => editRecord(x.r, c)), add: c && !easy() && (() => addRecord(c)), link: !joined() && (() => visit('keep')) }, { date: dateText(today()), year: YEAR, exportsRow, preview });
}
// The statistics, worked out again at every change.
function statsPage() {
  const F = figures(DATA.comps, { title: nice, groups: c => drawOf(c, 'main') ? orderOf(c, 'main').map((g, i) => [g.length, dayOf(c, 'main', i + 1), periodOf(c, 'main', i + 1)]) : [] }), x = statsSheets(F, dateText(today()), YEAR), pages = sheetPages('tala', 'names', x.groups, x.o);
  const results = DATA.comps.filter(c => drawOf(c, 'main')).map(c => { const m = sureOf(c, 'main'), t = overall(orderOf(c, 'main').flat(), m); return { c, t }; }).filter(r => r.t.all > r.t.blank);
  return [h('div', { class: 'head' }, h('h1', {}, 'إحصائيات المهرجان')), statsView(F, { note: `محدثة من بيانات الموقع، ${dateText(today())}`, results: results.map(({ c, t }) => [nice(c), t.all, t.all - t.blank, t.blank]),
    extra: h('section', {}, exportsRow('tala', 'names', x.groups, x.o, pages, x.name), h('details', {}, h('summary', {}, 'معاينة الكشف قبل الطباعة'), preview(pages)), !link && h('p', { class: 'hint', style: 'margin:12px 0 0' }, 'الأرقام تتغير مباشرة مع أي تعديل على هذا الجهاز. باقي الأجهزة تشوفه بعد ربط الأجهزة أو الإرسال من «الحفظ والمزامنة».')) })];
}
// The groups of one day, the morning ones first.
const onDay = day => { const at = g => ({ am: 0, pm: 2 })[periodOf(g.c, g.s, g.n)] ?? 1; return [...everyGroup()].filter(g => dayOf(g.c, g.s, g.n) === day).map(g => ({ ...g, period: periodOf(g.c, g.s, g.n) })).sort((a, b) => at(a) - at(b)); };
const extras = day => (DATA.schedule?.events || []).filter(e => e[0] === day);
// Before the festival opens, the day pages open on its first day.
const inFestival = day => !DATA.schedule?.first || inFest(day) ? day : day < DATA.schedule.first ? DATA.schedule.first : DATA.schedule.last;
function dayRows(day) {
  return onDay(day).map(x => {
    const marks = official(x.c, x.s), t = tally(x.keys, sureOf(x.c, x.s)), last = isFinal(x.c, x.s), mine = new Set(x.keys);
    const list = last ? [] : passed(x.c, x.s).keys.filter(k => mine.has(k)), places = last ? winners(x.c.kind, [x.keys], marks).keys : [];
    return { ...x, t, list, places, went: list.length, won: places.filter(Boolean).length };
  });
}
// What went from one place to another; late additions and removals stay in the log.
const movedOnly = day => movements(day).filter(x => x.from && x.to);
function daySheet(day, rows) {
  const add = f => rows.reduce((n, r) => n + f(r), 0), all = { t: Object.fromEntries(['all', 'here', 'away', 'out', 'again', 'blank'].map(k => [k, add(r => r.t[k])])), went: add(r => r.went), won: add(r => r.won) };
  const no = n => n || '--', tel = p => String(p || '').replace(/^\+?974(?=\d{8}$)/, ''), small = { headSize: 9.5 }, share = r => r.t.all ? (r.t.here + r.t.out) / r.t.all : 0, pct = r => Math.round(share(r) * 100) + '%', n = (head, get, w = 11) => ({ head, w, size: 13, ...small, get: r => no(get(r)) });
  const cols = [{ head: 'م', w: 6, pad: 2, size: 11, bold: false, get: (r, i) => i + 1 }, { head: 'اسم المسابقة', w: 38, size: 12.5, align: 'r', pad: 7, get: r => r.name }, ...new Set(rows.map(r => r.period || '')).size > 1 ? [{ head: 'الفترة', w: 14, size: 11, get: r => ({ am: 'الصباحية', pm: 'المسائية' })[r.period] || '--' }] : [], n('حضور', r => r.t.here), n('غياب', r => r.t.away), ...all.t.out ? [n('مستبعد', r => r.t.out)] : [], ...all.t.again ? [n('يعاد', r => r.t.again, 9)] : [], n('الإجمالي', r => r.t.all), { head: 'نسبة الحضور', w: 21, size: 11, draw: 'bar', share, get: pct }, n('متأهل', r => r.went), n('فائز', r => r.won)];
  const sum = cols.map((c, i) => i === 0 ? '' : i === 1 ? 'المجموع' : c.head === 'الفترة' ? '' : c.draw ? pct(all) : c.get(all) === '--' ? 0 : c.get(all));
  const tiles = [['الإجمالي', all.t.all, '#2A1A1F'], ['الحضور', all.t.here, '#4C6B3C'], ['الغياب', all.t.away, '#8A1538'], ['نسبة الحضور', pct(all), '#8C6A2B'], ['المتأهلون', all.went, '#4C6B3C'], ...all.won ? [['الفائزون', all.won, '#8C6A2B']] : []].map(([t, v, c]) => [t, String(v), c]);
  const [, m, d] = day.split('-').map(Number), groups = !rows.length ? [] : [{ title: 'إحصائية الحضور والغياب اليومية', tab: `${d}-${m}`, badge: { label: dateText(day), n: '' }, tiles, rows, sum, chart: rows.map(r => ({ name: r.name, t: r.t, went: r.went, won: r.won, last: isFinal(r.c, r.s), when: ({ am: 'الصباحية', pm: 'المسائية' })[r.period] })), foot: all.t.blank ? `لم يُسجل بعد: ${all.t.blank}` : '' }];
  // The birds that went through or won, with the phones the committee calls them on.
  const called = rows.flatMap(r => { const m = byKey.get(r.c.name), at = k => m.get(k), turn = k => turnIn(r.c, r.s, r.keys, k); return [...r.list.map(k => [r, at(k), 'متأهل', turn(k)]), ...r.places.map((k, i) => k && [r, at(k), ['الأول', 'الثاني', 'الثالث'][i], turn(k)]).filter(Boolean)]; }).map(([r, x, state, turn]) => ({ r, x, state, turn }));
  if (called.length && ui.phones !== false) groups.push({ title: 'المتأهلون وأرقام الجوالات', tab: 'المتأهلون', badge: { label: dateText(day), n: '' }, rows: called, foot: `العدد: ${called.length}`, cols: [{ head: 'م', w: 6, pad: 2, size: 11, bold: false, get: (r, i) => i + 1 }, { head: 'المسابقة', w: 25, size: 11, align: 'r', pad: 5, get: z => z.r.name }, { head: 'ترتيب القرعة', headSize: 9.5, w: 11, size: 12, get: z => z.turn }, { head: 'الاسم', w: 38, size: 12, align: 'r', pad: 5, whole: true, get: z => z.x.n }, { head: 'الجوال', w: 21, size: 12.5, ltr: true, get: z => tel(z.x.p) || '--' }, { head: 'النتيجة', w: 12, size: 11.5, get: z => z.state }] });
  const trail = ui.trail === false ? [] : movedOnly(day), spot = p => p ? `${p[2] || 'المجموعة'} ${p[0]}\nالترتيب ${p[1]}` : '--';
  if (trail.length) groups.push({ title: 'كشف الحركات والتغييرات', tab: 'الحركات', badge: { label: dateText(day), n: '' }, rows: trail, foot: `عدد الحركات: ${trail.length}`, cols: [{ head: 'م', w: 5, pad: 2, size: 11, bold: false, get: (r, i) => i + 1 }, { head: 'المسابقة', w: 14, size: 11, get: x => nice(x.c) }, { head: 'الاسم', w: 28, size: 11.5, align: 'r', pad: 5, get: x => x.r ? x.r.n : 'كل المسابقة' }, { head: 'الشريحة أو الحجل', headSize: 10, w: 19, size: 10.5, ltr: true, get: x => x.r ? chips(x.r).join('\n') || x.r.r || '' : '' }, { head: 'الحركة', w: 13, size: 11, get: x => `${x.why}\n${new Date(x.at).toLocaleTimeString('ar-QA-u-nu-latn', { timeZone: 'Asia/Qatar', hour: 'numeric', minute: '2-digit' })}` }, { head: 'من', w: 17, size: 11, get: x => spot(x.from) }, { head: 'إلى', w: 17, size: 11, get: x => spot(x.to) }] });
  if (withPlan()) groups.push(...planSheet(day).groups);
  const o = { date: dateText(today()), name: `إحصائية الحضور والغياب ${dayName(day)} ${YEAR}`, noun: '', cols };
  return { groups, o, all, pages: sheetPages('tala', 'names', groups, o) };
}
function dayPage() {
  const day = ui.day ||= inFestival(workday()), rows = dayRows(day), trail = movedOnly(day), some = rows.length || trail.length && ui.trail !== false, x = (asBefore() ? some : !!some) && daySheet(day, rows);
  const known = [...new Set([...everyGroup()].map(g => dayOf(g.c, g.s, g.n)).concat(movements().map(movedOn)).filter(d => d && inFest(d)))].sort(), turn = d => { ui.day = d; render(); };
  return [h('div', { class: 'head' }, h('h1', {}, 'التقرير اليومي')), dayStrip(festDays(), day, turn, d => known.includes(d) ? '' : 'off'),
    h('section', { class: 'card' }, h('h2', { class: 'day-head' }, dateText(day)),
      
      h('p', { class: 'muted' }, 'المسابقات هنا حسب الجدول المعتمد، ونتائجها تنضاف لوحدها أول ما تدخلها.'),
      x && x.all.went + x.all.won > 0 && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.phones !== false, onchange: e => { ui.phones = e.target.checked; render(); } }), 'إضافة صفحة المتأهلين وأرقام جوالاتهم'),
      trail.length > 0 && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.trail !== false, onchange: e => { ui.trail = e.target.checked; render(); } }), `إضافة كشف الحركات (${trail.length})`),
      x && planCheck(),
      x ? exportsRow('tala', 'names', x.groups, x.o, x.pages, x.o.name) : h('p', { class: 'note' }, 'ما في مسابقات في هذا اليوم حسب الجدول. تقدر تضيف مجموعة من تحت.'),
      x && day <= workday() && x.all.t.blank > 0 && h('p', { class: 'note bad', role: 'alert' }, `باقي ${birdsText(x.all.t.blank)} بدون تسجيل: ${rows.filter(r => r.t.blank).map(r => `${r.name} (${r.t.blank})`).join('، ')}.`)),
    ...x ? preview(x.pages) : [],
    daySchedule(day, 'مسابقات اليوم')];
}
// Which groups run on a day: shared by the day's report and the files for the channel.
function daySchedule(day, title) {
  const every = [...everyGroup()], rows = onDay(day), rounds = [...new Map(every.map(g => [slot(g.c, g.s), g])).entries()];
  const size = id => every.filter(g => slot(g.c, g.s) === id).length, spin = (label, on) => h('input', { type: 'number', min: 1, value: 1, inputMode: 'numeric', 'aria-label': label, onchange: on });
  const from = spin('من مجموعة', () => { if (+to.value < +from.value) to.value = from.value; }), to = spin('إلى مجموعة'), range = h('div', { class: 'fields', hidden: true }, h('label', {}, 'من مجموعة', from), h('label', {}, 'إلى مجموعة', to));
  const which = h('select', { onchange: () => { const n = size(which.value), next = every.find(g => slot(g.c, g.s) === which.value && !dayOf(g.c, g.s, g.n))?.n || 1; range.hidden = n < 2; from.max = to.max = n; from.value = to.value = next; } }, h('option', { value: '' }, 'اختر المسابقة'), rounds.map(([id, g]) => h('option', { value: id }, `${stageWord(g.s)}${nice(g.c)}`)));
  return h('section', { class: 'card' }, h('h2', {}, title), rows.length > 0 && h('ul', { class: 'moves' }, rows.map(r => h('li', {}, h('button', { type: 'button', class: 'link', onclick: () => { go(r.c); stage = r.s; tabName = 'results'; ui.group[slot()] = r.n - 1; render(); } }, r.name), r.period && h('small', { class: 'muted' }, PERIOD[r.period]), h('label', {}, h('span', { class: 'sr' }, `يوم ${r.name}`), h('input', { type: 'date', ...FEST(), value: day, onchange: e => { if (festDay(e.target.value)) setDay(r.c, r.s, r.n, e.target.value); render(); } }))))),
    extras(day).length > 0 && h('p', { class: 'note' }, `في الجدول أيضًا: ${extras(day).map(([, p, t]) => `${t} (${PERIOD[p]})`).join('، ')}`),
    rows.length > 0 && h('p', { class: 'muted' }, 'غير التاريخ لنقل المجموعة ليوم ثاني، أو امسحه لتشيلها من هذا اليوم.'),
    h('div', { class: 'fields' }, h('label', {}, 'إضافة إلى هذا اليوم', which)), range,
    h('div', { class: 'row' }, button('إضافة', () => {
      if (!which.value) throw new Error('اختر المسابقة أولًا');
      const pickd = every.filter(g => slot(g.c, g.s) === which.value && g.n >= +from.value && g.n <= +to.value); if (!pickd.length) throw new Error('رقم المجموعة غير موجود');
      for (const g of pickd) setDay(g.c, g.s, g.n, day); render();
    }, 'btn ghost')));
}

// ---------- the festival's schedule: every day with its two periods, and moving what is put off
function agenda() {
  const days = new Map(), none = [], every = [...everyGroup()], add = (day, period, x) => { if (!days.has(day)) days.set(day, { am: [], pm: [], '': [] }); days.get(day)[period || ''].push(x); };
  for (const kind of ['tala', 'dawo', 'saluki', 'hadad']) for (const c of DATA.comps.filter(x => x.kind === kind && inScope(x))) for (const s of stagesOf(c)) {
    const plan = DATA.schedule?.plan[slot(c, s)] || {}, d = drawOf(c, s), count = d?.groups.length || Math.max(1, ...Object.keys(plan).map(Number).filter(Boolean)), label = d?.label || 'المجموعة', runs = [];
    for (let n = 1; n <= count; n++) { const day = dayOf(c, s, n), period = periodOf(c, s, n), last = runs.at(-1); if (last && last.day === day && last.period === period) last.ns.push(n); else runs.push({ day, period, ns: [n] }); }
    for (const r of runs) {
      const { ns, day, period } = r, was = ns.map(n => planned(c, s, n)), text = stageWord(s) + nice(c) + (count < 2 || ns.length === count ? '' : ns.length === 1 ? ` ${label} ${ns[0]}` : ` المجموعات ${ns[0]} إلى ${ns.at(-1)}`);
      const marks = sureOf(c, s), t = tally(every.filter(g => g.c === c && g.s === s && ns.includes(g.n)).flatMap(g => g.keys), marks);
      const x = { c, s, ns, day, period, text, was, moved: was.some(w => w[0] && (w[0] !== day || w[1] !== period)), done: t.all > 0 && !t.blank, some: t.all > t.blank };
      if (day) add(day, period, x); else none.push(x);
    }
  }
  for (const [day, period, text] of DATA.schedule?.events || []) add(day, period, { text });
  const { first, last } = DATA.schedule || {}; if (first) for (let d = first; d <= last; d = nextDay(d)) if (!days.has(d)) days.set(d, { am: [], pm: [], '': [] });
  return { days: [...days].sort(([a], [b]) => a < b ? -1 : 1), none };
}
// The schedule as a sheet. It goes with the day's report and the channel's files too, with that day marked.
function planSheet(mark = '') {
  const { days, none } = agenda(), title = 'جدول المهرجان';
  // Competitions that run together are written on one line, as in the approved schedule.
  const names = l => {
    const out = [], fin = l.filter(x => x.c?.kind === 'dawo' && x.s === 'final'), sal = l.filter(x => x.c?.kind === 'saluki'), local = x => x.c.name.includes('إنتاج محلي'), all = DATA.comps.filter(c => c.kind === 'dawo');
    const far = fin.filter(x => !local(x)), near = fin.filter(local), rest = l.filter(x => !(far.length > 2 && far.includes(x)) && !(near.length > 1 && near.includes(x)) && !(sal.length > 2 && sal.includes(x)));
    if (far.length > 2) out.push(far.length === all.filter(c => !c.name.includes('إنتاج محلي')).length ? 'نهائي الدعو دولي' : `نهائي الدعو: ${far.map(x => called(x.c.name).replace('دعو ', '')).join('، ')}`);
    if (near.length > 1) out.push('نهائي الدعو محلي كل الفئات');
    if (sal.length > 2) out.push(`${sal[0].s === 'final' ? 'نهائي ' : ''}السلوقي: عربي، ذكور، إناث`);
    return [...out, ...rest.map(x => x.text)].join('\n') || '--';
  };
  const cols = [{ head: 'اليوم', w: 11, size: 11.5, get: r => DAYS[new Date(...r.day.split('-').map((v, i) => i === 1 ? v - 1 : +v)).getDay()] }, { head: 'التاريخ', w: 13, size: 11.5, get: r => dayMonth(r.day) }, { head: 'الفترة الصباحية\nالتواجد 5:00 فجرًا', headSize: 10.5, w: 42, size: 10.5, pad: 2, get: r => names([...r.am, ...r['']]) }, { head: 'الفترة المسائية\nالتواجد 11:00 صباحًا', headSize: 10.5, w: 34, size: 10.5, pad: 2, get: r => names(r.pm) }];
  const o = { date: dateText(today()), name: '', noun: '', cols }, rows = days.filter(([, x]) => x.am.length + x.pm.length + x[''].length).map(([day, x]) => ({ day, ...x, again: day === mark }));
  return { o, groups: [{ title, mark: 'مواعيد البطولة', tab: title, rows, cols, kind: 'tala', o, date: o.date, foot: mark ? '' : [none.some(x => lateOf(x.c, x.s, x.ns[0])) && `تأجلت: ${none.filter(x => lateOf(x.c, x.s, x.ns[0])).map(x => x.text).join('، ')}`, DATA.schedule?.note].filter(Boolean).join(' · ') || (none.length ? `بدون موعد: ${none.map(x => x.text).join('، ')}` : ''), onePage: 14 }] };
}
const withPlan = () => !!DATA.schedule && ui.withPlan !== false;
const planCheck = () => DATA.schedule && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: withPlan(), onchange: e => { ui.withPlan = e.target.checked; render(); } }), 'إضافة جدول المهرجان');
const openGroup = x => { go(x.c); stage = x.s; tabName = 'results'; ui.group[slot()] = x.ns[0] - 1; render(); scrollTo(0, 0); };
function planPage() {
  const { days, none } = agenda(), now = workday(), next = days.find(([d, x]) => d >= now && x.am.length + x.pm.length + x[''].length)?.[0], changed = days.flatMap(([, x]) => [...x.am, ...x.pm, ...x['']]).filter(x => x.moved);
  const item = x => h('li', { class: x.done ? 'ok' : '' }, x.c ? h('button', { type: 'button', class: 'link', onclick: () => openGroup(x) }, x.text) : h('span', {}, x.text), x.done && h('small', {}, 'مكتمل'), x.moved && h('small', { class: 'moved' }, `${x.c && lateOf(x.c, x.s, x.ns[0]) ? 'تأجلت، ' : ''}كان ${dayLine(...x.was[0])}`), x.c && h('button', { type: 'button', class: 'btn ghost small', 'aria-label': `تغيير موعد ${x.text}`, onclick: () => reschedule(x.c, x.s, x.ns) }, x.day ? 'تغيير الموعد' : 'تحديد الموعد'));
  const part = (t, list) => h('div', { class: t === PERIOD.am ? 'am' : 'pm' }, h('small', {}, t), list.length ? h('ul', {}, list.map(item)) : h('p', { class: 'muted' }, '--'));
  const { groups, o } = planSheet(), title = 'جدول المهرجان', pages = sheetPages('tala', 'names', groups, o);
  return [h('div', { class: 'head' }, h('h1', {}, 'جدول المهرجان')),
    h('section', { class: 'card' }, h('p', {}, 'الجدول المعتمد. الكشوف والنتائج والتقرير اليومي وملفات قناة الكأس تاخذ التاريخ والفترة منه.'), h('p', { class: 'muted' }, 'التواجد: الفترة الصباحية 5:00 فجرًا، والفترة المسائية 11:00 صباحًا.'), exportsRow('tala', 'names', groups, o, pages, `جدول المهرجان ${YEAR}`),
      changed.length > 0 && h('div', { class: 'note undo' }, h('span', {}, `${plural(changed.length, 'موعد واحد متغير', 'موعدين متغيرين', 'مواعيد متغيرة', 'موعد متغير')} عن الجدول المعتمد.`), button('رجوع للجدول المعتمد', async () => { if (!await ask({ title: 'رجوع للجدول المعتمد', body: 'كل المواعيد اللي غيرتها ترجع مثل الجدول المعتمد. النتائج والقرعات ما تتغير.', yes: 'رجوع' })) return; save(x => { for (const [id, z] of Object.entries(x.set)) if (z.days || z.periods) { const { days: _, periods: __, ...rest } = z; x.set[id] = rest; } }); render(); toast('رجع الجدول المعتمد'); }, 'btn ghost small'))),
    none.length > 0 && h('section', { class: 'card' }, h('h2', {}, 'بدون موعد في الجدول'), DATA.schedule.note && h('p', { class: 'note' }, DATA.schedule.note), h('ul', { class: 'plan-list' }, none.map(item))),
    h('section', { class: 'card plan' }, days.map(([day, x]) => h('article', { class: day === next ? 'next' : '' }, h('header', {}, h('div', { class: 'pg-tile' }, h('small', {}, dateText(day).split(' ')[0]), h('strong', {}, +day.split('-')[2]), h('span', {}, MONTH[day.split('-')[1] - 1])), day === next && h('span', { class: 'tag ok' }, day === now ? 'اليوم' : 'القادم'), x.am.length + x.pm.length + x[''].length > 0 && h('button', { type: 'button', class: 'link', onclick: () => { visit('day'); ui.day = day; render(); } }, 'تقرير اليوم')), h('div', { class: 'parts' }, part(PERIOD.am, x.am), part(PERIOD.pm, x.pm), x[''].length ? part('بدون فترة', x['']) : ''))))];
}
// Moving one group, or several that run together, and if wanted everything after it in the same competition by as many days.
function reschedule(c, s, ns) {
  const id = slot(c, s), was = dayOf(c, s, ns[0]), total = Math.max(drawOf(c, s)?.groups.length || 1, ns.at(-1)), after = Array.from({ length: total }, (_, i) => i + 1).filter(n => !ns.includes(n) && was && (dayOf(c, s, n) > was || dayOf(c, s, n) === was && periodOf(c, s, n) > periodOf(c, s, ns[0])));
  const day = h('input', { type: 'date', ...FEST(), value: was }), period = h('select', {}, [['', 'بدون'], ['am', 'الصباحية'], ['pm', 'المسائية']].map(([v, t]) => h('option', { value: v, selected: v === (periodOf(c, s, ns[0]) || '') }, t))), rest = h('input', { type: 'checkbox' });
  const name = stageWord(s) + nice(c) + (total > 1 ? ns.length === total ? '' : ` ${ns.length > 1 ? `المجموعات ${ns[0]} إلى ${ns.at(-1)}` : `المجموعة ${ns[0]}`}` : '');
  return ask({ title: `موعد ${name}`, body: [h('div', { class: 'fields' }, h('label', {}, 'التاريخ', day), h('label', {}, 'الفترة', period)), after.length && was ? h('label', { class: 'check' }, rest, `أجل المجموعات اللي بعدها بنفس عدد الأيام (${groupsText(after.length)})`) : '', h('p', { class: 'muted' }, 'التاريخ يتغير في الكشوف والتقارير. أي كشف مطبوع قبلها يحتاج إعادة طباعة.')], yes: 'حفظ الموعد' }).then(ok => {
    if (!ok || !festDay(day.value)) return; const gap = was && day.value ? Math.round((new Date(day.value) - new Date(was)) / 864e5) : 0, later = rest.checked && gap ? after.map(n => [n, nextDay(dayOf(c, s, n), gap)]) : [];
    save(x => { moveTo(x, id, ns, day.value, period.value); for (const [n, d] of later) moveTo(x, id, [n], d); }); render(); toast('انحفظ الموعد');
  });
}

// ---------- the files Al Kass channel gets every day: tomorrow's names and the phones of the هدد التحدي birds that went through
const nextDay = (day, n = 1) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const short = day => day.split('-').slice(1).reverse().map(Number).join('-');
function kassSheets(day, type = 'names') {
  const was = [comp, stage, ui.fees], out = [];
  for (const g of onDay(day)) {
    comp = g.c; stage = g.s; ui.fees = false;
    const sheet = sheetGroups(type).find(x => (x.n || 1) === g.n); if (sheet) out.push({ ...sheet, tab: g.name, from: g, kind: g.c.kind, o: { ...options(), date: dayLine(day, g.period) } });
  }
  [comp, stage, ui.fees] = was; return out;
}
// The sheets of one day as files, one for each competition under its own name. With both kinds, each group's names come before its تفريغ.
function dayFiles(day, type = 'names') {
  const names = kassSheets(day), taf = type === 'names' ? [] : kassSheets(day, 'taf'), races = new Map();
  for (const [i, g] of names.entries()) { const id = slot(g.from.c, g.from.s), x = races.get(id) || { c: g.from.c, s: g.from.s, ns: [], birds: 0, parts: [], groups: [] }; races.set(id, x); x.ns.push(g.from.n); x.birds += g.rows.length; x.groups.push(g); if (type !== 'taf') x.parts.push(['names', g]); if (taf[i]) x.parts.push(['taf', taf[i]]); }
  return [...races.values()].map(x => {
    const d = drawOf(x.c, x.s), some = runsText(x.ns, d?.groups.length || 1, d?.label), title = stageWord(x.s) + nice(x.c); let pages;
    return { title: title + inName(some), birds: x.birds, groups: x.groups, name: `${SHEET[type]} ${title} ${YEAR}${inName(some)}`, get pages() { return pages ||= x.parts.flatMap(([kind, g]) => sheetPages('tala', kind, [g], {})); } };
  });
}
// A line for each file, with its own buttons, and a last line for all of them together.
const fileList = (files, acts, every) => h('ul', { class: 'files' }, files.map(f => h('li', {}, h('span', {}, h('b', {}, f.title), h('small', {}, [f.birds > 0 && birdsText(f.birds), plural(f.pages.length, 'صفحة واحدة', 'صفحتين', 'صفحات', 'صفحة')].filter(Boolean).join(' · '))), h('span', { class: 'row' }, acts(f)))),
  files.length > 1 && h('li', { class: 'every' }, h('span', {}, h('b', {}, 'الكل'), h('small', {}, `${plural(files.length, 'ملف واحد', 'ملفين', 'ملفات', 'ملف')}، كل مسابقة لوحدها`)), h('span', { class: 'row' }, every)));
function kassPhones(day) {
  const c = DATA.comps.find(x => x.kind === 'hadad'), rows = [];
  for (const g of [...everyGroup()].filter(g => g.c === c && !isFinal(c, g.s) && (ui.every || dayOf(c, g.s, g.n) === day))) for (const k of passed(c, g.s).keys.filter(k => g.keys.includes(k))) rows.push({ g, r: byKey.get(c.name).get(k) });
  const cols = [{ head: 'م', w: 6, pad: 2, size: 11, bold: false, get: (x, i) => i + 1 }, { head: 'المجموعة', w: 11, size: 12, get: x => x.g.n }, { head: 'ترتيب القرعة', headSize: 10, w: 11, size: 12, get: x => turnIn(c, x.g.s, x.g.keys, x.r.k) }, { head: 'الاسم', w: 38, size: 12, align: 'r', pad: 6, whole: true, get: x => x.r.n }, { head: 'الشريحة', w: 21, size: 10.5, ltr: true, get: x => chips(x.r).join('\n') }, { head: 'الجوال', w: 21, size: 12.5, ltr: true, get: x => String(x.r.p || '--').replace(/^\+?974(?=\d{8}$)/, '') }];
  const o = { date: dateText(today()), name: '', noun: '', cols };
  return { rows, o, groups: [{ title: 'المتأهلون في هدد التحدي', tab: 'المتأهلون', ...(ui.every ? {} : { badge: { label: dateText(day), n: '' } }), rows, foot: `عدد المتأهلين: ${rows.length}` }] };
}
let ready = null; // the files made for sharing; a phone only shares files that exist when the button is tapped
function kassPage() {
  const day = ui.kass ||= inFestival(nextDay(workday())), before = nextDay(day, -1), races = dayFiles(day), plan = races.length && withPlan() ? planSheet(day).groups : [], files = [...plan.length ? [{ title: 'جدول المهرجان', name: `جدول المهرجان ${YEAR}`, groups: plan, pages: sheetPages('tala', 'names', plan, {}) }] : [], ...races], sheets = files.flatMap(f => f.groups), pages = files.flatMap(f => f.pages), phones = kassPhones(before);
  const b = `جوالات متأهلي هدد التحدي ${ui.every ? '' : dayName(before) + ' '}${YEAR}`, phonePages = phones.rows.length ? sheetPages('hadad', 'names', phones.groups, phones.o) : [];
  const makePdf = pdfFile;
  const makeXlsx = async (groups, o, p, name) => new File([await (await office()).sheetsXlsx(await lib('exceljs.min.js', 'ExcelJS'), 'hadad', 'names', groups, o, planOf(groups, p))], fileSafe(name) + '.xlsx', { type: XLSX });
  // A page knows its group by its place in the file, so the file of one competition counts its groups from its own first.
  const excel = f => makeXlsx(f.groups, {}, sheetPages('tala', 'names', f.groups, {}), f.name), pdfs = files.map(f => ['PDF', () => makePdf(f.pages, f.name)]), books = files.map(f => ['إكسل', () => excel(f)]);
  const calls = phones.rows.length ? [['جوالات PDF', () => makePdf(phonePages, b)], ['جوالات إكسل', () => makeXlsx(phones.groups, phones.o, phonePages, b)]] : [], jobs = [...pdfs, ...books, ...calls];
  const save1 = async make => { const f = await make(); download(f.name, f); }, saveAll = async list => { const made = []; for (const [, make] of list) made.push(await make()); await downloadAll(made); }, stamp = JSON.stringify([today(), day, ui.every, sheets.map(g => [g.tab, g.rows.map(r => r.v || [r.day, r.am.map(x => x.text), r.pm.map(x => x.text)])]), phones.rows.map(x => x.r.v)]), done = ready?.stamp === stamp && ready.files;
  return [h('div', { class: 'head' }, h('h1', {}, 'ملفات قناة الكأس')), dayStrip(festDays(), day, d => { ui.kass = d; render(); }, d => onDay(d).length ? '' : 'off'),
    h('section', { class: 'card' }, h('h2', { class: 'day-head' }, `كشوف ${dateText(day)}`),
      jobs.length > 0 && !handheld ? laptopSend(jobs, `كشوف مسابقات ${dateText(day)}`)
        : h('div', { class: 'row' }, !done ? button('تجهيز كل الملفات للإرسال', async () => { const files = []; for (const [, make] of jobs) files.push(await make()); ready = { stamp, files }; render(); }, 'btn gold big')
        : button(`إرسال ${plural(done.length, 'ملف واحد', 'ملفين', 'ملفات', 'ملف')}`, () => sendFiles(done), 'btn gold big')),
      h('h3', {}, 'كشوف المسابقات'), files.length ? [planCheck(), fileList(files, f => [button('PDF', () => pdf(f.pages, f.name), 'btn small'), button('إكسل', () => save1(() => excel(f)), 'btn ghost small')], [button('PDF للكل', () => saveAll(pdfs), 'btn small'), button('إكسل للكل', () => saveAll(books), 'btn ghost small')])] : h('p', { class: 'note' }, 'ما في مجموعات محددة لهذا اليوم. أضفها من تحت مرة واحدة، والكشوف تطلع لوحدها.'),
      h('h3', {}, 'جوالات المتأهلين في هدد التحدي'), pick('أي متأهلين', [['', `يوم ${short(before)}`], ['all', 'كل المتأهلين حتى الآن']], ui.every ? 'all' : '', v => { ui.every = !!v; render(); }),
      phones.rows.length ? [h('p', {}, `عدد المتأهلين: ${phones.rows.length}`), h('div', { class: 'row exports' }, calls.map(([t, make]) => button(t.replace('جوالات ', ''), () => save1(make))))] : h('p', { class: 'note' }, 'ما في متأهلين مسجلين. يطلعون هنا أول ما تدخل نتائج هدد التحدي.')),
    daySchedule(day, `مسابقات ${dateText(day)}`), ...pages.length ? preview([...pages, ...phonePages]) : phonePages.length ? preview(phonePages) : []];
}

// ---------- transfers of ownership: those recorded before the site, then those made here
const dayMonth = s => s.slice(0, 10).split('-').reverse().map(Number).join('-');
function transfers() {
  const mine = ownMoves().map(m => ({ ...m, day: m.day || new Date(+new Date(m.at) + 3 * 36e5).toISOString(), own: m }));
  return [...DATA.transfers || [], ...mine.reverse()].filter(m => !ui.moves || DATA.comps.find(c => c.name === m.comp).kind === ui.moves);
}
// Where the bird of a transfer stands in the draw. The transfers made before the site name the bird by its chip or ring.
function drawPlace(m) {
  const both = m.k ? DATA.comps.filter(x => x.full.some(r => r.k === m.k)) : []; if (both.length > 1 && !m.one) return both.map(x => drawPlace({ ...m, comp: x.name, one: true })).join('\n');
  const c = DATA.comps.find(x => x.name === m.comp), r = c.full.find(x => m.k ? x.k === m.k : m.chip ? chips(x).includes(m.chip) : x.r === m.ring), d = drawOf(c, 'main'), at = r && d && placeIn(orderOf(c, 'main'), r.k, d);
  return nice(c) + (at ? `\n${d.groups.length > 1 ? `${d.label} ${at[0]}\n` : ''}الترتيب ${at[1]}` : '');
}
// A request to move a bird to a buyer: the bird by its chip, then the buyer by name or personal number, or as someone new.
const placeOf = (c, k) => { const at = drawOf(c, 'main') && placeIn(orderOf(c, 'main'), k, drawOf(c, 'main')), d = drawOf(c, 'main'); return at ? `${d.groups.length > 1 ? `${d.label} ${at[0]}، ` : ''}الترتيب ${at[1]}` : 'بدون ترتيب في القرعة'; };
const facts = (c, r) => usedCols(c).map(([t, i]) => [t, visible(r, t, r.v[i])]).filter(([t, v]) => v && !(t === 'اسم الفريق' && v === r.n));
function dealCard() {
  const st = ui.deal ||= { q: '', keys: [] }, box = h('div', { class: 'deal' }), list = directory(DATA.comps, [...transfersAll(), ...Object.values(sealed.teams).filter(x => !x.gone).map(x => ({ to: { n: x.t, t: x.t, o: x.o, id: x.id, p: x.p } }))]);
  const again = () => { ui.deal = { q: '', keys: [] }; render(); }, paint = () => box.replaceChildren(...parts().flat().filter(Boolean));
  // Leaves a request that isn't recorded yet. Nothing has been saved, so it only asks when a buyer was already filled in.
  const cancel = async () => { if (st.to && !await ask({ title: 'إلغاء طلب نقل الملكية', body: 'ينشال الطلب اللي تعبيه الآن. ما انسجل شيء، والطير يبقى باسم مالكه الحالي.', yes: 'إلغاء الطلب', no: 'رجوع للطلب', danger: true })) return; again(); scrollTo(0, 0); toast('انلغى الطلب وما انسجل شيء'); };
  const find = (props, look) => { const out = h('div', { class: 'cards' }), input = h('input', { type: 'search', autocomplete: 'off', ...props, oninput: e => look(e.target.value, out), onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); look(e.target.value, out, true); } } }); look(props.value || '', out); return [input, out]; };
  const birds = () => st.keys.map(k => { const [c, r] = recordOf(k) || []; return r && { k, r, c, comps: compsOf(k) }; }).filter(Boolean);
  const chooseBird = () => {
    const [input, out] = find({ value: st.q, placeholder: 'رقم الشريحة، أو آخر 5 أرقام منها، أو الحجل', 'aria-label': 'بحث عن الطير', dir: 'auto' }, (q, out, enter) => {
      st.q = q; const hits = findBirds(DATA.comps, q), whole = hits.length === 1 && (enter || hits[0].rank === 0);
      if (whole) { st.keys = [hits[0].k]; return queueMicrotask(paint); }
      const picked = new Set(st.many || []), next = h('button', { type: 'button', class: 'btn', disabled: !picked.size, onclick: () => { st.keys = [...picked]; st.many = null; paint(); } }, 'متابعة');
      out.replaceChildren(...hits.length > 1 ? [h('p', { class: 'note' }, `لقيت ${birdsText(hits.length)}. اختر الطير، أو أكثر من واحد لو ينتقلون كلهم لنفس المشتري.`)] : [],
        ...hits.slice(0, 20).map(x => h('button', { type: 'button', class: 'record', 'aria-pressed': hits.length > 1 ? String(picked.has(x.k)) : null, onclick: e => { if (hits.length === 1) { st.keys = [x.k]; return paint(); } picked.has(x.k) ? picked.delete(x.k) : picked.add(x.k); st.many = [...picked]; e.currentTarget.setAttribute('aria-pressed', String(picked.has(x.k))); next.disabled = !picked.size; } },
          h('b', {}, x.r.n), h('span', {}, x.comps.map(c => `${nice(c)}، ${placeOf(c, x.k)}`).join(' · ')), h('small', {}, [x.r.c, x.r.r].filter(Boolean).map((t, i) => [i ? ' · ' : '', h('bdi', {}, t)])), h('i', {}, 'اختيار'))),
        ...hits.length > 1 ? [h('div', { class: 'row' }, next)] : hits.length ? [] : [h('p', { class: 'muted' }, q.trim().length < 4 ? 'اكتب 4 أرقام على الأقل' : 'ما لقيت طير بهذا الرقم. تأكد من الشريحة أو جرب الحجل.')]);
    });
    return step(1, 'الطير', false, input, out);
  };
  const theBird = () => step(1, 'الطير وبيانات المالك الحالي', true, ...birds().map(x => h('div', { class: 'deal-side' }, h('b', {}, x.r.n), h('p', { class: 'muted' }, x.comps.map(c => `${nice(c)}، ${placeOf(c, x.k)}`).join(' · ')), h('dl', {}, facts(x.c, x.r).map(([t, v]) => [h('dt', {}, t), h('dd', {}, h('bdi', {}, v))])))),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn ghost small', onclick: () => { st.keys = []; st.q = ''; paint(); } }, 'تغيير الطير')));
  const take = x => { st.to = x ? { key: x.key, team: x.team, name: x.name, owner: x.owner[0] || '', id: x.id[0] || '', p: x.p[0] || '', nat: x.nat[0] || '', born: x.born[0] || '', no: x.no[0] || '' } : fresh(st.who || ''); paint(); };
  const fresh = q => { const d = q.replace(/\s/g, ''), digits = /^[\d٠-٩]+$/.test(d); return { key: '', team: !digits && q.trim().startsWith('فريق'), name: digits ? '' : q.trim(), owner: '', id: digits && d.length > 8 ? tidy('الشخصي', d) : '', p: digits && d.length === 8 ? tidy('الجوال', d) : '', nat: '', born: '', no: '' }; };
  const chooseBuyer = () => {
    const [input, out] = find({ value: st.who || '', placeholder: 'الاسم أو الفريق أو الرقم الشخصي', 'aria-label': 'بحث عن المشتري', dir: 'auto' }, (q, out) => {
      st.who = q; const hits = findPeople(list, q);
      out.replaceChildren(...hits.slice(0, 12).map(x => h('button', { type: 'button', class: 'record', onclick: () => take(x) }, h('b', {}, x.name), h('span', {}, x.birds.length ? `${birdsText(x.birds.length)} باسمه` : 'من كشف نقل الملكية'), h('small', {}, [x.id[0], x.p[0], x.nat[0]].filter(Boolean).map((t, i) => [i ? ' · ' : '', h('bdi', {}, t)])), h('i', {}, 'اختيار'))),
        hits.length > 12 ? h('p', { class: 'muted' }, `أول 12 من ${hits.length}، اكتب أكثر لتضييق البحث`) : '', q.trim().length > 1 ? h('p', { class: hits.length ? 'muted' : 'note' }, hits.length ? 'مو موجود في القائمة؟' : 'ما لقيته مسجل. أضفه كمشارك جديد.') : '',
        q.trim().length > 1 ? h('div', { class: 'row' }, h('button', { type: 'button', class: hits.length ? 'btn ghost' : 'btn gold', onclick: () => take(null) }, 'إضافة مشارك جديد')) : '');
    });
    return step(2, 'المشتري', false, input, out);
  };
  const theBuyer = () => {
    const x = st.to, known = list.find(y => y.key === x.key), warn = h('div', {}), inputs = {};
    const field = (k, label, props = {}, more = []) => h('label', {}, label, inputs[k] = h('input', { value: x[k], autocomplete: 'off', dir: 'auto', ...props, oninput: e => { x[k] = tidy(props.inputMode ? 'الجوال' : '', e.target.value); check(); } }), more.length > 1 && h('small', {}, 'مسجل له أيضًا: ', more.slice(0, 4).filter(v => v !== x[k]).map((v, i) => [i ? '، ' : '', h('button', { type: 'button', class: 'link', onclick: () => { x[k] = v; paint(); } }, h('bdi', {}, v))])));
    const check = () => { const twin = x.key ? null : samePerson(list, x)[0]; warn.replaceChildren(...twin ? [h('div', { class: 'note' }, h('p', {}, twin.name === x.name || !x.id || !twin.id.includes(x.id) ? `${twin.name} مسجل من قبل.` : `الرقم الشخصي هذا مسجل باسم ${twin.name}.`), h('button', { type: 'button', class: 'btn small', onclick: () => take(twin) }, 'خذ بياناته'))] : []); };
    const card = step(2, known ? 'المشتري' : 'المشتري، مشارك جديد', !!known, known ? '' : pick('نوع المشارك', [['', 'شخص'], ['team', 'فريق']], x.team ? 'team' : '', v => { x.team = !!v; paint(); }),
      h('div', { class: 'fields' }, known ? h('div', { class: 'deal-name' }, h('span', {}, x.team ? 'اسم الفريق' : 'الاسم'), h('b', {}, x.name)) : field('name', x.team ? 'اسم الفريق' : 'الاسم الكامل'), !known && x.team && field('owner', 'مالك الفريق (ما يظهر في الكشوف)'),
        field('id', 'الرقم الشخصي', { inputMode: 'numeric', dir: 'ltr' }, known?.id), field('p', 'الجوال', { inputMode: 'numeric', dir: 'ltr' }, known?.p), field('nat', 'الجنسية', { list: 'nats' }), h('datalist', { id: 'nats' }, [...new Set(list.flatMap(y => y.nat))].sort().map(v => h('option', { value: v })))), warn,
      known?.birds.length ? h('details', {}, h('summary', {}, `طيوره المسجلة (${known.birds.length})`), h('ul', { class: 'log' }, known.birds.slice(0, 40).map(([c, r]) => h('li', {}, h('span', {}, `${nice(c)}، ${placeOf(c, r.k)} `, h('small', {}, h('bdi', {}, chips(r).join(' / ') || r.r || ''))))))) : '',
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn ghost small', onclick: () => { st.to = null; paint(); } }, 'تغيير المشتري')));
    check(); return card;
  };
  const finish = () => step(3, 'المراجعة والتسجيل', false, h('div', { class: 'fields' }, h('label', {}, 'تاريخ النقل', h('input', { type: 'date', value: st.day ||= today(), max: today(), onchange: e => { st.day = e.target.value || today(); } }))), h('div', { class: 'row' }, button('مراجعة وتسجيل النقل', async () => { await sell(birds(), st); }, 'btn gold big'), button('طباعة الطلب', () => { const x = st.to; if (!x.name.trim()) throw new Error(x.team ? 'اكتب اسم الفريق' : 'اكتب اسم المشتري'); requestOf(birds().map(b => ({ day: st.day, comp: b.c.name, k: b.k, chip: chips(b.r).join(' / '), ring: b.r.r || '', from: personOf(b.c, b.r.v), to: { n: x.name, t: x.team ? x.name : '', id: x.id, p: x.p, nat: x.nat } }))); }, 'btn ghost'), button('إلغاء الطلب', cancel, 'btn stop')));
  const done = () => [h('section', { class: 'card' }, h('h2', {}, 'انسجل نقل الملكية'), ...st.done.map(m => h('p', {}, h('bdi', {}, m.chip || m.ring), ': من ', h('b', {}, m.from.n), ' إلى ', h('b', {}, m.to.n))), h('p', { class: 'muted' }, 'دخل في كشف نقل الملكية تحت، وفي كشوف المسابقة بنفس مكانه في القرعة.'),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn gold', onclick: again }, 'طلب نقل ثاني'), button('طباعة الطلب', () => requestOf(st.done), 'btn'), button('مشاركة نصًا', () => shareText(st.done.map(m => [`نقل ملكية ${YEAR}`, `التاريخ: ${dayMonth(m.day)}`, `المسابقة: ${drawPlace(m).replace(/\n/g, '، ')}`, `الشريحة أو الحجل: ${m.chip || m.ring}`, `من: ${m.from.n}`, `إلى: ${m.to.n}`].join('\n')).join('\n\n')), 'btn ghost'), button('تراجع عن النقل', () => undoDeal(...st.done), 'btn ghost')))];
  const parts = () => st.done ? done() : [h('div', { class: 'row between' }, h('h2', {}, 'طلب نقل ملكية'), st.keys.length ? button('إلغاء الطلب', cancel, 'btn stop small') : ''), birds().length ? theBird() : chooseBird(), birds().length ? st.to ? theBuyer() : chooseBuyer() : null, birds().length && st.to ? finish() : null];
  paint(); return box;
}
// The request itself on paper: one for a seller and a buyer with all the birds that moved between them in the same request.
const moveDay = m => (m.day || new Date(+new Date(m.at) + 3 * 36e5).toISOString()).slice(0, 10), pairOf = m => [m.at || '', moveDay(m), m.from.t || m.from.n, m.to.t || m.to.n].join('|');
function requestPages(moves) {
  const party = x => ({ name: x.t || x.n || '', id: x.id || '', p: String(x.p || '').replace(/^\+?974(?=\d{8}$)/, ''), nat: x.nat || '' });
  const bird = m => {
    const c = DATA.comps.find(x => x.name === m.comp), r = c.full.find(x => m.k ? x.k === m.k : m.chip ? chips(x).includes(m.chip) : x.r === m.ring), all = r ? DATA.comps.filter(x => x.full.some(y => y.k === r.k)) : [c], ring = m.ring || r?.r || '';
    return { where: all.map(x => `${nice(x)}${r && drawOf(x, 'main') ? `، ${placeOf(x, r.k)}` : ''}`), chip: m.chip || (r ? chips(r).join(' / ') : ''), ring: ring === m.chip ? '' : ring };
  };
  const sets = new Map(); for (const m of moves) sets.set(pairOf(m), [...sets.get(pairOf(m)) || [], m]);
  return [...sets.values()].flatMap(l => transferForm({ day: dateText(moveDay(l[0])), issued: dateText(today()), noun: l.every(m => DATA.comps.find(c => c.name === m.comp).kind === 'saluki') ? 'سلوقي' : 'طير', from: party(l[0].from), to: party(l[0].to), birds: l.map(bird) }));
}
function requestOf(moves) {
  const pages = () => requestPages(moves), title = `طلب نقل ملكية من ${moves[0].from.t || moves[0].from.n} إلى ${moves[0].to.t || moves[0].to.n} ${YEAR}`.replace(/[\\/:*?"<>|_]+/g, ' ');
  const d = h('dialog', { class: 'ask wide team-form' }, h('h2', {}, 'طلب نقل ملكية'), h('div', { class: 'row' }, button('طباعة', () => { const p = pages(); d.close(); return print(p); }, 'btn big'), button('PDF', () => pdf(pages(), title), 'btn ghost'), waButton(() => [pages(), title]), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إغلاق')),
    ...pages().map(p => { const s = h('div', { class: 'sheet' }); s.innerHTML = toSvg(p); return s; }));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
// A transfer recorded on this device stays in its own list after it is published with the data, and counts once.
const published = m => (DATA.transfers || []).some(t => t.comp === m.comp && t.day >= moveDay(m) && (t.chip ? t.chip === m.chip : t.ring === m.ring) && (t.to.id && t.to.id === m.to.id || (t.to.t || t.to.n) === (m.to.t || m.to.n)));
const ownMoves = () => sealed.moves.filter(m => !published(m)), transfersAll = () => [...DATA.transfers || [], ...ownMoves()];
// What the buyer already has near the bird in every draw it stands in.
function meets(c, k, v) {
  const rows = c.rows.map(r => r.k === k ? { ...r, v, ...derive(c.kind, c.cols, v) } : r), P = crowdWith(c, rows), me = P.of.get(k), name = new Map(rows.map(r => [r.k, r.n])), out = [];
  for (const s of stagesOf(c)) {
    const d = drawOf(c, s); if (!d) continue; const g = d.groups.findIndex(x => x.includes(k)); if (g < 0) continue;
    const near = d.groups[g].map((x, i) => [x, i]).filter(([x]) => x !== k && P.of.has(x) && (P.of.get(x) === me || P.kin[me].has(P.of.get(x)))), at = d.groups[g].indexOf(k), where = `${nice(c)}${s === 'main' ? '' : ` (${STAGE[s]})`}`;
    for (const [x, i] of near) { const gap = Math.abs(i - at) - 1; if (d.groups.length < 2 && gap >= BETWEEN) continue; const who = P.of.get(x) === me ? 'للمشتري طير ثاني' : `قريب للمشتري، ${name.get(x)}،`; out.push(d.groups.length > 1 ? `${where}: ${who} في نفس المجموعة ${g + 1}، الترتيب ${numberOf(d.seats, g + 1, i)}` : `${where}: ${who} قريب منه في الترتيب ${i + 1}، وبينهم ${gap ? birdsText(gap) : 'صفر'}`); }
  }
  return out;
}
async function sell(list, st) {
  const x = st.to; if (!x.name.trim()) throw new Error(x.team ? 'اكتب اسم الفريق' : 'اكتب اسم المشتري');
  const jobs = list.map(b => { const v = [...b.r.v], cols = boughtBy(b.c, x).filter(([, i, to]) => (b.r.v[i] || '') !== to); for (const [, i, to] of cols) v[i] = to;
    const from = personOf(b.c, b.r.v), n = b.c.cols.findIndex(t => /^(ال)?ملاحظات$/.test(t)); if (n >= 0) { const note = [`نقل ملكية من ${from.n} بتاريخ ${dateText(st.day || today())}`, b.r.v[n]].filter(Boolean).join('. '); v[n] = note; cols.push([b.c.cols[n], n, note]); }
    return { ...b, v, cols, from, to: personOf(b.c, v) }; });
  const own = jobs.filter(j => j.from.n === j.to.n); if (own.length) throw new Error(`الطير مسجل باسم ${own[0].to.n} من الأساس`);
  const soft = [!x.id && 'الرقم الشخصي للمشتري فاضي', x.id && /^\d+$/.test(x.id) && x.id.length !== 11 && 'الرقم الشخصي ليس 11 رقمًا', !x.p && 'جوال المشتري فاضي'].filter(Boolean), close = jobs.flatMap(j => j.comps.flatMap(c => meets(c, j.k, j.v)));
  const locked = jobs.some(j => j.comps.some(c => drawOf(c, 'main')?.approved));
  const lines = jobs.map(j => h('div', { class: 'deal-sum' }, h('p', {}, h('b', {}, j.from.n), ' ← ', h('b', {}, j.to.n)), h('small', {}, h('bdi', {}, j.r.c || j.r.r || ''), ' · ', j.comps.map(c => `${nice(c)}، ${placeOf(c, j.k)}`).join(' · '))));
  if (!await ask({ title: 'تسجيل نقل الملكية', body: [...lines, h('p', { class: 'muted' }, `مكان الطير في القرعة ${locked ? 'المعتمدة ' : ''}ما يتغير. الكشوف المطبوعة قبل النقل تحتاج إعادة طباعة.`), ...[...close, ...soft].length ? [h('ul', { class: 'found' }, [...close, ...soft].map(t => h('li', {}, t)))] : []], yes: close.length || soft.length ? 'تسجيل رغم التنبيه' : 'تسجيل النقل' })) return;
  const at = new Date().toISOString(), moves = jobs.map(j => ({ at, by: me.name, day: st.day || today(), comp: j.c.name, k: j.k, no: j.r.no, chip: chips(j.r).join(' / '), ring: j.r.r || '', from: j.from, to: j.to, was: Object.fromEntries(j.cols.map(([col, i]) => [col, j.r.v[i] || ''])), now: Object.fromEntries(j.cols.map(([col,, to]) => [col, to])) }));
  await saveSealed(s => { for (const j of jobs) for (const [col, i, to] of j.cols) change(s, j.r, col, i, to, at); s.moves.unshift(...moves); });
  ui.deal = { q: '', keys: [], done: moves }; render(); scrollTo(0, 0); toast('انسجل نقل الملكية');
}
async function undoDeal(...list) {
  const jobs = list.map(m => { const [c, r] = recordOf(m.k) || []; if (!r || Object.entries(m.now).some(([col, v]) => (r.v[c.cols.indexOf(col)] || '') !== v)) throw new Error('بيانات الطير تغيرت بعد النقل. عدلها من «البيانات»'); return { m, c, r }; });
  if (!await ask({ title: 'التراجع عن نقل الملكية', body: jobs.map(j => `يرجع الطير باسم ${j.m.from.n} بكل بياناته السابقة، وينشال من كشف نقل الملكية.`), yes: 'تراجع' })) return;
  const at = new Date().toISOString();
  await saveSealed(s => { for (const { m, c, r } of jobs) { for (const [col, v] of Object.entries(m.was)) change(s, r, col, c.cols.indexOf(col), v, at); s.moves = s.moves.filter(y => y.at !== m.at || y.k !== m.k); } });
  ui.deal = null; render(); toast('رجع الطير لمالكه السابق');
}
function movesPage() {
  const all = transfersAll(), rows = transfers(), kinds = [['', 'الكل'], ['hadad', 'هدد التحدي'], ['tala', 'الطلع'], ['dawo', 'الدعو'], ['saluki', 'السلوقي']], label = kinds.find(([k]) => k === (ui.moves || ''))[1];
  const who = x => [x.t || x.n, [ui.ids !== false && x.id, x.p.replace(/^\+?(974(?=\d{8}$))?/, '')].filter(Boolean).join(' · ')].filter(Boolean).join('\n');
  const cols = [{ head: 'م', w: 5, pad: 2, size: 11, bold: false, get: (r, i) => i + 1 }, { head: 'المسابقة والترتيب في القرعة', headSize: 10, w: 20, size: 11, get: r => drawPlace(r) }, { head: 'الشريحة أو الحجل', w: 19, size: 10.5, ltr: true, get: r => r.chip || r.ring }, { head: 'المالك السابق', w: 26, size: 11, get: r => who(r.from) }, { head: 'المالك الجديد', w: 26, size: 11, get: r => who(r.to) }, { head: 'تاريخ النقل', headSize: 9.5, w: 12, size: 10.5, get: r => dayMonth(r.day) }];
  const o = { date: dateText(today()), name: '', noun: '', cols }, groups = [{ title: 'كشف نقل الملكية', tab: 'نقل الملكية', ...(ui.moves ? { badge: { label, n: '' } } : {}), rows, foot: `الإجمالي: ${rows.length}` }], name = `كشف نقل الملكية${ui.moves ? ' ' + label : ''} ${YEAR}`, pages = rows.length && sheetPages('tala', 'names', groups, o);
  return [h('div', { class: 'head' }, h('h1', {}, 'نقل الملكية')), !me.staff && dealCard(),
    h('section', { class: 'card' }, h('h2', {}, 'كشف نقل الملكية'), pick('المسابقة', kinds, ui.moves || '', v => { ui.moves = v; render(); }),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.ids !== false, onchange: e => { ui.ids = e.target.checked; render(); } }), 'إظهار الرقم الشخصي'),
      rows.length ? exportsRow('tala', 'names', groups, o, pages, name) : h('p', { class: 'note' }, 'ما في نقل ملكية مسجل هنا.')),
    ...rows.length ? preview(pages) : [],
    rows.length > 0 && h('section', { class: 'card' }, h('h2', {}, 'سجل نقل الملكية'), h('ul', { class: 'log' }, [...rows].reverse().map(r => h('li', {}, h('span', {}, h('b', {}, r.from.t || r.from.n), ' إلى ', h('b', {}, r.to.t || r.to.n), h('small', {}, ` ${[r.chip || r.ring, dateText(r.day.slice(0, 10))].join('، ')}`)), button('طباعة الطلب', () => requestOf(all.filter(m => pairOf(m) === pairOf(r))), 'btn ghost small'), me.staff || !r.own ? null : r.now ? button('تراجع عن النقل', () => undoDeal(r.own), 'btn ghost small') : button('شيله من الكشف', async () => { if (await ask({ title: 'شيل النقل من الكشف', body: 'ينشال السطر من كشف نقل الملكية فقط، واسم المالك الحالي ما يتغير.', yes: 'شيله' })) { await saveSealed(s => { s.moves = s.moves.filter(m => m.at !== r.at || m.k !== r.k); }); render(); } }, 'btn ghost small')))))];
}

// ---------- what is missing or does not agree, in every competition at once
function reviewPage() {
  const all = findings(DATA.comps, { checks, nice }), red = all.filter(x => x.bad), kinds = [['', 'الكل'], ['bad', 'متعارض'], ['miss', 'ناقص']], on = ui.review || '', list = all.filter(x => !on || (on === 'bad') === x.bad), n = l => l.reduce((s, x) => s + x.items.length, 0);
  const cols = [{ head: 'م', w: 6, pad: 2, size: 11, bold: false, get: (r, i) => i + 1 }, { head: 'المشارك', w: 34, size: 11.5, align: 'r', pad: 5, get: x => x.name }, { head: 'المسابقة', w: 22, size: 10.5, get: x => x.where }, { head: 'الطلب', w: 14, size: 10.5, ltr: true, get: x => x.no }, { head: 'التفاصيل', w: 32, size: 10.5, get: x => x.text || '--' }];
  const o = { date: dateText(today()), name: '', noun: '', cols }, groups = list.map(x => ({ title: x.title, tab: x.title, rows: x.items, foot: `العدد: ${x.items.length}` })), name = `مراجعة البيانات ${YEAR}`;
  const one = x => { let shown = 0; const ul = h('ul', { class: 'log' }), more = h('button', { type: 'button', class: 'btn ghost wide' }), add = () => { for (const i of x.items.slice(shown, shown + 30)) ul.append(h('li', {}, h('span', {}, h('b', {}, i.name), h('small', { class: 'lines' }, [i.where, i.no && `طلب ${i.no}`].filter(Boolean).join(' · ')), i.text && h('small', { class: 'lines' }, h('bdi', {}, i.text))), button('تعديل', () => { const [c, r] = [i.c, byKey.get(i.c.name).get(i.k)]; if (r) editRecord(r, c); }, 'btn ghost small'))); shown += 30; more.hidden = shown >= x.items.length; more.textContent = `عرض المزيد (${x.items.length - shown})`; }; more.onclick = add; add();
    return h('details', { class: `card find-${x.bad ? 'bad' : 'miss'}`, ontoggle: e => { (ui.opened ||= new Set())[e.target.open ? 'add' : 'delete'](x.title); }, open: ui.opened?.has(x.title) }, h('summary', {}, `${x.title} (${x.items.length})`), x.note && h('p', { class: 'muted' }, x.note), ul, more); };
  return [h('div', { class: 'head' }, h('h1', {}, 'تدقيق البيانات')),
    h('section', { class: 'card' }, h('p', {}, 'الأحمر بيانات متعارضة، والأصفر بيانات ناقصة. ما يتغير شيء لوحده، التعديل منك.'), h('div', { class: 'tally' }, h('div', { class: 'red' }, h('b', {}, n(red)), h('span', {}, 'متعارض')), h('div', { class: 'yellow' }, h('b', {}, n(all) - n(red)), h('span', {}, 'ناقص'))), pick('النوع', kinds, on, v => { ui.review = v; render(); }),
      list.length ? h('div', { class: 'row exports' }, button('طباعة', () => print(sheetPages('tala', 'names', groups, o)), 'btn big'), button('PDF', () => pdf(sheetPages('tala', 'names', groups, o), name)), waButton(() => [sheetPages('tala', 'names', groups, o), name]), button('إكسل', async () => { const pages = sheetPages('tala', 'names', groups, o); download(name + '.xlsx', await (await office()).sheetsXlsx(await lib('exceljs.min.js', 'ExcelJS'), 'tala', 'names', groups, o, planOf(groups, pages)), XLSX); })) : h('p', { class: 'note' }, 'ما في شيء يحتاج مراجعة.')),
    ...list.map(one)];
}

// ---------- the teams, their owners and their entries
const SORTS = ['الطيور', 'السلقان', 'الطيور والسلقان'], teamCard = (x, why) => h('div', { class: 'team-is' }, h('b', {}, x.t), why && h('span', {}, why), h('span', {}, `المسؤول: ${x.o || 'غير مسجل'}`), h('span', {}, 'الجوال: ', h('bdi', { dir: 'ltr' }, [x.p, ...x.more].filter(Boolean).join(' / ') || 'غير مسجل')), h('span', {}, `المشاركات: ${x.n.map(v => v.join(' ')).join('، ') || 'لا يوجد'}`));
const saidName = s => { const t = tidy('', s); return !t || /^فريق(\s|$)/.test(t) || !/[\u0621-\u064a]/.test(t) ? t : `فريق ${t}`; };
// Adding a team, or correcting one. A name that is here already stops the form; a close name or the same manager is said once.
function editTeam(x) {
  const all = teamsNow(), inputs = {}, box = (k, t, o = {}) => h('label', {}, t, inputs[k] = h('input', { value: x?.[k] || '', autocomplete: 'off', oninput: () => { agreed = false; look(); }, ...o })), num = { dir: 'ltr', inputMode: 'numeric' }; let agreed = false;
  const say = h('div', { class: 'team-say', role: 'alert' }), ok = h('button', { type: 'submit', class: 'btn' }), sort = h('select', {}, SORTS.map(t => h('option', { selected: t === (x?.sort || SORTS[0]) }, t))); const shut = me.staff && x?.all ? { disabled: true } : {}; inputs.more = h('input', { value: x?.more?.[0] || '', autocomplete: 'off', ...num });
  const value = () => ({ t: saidName(inputs.t.value), o: tidy('', inputs.o.value), id: tidy('الشخصي', inputs.id.value), p: tidy('الجوال', inputs.p.value).replace(/[\s-]/g, '').replace(/^\+?974(?=\d{8}$)/, ''), sort: sort.value });
  const look = () => {
    const v = value(), { same: twin, close, by } = teamLike(all, v, x?.key), soft = [...close.map(y => [y, 'اسم قريب منه']), ...by.filter(([y]) => !close.includes(y))].slice(0, 4);
    ok.disabled = !!twin; ok.textContent = agreed ? 'حفظ رغم التنبيه' : x ? 'حفظ التعديل' : 'إضافة الفريق';
    say.replaceChildren(...[twin && h('div', { class: 'team-twin' }, h('h3', {}, 'هذا الفريق مسجل من قبل'), teamCard(twin), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn ghost small', onclick: () => { d.close(); editTeam(twin); } }, 'فتح بيانات الفريق المسجل'))),
      !twin && soft.length > 0 && h('div', { class: 'team-near' }, h('h3', {}, close.length ? 'تأكد، فيه فريق اسمه قريب أو له نفس المسؤول' : 'المسؤول عنده فريق ثاني'), soft.map(([y, why]) => teamCard(y, why)))].filter(Boolean)); return { v, twin, soft };
  };
  const wrong = t => { say.prepend(h('p', { class: 'note bad' }, t)); };
  const form = h('form', { method: 'dialog' }, h('h2', {}, x ? `تعديل ${x.t}` : 'إضافة فريق'), h('div', { class: 'fields' }, box('t', 'اسم الفريق', { dir: 'auto', placeholder: 'مثال: فريق الريان', ...shut }), box('o', 'المسؤول عن الفريق', { dir: 'auto', ...shut }), box('id', 'الرقم الشخصي', num), box('p', 'الجوال', { ...num, inputMode: 'tel' }), h('label', {}, 'جوال ثاني (اختياري)', inputs.more), h('label', {}, 'مشاركات الفريق', sort), say),
    x?.all ? h('p', { class: 'muted' }, `التعديل يتغير في مشاركات الفريق (${x.all}) لوحده. الكشوف تبقى باسم الفريق فقط.`) : '',
    h('div', { class: 'row end' }, ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إلغاء'), x?.added && !x.all && !me.staff && h('button', { type: 'button', class: 'btn ghost remove', onclick: async () => { if (!await ask({ title: `حذف ${x.t}`, body: 'الفريق ما عنده مشاركات. ينشال من الكشف.', yes: 'حذف', danger: true })) return; const at = new Date().toISOString(); await saveSealed(s => { s.teams[x.key] = { ...s.teams[x.key], gone: at, at }; }); d.close(); render(); } }, 'حذف الفريق')));
  const d = h('dialog', { class: 'ask wide' }, form);
  form.addEventListener('submit', async e => {
    e.preventDefault(); const { v, twin, soft } = look(); if (twin) return;
    if (!v.t.replace(/^فريق\s*/, '')) { wrong('اكتب اسم الفريق'); return inputs.t.focus(); } if (!v.o) { wrong('اكتب اسم المسؤول عن الفريق'); return inputs.o.focus(); }
    if (soft.length && !agreed && (!x || v.t !== x.t || v.o !== x.o)) { agreed = true; look(); return; }
    ok.disabled = true; const at = new Date().toISOString(), key = x?.key || `n|${at}`, more = [tidy('الجوال', inputs.more.value), ...(x?.more || []).slice(1)].filter(Boolean), was = x || {}, diff = [['اسم الفريق', was.t, v.t], ['المسؤول', was.o, v.o], ['الرقم الشخصي', was.id, v.id], ['الجوال', was.p, v.p], ['جوال ثاني', (was.more || []).join(' / '), more.join(' / ')]].filter(([, a, b]) => (a || '') !== (b || ''));
    if (x && !diff.length && v.sort === x.sort) return d.close();
    await saveSealed(s => {
      const old = s.teams[key] || {}; s.teams[key] = { ...old, ...v, more, at, by: me.name, hist: [...old.hist || [], { at, by: me.name, k: key, ...(x ? { diff } : { col: 'جديد' }) }] };
      if (!x) return; const done = new Set();
      for (const c of DATA.comps) for (const r of c.rows) if (r.t === x.t && !done.has(r.k)) { done.add(r.k); for (const [col, to] of teamEdits(c, r, x, v)) change(s, r, col, c.cols.indexOf(col), to, at); }
    });
    d.close(); render(); toast(x ? 'انحفظت بيانات الفريق' : 'انضاف الفريق'); if (!x) formOf(teamsNow().find(y => y.key === key));
  });
  d.addEventListener('close', () => d.remove()); document.body.append(d); look(); say.replaceChildren(); d.showModal(); if (!x) inputs.t.focus();
}
// The team's form for the society: seen first, then printed or saved. Without a team it is empty, to be written by hand.
function formOf(x) {
  const title = x ? `استمارة ${x.t} ${YEAR}` : `استمارة تسجيل فريق ${YEAR}`;
  const day = h('input', { type: 'date', value: today(), onchange: () => draw() }), sort = h('select', { onchange: () => draw() }, SORTS.map(t => h('option', { selected: t === (x?.sort || SORTS[0]) }, t))), sheet = h('div', { class: 'sheet' });
  const page = () => teamForm({ ...x, sort: sort.value }, day.value ? day.value.split('-').reverse().map(Number).join(' / ') : ''), draw = () => { sheet.innerHTML = toSvg(page()); };
  const d = h('dialog', { class: 'ask wide team-form' }, h('h2', {}, x ? `استمارة ${x.t}` : 'استمارة فريق فاضية'), h('div', { class: 'fields' }, h('label', {}, 'التاريخ', day), h('label', {}, 'التعهد عن', sort)), x && !(x.o && x.id && x.p) && h('p', { class: 'note' }, `ناقص: ${[!x.o && 'المسؤول', !x.id && 'الرقم الشخصي', !x.p && 'الجوال'].filter(Boolean).join('، ')}. مكانه يطلع فاضي في الاستمارة.`),
    h('div', { class: 'row' }, button('طباعة', () => { const p = page(); d.close(); return print([p]); }, 'btn big'), button('PDF', () => pdf([page()], title), 'btn ghost'), waButton(() => [[page()], title]), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إغلاق')), sheet);
  if (!x) day.value = ''; draw(); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
function teamsPage() {
  const all = teamsNow(), on = ui.teams || '', kinds = [['', 'الكل'], ['old', 'شاركت في 2026'], ['new', 'فرق جديدة']], list = all.filter(x => !on || (on === 'old') === !!x.last), old = all.filter(x => x.last).length;
  const o = { date: dateText(today()), name: '', noun: '' }, groups = teamGroups(list, ui.teamPhones !== false), name = `كشف فرق ${YEAR}`, pages = list.length && sheetPages('tala', 'names', groups, o), cards = h('div', { class: 'teams' });
  const call = p => h('a', { href: `tel:${/^\d{8}$/.test(p) ? '+974' + p : p}` }, h('bdi', {}, p));
  const look = q => { const t = fold(q).trim(), d = digits(q).replace(/\D/g, ''), hits = list.filter(x => !t || fold(`${x.t} ${x.o}`).includes(t) || d && [x.p, ...x.more].some(p => p.includes(d)));
    cards.replaceChildren(...hits.map(x => h('section', { class: 'card team' }, h('div', { class: 'row between' }, h('h2', {}, x.t), h('strong', {}, x.all)), h('p', {}, x.o || 'المالك غير مسجل'), h('p', { class: 'calls' }, [x.p, ...x.more].filter(Boolean).map(call)), h('small', {}, x.n.map(v => v.join(' ')).join('، ') || 'بدون مشاركات', ' · ', h('b', { class: x.last ? '' : 'new' }, LAST[x.last]), x.was && ` (${x.was})`), h('div', { class: 'row' }, button('تعديل البيانات', () => editTeam(x), 'btn ghost small'), button('استمارة الفريق', () => formOf(x), 'btn ghost small'))))); if (!hits.length) cards.append(h('p', { class: 'muted center' }, 'لا توجد نتائج')); };
  look(ui.teamFind || '');
  return [h('div', { class: 'head' }, h('h1', {}, 'الفرق المشاركة'), h('div', { class: 'row' }, button('إضافة فريق', () => editTeam(null), 'btn big'), button('استمارة فارغة', () => formOf(null), 'btn ghost'))),
    h('section', { class: 'card' }, h('div', { class: 'tally' }, [[all.length, 'فريق'], [old, 'شاركت في 2026'], [all.length - old, 'جديدة'], [all.reduce((s, x) => s + x.all, 0), 'مشاركة']].map(([n, t]) => h('div', {}, h('b', {}, n), h('span', {}, t)))), pick('الفرق', kinds, on, v => { ui.teams = v; render(); }),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ui.teamPhones !== false, onchange: e => { ui.teamPhones = e.target.checked; render(); } }), 'إظهار الجوالات في الكشف المطبوع'),
      list.length ? exportsRow('tala', 'names', groups, o, pages, name) : h('p', { class: 'note' }, 'ما في فرق هنا.')),
    list.length && h('label', { class: 'field' }, 'بحث في الفرق', h('input', { type: 'search', value: ui.teamFind || '', placeholder: 'اسم الفريق أو المالك أو الجوال', oninput: e => { ui.teamFind = e.target.value; look(ui.teamFind); } })), cards,
    ...list.length ? preview(pages) : []];
}

// ---------- every bird of one participant or team
const personPage = () => personView(ui.person ||= {}, { comps: () => DATA.comps, rows: allRows, matches, stagesOf, orderOf, drawOf, marksOf: official, numbers, passCount, dayOf, periodOf, nice, dateText, today, workday, year: YEAR, done: (c, s) => !!saved.results[slot(c, s)]?.done, again: () => { const y = scrollY; render(); scrollTo(0, y); }, print, pdf, waButton, preview, download, lib, office, XLSX });

// ---------- what each staff account did
const DEEDS = ['نتيجة جديدة', 'تعديل نتيجة', 'مسح نتيجة', 'تعديل بيانات', 'تبديل طير', 'نقل ملكية', 'مشارك جديد', 'مواعيد وإعدادات', 'اعتماد نتيجة', 'فريق جديد', 'تعديل فريق', 'نقل بين المجموعات', 'موعد إعادة'];
function deeds() {
  const out = [], mine = x => x.by && x.by !== 'admin', compOf = id => DATA.comps.find(c => c.name === id.split('|')[0]), title = id => { const [, st] = id.split('|'), c = compOf(id); return c ? stageWord(st || 'main') + nice(c) : id; }, full = (c, k) => c?.full.find(r => r.k === birdOf(k)), chipOf = r => r ? chips(r).join(' / ') || r.r || '' : '';
  for (const x of saved.acts || []) { if (x.col === 'معاينة' || x.col === LATE) continue; const c = compOf(x.slot), r = x.k && full(c, x.k), kind = x.col === 'نتيجة' ? !x.from ? 0 : x.to ? 1 : 2 : x.col === 'اعتماد' ? 8 : x.col === 'شريحة' ? 4 : x.col === AGAIN ? 12 : 7;
    out.push({ at: x.at, by: x.by, kind, who: r ? r.n : '', chip: chipOf(r), where: title(x.slot) + (x.g ? `، المجموعة ${x.g}` : ''), what: x.col === 'إعدادات' ? 'إعدادات المسابقة' : /^موعد/.test(x.col) ? 'الموعد' : '', from: x.from, to: x.to }); }
  const moved = new Set(sealed.moves.map(m => m.at + m.k));
  for (const x of sealed.log.filter(mine)) { if (moved.has(x.at + x.k)) continue; const c = DATA.comps.find(y => y.full.some(r => r.k === x.k)), r = full(c, x.k); if (r) out.push({ at: x.at, by: x.by, kind: 3, who: r.n, chip: chipOf(r), where: nice(c), what: x.col, from: inLog(r, x.col, x.from), to: inLog(r, x.col, x.to) }); }
  for (const m of sealed.moves.filter(mine)) out.push({ at: m.at, by: m.by, kind: 5, who: '', chip: m.chip || m.ring, where: nice(compOf(m.comp)), what: '', from: m.from.t || m.from.n, to: m.to.t || m.to.n });
  for (const [id, l] of Object.entries(sealed.added)) for (const x of l.filter(mine)) { const c = compOf(id), r = full(c, x.k); out.push({ at: x.at, by: x.by, kind: 6, who: r?.n || '', chip: chipOf(r), where: nice(c), what: '', from: '', to: 'مشارك جديد' }); }
  for (const x of Object.values(sealed.teams)) for (const z of (x.hist || []).filter(mine)) for (const [col, from, to] of z.diff || [['', '', x.t]]) out.push({ at: z.at, by: z.by, kind: z.diff ? 10 : 9, who: x.t, chip: '', where: 'الفرق المشاركة', what: col, from: from || '', to: to || '' });
  for (const x of (saved.shifts || []).filter(mine)) if ([MOVE, UNMOVE].includes(x.why)) { const r = full(compOf(x.slot), x.k), at = p => `المجموعة ${p[0]}، الترتيب ${p[1]}`; out.push({ at: x.at, by: x.by, kind: 11, who: r?.n || '', chip: chipOf(r), where: title(x.slot), what: x.why === UNMOVE ? 'تراجع' : '', from: at(x.from), to: at(x.to) }); }
  // A trade is two entries: the bird that left the turn and the one that took it.
  for (const x of (saved.shifts || []).filter(mine)) if ([TRADE, UNTRADE].includes(x.why)) { const c = compOf(x.slot), pair = saved.shifts.filter(y => y.slot === x.slot && y.by === x.by && y.why === x.why && Math.abs(new Date(y.at) - new Date(x.at)) < 50); if (pair[0] !== x) continue; const [inn, off] = pair.map(y => full(c, y.k)); out.push({ at: x.at, by: x.by, kind: 4, who: (off || inn)?.n || '', chip: '', where: `${title(x.slot)}، المجموعة ${x.to?.[0]}، الترتيب ${x.to?.[1]}`, what: x.why === UNTRADE ? 'تراجع' : '', from: chipOf(off), to: chipOf(inn) }); }
  return out.sort((a, b) => a.at < b.at ? 1 : -1);
}
function staffPage() {
  const every = deeds(), days = [...new Set(every.map(x => workday(x.at)))].sort(), day = ui.staffDay ?? workday(), who = ui.staffWho || '', list = every.filter(x => (!day || workday(x.at) === day) && (!who || x.by === who)), names = [...new Set([...DATA.staff?.names || [], ...teamTitles(), ...every.map(x => x.by)])], clock = x => new Date(x.at).toLocaleTimeString('ar-QA-u-nu-latn', { timeZone: 'Asia/Qatar', hour: 'numeric', minute: '2-digit' }), of = (n, k) => list.filter(x => x.by === n && (k == null || x.kind === k)).length;
  const used = DEEDS.map((t, k) => [t, k]).filter(([, k]) => list.some(x => x.kind === k)), badge = { label: day ? dateText(day) : 'كل الأيام', n: '' }, title = 'ملخص شغل الموظفين', name = `${title} ${day ? dayName(day) : 'كل الأيام'}${who ? ' ' + who : ''} ${YEAR}`, rows = names.filter(n => !who || n === who).map(n => ({ n }));
  const cols = [{ head: 'الوقت', w: 13, size: 10.5, get: x => (day ? '' : short(workday(x.at)) + '\n') + clock(x) }, { head: 'الموظف', w: 12, size: 11, ltr: true, get: x => x.by }, { head: 'العمل', w: 15, size: 11, get: x => [DEEDS[x.kind], x.what].filter(Boolean).join('\n') }, { head: 'المشارك والمسابقة', w: 32, size: 10.5, align: 'r', pad: 5, get: x => [x.who, x.where].filter(Boolean).join('\n') }, { head: 'قبل', w: 19, size: 10.5, get: x => x.from || '--' }, { head: 'بعد', w: 19, size: 10.5, get: x => x.to || '--' }];
  const o = { date: dateText(today()), name: '', noun: '', cols }, groups = [{ title, tab: 'الملخص', badge, rows, foot: `الإجمالي: ${list.length}`, cols: [{ head: 'الموظف', w: 18, size: 13, ltr: true, get: r => r.n }, ...used.map(([t, k]) => ({ head: t, headSize: 9.5, w: 13, size: 13, get: r => of(r.n, k) || '--' })), { head: 'الإجمالي', w: 13, size: 13, get: r => of(r.n) }] }, { title: 'تفاصيل شغل الموظفين', tab: 'التفاصيل', badge, rows: [...list].reverse(), foot: `العدد: ${list.length}` }];
  let shown = 0; const ul = h('ul', { class: 'log deeds' }), more = h('button', { type: 'button', class: 'btn ghost wide' }), add = () => { for (const x of list.slice(shown, shown + 60)) ul.append(h('li', {}, h('div', { class: 'row between' }, h('span', { class: 'by' }, x.by), h('b', {}, [DEEDS[x.kind], x.what].filter(Boolean).join('، ')), h('small', {}, day ? clock(x) : when(x.at))), h('p', {}, [x.who, x.where].filter(Boolean).join(' · ')), x.chip && h('small', {}, h('bdi', { dir: 'ltr' }, x.chip)), (x.from || x.to) && h('p', {}, 'قبل: ', h('bdi', {}, x.from || 'بدون تسجيل'), ' · بعد: ', h('b', {}, h('bdi', {}, x.to || 'بدون تسجيل'))))); shown += 60; more.hidden = shown >= list.length; more.textContent = `عرض المزيد (${list.length - shown})`; }; more.onclick = add; add();
  const turn = d => { ui.staffDay = d; render(); };
  return [h('div', { class: 'head' }, h('h1', {}, 'سجل عمل الموظفين')),
    h('section', { class: 'card' }, h('div', { class: 'fields' }, h('label', {}, 'اليوم', h('input', { type: 'date', value: day, onchange: e => turn(e.target.value) }), h('small', {}, day ? dateText(day) : 'كل الأيام'))), days.length > 0 && h('div', { class: 'chips days' }, [['', 'الكل'], ...days.map(d => [d, short(d)])].map(([d, t]) => h('button', { type: 'button', 'aria-pressed': String(d === day), onclick: () => turn(d) }, t))), names.length > 1 && pick('الموظف', [['', 'الكل'], ...names.map(n => [n, n])], who, v => { ui.staffWho = v; render(); }),
      !joined() && h('p', { class: 'note bad' }, 'هذا الجهاز غير مربوط بالمزامنة، فشغل الموظفين ما يوصل هنا.'),
      h('div', { class: 'people' }, rows.map(({ n }) => h('div', {}, h('h3', {}, h('bdi', {}, n), h('b', {}, of(n))), used.filter(([, k]) => of(n, k)).map(([t, k]) => h('p', {}, `${t}: ${of(n, k)}`)), !of(n) && h('p', { class: 'muted' }, 'ما عمل شيء')))),
      list.length ? exportsRow('tala', 'names', groups, o, sheetPages('tala', 'names', groups, o), name) : null),
    list.length > 0 && h('section', { class: 'card' }, h('h2', {}, 'التفاصيل، الأحدث أولًا'), ul, more)];
}

// ---------- quick search, open from any page
function standing(c, r, cache) {
  const d = drawOf(c, 'main'); if (!d) return null;
  if (!cache.has(c)) cache.set(c, orderOf(c, 'main'));
  const g = cache.get(c), i = g.findIndex(x => x.includes(r.k)); if (i < 0) return null;
  const place = `الترتيب ${numbers(c, g[i])[g[i].indexOf(r.k)]}`, parts = g.length > 1 ? [`${d.label} ${i + 1}`, place] : [place]; return { group: i, parts, text: parts.join(' · ') };
}
// One entry as a search shows it. A team's owner is named here only: the sheets carry the team's name alone.
const ownersNow = () => new Map(teamsNow().map(x => [x.t, x.o]));
function hitCard(c, r, at, owners, leave = () => {}) {
  const cell = t => String(r.v[c.cols.indexOf(t)] ?? '').trim(), num = x => h('bdi', { dir: 'ltr' }, x), chip = chipText(r), farm = cell('حجل المزرعة');
  // The ring stands out where birds carry one, and the farm's ring beside it when it is another one; elsewhere the chip does.
  const rings = r.r ? [[farm === r.r && cell('حجل القناص') !== r.r ? 'حجل المزرعة' : farm && farm !== r.r ? 'حجل القناص' : 'الحجل', r.r], farm && farm !== r.r && ['حجل المزرعة', farm]].filter(Boolean) : chip ? [['الشريحة', chip]] : [];
  const facts = [r.r && chip && ['الشريحة', num(chip)], r.p && ['الجوال', num(String(r.p).replace(/^\+?974(?=\d{8}$)/, ''))], r.b && [c.kind === 'hadad' ? 'التسجيل' : c.kind === 'saluki' ? 'اسم السلوقي' : 'اسم الطير', h('bdi', {}, r.b)], r.no && ['رقم الطلب', h('bdi', {}, r.no)]].filter(Boolean);
  const to = () => { leave(); go(c); tabName = 'results'; ui.group[slot(c, 'main')] = at.group; render(); const li = [...view.querySelectorAll('.marks li')].find(x => x.dataset.k === r.k); li?.scrollIntoView({ block: 'center' }); li?.classList.add('flash'); };
  return h('article', { class: 'hit', 'data-k': r.k, 'data-c': c.name }, h('div', { class: 'hit-at' }, h('span', {}, nice(c)), (at?.parts || []).map(t => h('span', {}, t))),
    h('h3', {}, r.n, fee(r)), r.t && h('p', { class: 'hit-owner' }, 'مالك الفريق: ', h('b', {}, owners.get(r.t) || 'غير مسجل')),
    rings.length > 0 && h('div', { class: 'hit-ring' }, rings.map(([t, x]) => h('div', {}, h('small', {}, t), h('b', { class: x.length > 14 ? 'long' : '' }, num(x))))),
    facts.length > 0 && h('dl', {}, facts.map(([t, x]) => h('div', { class: t === 'الشريحة' ? 'whole' : '' }, h('dt', {}, t), h('dd', {}, x)))),
    h('div', { class: 'row' }, at && button('تسجيل النتيجة', to, 'btn small'), button('تعديل البيانات', () => { leave(); editRecord(r, c); }, 'btn ghost small'), !me.staff && button('نقل ملكية', () => { leave(); ui.deal = { q: chips(r)[0] || r.r, keys: [r.k] }; visit('moves'); }, 'btn ghost small'),
      !me.staff && c.kind === 'hadad' && drawOf(c, 'main')?.groups.some(g => g.includes(r.k)) && button('نقل لمجموعة ثانية', () => { leave(); startMove(r.k); }, 'btn ghost small')));
}
const allRows = () => DATA.comps.filter(inScope).flatMap(c => c.rows.map(r => [c, r]));
// A request of الدعو or الطلع has a reference number; written in full, or read from its barcode, it brings that request alone.
const refOf = (c, r) => digits(r.v[c.cols.indexOf('المرجع')]).trim();
const byRef = (all, q) => { const n = digits(q).trim(); return /^\d{8,}$/.test(n) ? all.filter(([c, r]) => refOf(c, r) === n) : []; };
// What a barcode holds, turned into a reference: the reference itself, or the registration number of a request.
const refFrom = (all, text) => {
  const byNo = n => all.find(([c, r]) => refOf(c, r) && r.no === n), n = refIn(text, n => byRef(all, n).length || byNo(n));
  return byRef(all, n).length || !byNo(n) ? n : refOf(...byNo(n));
};
const showCode = (all, text, input) => { const n = refFrom(all, text); input.value = n; input.dispatchEvent(new Event('input')); input.focus(); input.select(); if (!byRef(all, n).length) toast(`المرجع ${n} غير موجود في طلبات مرمي 2027`, true); };
const scanInto = async (all, input) => { const text = await scan(); if (text) showCode(all, text, input); };
// The reader works on any page: with no search box in use it opens the quick search.
const hearReader = () => listen((text, input) => { if (input?.scanned) return input.scanned(text); if (!input) { document.querySelector('.finder')?.remove(); input = finder(); } showCode(allRows(), text, input); });
const matches = (all, q) => { const own = byRef(all, q); if (own.length) return own; const w = fold(q).split(/\s+/).filter(Boolean); return w.length ? all.filter(([, r]) => { const t = fold(r.v.join(' ')); return w.every(x => t.includes(x)); }) : null; };
function finder() {
  const all = allRows(), list = h('div', { class: 'cards' }), input = h('input', { type: 'search', placeholder: asBefore() ? 'الاسم أو الجوال أو الشريحة أو المرجع' : 'اسم أو جوال أو شريحة أو المجموعة 10', 'aria-label': 'بحث في كل المسابقات', autofocus: true, oninput: e => look(e.target.value) });
  const d = h('dialog', { class: 'ask finder' }, h('div', { class: 'row' }, input, h('button', { type: 'button', class: 'btn gold', onclick: () => scanInto(all, input) }, 'باركود'), h('button', { type: 'button', class: 'btn ghost', onclick: () => d.close() }, 'إغلاق')), list);
  const look = q => {
    const hits = matches(all, q), cache = new Map(), G = groupHits(q, () => d.close()); if (!hits) return list.replaceChildren(h('p', { class: 'muted center' }, 'آخر 5 أرقام من الشريحة تكفي'));
    const owners = ownersNow(); list.scrollTop = 0; list.replaceChildren(...G, ...hits.slice(0, 20).map(([c, r]) => hitCard(c, r, standing(c, r, cache), owners, () => d.close())),
      h('p', { class: 'muted center' }, !hits.length ? G.length ? '' : 'لا توجد نتائج' : hits.length > 20 ? `أول 20 من ${hits.length}، اكتب أكثر لتضييق البحث` : `${hits.length} نتيجة`));
  };
  d.addEventListener('close', () => d.remove()); document.body.append(d); look(''); d.showModal(); input.focus(); return input;
}

// ---------- home: the whole festival at a glance
// ---------- the day's work: print, enter, report, send
const stateOf = g => { const t = tally(g.keys, marksOf(g.c, g.s)); return { t, left: t.blank, state: !t.blank ? 'full' : t.blank < t.all ? 'some' : '' }; };
// Today when something runs today, otherwise the next day of the schedule.
function focusDay() { const all = [...new Set([...everyGroup()].map(g => dayOf(g.c, g.s, g.n)).filter(Boolean))].sort(), now = workday(); return all.find(d => d >= now) || all.at(-1) || now; }
// Groups of days that passed and still have birds without a result.
const overdue = () => { const now = workday(), days = new Map(); for (const g of everyGroup()) { const d = dayOf(g.c, g.s, g.n); if (d && d < now && stateOf(g).left) days.set(d, (days.get(d) || 0) + 1); } return [...days].sort(([a], [b]) => a < b ? -1 : 1); };
const groupList = list => h('ul', { class: 'work' }, list.map(g => {
  const { t, left, state } = stateOf(g);
  return h('li', { class: state }, h('button', { type: 'button', onclick: () => openGroup({ c: g.c, s: g.s, ns: [g.n] }) }, h('i', { class: 'pg-no' }, g.n), h('span', { class: 'row between' }, h('b', {}, g.name), h('em', {}, state === 'full' ? 'مكتملة' : state ? `باقي ${left}` : birdsText(t.all))),
    h('span', { class: 'meter', role: 'img', 'aria-label': `مسجل ${t.all - left} من ${t.all}` }, h('i', { style: `width:${t.all ? (t.all - left) / t.all * 100 : 0}%` })), h('small', {}, state ? [`حضور ${t.here}`, `غياب ${t.away}`, t.out && `مستبعد ${t.out}`].filter(Boolean).join(' · ') : 'جاهزة لإدخال النتائج')));
}));
const daySections = day => { const list = onDay(day); return [['am', PERIOD.am], ['pm', PERIOD.pm], ['', 'بدون فترة']].map(([p, t]) => { const part = list.filter(g => (g.period || '') === p); return part.length > 0 && h('div', { class: 'part' }, h('h3', {}, t), groupList(part)); }); };
// The sheets of every competition of one day, each in a file of its own, with the same choice.
const KINDS = { names: 'كشوف أسماء', taf: 'كشوف تفريغ', both: 'كشوف أسماء وتفريغ' };
function dayPrint(day, ...more) {
  const type = ui.daySheets || 'both', files = dayFiles(day, type);
  return h('div', { class: 'day-print' }, pick('كشوف اليوم', SHEETS, type, v => { const y = scrollY; ui.daySheets = v; render(); scrollTo(0, y); }),
    files.length ? fileList(files, f => [button('طباعة', () => print(f.pages, f.name), 'btn small'), button('PDF', () => pdf(f.pages, f.name), 'btn ghost small'), button('واتساب', () => whats(f.pages, f.name), 'btn wa small')],
      [button('طباعة الكل', () => printEach(files), 'btn small'), button('PDF للكل', async () => downloadAll(await pdfFiles(files)), 'btn ghost small'), button('واتساب للكل', () => whatsAll(files, `${KINDS[type]} ${dayName(day)} ${YEAR}`), 'btn wa small')]) : h('p', { class: 'muted' }, 'ما في كشوف لهذا اليوم'),
    more.some(Boolean) && h('div', { class: 'row' }, ...more));
}
const dayEnvelopes = day => [envelopePages(envelopeSets(onDay(day).map(g => [g.c, g.s, g.n])).map(x => envelopeOf(...x)), paperSet()), `${envelopeWord()} ${dayName(day)} ${YEAR}`];
const dayEvery = day => [everyEnvelope(onDay(day).map(g => [g.c, g.s, g.n])), `جميع الأظرف ${dayName(day)} ${YEAR}`];
async function sensorDay(day) {
  const list = kassSheets(day).filter(g => g.kind === 'dawo');
  for (const g of list) download(`كشف أسماء ${g.from.name} ${YEAR} بدون تنسيق.xlsx`, await (await office()).sensorXlsx(await lib('exceljs.min.js', 'ExcelJS'), [g], g.o), XLSX);
}
function enterPage() {
  const day = ui.enter ||= focusDay(), list = onDay(day), bags = envelopeSets(list.map(g => [g.c, g.s, g.n])).length, all = [...new Set([...everyGroup()].map(g => dayOf(g.c, g.s, g.n)).filter(Boolean).concat(day))].sort(), i = all.indexOf(day), turn = d => { ui.enter = d; render(); }, states = list.map(stateOf), full = states.filter(x => x.state === 'full').length, next = list.find((g, k) => states[k].left), now = workday();
  const sum = f => states.reduce((n, x) => n + f(x.t), 0), old = overdue().filter(([d]) => d !== day), step = (n, t, ...x) => h('li', {}, h('i', {}, n), h('div', {}, h('b', {}, t), ...x));
  return [h('div', { class: 'head' }, h('h1', {}, 'رصد النتائج'), !me.staff && h('div', { class: 'row' }, ...deleteButtons())),
    dayStrip(all, day, turn, d => { const l = onDay(d).map(stateOf); return !l.some(x => x.state) ? '' : l.every(x => x.state === 'full') ? 'full' : 'some'; }), h('div', { class: 'pg-desk' }, h('section', { class: 'card pg-work' }, h('h2', {}, dateText(day)),
      !asBefore() && rings(list.map((g, k) => ({ g, id: `${g.c.name}|${g.s}|${g.n}`, name: g.name, all: states[k].t.all, left: states[k].left })), x => openGroup({ c: x.g.c, s: x.g.s, ns: [x.g.n] })),
      h('div', { class: 'tally' }, [['مجموعات مكتملة', `${full}/${list.length}`], ['طيور اليوم', sum(t => t.all)], ['حضور', sum(t => t.here)], ['غياب', sum(t => t.away)], ['لم يُسجل', sum(t => t.blank)]].map(([t, v]) => h('div', {}, h('b', {}, v), h('span', {}, t)))),
      next && h('div', { class: 'row' }, button(full || states.some(x => x.state) ? `متابعة: ${next.name}` : `ابدأ: ${next.name}`, () => openGroup({ c: next.c, s: next.s, ns: [next.n] }), 'btn gold big')),
      extras(day).length > 0 && h('p', { class: 'note' }, `في الجدول أيضًا: ${extras(day).map(([, p, t]) => `${t} (${PERIOD[p]})`).join('، ')}`),
      old.length > 0 && h('div', { class: 'note bad' }, h('p', {}, 'أيام سابقة ما انتهت نتائجها:'), h('div', { class: 'row' }, old.map(([d, n]) => button(`${short(d)} (${groupsText(n)})`, () => turn(d), 'btn ghost small')))), fixButtons(list), ...daySections(day)),
    h('section', { class: 'card pg-steps' }, h('h2', {}, 'خطة عمل اليوم'), h('ol', { class: 'steps' },
      step(1, 'اطبع الكشوف والأظرف قبل البداية', dayPrint(day, list.length > 0 && envelopeField(), list.length > 0 && button(`طباعة أظرف اليوم (${bags})`, () => print(...dayEnvelopes(day)), 'btn ghost small'), list.length > 0 && button('PDF للأظرف', () => pdf(...dayEnvelopes(day)), 'btn ghost small'), list.length > 0 && button(`طباعة جميع الأظرف (${bags * Object.keys(INSIDE).length})`, () => print(...dayEvery(day)), 'btn gold small'), list.length > 0 && button('PDF لجميع الأظرف', () => pdf(...dayEvery(day)), 'btn ghost small'), list.some(g => g.c.kind === 'dawo') && button('إكسل للسنسور', () => sensorDay(day), 'btn ghost small'))),
      step(2, 'أدخل النتائج', h('p', { class: 'muted' }, full === list.length ? 'كل المجموعات مكتملة.' : `اكتمل ${full} من ${list.length}.`)),
      step(3, 'اطبع التقرير اليومي', h('div', { class: 'row' }, button('التقرير اليومي', () => { visit('day'); ui.day = day; render(); }, 'btn ghost small'))),
      step(4, 'أرسل ملفات بكرة لقناة الكأس', h('div', { class: 'row' }, button('ملفات قناة الكأس', () => { visit('kass'); ui.kass = inFestival(nextDay(day)); render(); }, 'btn ghost small'))))))];
}
// ---------- the two pages of an account that only records
function easyPage() {
  const day = ui.enter ||= focusDay(), list = onDay(day), days = [...new Set([...everyGroup()].map(g => dayOf(g.c, g.s, g.n)).filter(Boolean).concat(day))].sort(), back = waitingGroups().filter(x => x.back), turn = d => { ui.enter = d; render(); scrollTo(0, 0); }, old = overdue().filter(([d]) => d !== day);
  const tile = (cls, pic, t, say, act) => h('button', { type: 'button', class: `ez-tile ${cls}`, onclick: act }, pic, h('strong', {}, t), h('span', { class: 'ez-state' }, say));
  const card = g => { const { t, left, state } = stateOf(g), M = marksOf(g.c, g.s), wait = g.keys.filter(k => M[k]?.q).length, shut = me.staff && closedAt(g.c, g.s, g.n);
    return tile(`ez-group ${state}${shut ? ' closed-group' : ''}${left ? '' : ' over'}`, icon('tick'), `نتائج ${stageWord(g.s)}المجموعة ${g.n}`, shut ? `${CLOSED} · عرض فقط` : left ? `باقي ${birdsText(left)}${list.length > 1 && g.period ? ` · ${PERIOD[g.period]}` : ''}` : wait ? 'انتهت، بانتظار اعتماد الإدارة' : 'انتهت ✓', () => openGroup({ c: g.c, s: g.s, ns: [g.n] })); };
  const look = lookLists(), mine = new Set(list.flatMap(g => g.keys)), cut = sees('look') ? look.rows.filter(x => mine.has(x.k)).length : 0, cutDone = sees('look') && look.done.some(x => mine.has(x.k));
  return [h('div', { class: 'ez-head' }, h('small', {}, [asBefore() ? me.name : welcome(me.name), day === workday() && 'اليوم'].filter(Boolean).join(' · ')), h('h1', {}, dateText(day)), list.length > 0 && h('p', {}, list.map(g => [`${stageWord(g.s)}المجموعة ${g.n}`, PERIOD[g.period], birdsText(g.keys.length)].filter(Boolean).join(' · ')).map(t => h('span', {}, t)))), !asBefore() && soon1(), ...offNotes(),
    ...back.map(x => h('section', { class: 'note bad' }, h('p', {}, h('b', {}, `${x.name} رجعت للتصحيح: `), x.back.why), button('فتح المجموعة', () => openGroup({ c: x.c, s: x.s, ns: [x.n] }), 'btn small'))),
    h('section', { class: 'ez-list' }, sees('look') && tile(`ez-cut${cut ? '' : ' over'}`, cutIcon(50), cut || !cutDone ? 'قرض الطير' : 'انتهى القرض ✓', cut ? `باقي ${birdsText(cut)}` : cutDone ? 'كل طيور هذا اليوم مؤكدة' : 'ما في طيور للقرض في هذا اليوم', () => { ui.lookDay = day; ui.cut = ''; visit('look'); }), ...list.length ? list.map(card) : [h('p', { class: 'card muted center' }, 'ما في مجموعات في هذا اليوم.')]),
    sees('again') && (n => n > 0 && button(`الإعادات (${n} بدون موعد)`, () => visit('again'), 'btn ghost big wide'))(countOf(repeatsNow()).none),
    old.length > 0 && h('section', { class: 'note' }, h('p', {}, 'أيام سابقة باقي فيها نتائج:'), h('div', { class: 'row' }, old.map(([d, n]) => button(`${short(d)} (${groupsText(n)})`, () => turn(d), 'btn ghost small')))),
    otherDay(day, dayStrip(days, day, turn, d => { const l = onDay(d).map(stateOf); return !l.some(x => x.state) ? '' : l.every(x => x.state === 'full') ? 'full' : 'some'; }))];
}
// Who takes part on each day that is left, as the draw stands now. Only to be read.
function namesPage() {
  const now = workday(), days = [...new Set([...everyGroup()].map(g => dayOf(g.c, g.s, g.n)).filter(d => d && d >= now))].sort(), day = days.includes(ui.namesDay) ? ui.namesDay : days[0], head = h('div', { class: 'head' }, h('h1', {}, 'كشوف الأسماء')); if (!day) return [head, h('section', { class: 'card empty' }, h('p', {}, 'ما بقت أيام في الجدول.'))];
  const list = onDay(day).filter(g => drawOf(g.c, g.s)), none1 = h('p', { class: 'muted center', hidden: true }, 'ما في مشارك بهذا البحث في هذا اليوم');
  const offices = me.view && me.team, cutsOf = g => offices && g.c.kind === 'hadad' ? g.keys.filter(k => needsLook(byKey.get(g.c.name).get(k)?.v[g.c.cols.indexOf('الملاحظات')])).length : 0, withCuts = list.filter(cutsOf), cutAll = withCuts.reduce((n, g) => n + cutsOf(g), 0);
  const cards = list.map(g => { const map = byKey.get(g.c.name), nums = numbers(g.c, orderOf(g.c, g.s)[g.n - 1]), at = orderOf(g.c, g.s)[g.n - 1];
    return h('section', { class: 'card ez-names', ...(cutsOf(g) ? { 'data-cut': cutsOf(g) } : {}) }, h('h2', {}, h('span', {}, g.name, cutsOf(g) > 0 && h('span', { class: 'names-cut' }, cutIcon(16), ` قرض الطير: ${cutsOf(g)}`)), h('small', {}, [PERIOD[g.period], birdsText(g.keys.length)].filter(Boolean).join(' · '))), h('ol', {}, g.keys.map(k => { const r = map.get(k), id = g.c.kind === 'hadad' ? chipText(r) : r.r || r.b || chipText(r), cut = offices && g.c.kind === 'hadad' && needsLook(r.v[g.c.cols.indexOf('الملاحظات')]); return h('li', { ...(cut ? { class: 'to-cut' } : {}), 'data-find': fold(`${r.n} ${r.c} ${r.r || ''}`) }, h('i', {}, nums[at.indexOf(k)]), h('b', {}, shownName(r)), h('span', { class: 'ez-id' }, h('bdi', { dir: 'ltr' }, id), sureMark(r, g.c))); }))); });
  const seek = h('input', { type: 'search', placeholder: 'اسم أو شريحة', 'aria-label': 'بحث في كشوف اليوم', oninput: () => { const q = fold(seek.value.trim()); let n = 0; for (const c of cards) { let on = 0; for (const li of c.querySelectorAll('li')) { li.hidden = !!q && !li.dataset.find.includes(q); on += !li.hidden; } c.hidden = !on; n += on; } none1.hidden = n > 0; } });
  // One press leaves the groups that have birds to cut, and those birds alone.
  const only = h('button', { type: 'button', class: 'names-only', 'aria-pressed': 'false', onclick: () => { const on = only.getAttribute('aria-pressed') !== 'true'; only.setAttribute('aria-pressed', String(on)); for (const c of cards) c.classList.toggle('cuts-only', on); } }, cutIcon(20), h('span', {}, `قرض الطير: ${birdsText(cutAll)} في ${groupsText(withCuts.length)}`), h('small', {}));
  return [head, dayStrip(days, day, d => { ui.namesDay = d; render(); }), h('section', { class: 'card' }, h('h2', {}, dateText(day)), offices && cutAll > 0 && only, seek), ...cards, none1, !cards.length && h('section', { class: 'card empty' }, h('p', {}, 'القرعة ما انعملت بعد.'))];
}
// The countdown to the opening, on Qatar's clock whatever the device is set to. The schedule gives the day and the evening session; the hour is 11:00, when the evening session gathers, unless it says another in `open`.
const opening = () => Date.parse(`${DATA.schedule.first}T${DATA.schedule.open || '11:00'}:00+03:00`);
const countdown = (zero, left) => {
  const parts = [['يوم', 864e5, 1e9], ['ساعة', 36e5, 24], ['دقيقة', 6e4, 60], ['ثانية', 1e3, 60]].map(([t, ms, of]) => ({ ms, of, digits: [0, 1].map(() => h('b', {})), t }));
  const roll = (e, d) => { if (e.dataset.d === d) return; const was = e.dataset.d; e.dataset.d = d; e.replaceChildren(was == null ? '' : h('i', { class: 'was' }, was), h('i', { class: was == null ? '' : 'new' }, d)); };
  const box = h('div', { class: 'ct', role: 'timer', 'aria-live': 'off', 'aria-label': left > 0 ? `${plural(left, 'يوم واحد', 'يومان', 'أيام', 'يومًا')} على الانطلاق` : 'الانطلاق اليوم' }, parts.map(p => h('div', { class: 'ct-box', 'aria-hidden': 'true' }, h('span', { class: 'ct-n' }, p.digits), h('small', {}, p.t))));
  const tick = () => {
    const gap = Math.max(0, Math.ceil((zero - Date.now()) / 1000) * 1000);
    parts.forEach(p => [...String(Math.floor(gap / p.ms) % p.of).padStart(2, '0')].slice(-2).forEach((d, i) => roll(p.digits[i], d)));
    if (!gap) { drawnOn = '-'; newDay(); }
  };
  const next = () => setTimeout(() => { if (!box.isConnected) return; if (!document.hidden) tick(); next(); }, 1000 - (Date.now() % 1000) + 15);
  tick(); next(); return box;
};
// The hours the periods gather at, as the committee gave them, on Qatar's clock. The schedule may say others in `hours`.
const HOURS = { am: '05:00', pm: '11:00' }, startOf = (day, p) => Date.parse(`${day}T${DATA.schedule?.hours?.[p] || HOURS[p]}:00+03:00`);
// The period of today that is about to begin. While the page counts to the opening of the festival itself, that count is enough.
function nearPeriod(at) {
  const day = today(), list = onDay(day), open = DATA.schedule?.first ? opening() : 0;
  for (const p of ['am', 'pm']) { const mine = list.filter(g => g.period === p), t = startOf(day, p); if (mine.length && t > at && !(at < open && t === open && !easy())) return { at: t, title: `${PERIOD[p]} تبدأ الساعة ${DATA.schedule?.hours?.[p] || HOURS[p].replace(/^0/, '')}`, say: [mine.length === 1 ? mine[0].name : groupsText(mine.length), birdsText(mine.reduce((n, g) => n + g.keys.length, 0))].join(' · '), g: mine[0] }; }
  return null;
}
// The reminders of the days that are left: half an hour before each period that has something in it. What was put off has no day, so it is not one of them.
const reminders = () => [...new Set([...everyGroup()].map(g => dayOf(g.c, g.s, g.n)).filter(d => d >= today()))].sort().flatMap(day => { const list = onDay(day); return ['am', 'pm'].map(p => { const mine = list.filter(g => g.period === p), at = startOf(day, p); return mine.length && at - 18e5 > Date.now() && { at: at - 18e5, title: `${PERIOD[p]} بعد 30 دقيقة`, body: [`الساعة ${DATA.schedule?.hours?.[p] || HOURS[p].replace(/^0/, '')}`, mine.length === 1 ? mine[0].name : groupsText(mine.length), birdsText(mine.reduce((n, g) => n + g.keys.length, 0))].join(' · ') }; }); }).filter(Boolean).slice(0, 80);
const isBoss = () => !me.team && !me.staff && !me.view;
// For every account but the two that keep the site as it was.
// The list of what was put off is read when the site opens, and again when a person comes back to it.
let lateAt = 0; const freshLate = async () => { if (document.hidden || Date.now() - lateAt < 6e4) return; lateAt = Date.now(); if (await readLate() && ['home', 'plan'].includes(page) && !document.querySelector('dialog[open]') && !view.contains(document.activeElement?.closest('input,select,textarea'))) { const y = scrollY; render(); scrollTo(0, y); } };
const bell = async () => { if (asBefore()) return; document.addEventListener('visibilitychange', freshLate); await freshLate(); if (!crew?.key) return; navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.go && sees(e.data.go) && !document.querySelector('dialog[open]')) visit(e.data.go); }); startBell({ key: () => crew.key, list: reminders, admin: isBoss(), again: () => { if (['home', 'keep'].includes(page) && !document.querySelector('dialog[open]') && !view.contains(document.activeElement?.closest('input,select,textarea'))) { const y = scrollY; render(); scrollTo(0, y); } } }); };
const soon1 = () => soonCard(nearPeriod, x => openGroup({ c: x.g.c, s: x.g.s, ns: [x.g.n] }));
// The day in a line, beside the welcome.
function daySay(day, now, list, states) {
  if (!list.length) return 'لا توجد منافسات في الجدول.'; if (day !== now) return day < now ? 'اكتملت أيام المنافسات.' : `القادم: ${dateText(day)}، ${groupsText(list.length)}.`;
  const full = states.filter(x => !x.left).length, left = states.reduce((n, x) => n + x.left, 0);
  return !left ? `كل مجموعات اليوم مكتملة (${list.length}).` : `مجموعات اليوم المكتملة ${full} من ${list.length}، والباقي ${birdsText(left)}.`;
}
// ---------- the harvest of the day (حصاد اليوم), in final results alone. Until today has one, it is the harvest of the last day that has, under its own date.
const birdsOf = n => n % 100 > 10 ? `${n} طيرًا` : birdsText(n), groupsOf = l => { const n = l.map(g => g.n).sort((a, b) => a - b); return n.length === 1 ? `المجموعة ${n[0]}` : `المجموعات ${n.length > 2 && n.at(-1) - n[0] === n.length - 1 ? `${n[0]} إلى ${n.at(-1)}` : n.join('، ')}`; };
// The groups of a day by competition and round, each with what it is called on a line.
const racesOf = list => [...new Set(list.map(g => slot(g.c, g.s)))].map(id => list.filter(g => slot(g.c, g.s) === id)).map(l => { const label = drawOf(l[0].c, l[0].s)?.label || 'المجموعة', all = orderOf(l[0].c, l[0].s).length; return { l, name: stageWord(l[0].s) + nice(l[0].c), part: all < 2 ? '' : label === 'المجموعة' ? groupsOf(l) : groupsOf(l).replace('المجموعات', 'الأشواط').replace('المجموعة', label), birds: l.reduce((n, g) => n + g.keys.length, 0) }; });
const clockOf = p => { const t = DATA.schedule?.hours?.[p] || HOURS[p], [a, b] = t.split(':').map(Number); return [`${a > 12 ? a - 12 : a}:${String(b).padStart(2, '0')}`, a < 6 ? 'فجرًا' : a < 12 ? 'صباحًا' : 'مساءً']; };
const racesText = n => plural(n, 'مسابقة واحدة', 'مسابقتين', 'مسابقات', 'مسابقة');
// The figures of some groups, in final results. Where a status decides who goes on, those who were there are told apart. The parts add up to the whole.
function figuresOf(list) {
  const states = list.map(g => tally(g.keys, sureOf(g.c, g.s))), n = Object.fromEntries(['all', 'here', 'away', 'out', 'through', 'again', 'blank'].map(k => [k, states.reduce((a, t) => a + (t[k] || 0), 0)]));
  const told = list.every(g => !RULES[g.c.kind].timed && !isFinal(g.c, g.s));
  return { n, parts: [...told ? [[n.through, list.every(g => g.c.kind === 'hadad') ? 'تأهل للنهائي' : 'متأهل'], n.again && [n.again, 'إعادة'], [n.here - n.through - n.again, n.blank ? 'باقي الحضور' : 'لم يتأهل']] : [[n.here, 'حضر']], [n.away, 'لم يحضر'], n.out && [n.out, 'مستبعد'], n.blank && [n.blank, 'لم يُسجل']].filter(Boolean) };
}
// What a competition counts on a day: its groups that are finished, and while none is, what is entered so far. So a rate is always of whole groups.
function countedOf(l) {
  const done = l.filter(g => !tally(g.keys, sureOf(g.c, g.s)).blank), base = done.length ? done : l, rest = done.length ? l.filter(g => !done.includes(g)) : [], of = x => x.length ? racesOf(x)[0].part : '';
  return { base, sure: done.length > 0, part: of(base), late: rest.length ? `${of(rest)} لم ${rest.length > 1 ? 'تُعتمد نتائجها' : 'تُعتمد نتيجتها'} بعد` : '', ...figuresOf(base), groups: done.length > 1 && l[0].c.kind === 'hadad' ? done.map(g => ({ name: groupsOf([g]), t: figuresOf([g]).n })) : [] };
}
// In the middle of Arabic words the sign stays after its number.
const rateIn = t => `\u2066${rate(t)}\u2069`;
// The whole day, from the same groups: every bird that came over every bird, and هدد التحدي first.
function dayOfAll(races) {
  const sure = races.filter(x => x.sure), rows = [...sure].sort((a, b) => (b.kind === 'hadad') - (a.kind === 'hadad')), full = races.length > 0 && races.every(x => x.sure && !x.late);
  return { rows, full, n: figuresOf(sure.flatMap(x => x.base)).n, late: races.filter(x => !x.sure || x.late).map(x => !x.sure ? x.name : `${x.name} ${x.late.split(' لم ')[0]}`) };
}
// The birds of some groups of هدد التحدي that run again, each with its new day, period and group.
function comesAgain(l) {
  const { c, s } = l[0] || {}; if (c?.kind !== 'hadad' || s !== 'main') return [];
  const mine = new Set(l.flatMap(g => g.keys)), map = byKey.get(c.name);
  return repeatsOf(orderOf(c, s), sureOf(c, s)).filter(x => mine.has(x.k)).map(x => { const d = x.to && dayOf(c, s, x.to), p = d && periodOf(c, s, x.to); const from = orderOf(c, s)[x.from - 1]; return { name: shownName(map.get(x.k) || map.get(birdOf(x.k))), turn: `${String(numbers(c, from)[from.indexOf(x.k)]).split(' ')[0]} مكرر`, group: x.to ? `المجموعة ${x.to}` : '', date: d ? dateText(d) : '', period: PERIOD[p] || '', when: !x.to ? 'الموعد يتحدد لاحقًا' : [d ? dayWord(d) : 'الموعد يتحدد لاحقًا', p && PERIOD[p], `المجموعة ${x.to}`].filter(Boolean).join('، ') }; });
}
function storySlides() {
  const now = workday(), all = [...new Set([...everyGroup()].map(g => dayOf(g.c, g.s, g.n)).filter(Boolean))].sort(), sure = g => sureOf(g.c, g.s), day = all.filter(d => d <= now).reverse().find(d => onDay(d).some(g => { const M = sure(g); return g.keys.some(k => M[k]); })) || focusDay(), list = onDay(day), out = [], more = (l, n) => l.length > n + 1 ? [...l.slice(0, n), h('li', { class: 'more' }, `و${l.length - n} غيرهم`)] : l;
  if (!list.length) return out;
  const races = racesOf(list), where = races.length === 1 ? [races[0].name, races[0].part].filter(Boolean).join('، ') : races.length === 2 ? `${races[0].name} و${races[1].name}` : racesText(races.length), { n, parts } = figuresOf(list), dogs = list.some(g => g.c.kind === 'saluki'), count = x => dogs ? String(x) : birdsOf(x), date = dateText(day);
  const dl = l => h('dl', { class: l.length > 4 ? 'tight' : '' }, l.map(([x, t]) => h('div', {}, h('dd', {}, x), h('dt', {}, t))));
  if (day > now || !n.here && !n.away && !n.out) out.push({ day: date, num: n.all, title: 'الموعد القادم', part: where, head: `${count(n.all)} في القرعة`, body: [dl([[list.length, 'عدد المجموعات'], [races.length, 'عدد المسابقات']])] });
  else {
    const told = races.map(x => ({ ...x, kind: x.l[0].c.kind, ...countedOf(x.l) })), shown = told.filter(x => x.n.all > x.n.blank), few = shown.length < 5;
    const won = shown.flatMap(x => x.base.flatMap(g => { const M = official(g.c, g.s), map = byKey.get(g.c.name); return g.keys.filter(k => M[k] && !M[k].q && (M[k].s === 'ت' || M[k].w)).sort((a, b) => (M[a].w || 9) - (M[b].w || 9)).map(k => ({ g, x, w: M[k].w, name: shownName(map.get(k)) })); }));
    const through1 = won => { if (!won.length) return; const from = racesOf([...new Set(won.map(x => x.g))]), next1 = from.length === 1 && !won.some(x => x.w) && stagesOf(won[0].g.c)[stagesOf(won[0].g.c).indexOf(won[0].g.s) + 1], many = new Set(won.map(x => x.g)).size > 1; out.push({ day: date, title: won.some(x => x.w) ? 'الفائزون' : won.length === 1 ? 'المتأهل' : 'المتأهلون', part: next1 ? `${won.length} إلى ${next1 === 'semi' ? 'تصفيات' : 'نهائي'} ${nice(won[0].g.c)}` : from.length === 1 ? from[0].name : `${won.length} من ${racesText(from.length)}`, body: [h('ol', {}, more(won.map(x => h('li', {}, h('b', {}, x.name), (many || x.w) && h('small', {}, x.w ? `المركز ${['', 'الأول', 'الثاني', 'الثالث'][x.w]}` : from.length === 1 ? groupsOf([x.g]) : x.g.name))), 6))] }); };
    // Each competition by itself, with its own rate, and who goes through from it.
    if (few) for (const x of shown) { const c = v => x.kind === 'saluki' ? String(v) : birdsOf(v); out.push({ day: date, title: /^(الطلع|هدد التحدي)$/.test(x.name) ? `بطولة ${x.name}` : x.name, part: x.part, lab: x.sure ? 'نسبة الحضور' : 'الحضور حتى الآن', num: x.sure ? rate(x.n) : x.n.here, head: x.sure ? `حضر ${c(x.n.here)} من ${x.n.all}` : `حضر ${c(x.n.here)} حتى الآن من ${x.n.all}`, body: [dl(x.parts), x.late && h('p', { class: 'st-late' }, x.late), ...putHere(day, x.name).map(t => h('p', { class: 'st-late' }, t))].filter(Boolean) }); through1(won.filter(w => w.x === x));
      // Who runs again, and when. New, so admin sees it first.
      const back = isBoss() ? comesAgain(x.base) : []; for (let i = 0; i < back.length; i += 5) out.push({ day: date, title: 'الإعادات', part: `${plural(back.length, 'إعادة واحدة', 'إعادتان', 'إعادات', 'إعادة')}، ${x.name}`, body: [h('ol', { start: i + 1 }, back.slice(i, i + 5).map(r => h('li', { class: 'st-re' }, h('b', {}, r.name), h('small', {}, r.when))))] }); }
    // Then the day: each competition on a line, and every bird of them together.
    const d = dayOfAll(told), put = racesOf(putOff(day)).map(x => [x.name, x.part].filter(Boolean).join(' ')), putLine = put.length > 0 && h('p', { class: 'st-late' }, `تأجلت: ${put.join('، ')}`), line = (name, t, cls = '') => h('li', { class: cls }, h('b', {}, name), h('small', {}, `${t.here} من ${t.all}`), h('i', { dir: 'ltr' }, rate(t)));
    if (d.rows.length > 1) out.push({ day: date, title: d.full ? 'حضور اليوم كامل' : 'الحضور حتى الآن', lab: 'نسبة الحضور', num: rate(d.n), head: `حضر ${count(d.n.here)} من ${d.n.all}`, body: [h('ul', { class: 'st-rates' }, more(d.rows.map(x => line([x.name, d.rows.length < 4 && x.part.replace(/ /g, '\u00a0')].filter(Boolean).join('، '), x.n)), 5)), putLine, !d.full && h('p', { class: 'st-late' }, `لم تُعتمد بعد: ${d.late.length > 3 ? racesText(d.late.length) : d.late.join('، ')}`)].filter(Boolean) });
    else if (!few) out.push({ day: date, num: n.here, title: 'الحضور حتى الآن', part: where, head: `حضر ${count(n.here)} حتى الآن من ${n.all}`, body: [dl(parts)] });
    if (!few) through1(won);
  }
  // What was put off is told without an hour. The rest of that day keeps its own.
  const next = [...all, ...putOff().map(g => g.was.date)].sort().find(d => d > day), l = next ? onDay(next) : [], gone = next ? putOff(next) : [], periods = ['am', '', 'pm'].map(p => [p, l.filter(g => (g.period || '') === p)]).filter(([, r]) => r.length), room = Math.max(1, Math.floor((gone.length ? 4 : 6) / periods.length));
  const drawn1 = l => l.some(g => g.c.kind === 'saluki') ? `${l.reduce((n, g) => n + g.keys.length, 0)} مشاركة` : birdsOf(l.reduce((n, g) => n + g.keys.length, 0)), full = x => [x.name, x.part].filter(Boolean).join('، '), at = { top: next === now ? 'مواعيد اليوم' : next === nextDay(now) ? 'مواعيد الغد' : 'المواعيد بعدها', day: next && dateText(next) };
  const off = gone.length > 0 && h('div', { class: 'st-off' }, h('h3', {}, offTitle(gone, l)), ...racesOf(gone).map(x => h('p', {}, full(x))), h('small', {}, THEN));
  if (!l.length && !gone.length) return out;
  if (!l.length) out.push({ ...at, title: 'تأجيل المنافسات', body: [off] });
  else if (periods.length === 1 && periods[0][0] && racesOf(l).length === 1) { const [p] = periods[0], [t, w] = clockOf(p); out.push({ ...at, title: PERIOD[p], lab: full(racesOf(l)[0]), num: t, head: `${w}، ${drawn1(l)} في القرعة`, body: [off] }); }
  else out.push({ ...at, title: `${drawn1(l)} في القرعة`, body: [...periods.map(([p, r]) => h('div', { class: 'st-when' }, h('header', {}, h('b', {}, p ? PERIOD[p] : 'بدون فترة'), p && h('span', {}, h('strong', { dir: 'ltr' }, clockOf(p)[0]), ` ${clockOf(p)[1]}`)), h('ul', {}, more(racesOf(r).map(x => h('li', {}, h('b', {}, x.name), h('small', {}, x.part), h('i', {}, x.birds))), room)))), off] });
  return out;
}
// ---------- the page of news of the day (harvest.js), for admin, the chairman and the head of the committee alone
const isOffice = () => !!me.team && OFFICES.includes(me.user);
// Who goes on from some groups of one competition, and who won where the round is the last. `t`: their figures.
function broughtBy(l, t) {
  const { c, s } = l[0], M = sureOf(c, s), map = byKey.get(c.name), mine = new Map(l.flatMap(g => g.keys.map(k => [k, g.n]))), one = k => map.get(k) || map.get(birdOf(k)), last = isFinal(c, s), many = l.length > 1;
  // In الدعو the times of every group decide together, so nobody has gone through before all of them are in.
  const over = !RULES[c.kind].timed || !tally(orderOf(c, s).flat(), M).blank, line = k => ({ name: shownName(one(k)), time: M[k]?.t || '', ring: one(k).r || '', at: many ? `المجموعة ${mine.get(k)}` : '' });
  const went = last || !over ? [] : through(c.kind, orderOf(c, s), M, passCount(c, s)).keys.filter(k => mine.has(k) && one(k)).map(line);
  const won = !last || t.blank ? [] : winners(c.kind, [l.flatMap(g => g.keys)], M).keys.map((k, i) => k && one(k) && { ...line(k), place: i + 1 }).filter(Boolean);
  return { went, won };
}
function harvestOf(day) {
  const first = DATA.schedule?.first, index = d => first ? Math.round((Date.parse(d) - Date.parse(first)) / 864e5) : 0, list = onDay(day), dogs = list.some(g => g.c.kind === 'saluki'), birds = x => dogs ? String(x) : birdsOf(x), again = [];
  const races = racesOf(list).map(({ l: every, name }) => {
    const own = countedOf(every), l = own.base, { c, s } = l[0], t = own.n, last = isFinal(c, s), next = stagesOf(c)[stagesOf(c).indexOf(s) + 1];
    const { went, won } = broughtBy(l, t), repeats = comesAgain(l), back = repeats; again.push(...repeats);
    return { ...own, put: putHere(day, name), kind: c.kind, name, t, went, won, again: back.length, repeats, next: `${next === 'semi' ? 'تصفيات' : 'نهائي'} ${nice(c)}`, chooses: !RULES[c.kind].timed && !last };
  });
  const all = dayOfAll(races), n = all.rows.length ? all.n : figuresOf(list).n, days = harvestDays(), now = workday(), after = [...everyGroup()].map(g => dayOf(g.c, g.s, g.n)).concat(putOff().map(g => g.was.date)).filter(d => d > day).sort()[0], l = after ? onDay(after) : [], gone = after ? putOff(after) : [], sum = l.reduce((a, g) => a + g.keys.length, 0);
  const next = l.length + gone.length > 0 && { off: gone.length > 0 && { title: offTitle(gone, l), races: racesOf(gone).map(x => [x.name, x.part].filter(Boolean).join('، ')), then: THEN }, title: after === now ? 'برنامج اليوم' : after === nextDay(now) ? 'برنامج الغد' : after === nextDay(day) ? 'برنامج اليوم التالي' : 'الموعد التالي', date: dayWord(after), total: !l.length ? '' : l.some(g => g.c.kind === 'saluki') ? `${sum} مشاركة` : birdsOf(sum), periods: ['am', '', 'pm'].map(p => ({ name: p ? PERIOD[p] : 'بدون فترة', clock: p ? clockOf(p) : null, races: racesOf(l.filter(g => (g.period || '') === p)).map(x => ({ name: x.name, part: x.part, birds: x.birds })) })).filter(p => p.races.length) };
  const said = d => { const x = onDay(d), t = dayOfAll(racesOf(x).map(r => ({ ...r, kind: r.l[0].c.kind, ...countedOf(r.l) }))), f = t.rows.length ? t.n : figuresOf(x).n; return [t.rows.length && `نسبة الحضور ${rateIn(f)}`, `حضر ${x.some(g => g.c.kind === 'saluki') ? f.here : birdsOf(f.here)} من ${f.all}`, racesOf(x).map(r => r.name).slice(0, 3).join(' و')].filter(Boolean).join('، '); };
  return { day, date: dateText(day), index: index(day), put: racesOf(putOff(day)).map(x => [x.name, x.part].filter(Boolean).join(' ')), off: [...new Set(putOff().map(g => g.was.date))].sort().map(d => { const l = putOff(d); return { title: offTitle(l, onDay(d)), date: dayWord(d), races: racesOf(l).map(x => [x.name, x.part]), then: THEN }; }), races, all, n, birds, again, next, past: days.filter(d => d !== day).reverse().slice(0, 6).map(d => ({ day: d, date: dayWord(d), index: index(d), say: said(d) })) };
}
// The same day for the report the user chose (report.js). هدد التحدي has a page for each of its groups, and every other competition has one for all its groups of the day.
function reportOf(day) {
  const d = harvestOf(day), now = workday(), list = onDay(day), dogs = list.some(g => g.c.kind === 'saluki'), one = l => racesOf(l).flatMap(r => r.l[0].c.kind === 'hadad' && r.l[0].s === 'main' ? r.l.map(g => [g]) : [r.l]), about = l => { const { name, part } = racesOf(l)[0], p = [...new Set(l.map(g => g.period || ''))]; return { name, part, period: p.length === 1 ? PERIOD[p[0]] || '' : '' }; };
  const figures = (n, told) => ({ all: n.all, here: n.here, away: n.away, out: n.out, went: n.through, again: n.again, rest: n.here - n.through - n.again, told });
  const races = one(list).map(l => {
    const x = about(l), { c, s } = l[0], own = countedOf(l); if (!own.sure) return { ...x, say: own.n.here + own.n.away ? 'لم تُعتمد النتيجة بعد' : 'لم تبدأ بعد', soft: true };
    const told = !RULES[c.kind].timed && !isFinal(c, s), { went, won } = broughtBy(own.base, own.n), next = stagesOf(c)[stagesOf(c).indexOf(s) + 1], hadad = c.kind === 'hadad' && s === 'main', none = told && own.base.length > 1 && went.length ? own.base.filter(g => !went.some(w => w.at === `المجموعة ${g.n}`)) : [];
    const before = !hadad ? [] : [...everyGroup()].filter(g => g.c === c && g.s === s && dayOf(c, s, g.n) && (dayOf(c, s, g.n) < day || dayOf(c, s, g.n) === day && g.n <= l[0].n) && countedOf([g]).sure), late = hadad ? putOff(day).filter(g => g.c === c && g.s === s) : [], sum = gs => figures(figuresOf(gs).n, true), old = before.length > 7 ? before.slice(0, -6) : [];
    return { ...x, part: own.part, t: { ...figures(own.n, told), ...told ? {} : { went: went.length, again: 0 } }, went: hadad ? went.map(w => ({ name: w.name })) : went, won, repeats: comesAgain(own.base), none: none.length ? `${groupsOf(none)}: لم يتأهل أحد.` : '', next: `${next === 'semi' ? 'تصفيات' : 'نهائي'} ${nice(c)}`, late: own.late, groups: hadad ? [] : own.base.map(g => ({ name: `${drawOf(c, s)?.label || 'المجموعة'} ${g.n}`, t: figures(figuresOf([g]).n, told) })),
      sofar: [...old.length ? [{ name: groupsOf(old), t: sum(old) }] : [], ...before.slice(old.length).map(g => ({ name: groupsOf([g]), t: sum([g]) })), ...late.map(g => ({ name: groupsOf([g]), say: 'تأجلت' })), ...before.length > 1 ? [{ name: 'المجموع', t: sum(before), sum: true }] : []] };
  });
  const sure = races.filter(x => x.t), t = sure.reduce((a, x) => { for (const k of ['all', 'here', 'away', 'out', 'went', 'again', 'rest']) a[k] += x.t[k] || 0; return a; }, { all: 0, here: 0, away: 0, out: 0, went: 0, again: 0, rest: 0 }); t.told = sure.every(x => x.t.told); if (!t.told) t.rest = t.here - t.went - t.again;
  const off = one(putOff(day)).map(l => ({ ...about(l), say: 'تأجلت، ويُعلن الموعد الجديد لاحقًا' })), after = [...everyGroup()].map(g => dayOf(g.c, g.s, g.n)).concat(putOff().map(g => g.was.date)).filter(x => x > day).sort()[0], l = after ? onDay(after) : [], gone = after ? putOff(after) : [], part = x => racesOf(x).map(r => ({ name: r.name, part: r.part, birds: r.birds }));
  if (!sure.length || t.all !== d.n.all || t.here !== d.n.here || t.away !== d.n.away) return null; // nothing is finished yet, or the two counts differ
  return { date: dateText(day), year: YEAR, edition: 'النسخة 18', noun: dogs ? 'المشاركات' : 'الطيور', birds: d.birds, full: d.all.full, t, races: [...races, ...off],
    next: d.next && { title: d.next.title, date: d.next.date, total: d.next.total, periods: ['am', '', 'pm'].map(p => ({ name: PERIOD[p] || 'بدون فترة', clock: p ? clockOf(p) : null, races: part(l.filter(g => (g.period || '') === p)), off: part(gone.filter(g => (g.period || '') === p)) })).filter(p => p.races.length + p.off.length) } };
}
// The days that have a final result, up to today.
const harvestDays = () => { const now = workday(); return [...new Set([...everyGroup()].filter(g => { const M = sureOf(g.c, g.s); return g.keys.some(k => M[k]); }).map(g => dayOf(g.c, g.s, g.n)).filter(d => d && d <= now))].sort(); };
function harvestPage() {
  const days = harvestDays(), day = days.includes(ui.harvest) ? ui.harvest : days.at(-1), turn = d => { if (!days.includes(d)) return toast('ما في نتائج معتمدة في هذا اليوم'); ui.harvest = d; render(); scrollTo(0, 0); }; if (!day) return harvestView(null, {});
  const d = harvestOf(day), name = `تقرير رئيس المهرجان ${d.date}`, pages = () => { const x = isBoss() && reportOf(day); return x ? dayReport(x) : reportPages(d); }; // the new design is for admin first
  return harvestView(d, { strip: dayStrip(festDays().filter(x => x <= workday() || x === nextDay(workday())), day, turn, x => days.includes(x) ? '' : 'off'), turn, ...(may('print') ? { pdf: () => pdf(pages(), name), whats: () => whats(pages(), name) } : {}) });
}
const storyButton = () => (sees('enter') || sees('day')) && onDay(focusDay()).length > 0 && h('button', { type: 'button', class: 'st-open', 'data-free': '', 'aria-label': 'حصاد اليوم', onclick: async () => { await Promise.race([readLate(), new Promise(ok => setTimeout(ok, 1200))]); const all = storySlides(), name = fileSafe(`حصاد اليوم ${all[0]?.day || ''}`); story(all, `${YEAR}، حصاد اليوم`, isBoss() && (pics => sendAll(pics.map(x => new File([x.blob], `${name} ${x.n}.jpg`, { type: 'image/jpeg' })), name))); } }, h('img', { src: url('admin/img/falcon.webp').href, alt: '' }), h('small', { 'aria-hidden': 'true' }, 'حصاد اليوم'));
// ---------- how many birds each group of هدد التحدي has, with its repeats. A group is over once all of it is entered; for an account that only looks, once admin approved it.
const HADAD = () => DATA.comps.find(c => c.kind === 'hadad');
function sizeRows() {
  const c = HADAD(); if (!c || !drawOf(c, 'main')) return []; const groups = orderOf(c, 'main'), marks = marksOf(c, 'main'), told = me.view ? sureOf(c, 'main') : marks;
  return sizesOf(groups, marks, !!me.view).list.map((x, i) => { const day = dayOf(c, 'main', x.n); return { ...x, day, word: lateOf(c, 'main', x.n) ? 'تأجلت' : dayWord(day), period: periodOf(c, 'main', x.n), done: groups[i].length > 0 && !tally(groups[i], told).blank }; });
}
const sizesPage = () => sizesView(sizeRows(), { date: dateText(today()), year: YEAR, name: nice(HADAD()), open: sees('enter') ? n => openGroup({ c: HADAD(), s: 'main', ns: [n] }) : null, share: shareText, exportsRow, preview });
// ---------- the group that is running today: the one that moved last, as far as this page has seen
const movedAt = new Map();
function running() {
  if (!sees('enter') || !page && tabName === 'results') return null;
  const l = onDay(workday()).map(g => ({ g, id: `${g.c.name}|${g.s}|${g.n}`, ...stateOf(g) })), first = !movedAt.size;
  for (const x of l) { const done = x.t.all - x.left, was = movedAt.get(x.id); if (!was || was.done !== done) movedAt.set(x.id, { done, at: first || !was ? Date.parse(saved.results[slot(x.g.c, x.g.s)]?.at || 0) || 0 : Date.now() }); }
  const x = l.filter(y => y.state === 'some').sort((a, b) => movedAt.get(b.id).at - movedAt.get(a.id).at)[0]; if (!x) return null;
  return { id: x.id, g: x.g, name: x.g.name, all: x.t.all, left: x.left, figures: [['حضور', x.t.here], ['غياب', x.t.away], !RULES[x.g.c.kind].timed && x.g.s !== 'final' && ['متأهل', x.t.through], ['الباقي', x.left]].filter(Boolean) };
}
// What every drawing of a page brings with it, for the accounts that have the touches.
let cap = null;
const drawn = key => { if (asBefore()) return; countUp(view, key); cap?.(running()); if (isBoss()) badge(waitingGroups().filter(x => !x.back).length); };
// ---------- the long press: whose row it is, and his card
function heldRow(e) {
  const c = e.dataset.c ? DATA.comps.find(x => x.name === e.dataset.c) : comp, r = byKey.get(c.name)?.get(e.dataset.k); if (!r) return null; const at = standing(c, r.again ? byKey.get(c.name).get(birdOf(r.k)) || r : r, new Map());
  return { name: shownName(r), say: [nice(c), at?.text].filter(Boolean).join(' · '), phone: r.p, card: () => { const d = h('dialog', { class: 'ask finder one-card' }, h('div', { class: 'row between' }, h('h2', {}, 'بطاقة المشارك'), h('button', { type: 'button', class: 'btn ghost', 'data-free': '', onclick: () => d.close() }, 'إغلاق')), h('div', { class: 'cards' }, hitCard(c, r, at, ownersNow(), () => d.close()))); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); } };
}
// ---------- a group by its number, or by the words of its name, in the same field as the names
function groupHits(q, leave = () => {}) {
  if (asBefore() || !sees('enter')) return []; const w = fold(q).split(/\s+/).filter(Boolean), nums = w.filter(x => /^\d{1,3}$/.test(x)), words = w.filter(x => !/^\d{1,3}$/.test(x) && !/^(ال)?(مجموعه|شوط)$|^رقم$/.test(x)), said = w.length > nums.length + words.length;
  if (!w.length || nums.length > 1 || !nums.length && words.join('').length < 3 || w.length === 1 && said) return [];
  const now = workday(), hits = [...everyGroup()].filter(g => { const t = fold(g.name); return words.every(x => t.includes(x)) && (!nums.length || (/المجموعه|الشوط/.test(t) ? g.n === +nums[0] && new RegExp(` ${nums[0]}$`).test(t) : words.length > 0 && t.split(' ').includes(nums[0]))); }).map(g => ({ g, d: dayOf(g.c, g.s, g.n) })).sort((a, b) => (b.d === now) - (a.d === now));
  return hits.slice(0, 6).map(({ g, d }) => { const { t, left, state } = stateOf(g); return h('button', { type: 'button', class: `ghit ${state}`, 'data-free': '', onclick: () => { leave(); openGroup({ c: g.c, s: g.s, ns: [g.n] }); } }, h('i', {}, g.n), h('span', {}, h('b', {}, g.name), h('small', {}, [d ? short(d) : 'بدون موعد', birdsText(t.all), !left ? 'مكتملة' : state ? `باقي ${left}` : ''].filter(Boolean).join(' · ')))); });
}
function homePage() {
  const all = allRows(), open = (c, tab) => { go(c); tabName = tab; render(); };
  const lateOf = c => { const d = drawOf(c, 'main'); if (!d) return 0; const a = new Set(d.groups.flat()), rows = pool(c, 'main'), b = new Set(rows.map(r => r.k)); return rows.filter(r => !a.has(r.k)).length + [...a].filter(k => !b.has(k)).length; };
  const info = DATA.comps.map(c => { const d = drawOf(c, 'main'), m = sureOf(c, 'main'), t = overall(orderOf(c, 'main').flat(), m); return { c, d, t, done: t.all - t.blank, late: lateOf(c), warn: checks(c).filter(x => !x[0].startsWith('تنبيه')).length }; });
  const owners = new Set(all.map(([, r]) => r.n)).size, fees = new Set(all.filter(([, r]) => r.fee).map(([, r]) => r.k)).size;
  const wait = info.filter(x => x.d && !x.d.approved), late = info.filter(x => x.late), warn = info.reduce((n, x) => n + x.warn, 0);
  const toOk = me.staff || me.view ? [0, 0, 0] : [waitingGroups().filter(x => !x.back).reduce((n, x) => n + x.wait.length, 0), changedBirds().length, lookNews().filter(x => !x.held).length + lateNews().length + againNews().length], cutWait = me.staff || me.view ? 0 : lookNews().filter(x => x.held).length, returned = waits() ? waitingGroups().filter(x => x.back) : [];
  const todo = [cutWait && [`قرض ${birdsText(cutWait)} بانتظار اعتمادك`, 'مراجعة واعتماد', () => visit('approve')], toOk[0] && [`${marksText(toOk[0])} بانتظار اعتمادك`, 'مراجعة واعتماد', () => visit('approve')], toOk[1] && [`${plural(toOk[1], 'شريحة واحدة تبدلت', 'شريحتان تبدلتا', 'شرائح تبدلت', 'شريحة تبدلت')}`, 'مراجعة', () => visit('approve')], toOk[2] && [`${plural(toOk[2], 'إشعار واحد', 'إشعاران', 'إشعارات', 'إشعار')} من قرض الطيور`, 'عرض', () => visit('approve')], ...returned.map(x => [`${x.name}: رجعت للتصحيح`, 'فتح المجموعة', () => openGroup({ c: x.c, s: x.s, ns: [x.n] })]), ...overdue().map(([d, n]) => [`يوم ${short(d)}: نتائج ${groupsText(n)} لم تكتمل`, 'استكمال النتائج', () => { visit('enter'); ui.enter = d; render(); }]), ...(me.staff || me.view ? [] : late).map(x => [`${nice(x.c)}: ${plural(x.late, 'تغيير واحد ما دخل', 'تغييرين ما دخلوا', 'تغييرات ما دخلت', 'تغيير ما دخل')} القرعة`, 'تحديث القرعة', () => open(x.c, 'draw')]),
    wait.length && !me.staff && !me.view && [`${plural(wait.length, 'قرعة واحدة جاهزة', 'قرعتان جاهزتان', 'قرعات جاهزة', 'قرعة جاهزة')} للاعتماد`, 'راجع واعتمد', () => open(wait[0].c, 'draw')],
    warn && !me.view && [`${plural(warn, 'ملاحظة واحدة', 'ملاحظتان', 'ملاحظات', 'ملاحظة')} على الشرائح والحجول`, 'عرض الملاحظات', () => open(info.reduce((a, b) => b.warn > a.warn ? b : a).c, 'data')],
    crossed.length && [`${plural(crossed.length, 'تغيير واحد مختلف', 'تغييرين مختلفين', 'تغييرات مختلفة', 'تغيير مختلف')} بين جهازيك`, 'اختيار', () => visit('keep')], cloud.bad && [`المزامنة واقفة: ${cloud.bad}`, 'حل المشكلة', () => visit('keep')],
    !link && pending().length && ['تعديلات على هذا الجهاز لم تُرسل بعد', 'الحفظ والمزامنة', () => visit('keep')]].filter(Boolean);
  // Search over every competition at once.
  const found = h('div', { class: 'cards' }), look = q => {
    const found1 = matches(all, q), hits = found1 || [], cache = new Map();
    const owners = hits.length ? ownersNow() : null; const G = groupHits(q); found.replaceChildren(...G, ...hits.slice(0, 30).map(([c, r]) => hitCard(c, r, standing(c, r, cache), owners)), ...found1 ? [h('p', { class: 'muted center' }, !hits.length ? G.length ? '' : 'لا توجد نتائج' : hits.length > 30 ? `أول 30 من ${hits.length}، اكتب أكثر لتضييق البحث` : `${hits.length} نتيجة`)] : []);
  };
  const h1 = DATA.comps[0], nats = Object.entries(h1.rows.reduce((n, r) => { const x = r.nat || 'غير مسجلة'; n[x] = (n[x] || 0) + 1; return n; }, {})).sort((a, b) => b[1] - a[1]);
  look(ui.find || '');
  // ---------- the opening: how far the festival is, and what runs next
  const first = DATA.schedule?.first, last = DATA.schedule?.last, zero = first ? opening() : 0, soon = Date.now() < zero, now = soon ? today() : workday(), gapOf = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5), left = first ? gapOf(now, first) : 0, day = focusDay(), list = onDay(day), states = list.map(stateOf), some = states.some(x => x.state), open1 = states.filter(x => x.left).length;
  const names = [...new Set(list.map(g => stageWord(g.s) + nice(g.c)))], sessions = [...new Set(list.map(g => PERIOD[g.period]).filter(Boolean))].join(' و'), birdsNow = states.reduce((n, x) => n + x.t.all, 0), doneNow = birdsNow - states.reduce((n, x) => n + x.left, 0);
  const lead = !first ? ['', 'اللوحة الرئيسية'] : last && now > last ? ['', 'اكتمل المهرجان'] : [gapOf(first, now) + 1, `من ${gapOf(first, last) + 1} يومًا`, 'اليوم'];
  const hero = h('section', { class: 'hm-hero' }, h('div', { class: 'hm-hero-art', 'aria-hidden': 'true' }), h('div', { class: 'hm-ed' }, h('marmi-edition', { n: '18' })), h('div', { class: 'hm-hero-in' }, !asBefore() && h('div', { class: 'hi' }, storyButton(), h('b', {}, welcome(me.staff || me.view || me.team ? me.name : '')), h('span', {}, daySay(day, now, list, states))), !asBefore() && soon1(),
    h('div', { class: 'hm-hero-say' }, h('p', {}, 'مهرجان قطر الدولي للصقور والصيد'), soon ? [h('h1', { class: 'ct-title' }, 'العد التنازلي للانطلاق'), countdown(zero, left)] : h('h1', { class: 'ct-in' }, lead[2] && h('span', {}, lead[2]), lead[0] !== '' && h('b', {}, lead[0]), h('span', {}, lead[1]))),
    list.length > 0 && h('div', { class: 'hm-ticket' }, h('div', { class: 'hm-ticket-day' }, h('small', {}, day === now ? 'اليوم' : left > 0 ? 'يوم الافتتاح' : 'الموعد القادم'), h('strong', {}, +day.slice(8)), h('span', {}, dateText(day).split(' ')[0]), h('span', {}, dateText(day).split(' ').slice(2).join(' '))),
      h('div', { class: 'hm-ticket-what' }, h('h2', {}, names.slice(0, 3).join('، ') + (names.length > 3 ? ` و${names.length - 3} غيرها` : '')), h('p', {}, [`${list.length === 1 && list[0].name.includes('المجموعة') ? `المجموعة ${list[0].n}` : groupsText(list.length)}`, birdsText(birdsNow), sessions].filter(Boolean).join('، ')),
        some && h('span', { class: 'meter' }, h('i', { style: `width:${birdsNow ? doneNow / birdsNow * 100 : 0}%` })), h('div', { class: 'row' }, ...(l => left > 0 ? l.reverse() : l)([['enter', !open1 || me.view && !asBefore() ? 'مراجعة النتائج' : some ? 'متابعة رصد النتائج' : 'رصد النتائج', () => visit('enter')], ['sheets', left > 0 ? 'طباعة كشوف الافتتاح' : 'طباعة كشوف اليوم', () => document.querySelector('#sheets')?.scrollIntoView({ behavior: 'smooth', block: 'center' })]]).map(([, t, f], i) => button(t, f, i ? 'btn glass' : 'btn cream big')))))),
    h('dl', { class: 'hm-figures' }, [['مشاركة', info.reduce((n, x) => n + x.c.rows.length, 0)], ['مشارك وفريق', owners], ['مسابقة', DATA.comps.length], fees ? ['عليها رسوم', fees] : ['يوم منافسات', agenda().days.filter(([, x]) => [...x.am, ...x.pm].some(e => e.c)).length]].map(([t, v]) => h('div', {}, h('dt', {}, t), h('dd', {}, v.toLocaleString('en'))))));
  const search = h('section', { class: 'hm-seek' }, h('div', { class: 'row find' }, h('label', { class: 'field' }, h('span', { class: 'sr' }, 'بحث في كل المسابقات'), h('input', { type: 'search', value: ui.find || '', placeholder: matchMedia('(max-width:860px)').matches ? asBefore() ? 'اسم أو جوال أو شريحة' : 'اسم أو جوال أو المجموعة 10' : 'ابحث بالاسم أو الجوال أو الشريحة أو الحجل', 'aria-label': 'بحث في كل المسابقات', oninput: e => { ui.find = e.target.value; look(ui.find); } })), h('button', { type: 'button', class: 'btn big', onclick: e => scanInto(all, e.target.closest('.find').querySelector('input')) }, h('span', { class: 'scan-long' }, 'مسح '), 'الباركود')), found);
  // ---------- today's sheets, what waits for a decision, and the ways to the other pages
  const program = list.length > 0 && h('section', { class: 'card hm-program', id: 'sheets' }, h('div', { class: 'row between' }, h('h2', {}, day === now ? 'برنامج اليوم' : left > 0 ? 'برنامج يوم الافتتاح' : 'البرنامج القادم'), h('small', {}, dateText(day))), ...daySections(day), extras(day).length > 0 && h('p', { class: 'note' }, `فعاليات مصاحبة: ${extras(day).map(e => e[2]).join('، ')}`), h('h3', {}, 'كشوف جاهزة للطباعة'), dayPrint(day));
  const decide = h('section', { class: 'card hm-decide' }, h('h2', {}, todo.length ? 'بانتظار قرارك' : 'كل شيء مكتمل'), todo.length ? h('ul', {}, todo.map(([t, b, f]) => { const n = t.match(/^\d+/)?.[0]; return h('li', {}, n && h('strong', {}, n), h('span', {}, n ? t.slice(n.length).trim() : t), button(b, f, 'btn ghost small')); })) : h('p', { class: 'muted' }, 'لا توجد ملاحظات أو قرعات تنتظر قرارك.'));
  const ways = h('nav', { class: 'hm-ways', 'aria-label': 'وصول سريع' }, [['stats', 'إحصائيات المهرجان', () => visit('stats')], !me.staff && ['plus', 'إضافة مشارك', () => addRecord(DATA.comps[0])], ['day', 'التقرير اليومي', () => { visit('day'); ui.day = day; render(); }], ['kass', 'ملفات قناة الكأس', () => visit('kass')], ['plan', 'جدول المهرجان', () => visit('plan')], ['look', 'قرض الطير', () => visit('look')]].filter(Boolean).map(([k, t, f]) => h('button', { type: 'button', onclick: f }, icon(k), t)));
  // ---------- the whole festival in one picture: a row for each kind, a column for each day
  const track = () => {
    if (!first) return null; const n = gapOf(first, last) + 1, days = Array.from({ length: n }, (_, i) => new Date(+new Date(first) + i * 864e5).toISOString().slice(0, 10)), at = new Map(agenda().days), every = [...everyGroup()].map(g => ({ k: g.c.kind, d: dayOf(g.c, g.s, g.n), f: g.s === 'final' }));
    for (const c of DATA.comps) { const z = DATA.schedule.plan[`${c.name}|final`]; for (const [d] of Object.values(z || {})) every.push({ k: c.kind, d, f: true }); }
    const rows = [['hadad', 'هدد التحدي'], ['tala', 'الطلع'], ['saluki', 'السلوقي'], ['dawo', 'الدعو'], ['more', 'فعاليات']], hit = (k, d) => k === 'more' ? extras(d).length ? { t: extras(d).map(e => e[2]).join('، ') } : null : (l => l.length ? { f: l.some(x => x.f), t: '' } : null)(every.filter(x => x.k === k && x.d === d));
    return h('section', { class: 'card hm-track' }, h('div', { class: 'row between' }, h('h2', {}, 'المهرجان في لمحة'), h('p', { class: 'hm-keys' }, h('i', { class: 'on' }), 'منافسات', h('i', { class: 'fin' }), 'نهائي', h('i', { class: 'evt' }), 'فعالية')), h('div', { class: 'hm-track-in', tabIndex: 0 }, h('div', { class: 'hm-track-grid', style: `--n:${n}` },
      h('span', { class: 'corner' }, 'يناير 2027'), days.map(d => h('button', { type: 'button', class: `d${d === day ? ' now' : ''}`, 'aria-label': `التقرير اليومي، ${dateText(d)}`, onclick: () => { visit('day'); ui.day = d; render(); } }, h('small', {}, DAYS[new Date(d + 'T12:00').getDay()].replace(/^ال/, '')), +d.slice(8))),
      rows.map(([k, t]) => [h('b', {}, t), days.map(d => { const x = hit(k, d); return h('span', { class: `c${d === day ? ' now' : ''}` }, x && h('i', { class: k === 'more' ? 'evt' : x.f ? 'fin' : 'on', title: `${x.t || t}${x.f ? '، النهائي' : ''}، ${dateText(d)}` })); })]))));
  };
  // ---------- the competitions by kind
  const say = x => x.done ? (x.done === x.t.all ? ['ok', 'النتائج مكتملة'] : ['go', `${x.done} من ${x.t.all}`]) : !x.d ? ['wait', 'بدون قرعة'] : x.d.approved ? ['ok', 'القرعة معتمدة'] : ['wait', 'بانتظار الاعتماد'];
  const line = x => { const [k, t] = say(x); return h('button', { type: 'button', class: 'hm-race', onclick: () => open(x.c, x.done ? 'results' : 'draw') }, h('b', {}, nice(x.c).replace(/^(الدعو|سباق) /, '')), h('em', { class: k }, t), h('strong', {}, x.c.rows.length)); };
  const kin = k => info.filter(x => x.c.kind === k), sumOf = k => kin(k).reduce((n, x) => n + x.c.rows.length, 0), H = kin('hadad')[0], T = kin('tala')[0], groupsIn = x => x?.d ? groupsText(x.d.groups.length) : '';
  const spanOf = x => { const l = (x.d?.groups || []).map((_, i) => dayOf(x.c, 'main', i + 1)).filter(Boolean).sort(), t = d => dateText(d).split(' ').slice(0, 3).join(' '); return !l.length ? '' : l[0] === l.at(-1) ? t(l[0]) : `من ${t(l[0])} إلى ${t(l.at(-1))}`; };
  const big = (x, cls, ...more) => { const [k, t] = say(x); return h('article', { class: `hm-kind ${cls}` }, h('button', { type: 'button', class: 'hm-kind-top', onclick: () => open(x.c, x.done ? 'results' : 'draw') }, h('h3', {}, nice(x.c)), h('em', { class: k }, t), h('strong', {}, x.c.rows.length), h('span', {}, ['طير', groupsIn(x)].filter(Boolean).join(' في ')), h('span', {}, spanOf(x))), ...more); };
  const family = (k, t, unit) => h('article', { class: `hm-kind hm-list ${k}` }, h('header', {}, h('h3', {}, t), h('p', {}, h('strong', {}, sumOf(k)), ` ${unit}`)), h('div', { class: 'hm-races' }, kin(k).map(line)));
  const races = h('section', { class: 'hm-kinds' }, h('h2', {}, 'المسابقات'), H && big(H, 'hadad', h('div', { class: 'hm-nats' }, h('h4', {}, 'المشاركات حسب الجنسية'), nats.map(([t, n]) => h('div', { title: `${t}: ${n} من ${h1.rows.length}` }, h('span', {}, t), h('i', {}, h('u', { style: `width:${n / nats[0][1] * 100}%` })), h('b', {}, n))))), family('dawo', 'الدعو', 'طير في 9 مسابقات'.replace('9', kin('dawo').length)), T && big(T, 'tala'), family('saluki', 'السلوقي', `سلوقي في ${kin('saluki').length} سباقات`));
  return [hero, search, ...offNotes(), sees('past') && past.rail(), sees('sizes') && sizesDoor(sizeRows(), () => visit('sizes')), bellOffer() || passOffer(), ...drawChoice() || [], freshNote(), clearedNote(), h('div', { class: 'hm-desk' }, program, h('div', { class: 'hm-side' }, decide, ways)), track(), races];
}

// ---------- keep and move tab
const VERSION = 'marmi-admin';
function backup() {
  const input = h('input', { type: 'file', accept: '.json,.txt,application/json,text/plain', hidden: true, onchange: async e => {
    const file = e.target.files[0]; if (!file) return;
    let x; try { x = JSON.parse(await file.text()); } catch {}
    e.target.value = '';
    if (x?.kind === VERSION) { x = await unseal(x.box).catch(() => null); if (!x) return toast('الملف ما انفتح. لازم يكون من جهاز مفعل بنفس كلمة المرور.', true); }
    else if (x?.kind !== 'marmi-draws') x = null;
    const names = new Set(DATA.comps.map(c => c.name)), good = x && x.draws && Object.entries(x.draws).every(([k, d]) => names.has(k.split('|')[0]) && Array.isArray(d?.groups) && d.groups.every(g => Array.isArray(g) && g.every(v => typeof v === 'string')));
    if (!good) return toast('هذا ليس ملف نسخة صحيح', true);
    const own = o => Object.entries(o || {}).filter(([k]) => names.has(k.split('|')[0])), count = [`${own(x.draws).length} قرعة`, `${own(x.results).length} نتيجة`, `${Object.keys(x.edits || {}).length} سجل معدل`].join('، ');
    if (!await ask({ title: 'استرجاع من ملف', body: `الملف فيه ${count}. يحل محل نفس القرعات والنتائج والتعديلات على هذا الجهاز، والباقي ما يتغير. القرعات القديمة تنحفظ في السجل.`, yes: 'استرجاع', danger: true })) return;
    save(s => { for (const [k, d] of own(x.draws)) { if (s.draws[k]) s.archive.unshift({ ...s.draws[k], slot: k, closed: new Date().toISOString() }); s.draws[k] = { groups: d.groups, label: d.label === 'الشوط' ? 'الشوط' : 'المجموعة', at: String(d.at || ''), approved: !!d.approved, ...(d.seats ? { seats: d.seats } : {}), ...(d.edited ? { edited: String(d.edited) } : {}) }; } for (const [k, v] of own(x.finalists)) if (Array.isArray(v)) s.finalists[k] = v.filter(i => typeof i === 'string'); for (const [k, v] of own(x.results)) if (v?.marks) s.results[k] = v; for (const [k, v] of own(x.set)) s.set[k] = v; const seen = new Set((s.shifts || []).map(y => y.at + y.k)); s.shifts = [...s.shifts || [], ...(x.shifts || []).filter(y => !seen.has(y.at + y.k))]; const did = new Set((s.acts || []).map(y => y.at + y.k + y.col)); s.acts = [...s.acts || [], ...(x.acts || []).filter(y => !did.has(y.at + y.k + y.col))].sort((a, b) => a.at < b.at ? -1 : 1); });
    if (x.edits) await saveSealed(s => { for (const [k, v] of Object.entries(x.edits)) s.edits[k] = { ...s.edits[k], ...v }; const has = new Set(s.log.map(l => l.at + l.k + l.col)); s.log = [...s.log, ...(x.log || []).filter(l => !has.has(l.at + l.k + l.col))].sort((a, b) => a.at < b.at ? 1 : -1); Object.assign(s.kin, x.kin); Object.assign(s.teams, x.teams); Object.assign(s.boxes, x.boxes); s.swaps = { ...s.swaps, ...x.swaps }; Object.assign(s.whys, x.whys); Object.assign(s.gone, x.gone); for (const [c, list] of Object.entries(x.added || {})) s.added[c] = [...(s.added[c] || []).filter(a => !list.some(b => b.k === a.k)), ...list]; const seen = new Set(s.moves.map(m => m.at + m.k)); s.moves = [...s.moves, ...(x.moves || []).filter(m => !seen.has(m.at + m.k))].sort((a, b) => a.at < b.at ? 1 : -1); });
    render(); toast('رجعت البيانات من الملف');
  } });
  const due = pending();
  if (me.staff) return h('section', { class: 'card' }, h('h2', {}, 'نسخة احتياطية'), h('div', { class: 'row' }, button('تنزيل نسخة كاملة', () => sendWork(false), 'btn ghost')), h('p', { class: 'muted' }, 'الملف مشفر، ويفتحه admin فقط.'));
  return h('section', { class: 'card' }, h('h2', {}, joined() ? 'نسخة احتياطية' : 'عملك على هذا الجهاز'),
    joined() ? null : due.length ? h('div', { class: 'note' }, h('b', {}, saved.kept ? `تغيرت بعد آخر نسخة (${when(saved.kept)}):` : 'على هذا الجهاز وما انرسل بعد:'), h('ul', { class: 'due' }, due.map(t => h('li', {}, t)))) : h('p', { class: 'note' }, hasWork() ? `كل شغلك محفوظ في آخر نسخة (${when(saved.kept)}).` : 'ما في شغل على هذا الجهاز بعد.'),
    h('div', { class: 'row' }, !joined() && button('إرسال الشغل', () => sendWork(), 'btn gold big'), button('تنزيل نسخة كاملة', () => sendWork(false), 'btn ghost'), !me.staff && button('استرجاع من ملف', () => input.click(), 'btn ghost'), !me.staff && input),
    h('p', {}, joined() ? 'شغلك ينحفظ ويوصل لأجهزتك المربوطة لوحده. نزل نسخة لو حبيت تحتفظ بها في مكان ثاني.' : 'اضغط «إرسال الشغل» وأرسل الملف لي في المحادثة، وأنا أحدث الملفات وأنشره على كل الأجهزة. نفس الملف يفتح على أي جهاز مفعل من «استرجاع من ملف».'),
    h('p', { class: 'muted' }, joined() ? 'الملف مشفر وما ينفتح إلا من دخول admin.' : 'القرعات والنتائج والتعديلات تنحفظ على هذا الجهاز وهذا المتصفح فقط لين ترسلها. الملف مشفر وما ينفتح إلا من دخول admin.'));
}

// ---------- deleting results
// Takes the results of whole competitions away, on every linked device, together with the later rounds drawn from them. Draws, corrections and teams stay.
// What was deleted is kept encrypted on this device, newest first, and can be put back.
let BIN = 'marmi-admin-results-bin';
const ofComp = (id, name) => id === name || id.startsWith(name + '|');
const withResults = () => DATA.comps.map(c => { const ids = Object.keys(saved.results).filter(id => ofComp(id, c.name)); return { c, n: ids.reduce((n, id) => n + marked(id), 0), shut: ids.some(id => saved.results[id].done), rounds: Object.keys(saved.draws).filter(id => id !== c.name && ofComp(id, c.name)).length }; }).filter(x => x.n || x.rounds || x.shut);
const marksText = n => plural(n, 'نتيجة واحدة', 'نتيجتين', 'نتائج', 'نتيجة');
const inBin = async () => { const x = store(localStorage, BIN); return x ? await unseal(JSON.parse(x)).catch(() => []) || [] : []; };
const toBin = async list => { while (list.length) { if (store(localStorage, BIN, JSON.stringify(await seal(list)))) return true; if (list.length === 1) return false; list = list.slice(0, -1); } store(localStorage, BIN, null); return true; };
function bundle(names) {
  const pick = o => structuredClone(Object.fromEntries(Object.entries(o || {}).filter(([id]) => names.some(n => ofComp(id, n))))), results = pick(saved.results);
  return { at: new Date().toISOString(), names, results, finalists: pick(saved.finalists), draws: Object.fromEntries(Object.entries(pick(saved.draws)).filter(([id]) => id.includes('|'))), n: Object.values(results).reduce((n, x) => n + Object.keys(x.marks || {}).length, 0) };
}
const dropResults = (s, names) => { for (const part of ['results', 'finalists', 'draws']) for (const id of Object.keys(s[part])) if (names.some(n => ofComp(id, n)) && (part !== 'draws' || id.includes('|'))) delete s[part][id]; };
async function deleteResults(names, whole) {
  if (me.staff) throw new Error('حذف النتائج من دخول admin فقط');
  if (!await toBin([bundle(names), ...await inBin()].slice(0, 5))) throw new Error('المتصفح رفض حفظ نسخة للتراجع، فما حذفت شيء');
  save(s => { dropResults(s, names); if (whole) s.wiped = { ...s.wiped, results: new Date().toISOString() }; });
  store(localStorage, BIN + '-note', null); ui.group = {}; render(); toast(whole ? 'انحذفت كل النتائج' : 'انحذفت النتائج');
}
// Approved results are not deleted either, until they are opened one by one.
const SHUT1 = 'فيها نتائج معتمدة ومقفولة. افتحها أولًا بزر «فتح النتيجة المعتمدة»', closedIn = c => stagesOf(c).some(s => (drawOf(c, s)?.groups || []).some((_, i) => closedAt(c, s, i + 1)));
function askDelete(only) {
  const all = withResults(), any = only ? all.filter(x => x.c === only) : all, list = any.filter(x => !closedIn(x.c)), kept = any.filter(x => !list.includes(x)); if (kept.length && !list.length) return toast(SHUT1, true); if (!list.length) return toast(only ? `ما في نتائج مسجلة في ${nice(only)}` : 'ما في نتائج مسجلة', true);
  const boxes = list.map(x => [x, h('input', { type: 'checkbox', checked: true, onchange: () => paint() })]), every = h('input', { type: 'checkbox', checked: true, onchange: () => { for (const [, i] of boxes) i.checked = every.checked; paint(); } }), say = h('p', { class: 'note' }), ok = h('button', { type: 'button', class: 'btn danger' });
  const chosen = () => boxes.filter(([, i]) => i.checked).map(([x]) => x), line = x => [x.n ? marksText(x.n) : 'بدون نتائج', x.rounds && 'معها قرعات الأدوار التالية', x.shut && 'فيها نتيجة معتمدة'].filter(Boolean).join('، ');
  const paint = () => { const on = chosen(), n = on.reduce((n, x) => n + x.n, 0); every.checked = on.length === boxes.length; every.indeterminate = on.length > 0 && on.length < boxes.length; ok.disabled = !on.length; ok.textContent = on.length ? `حذف ${n ? marksText(n) : 'المختار'}` : 'اختر مسابقة';
    say.textContent = `تنحذف من ${link ? 'كل الأجهزة المربوطة' : 'هذا الجهاز'}، ومعها قرعات نصف النهائي والنهائي الطالعة منها. القرعة الأساسية واعتمادها وتعديلات البيانات والفرق كلها تبقى.${kept.length ? ` وما تنحذف ${kept.map(x => nice(x.c)).join('، ')}، لأن فيها نتائج معتمدة ومقفولة.` : ''}`; };
  const d = h('dialog', { class: 'ask bin' }, h('h2', {}, only ? `حذف نتائج ${nice(only)}` : 'حذف النتائج'), boxes.length > 1 && h('label', { class: 'check every' }, every, h('b', {}, 'كل المسابقات')),
    boxes.length > 1 ? h('div', { class: 'picks' }, boxes.map(([x, i]) => h('label', { class: 'check' }, i, h('span', {}, h('b', {}, nice(x.c)), h('small', { class: 'block' }, line(x)))))) : h('p', {}, `${nice(list[0].c)}: ${line(list[0])}`), say, h('p', { class: 'muted' }, 'تقدر ترجعها بعدها بزر «ترجيع النتائج المحذوفة».'),
    h('div', { class: 'row end' }, ok, h('button', { type: 'button', class: 'btn ghost', autofocus: true, onclick: () => d.close() }, 'إلغاء')));
  ok.onclick = async () => { const names = chosen().map(x => x.c.name); ok.disabled = true; try { await deleteResults(names, names.length === all.length); d.close(); } catch (e) { toast(e.message, true); ok.disabled = false; } };
  paint(); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal();
}
async function undelete() {
  const [x, ...rest] = await inBin(); if (!x) throw new Error('ما قدرت أفتح النتائج المحذوفة');
  const now = bundle(x.names), names = x.names.map(n => DATA.comps.find(c => c.name === n)).filter(Boolean).map(nice).join('، ');
  if (!await ask({ title: 'ترجيع النتائج المحذوفة', body: [`ترجع ${marksText(x.n)} انحذفت ${when(x.at)}: ${names}.`, now.n > 0 && `تحل محل ${marksText(now.n)} تسجلت بعد الحذف في نفس المسابقات، وتقدر تبدل بينهم مرة ثانية.`].filter(Boolean), yes: 'ترجيع' })) return;
  if (!await toBin(now.n ? [now, ...rest] : rest)) throw new Error('المتصفح رفض الحفظ، فما تغير شيء');
  save(s => { dropResults(s, x.names); for (const part of ['results', 'finalists', 'draws']) Object.assign(s[part], x[part]); }); store(localStorage, BIN + '-note', null); ui.group = {}; render(); toast('رجعت النتائج');
}
// In sight on the entry page and above every results list. Staff accounts do not get them.
const deleteButtons = only => me.staff ? [] : [button(only ? 'حذف نتائج المسابقة' : 'حذف النتائج', () => askDelete(only), `btn ghost drop${withResults().some(x => !only || x.c === only) ? '' : ' idle'}`), store(localStorage, BIN) && button('ترجيع النتائج المحذوفة', undelete, 'btn ghost')];
// Asked for by admin and published with the data: every device drops the results it had until then, once, and nothing else.
async function clearPublished() {
  const at = DATA.clear; if (!at || (saved.wiped?.results || '') >= at) return;
  const mine = full(snapshot()), clean = forget(mine, { ...saved.wiped, results: at }, full({})), gone = [...new Set([...Object.keys(mine.results).filter(id => !same(mine.results[id], clean.results[id])), ...Object.keys(mine.draws).filter(id => !clean.draws[id])].map(id => id.split('|')[0]))];
  if (gone.length) { const x = bundle(gone); if (!await toBin([x, ...await inBin()].slice(0, 5))) return toast('المتصفح رفض حفظ نسخة من النتائج، فما حذفت شيء', true); if (x.n) store(localStorage, BIN + '-note', String(x.n)); }
  quietly(() => save(s => { for (const k of ['results', 'draws', 'finalists']) s[k] = clean[k]; s.wiped = { ...s.wiped, results: at }; })); followDraws();
}
function clearedNote() {
  const n = +store(localStorage, BIN + '-note'); if (!n || me.staff || me.view) return null;
  return h('section', { class: 'card note-card' }, h('h2', {}, 'انحذفت كل النتائج'), h('p', {}, `انحذفت ${marksText(n)} من هذا الجهاز حسب طلبك. القرعات وتعديلات البيانات والفرق باقية.`), h('div', { class: 'row' }, button('تمام', () => { store(localStorage, BIN + '-note', null); render(); }, 'btn'), button('ترجيع النتائج المحذوفة', undelete, 'btn ghost')));
}

// Clears what was tried on this device. The published data is never touched, and what was cleared can be put back.
let TRASH = 'marmi-admin-trash';
function trials() {
  const base = id => !id.includes('|'), mine = Object.entries(saved.draws).filter(([id]) => base(id)).map(([id, d]) => [id, passedAll(d)]), names = list => list.map(([id]) => nice(DATA.comps.find(c => c.name === id))).join('، ');
  const kept = mine.filter(([, d]) => d.approved), loose = mine.filter(([, d]) => !d.approved), marks = Object.values(saved.results).reduce((n, x) => n + Object.keys(x.marks || {}).length, 0), rounds = Object.keys(saved.draws).filter(id => !base(id)).length;
  const edits = Object.keys(sealed.edits).length, added = Object.values(sealed.added).flat().length, gone = Object.keys(sealed.gone).length, moves = sealed.moves.length, swaps = (saved.shifts || []).length, kin = Object.keys(sealed.kin).length;
  const data = [edits && `سجلات معدلة ${edits}`, added && `مشاركين مضافين ${added}`, gone && `سجلات محذوفة ${gone}`, moves && `نقل ملكية ${moves}`, kin && `روابط عائلات`, swaps && `حركات القرعة ${swaps}`].filter(Boolean).join('، ');
  const box = (on, title, small) => { const i = h('input', { type: 'checkbox', checked: on }); return [i, h('label', { class: 'check' }, i, h('span', {}, h('b', {}, title), h('small', { class: 'block' }, small)))]; };
  const [a, A] = box(true, `النتائج (${marks})`, rounds ? 'ومعها قرعات نصف النهائي والنهائي، لأنها طالعة من هذه النتائج' : 'كل المسجل في تبويب النتائج'), [b, B] = box(true, 'تعديلات البيانات', data), [c, C] = box(false, `القرعات غير المعتمدة (${loose.length})`, `${names(loose)}. ترجع للقرعة المنشورة`);
  const hasA = marks > 0 || Object.keys(saved.results).length > 0 || rounds > 0, hasB = !!data, hasC = loose.length > 0, old = !!store(localStorage, TRASH);
  const wipe = async () => {
    const x = hasA && a.checked, y = hasB && b.checked, z = hasC && c.checked; if (!x && !y && !z) throw new Error('اختر وش تمسح أولًا'); if (x && DATA.comps.some(closedIn)) throw new Error(SHUT1);
    if (!await ask({ title: 'مسح التجارب', body: [`ينمسح من ${joined() ? 'كل أجهزتك المربوطة' : 'هذا الجهاز'}: ${[x && 'النتائج', y && 'تعديلات البيانات', z && 'القرعات غير المعتمدة'].filter(Boolean).join('، ')}.`, kept.length ? `تبقى القرعة المعتمدة: ${names(kept)}.` : 'ما في قرعة معتمدة على هذا الجهاز.', 'البيانات المنشورة على الموقع ما تتغير.'], yes: 'مسح', danger: true })) return;
    if (!store(localStorage, TRASH, JSON.stringify(await seal({ saved, sealed })))) throw new Error('المتصفح رفض حفظ نسخة للتراجع، فما مسحت شيء');
    if (y) await saveSealed(() => { sealed = { ...none(), teams: sealed.teams, boxes: sealed.boxes, whys: sealed.whys }; });
    save(s => { if (x) { s.results = {}; s.finalists = {}; for (const id of Object.keys(s.draws)) if (!base(id)) delete s.draws[id]; } if (y) s.shifts = []; const at = new Date().toISOString(); s.wiped = { ...s.wiped, ...(x ? { results: at } : {}), ...(y ? { data: at } : {}) }; if (z) for (const [id] of loose) delete s.draws[id]; });
    ui.group = {}; render(); toast('انمسحت التجارب');
  };
  if (me.staff || !hasA && !hasB && !hasC && !old) return null;
  return h('section', { class: 'card trials' }, h('h2', {}, joined() ? 'مسح التجارب من كل الأجهزة' : 'مسح التجارب من هذا الجهاز'), hasA || hasB || hasC ? [hasA && A, hasB && B, hasC && C, h('p', { class: 'note' }, kept.length ? `القرعة المعتمدة تبقى مثل ما هي: ${names(kept)}.` : 'ما في قرعة معتمدة على هذا الجهاز. لو اعتمدتها على جهاز ثاني، امسح التجارب من هناك.')] : h('p', { class: 'muted' }, 'ما بقيت تجارب على هذا الجهاز.'),
    h('div', { class: 'row' }, (hasA || hasB || hasC) && button('مسح التجارب', wipe, 'btn danger'), old && button('التراجع عن آخر مسح', () => putBackAll(TRASH), 'btn ghost')));
}

// ---------- frame
const TABS = [['draw', 'القرعة', drawTab], ['sheets', 'الكشوف والطباعة', sheetsTab], ['results', 'النتائج', resultsTab], ['data', 'سجل المشاركين', dataTab], ['keep', 'الحفظ والمزامنة', () => [...[linkCard()].flat(), twinCard(), appCard(iconLink, shareText, !nameOnly()), staffCard(), crossCard(), freshNote(true), backup(), trials()]]];
let page = 'home';
function go(c) { if (!hasComps() || !inScope(c)) return toast(NOTSEEN, true); page = ''; comp = c; stage = 'main'; ui.search = ''; render(); scrollTo(0, 0); }
// ---------- المالية: for the admin login only. Staff do not get the prizes, the page or the key.
let purse = null;
// The earlier years, for the admin login only: no other account loads the code, the look or the data.
let past = null;
async function openPast() {
  if (!isBoss()) return; const css = new Promise(ok => document.head.append(h('link', { rel: 'stylesheet', href: url('admin/past.css?v=20270102z').href, onload: ok, onerror: ok })));
  try { const { startPast } = await import('./past.js?v=20270102z'); await css; past = startPast({ secret: vault.secret, purse: () => purse, open: () => page === 'past' ? pastAgain() : visit('past'), home: () => goHome(), again: () => { if (page === 'past') pastAgain(); } }); } catch (e) { console.warn(e); }
}
const pastAgain = () => { const y = scrollY; render(); scrollTo(0, y); };
async function openMoney() {
  if (me.staff || !DATA.finance) return;
  const again = () => { if ((page === 'money' || page === 'past' && !past.busy()) && !document.querySelector('dialog[open]') && !view.contains(document.activeElement?.closest('input,select,textarea'))) { const y = scrollY; render(); scrollTo(0, y); } };
  try { purse = await openPurse({ secret: vault.secret, token: () => link, changed: again }); } catch (e) { console.warn(e); toast(e.message, true); return; }
  setInterval(() => { if (['money', 'past'].includes(page) && document.visibilityState === 'visible') purse.sync(); }, 20000);
}
// Shows another competition and round to the pages that work on the open one, and puts the open one back.
function during(c, s, work) { const was = [comp, stage]; [comp, stage] = [c, s]; try { return work(); } finally { [comp, stage] = was; } }
// The winners of a competition as its results stand now: the last round, and in هدد التحدي everyone who went through as well.
function prizeWinners(name) {
  const c = DATA.comps.find(x => x.name === name); if (!c) return null;
  const last = stagesOf(c).at(-1), w = winners(c.kind, orderOf(c, last), official(c, last)), map = byKey.get(c.name), line = (k, more) => { const r = map.get(birdOf(k)), x = personOf(c, r.v); return { key: `${birdOf(k)}${more.kind ? '|t' : ''}`, name: x.o || x.n, team: x.t, nid: x.id, ...more }; };
  const lines = w.keys.map((k, i) => k && map.has(birdOf(k)) && line(k, { kind: '', rank: i + 1 })).filter(Boolean), done = !!saved.results[slot(c, last)]?.done;
  if (c.kind !== 'hadad') return { lines, done, tie: w.tie };
  const groups = orderOf(c, 'main'), went = passed(c, 'main').keys.map(k => line(k, { kind: 'through', group: groups.findIndex(g => g.includes(k)) + 1 }));
  return { lines: [...lines, ...went], done: lines.length ? done : !!saved.results[slot(c, 'main')]?.done };
}
// The results that go with a payment letter, as the results page prints them.
function prizeResults(name) {
  const c = DATA.comps.find(x => x.name === name); if (!c) return []; const last = stagesOf(c).at(-1), make = (s, types) => during(c, s, () => types.flatMap(t => { const y = resultTable(t); if (!y.rows.length) return []; return sheetPages(c.kind, 'names', [resultGroup(y)], { ...options(), noun: '', cols: y.cols }); }));
  return [...winners(c.kind, orderOf(c, last), official(c, last)).keys.some(Boolean) ? make(last, ['win', 'full']) : [], ...c.kind === 'hadad' ? make('main', ['main']) : []];
}
// A viewing account gets the prizes and who won them. The bank details, the documents and the letters stay with admin.
const NOTSEEN = 'هذه القائمة غير مفتوحة لحسابك', tabsNow = () => TABS.filter(([k]) => sees(k)), hasComps = () => tabsNow().some(([k]) => k !== 'keep');
const usersPage = () => usersView({ viewers: DATA.viewers, door: on => on ? leaveKey(true) : call('/api/team/door', { key: crew.boss, body: { off: true } }), key: crew.boss, safe: crew.safe, ready: () => { if (!hub) { hubAsked = 0; syncNow(); } }, again: () => page === 'users' && !document.querySelector('dialog[open]') && render(), share: shareText,
  envelope: (list, user) => sealFor(list, user, crew.team, { view: veil.view, mask: text64(veil.mask) }),
  sheet: async rows => { const title = `حسابات موقع الإدارة ${YEAR}`; download(`${title}.xlsx`, await (await office()).dataXlsx(await lib('exceljs.min.js', 'ExcelJS'), [{ name: 'الحسابات', title, heads: ['الاسم', 'العمل', 'اسم المستخدم', 'كلمة المرور'], rows }], { date: dateText(today()) }), XLSX); } });
// Closed for an account of the team: printing it was not given, and the tools of a page that is not its work.
function shutHere(e) {
  if (e.closest('[data-free]')) return false; if (!may('print') && prints(e)) return true; if (me.view) return shut(e);
  const need = page ? NEEDS[page] : { results: 'results', data: 'data' }[tabName]; return need !== undefined && !may(need) && !e.closest('dialog') && (shut(e) || e.matches('.record'));
}
const moneyPage = () => me.view || me.team ? prizesView(DATA.prizes || [], prizeWinners) : financeView({ prizes: DATA.finance, purse, site: prizeWinners, races: DATA.comps.map(c => [c.name, nice(c)]), names: () => new Map(DATA.comps.flatMap(c => c.rows.map(r => personOf(c, r.v))).filter(x => x.o || x.n).map(x => [x.o || x.n, x])), today, dateText, again: () => page === 'money' && render(), link: () => visit('keep') },
  { print, pdfFile, preview, download, lib, office, results: prizeResults, XLSX, year: YEAR });
const PAGES = { home: ['اللوحة الرئيسية', () => easy() ? easyPage() : homePage()], harvest: ['أخبار حصاد اليوم', () => harvestPage()], past: ['أرشيف البطولات', () => past.page()], names: ['كشوف الأسماء', () => namesPage()], approve: ['اعتماد النتائج', () => approvePage()], stats: ['إحصائيات المهرجان', () => statsPage()], sizes: ['أعداد المجموعات', () => sizesPage()], look: ['قرض الطير', () => lookPage()], again: ['الإعادات', () => againPage()], enter: ['رصد النتائج', () => enterPage()], plan: ['جدول المهرجان', () => planPage()], day: ['التقرير اليومي', () => dayPage()], kass: ['ملفات قناة الكأس', () => kassPage()], moves: ['نقل الملكية', () => movesPage()], shifts: ['سجل تحركات القرعة', () => shiftsPage()], review: ['تدقيق البيانات', () => reviewPage()], teams: ['الفرق المشاركة', () => teamsPage()], person: ['كشف شخص أو فريق', () => personPage()], boxes: ['ملصقات الصناديق', () => boxesView({ names: DATA.boxes, edits: sealed.boxes, linked: joined(), link: () => visit('keep'), keep: async (id, x) => { await saveSealed(s => { s.boxes = { ...s.boxes, [id]: { ...x, at: new Date().toISOString(), by: me.name } }; }); render(); } }, () => page === 'boxes' && render(), { picture, print, pdf, preview, waButton, download, lib, office, XLSX })], money: ['مالية الجوائز', () => moneyPage()], staff: ['سجل عمل الموظفين', () => staffPage()], users: ['المستخدمون', () => usersPage()], keep: ['الحفظ والمزامنة', () => [h('div', { class: 'head' }, h('h1', {}, 'الحفظ والمزامنة')), ...[linkCard()].flat(), bellCard(), passCard(), ownBar() && phone.matches && barCard(), twinCard(), appCard(iconLink, shareText, !nameOnly()), staffCard(), crossCard(), freshNote(true), backup(), trials()]] };
const MENU = [['نظرة عامة', ['home', 'harvest', 'past', 'stats', 'person']], ['عمليات اليوم', ['enter', 'approve', 'names', 'sizes', 'look', 'again', 'day', 'kass']], ['تنظيم المهرجان', ['plan', 'shifts', 'moves', 'teams', 'boxes']], ['الإدارة والمتابعة', ['review', 'money', 'staff', 'users', 'keep']]];
// What changing a page is called in an account of the team. The pages that stand here without a name are only looked at.
const NEEDS = { enter: 'results', plan: 'plan', shifts: '', look: 'look', again: 'results', moves: '', teams: 'teams', boxes: 'boxes' };
const menu = () => MENU.map(([t, list]) => [t, list.filter(k => !sees(k) ? false : k === 'users' ? !!crew?.boss && !me.staff && !me.view : k === 'money' && me.team ? !!DATA.prizes : k === 'money' ? !!purse || me.view : k === 'review' ? !me.view : k === 'approve' ? !me.staff && !me.view && !!crew?.boss : k === 'names' ? !!me.team : k === 'sizes' ? !!HADAD() : k === 'enter' && easy() ? false : k === 'staff' ? (!me.staff || me.team) && (DATA.staff || me.team) : k !== 'boxes' || DATA.boxes)]);
const ICON = { past: '<path d="M3.500 5h17v4.500h-17zM5 9.500h14V20H5zM9.500 13.500h5"/>', harvest: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.500 8.500h6v3.500h-6zM7.500 15h6"/>', sizes: '<path d="M4 4h7v7H4zM13.500 4h6.500v7h-6.500zM4 13.500h7V20H4zM13.500 13.500h6.500V20h-6.500z"/>', tick: '<path d="m4 12.500 5 5L20 6.500"/>', again: '<path d="M4.500 11a7.500 7.500 0 0 1 13-4.500L20 9M20 4v5h-5M19.500 13a7.500 7.500 0 0 1-13 4.500L4 15M4 20v-5h5"/>', names: '<path d="M5 3.500h14v17H5zM8.500 8h7M8.500 12h7M8.500 16h4"/>', approve: '<path d="M5 3.500h14v17H5z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>', person: '<circle cx="8" cy="8" r="3.500"/><path d="M2 20c0-3.600 2.600-6 6-6 1.600 0 3 .5 4 1.400M15 5h7M15 10h7M16 15h6M16 20h6"/>', shifts: '<path d="M7 4v14M3.500 7.500L7 4l3.500 3.500M17 20V6M13.500 16.500L17 20l3.500-3.500"/>', teams: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6"/><path d="M15.500 5a3.300 3.300 0 0 1 0 6.200M18 14.500c2.200.8 3.500 2.800 3.500 5.500"/>', boxes: '<path d="M3.500 8L12 3.500 20.500 8v8.500L12 21l-8.500-4.500zM3.500 8l8.500 4.500L20.500 8M12 12.500V21"/>', moves: '<path d="M4 9h15M15 5l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>', review: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>', money: '<path d="M3 6.500h18v11H3z"/><circle cx="12" cy="12" r="2.800"/><path d="M6.500 12h.01M17.500 12h.01"/>', users: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.600 2.900-6 6.500-6 1.300 0 2.500.3 3.500.9M18 13.500v7M14.500 17h7"/>', staff: '<path d="M4 7.500h16V20H4zM9 7.500V4h6v3.500M4 13h16M12 12v2.500"/>', comp: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H3.500c0 3 1.500 5 4 5M17 5.500h3.500c0 3-1.500 5-4 5M12 14v3.500M8 20.500h8"/>', stats: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M16 3.500A9 9 0 0 1 20.500 8H16z"/>', plus: '<circle cx="10" cy="8" r="4"/><path d="M3 20c0-4 3-6 7-6M18 13v8M14 17h8"/>', plan: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', look: CUT, back: '<path d="M5 12h14M13 6l6 6-6 6"/>', enter: '<path d="M9 5h11v15H4V5h5zM9 3h6v4H9zM8 14l3 3 5-6"/>', home: '<path d="M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z"/>', find: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>', day: '<path d="M5 20V11M12 20V4M19 20v-6"/>', kass: '<path d="M3 11.500L21 4l-6 17-4-7z"/>', keep: '<path d="M12 15V4M7.500 8.500L12 4l4.500 4.500M4 14v6h16v-6"/>' };
const icon = k => { const s = h('span', { class: 'ic', 'aria-hidden': 'true' }); s.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`; return s; };
// Every page of the main menu as an icon of the bar on a phone, the ones of the day first. An account gets the icons of the pages it may open and no others.
const SHORT = { home: 'الرئيسية', harvest: 'الأخبار', enter: 'النتائج', find: 'بحث', comps: 'المسابقات', keep: 'الحفظ', plan: 'الجدول', money: 'المالية', day: 'التقرير', approve: 'الاعتماد', stats: 'الإحصائيات', past: 'الأرشيف', names: 'الكشوف', sizes: 'الأعداد', look: 'قرض الطير', again: 'الإعادات', kass: 'قناة الكأس', person: 'كشف شخص', teams: 'الفرق', moves: 'نقل الملكية', shifts: 'التحركات', boxes: 'الملصقات', review: 'التدقيق', users: 'المستخدمون', staff: 'الموظفون' };
// The number of birds in each group stands where the page of saving was, and the other way round (the user, 2 Jan 2027). For admin first, like the order each person gives the bar.
const ownBar = () => isBoss() && !asBefore();
function barKeys() {
  const mine = new Set(menu().flatMap(([, l]) => l)), all = Object.keys(SHORT); if (ownBar()) { const a = all.indexOf('sizes'), b = all.indexOf('keep'); [all[a], all[b]] = [all[b], all[a]]; }
  return all.filter(k => k === 'find' || (k === 'comps' ? hasComps() : mine.has(k)));
}
const inOrder = list => { const row = dock.querySelector('.slide'); if (!row) return; for (const k of list) { const b = row.querySelector(`[data-b="${k}"]`); if (b) row.append(b); } row.dispatchEvent(new Event('place')); row.dispatchEvent(new Event('scroll')); };
function dockIcons() {
  const keys = barKeys(); return (ownBar() ? firstOrder(me.user || 'admin', keys) : keys).map(k => [k, SHORT[k]]).map(([k, t]) => h('button', { type: 'button', 'data-b': k, ...(k === 'find' ? {} : k === 'comps' ? { 'data-comps': '' } : { 'data-p': k }), ...(k === 'keep' ? { 'data-work': 'الحفظ والمزامنة' } : {}), onclick: () => k === 'find' ? finder() : k === 'comps' ? compsSheet() : turn(() => visit(k), between([...dock.querySelectorAll('[data-p]')].map(b => b.dataset.p), page, k)) }, icon(k === 'comps' ? 'comp' : k), h('span', {}, t), k === 'keep' && h('i', { hidden: true })));
}
// The competitions, from their icon.
function compsSheet() {
  const d = h('dialog', { class: 'ask comps-sheet', onclose: () => d.remove() }, h('form', { method: 'dialog' }, h('h2', {}, 'المسابقات'),
    [['هدد التحدي والطلع', ['hadad', 'tala']], ['الدعو', ['dawo']], ['السلوقي', ['saluki']]].map(([t, kinds]) => { const l = DATA.comps.filter(c => kinds.includes(c.kind) && inScope(c)); return l.length > 0 && [h('h3', {}, t), h('div', { class: 'grid2' }, l.map(c => h('button', { type: 'button', 'data-free': '', 'aria-current': String(!page && c === comp), onclick: () => { d.close(); turn(() => go(c)); } }, h('span', {}, nice(c).replace(/^(دعو|السلوقي) /, '')), h('i', {}, c.rows.length))))]; }),
    h('div', { class: 'row end' }, h('button', { class: 'btn ghost', value: 'no', 'data-free': '' }, 'إغلاق'))));
  d.addEventListener('click', e => { if (e.target === d) d.close(); }); document.body.append(d); d.showModal();
}
// After the site moved itself to a newer version, the page that was open opens again.
function comeBack() {
  const was = store(sessionStorage, 'marmi-return') && store(sessionStorage, 'marmi-at'), c = DATA.comps.find(x => x.name === was); store(sessionStorage, 'marmi-return', null);
  if (c && inScope(c) && hasComps()) { page = ''; comp = c; } else if (menu().some(([, list]) => list.includes(was))) page = was;
}
// The way back to the dashboard, on every page but the dashboard itself. The device's own back button does the same instead of leaving the site.
const goHome = () => { document.activeElement?.blur(); visit('home'); };
const back = cls => h('button', { type: 'button', class: `btn ghost back ${cls}`, 'aria-label': 'رجوع للوحة الرئيسية', onclick: goHome }, icon('back'), h('span', {}, cls === 'on-phone' ? 'رجوع' : 'اللوحة الرئيسية'));
const onBack = () => { const d = document.querySelector('dialog[open]'); if (d) { d.close(); if (page !== 'home') history.pushState({ marmi: 1 }, ''); } else if (page !== 'home') goHome(); };
const visit = p => { if (!sees(p)) return toast(NOTSEEN, true); leaveFinance(); page = p; ui.day = ui.kass = ui.enter = ui.harvest = ''; ui.find = ''; ui.again = null; render(); scrollTo(0, 0); }, openDay = () => visit('day');
// A page left open past midnight is drawn again, so that its reports carry the new day.
let drawnOn = '';
const dayStamp = () => `${today()} ${workday()}`;
// The pages that stood on the day that ended open on the new one. A day somebody chose himself stays.
const turnDay = was => { if (!was || was === workday() || asBefore()) return; for (const k of ['enter', 'day', 'lookDay', 'namesDay', 'staffDay']) if (ui[k] === was) ui[k] = k === 'staffDay' ? null : ''; if (ui.kass === nextDay(was)) ui.kass = ''; };
const newDay = () => { if (!drawnOn || document.hidden || drawnOn === dayStamp() || document.querySelector('dialog[open]') || document.activeElement?.matches('input, textarea, select')) return; const y = scrollY; render(); scrollTo(0, y); };
setInterval(newDay, 30000); addEventListener('visibilitychange', newDay); addEventListener('focus', newDay);

// ---------- the head every page shares: its section, its task, its own figures and its main action
const ABOUT = {
  past: ['السنوات السابقة', () => past.about(), () => past.figures()],
  sizes: ['عمليات اليوم', () => `المتبقي في هدد التحدي بعد الإعادات، ${dateText(today())}. اضغط على المجموعة لتفاصيلها.`, () => { const l = sizeRows().filter(x => !x.done), sum = k => l.reduce((n, x) => n + x[k], 0); return [[sum('all'), 'طير متبقي'], [l.length, 'مجموعة متبقية'], [sum('again'), 'إعادة']]; }],
  again: ['عمليات اليوم', 'كل طير يعاد في هدد التحدي، ومتى يشارك، والمجموعات المتبقية.'],
  approve: ['عمليات اليوم', 'ما سجلته حسابات الفريق، والشرائح اللي تبدلت، للمراجعة والاعتماد.'], names: ['عمليات اليوم', 'أسماء المشاركين وشرائحهم في الأيام الباقية، للعرض فقط.'],
  stats: ['نظرة عامة', 'أعداد المشاركات في كل مسابقة، وجنسيات المشاركين في هدد التحدي.', () => [[DATA.comps.reduce((n, c) => n + c.rows.length, 0), 'مشاركة'], [DATA.comps.length, 'مسابقة'], [DATA.comps[0].rows.length, 'طير في هدد التحدي']]],
  person: ['نظرة عامة', 'كل طيور الشخص أو الفريق في جميع المسابقات، بالقرعة والموعد والحالة والنتيجة، في كشف واحد جاهز للطباعة.'],
  enter: ['عمليات اليوم', 'سجل حضور كل مجموعة ونتيجتها، وتابع ما تبقى من اليوم.'],
  look: ['عمليات اليوم', () => me.view ? 'طيور هدد التحدي الباقي لها قرض، مرتبة بالمجموعات.' : 'طيور هدد التحدي الباقي لها قرض قبل موعد مشاركتها. ضغطة واحدة ويصير الطير مؤكد.', () => { if (easy()) return []; const x = lookLists(); return [[x.rows.length, 'باقي للقرض'], me.view && me.team && [new Set(x.rows.filter(r => r.at).map(r => r.at[0])).size, 'مجموعات فيها قرض'], [x.done.length, 'مؤكدة'], [x.rows.filter(r => !r.c).length, 'بدون شريحة']].filter(Boolean); }],
  day: ['عمليات اليوم', 'الحضور والغياب والمتأهلون في يوم واحد، جاهز للطباعة والإرسال.', () => { const r = dayRows(ui.day), a = f => r.reduce((n, x) => n + f(x), 0), all = a(x => x.t.all); return [[all, 'طيور اليوم'], [a(x => x.t.here), 'حضور'], [a(x => x.t.away), 'غياب'], [a(x => x.t.blank), 'لم يُسجل']]; }],
  kass: ['عمليات اليوم', 'كشوف اليوم التالي وجوالات المتأهلين، ملفات جاهزة لفريق البث.', () => { const r = onDay(ui.kass); return [[new Set(r.map(g => g.c.name)).size, 'مسابقة'], [r.length, 'مجموعة'], [r.reduce((n, g) => n + g.keys.length, 0), 'طير']]; }],
  plan: ['تنظيم المهرجان', 'موعد كل مسابقة وفترتها. الكشوف والتقارير تأخذ تاريخها من هنا.', () => { const { days } = agenda(), on = days.filter(([, x]) => x.am.length + x.pm.length + x[''].length), all = on.flatMap(([, x]) => [...x.am, ...x.pm, ...x['']]); return [[on.length, 'يوم منافسات'], [all.length, 'موعد'], [all.filter(x => x.done).length, 'مكتمل'], [all.filter(x => x.moved).length, 'تغير موعده']]; }],
  shifts: ['تنظيم المهرجان', 'كل طير انتقل من مكان إلى مكان بعد القرعة: من أين، وإلى أين.', () => [[view.querySelectorAll('.shift').length, 'حركة نقل']]],
  moves: ['تنظيم المهرجان', 'سجل نقل طير من مالك إلى آخر، واطبع كشف النقل المعتمد.', () => { const l = transfersAll(); return [[l.length, 'عملية نقل'], [new Set(l.map(m => m.comp)).size, 'مسابقة']]; }],
  teams: ['تنظيم المهرجان', 'الفرق ومسؤولوها وعدد مشاركات كل فريق.'],
  boxes: ['تنظيم المهرجان', 'ملصق لكل صندوق باسمه ورقمه، بالمقاس والعدد الذي تحتاجه.', () => [[boxCount(), 'صندوق']]],
  review: ['الإدارة والمتابعة', 'البيانات المتعارضة أو الناقصة في كل المسابقات. لا يتغير شيء إلا بتعديل منك.'],
  money: ['الإدارة والمتابعة', 'الجوائز المستحقة وكتب الصرف وبيانات الفائزين البنكية.'],
  users: ['الإدارة والمتابعة', 'لكل شخص اسم وكلمة مرور وشغله. يدخل من أي جهاز بدون رابط تفعيل.'],
  staff: ['الإدارة والمتابعة', 'ما سجله كل موظف في اليوم، بالوقت والتفاصيل.', () => { const l = deeds(), d = ui.staffDay ?? workday(); return [[l.filter(x => workday(x.at) === d).length, 'عملية في اليوم'], [(DATA.staff?.names || []).length, 'موظف']]; }],
  keep: ['الإدارة والمتابعة', 'ربط الأجهزة، والنسخة الاحتياطية، وإرسال العمل بين الأجهزة.', () => [[joined() ? 'مربوط' : 'غير مربوط', 'حالة هذا الجهاز'], [pending().length, 'تعديل لم يُرسل']]],
  comp: ['المسابقات', ''],
};
const boxCount = () => view.querySelectorAll('.chips.boxes button').length - 1;
const PAPER_PAGES = ['person', 'day', 'kass', 'moves', 'boxes', 'comp'];
// A title comes in word by word, once, when its page is opened; a page drawn again after an entry stays still.
let shownAt = '';
function entrance(h1, head) {
  const at = page || comp.name, first = at !== shownAt; shownAt = at; if (!first || !h1) return;
  let i = 0; const walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT), texts = []; while (walk.nextNode()) texts.push(walk.currentNode);
  for (const t of texts) t.replaceWith(...t.data.split(/(\s+)/).filter(Boolean).map(w => w.trim() ? h('span', { class: 'tt-w', style: `--i:${i++}` }, w) : w));
  head.classList.add('tt-in');
}
function dress(k) {
  view.className = k === 'home' ? '' : 'pg pg-' + k; if (k === 'home' && easy()) view.className = 'pg pg-easy'; if (k === 'home') return entrance(view.querySelector('.hm-hero h1'), view.querySelector('.hm-hero'));
  const head = view.querySelector(':scope>.head'), about = ABOUT[k], h1 = head?.querySelector('h1'); if (!h1) return; entrance(h1, head);
  const way = view.querySelector(':scope>.back'), acts = [...head.children].filter(x => x !== h1 && !x.contains(h1) && !x.classList.contains('stats')), own = head.querySelector('.stats'), inner = h1.parentElement !== head ? h1.parentElement : null;
  // The figures the page already shows move up to its head.
  const mine = k === 'comp' ? [...own.children] : k === 'money' ? [...view.querySelectorAll(':scope>.tiles>div')] : ['enter', 'teams', 'review'].includes(k) ? [...view.querySelectorAll('.card>.tally>div')] : [];
  const nums = mine.length ? mine.map(d => [d.querySelector('b').textContent, d.querySelector('span').textContent]) : about[2]?.() || [];
  if (mine.length) mine[0].parentElement.remove();
  const say = k === 'comp' ? 'القرعة والكشوف والنتائج وسجل المشاركين في مكان واحد.'  : typeof about[1] === 'function' ? about[1]() : about[1], look = view.querySelector(':scope>.look-open'); if (look) { acts.push(...look.children); look.remove(); }
  if (inner) for (const x of [...inner.children]) if (x !== h1) acts.unshift(x);
  head.classList.add('pg-band'); inner?.remove();
  head.replaceChildren(h('i', { class: 'pg-art', 'aria-hidden': 'true' }), h('div', { class: 'pg-way' }, way, h('span', {}, about[0])),
    h('div', { class: 'pg-name' }, icon(k), h('div', {}, h1, h('p', {}, say))), ...acts.length ? [h('div', { class: 'pg-acts' }, ...acts)] : [],
    nums.length ? h('dl', { class: 'pg-nums' }, nums.map(([n, t]) => h('div', {}, h('dt', {}, t), h('dd', { class: String(n).length > 9 ? 'long' : '' }, n)))) : '');
  const paper = view.querySelector(':scope>.preview'); if (!paper || !PAPER_PAGES.includes(k)) return;
  // The controls stay beside the sheet while it is looked at.
  const rest = [...view.children], at = rest.indexOf(paper), sheet = h('section', { class: 'pg-paper' }), side = h('div', { class: 'pg-side' }), from = rest.some(x => x.matches('.pg-days')) ? rest.indexOf(head) + 2 : k === 'comp' ? rest.findIndex(x => x.matches('.tabs')) + (rest.some(x => x.matches('.seg')) ? 2 : 1) : rest.indexOf(head) + 1;
  const set = [rest[at - 1], paper, rest[at + 1]].filter(x => x && (x === paper || x.matches('p.muted.center,button.wide'))); for (const x of rest.slice(from)) if (!set.includes(x)) side.append(x);
  sheet.append(...set); view.append(h('div', { class: 'pg-studio' }, side, sheet));
}
// The days of the festival in one row, each with what is left of it.
const DAY_SHORT = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MONTH = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const festDays = () => { const { first, last } = DATA.schedule || {}, out = []; if (!first) return [...new Set([...everyGroup()].map(g => dayOf(g.c, g.s, g.n)).filter(Boolean))].sort(); for (let d = first; d <= last; d = nextDay(d)) out.push(d); return out; };
function dayStrip(days, on, turn, state, word) {
  const strip = h('div', { class: 'pg-days', role: 'group', 'aria-label': 'الأيام' }, days.map(d => { const [y, m, n] = d.split('-').map(Number); return h('button', { type: 'button', class: [state?.(d), d === workday() && 'now'].filter(Boolean).join(' '), 'aria-pressed': String(d === on), 'aria-label': dateText(d), 'data-d': d, onclick: () => turn(d) }, h('small', {}, DAY_SHORT[new Date(y, m - 1, n).getDay()]), h('b', {}, n), h('span', {}, word ? word(d) : d === workday() ? 'اليوم' : MONTH[m - 1])); }));
  requestAnimationFrame(() => { const x = strip.querySelector('[aria-pressed=true]'); if (x) strip.scrollLeft += x.getBoundingClientRect().left + x.offsetWidth / 2 - strip.getBoundingClientRect().left - strip.offsetWidth / 2; });
  return strip;
}
function render() {
  turnDay(drawnOn.split(' ')[1]); drawnOn = dayStamp(); endParty();
  store(sessionStorage, 'marmi-at', page || comp.name);
  for (const b of root.querySelectorAll('nav button')) b.setAttribute('aria-current', String(b.dataset.c === (page || comp.name)));
  for (const b of dock.querySelectorAll('[data-p]')) b.setAttribute('aria-current', String(b.dataset.p === page));
  dock.querySelector('[data-comps]')?.setAttribute('aria-current', String(!page)); dock.querySelector('.slide')?.dispatchEvent(new Event('place'));
  paintWork();
  root.querySelector('.phone select').value = page || comp.name;
  root.querySelector('.phone .back').hidden = page === 'home';
  if (page !== 'home' && !history.state?.marmi) history.pushState({ marmi: 1 }, '');
  for (const c of hasComps() ? DATA.comps.filter(inScope) : []) { root.querySelector(`nav [data-c="${c.name}"] i`).textContent = c.rows.length; root.querySelector(`.phone option[value="${c.name}"]`).textContent = `${nice(c)} (${c.rows.length})`; }
  if (page) { document.title = `${PAGES[page][0]} | إدارة ${YEAR}`; view.replaceChildren(...[page !== 'home' && back(''), ...PAGES[page][1]()].filter(Boolean)); dress(page); drawn(page); return; }
  if (!stagesOf().includes(stage)) stage = 'main'; if (!tabsNow().some(([k]) => k === tabName)) tabName = tabsNow()[0][0];
  const d = drawOf(comp, 'main'), owners = new Set(comp.rows.map(r => r.n)).size, fees = comp.rows.filter(r => r.fee).length;
  document.title = `${nice(comp)} | إدارة ${YEAR}`;
  view.replaceChildren(...[
    back(''),
    h('div', { class: 'head' }, h('h1', {}, nice(comp)), h('div', { class: 'stats' }, [[comp.kind === 'saluki' ? 'سلوقي' : 'طير', comp.rows.length], fees && ['منها رسوم', fees], ['مالك وفريق', owners], ['القرعة', d ? d.approved ? 'معتمدة' : 'منفذة' : 'لم تُعمل']].filter(Boolean).map(([t, v]) => h('div', {}, h('b', {}, v), h('span', {}, t))))),
    comp.kind === 'hadad' && sees('look') && h('div', { class: 'row look-open' }, button(`قرض الطير (${lookLists().rows.length})`, () => visit('look'), 'btn gold'), sees('again') && button(`الإعادات (${countOf(repeatsNow()).left})`, () => visit('again'), 'btn ghost')),
    h('div', { class: 'tabs', role: 'tablist' }, tabsNow().map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === tabName), onclick: () => turn(() => { tabName = k; render(); }, between(tabsNow().map(x => x[0]), tabName, k)) }, t))),
    ...drawChoice(comp.name) || [], ...TABS.find(([k]) => k === tabName)[2](),
  ].filter(Boolean));
  dress('comp'); drawn(comp.name);
}
// A fresh start published with the data: every device clears its own trials once, and keeps them aside in case something was real.
let BEFORE = 'marmi-admin-before';
let fresh = '';
async function freshStart() {
  const at = DATA.reset; if (!at || (saved.wiped?.fresh || '') >= at) return;
  const mine = full(snapshot()), w = { results: at, data: at, fresh: at }, max = k => [saved.wiped?.[k], at].filter(Boolean).sort().at(-1), clean = forget(mine, w, full({})), changed = !same({ ...clean, wiped: 0 }, { ...mine, wiped: 0 });
  if (changed && !store(localStorage, BEFORE, JSON.stringify(await seal({ saved, sealed, at: new Date().toISOString() })))) { toast('المتصفح رفض حفظ نسخة قبل التصفير، فما مسحت شيء', true); return; }
  if (changed) { const n = Object.values(mine.results).reduce((n, x) => n + Object.keys(x.marks || {}).length, 0), e = Object.keys(mine.edits).length + Object.values(mine.added).flat().length + Object.keys(mine.gone).length; fresh = [n && `النتائج (${n})`, e && `تعديلات البيانات (${e})`, mine.moves.length && `نقل ملكية (${mine.moves.length})`].filter(Boolean).join('، ') || 'القرعات غير المعتمدة أو المواعيد'; store(localStorage, BEFORE + '-note', fresh); }
  const undo = Object.entries(mine.draws).filter(([id]) => !clean.draws[id]);
  if (changed) await quietly(() => saveSealed(() => { sealed = Object.fromEntries(HIDDEN.map(k => [k, clean[k]])); }));
  quietly(() => save(s => { for (const k of ['draws', 'finalists', 'results', 'set', 'shifts']) s[k] = clean[k]; for (const [id, d] of undo) s.archive.unshift({ ...d, slot: id, closed: new Date().toISOString() }); s.wiped = { ...s.wiped, results: max('results'), data: max('data'), fresh: at }; }));
}
const putBackAll = async key => {
  const x = await unseal(JSON.parse(store(localStorage, key))).catch(() => null); if (!x) throw new Error('ما قدرت أفتح النسخة الممسوحة');
  if (!await ask({ title: 'التراجع عن المسح', body: 'يرجع كل شيء على هذا الجهاز مثل ما كان قبل المسح، وأي شغل بعد المسح ينشال.', yes: 'ترجيع', danger: true })) return;
  await saveSealed(() => { sealed = { ...none(), ...x.sealed }; }); save(s => { const w = s.wiped, acts = s.acts; for (const k of Object.keys(s)) delete s[k]; Object.assign(s, blank(), x.saved, w ? { wiped: w } : {}, acts ? { acts } : {}); }); store(localStorage, key, null); store(localStorage, BEFORE + '-note', null); render(); toast('رجع كل شيء');
};
// Said once on the home page, and kept on the saving page as long as the copy exists.
function freshNote(always) {
  const what = store(localStorage, BEFORE + '-note'); if (me.staff || me.view || !store(localStorage, BEFORE) || !always && !what) return null;
  return h('section', { class: 'card note-card' }, h('h2', {}, 'الموقع بدأ من جديد'), h('p', {}, what ? `انمسحت التجارب من هذا الجهاز: ${what}. القرعة المعتمدة والبيانات المنشورة باقية.` : 'التجارب اللي انمسحت مع التصفير محفوظة على هذا الجهاز.'), h('div', { class: 'row' }, !always && button('تمام', () => { store(localStorage, BEFORE + '-note', null); render(); }, 'btn ghost'), button('ترجيع التجارب', () => putBackAll(BEFORE), 'btn ghost')));
}
async function open(data) { const end = asBefore() ? () => {} : skeleton(); try { await openSite(data); } finally { end(); } }
async function openSite(data) {
  DATA = data; saved = load(); comp = DATA.comps[0]; await loadSealed();
  setUp();
  followDraws();
  await freshStart(); await clearPublished(); setUp();
  await Promise.all(['app', 'shell'].map(f => new Promise((ok, no) => document.head.append(h('link', { rel: 'stylesheet', href: url(`admin/${f}.css?v=20270102z`).href, onload: ok, onerror: no })))));
  await Promise.all([document.fonts.load('400 20px Tajawal', 'مرمي'), document.fonts.load('700 20px Tajawal', 'مرمي'), ...Object.keys(IMAGES).filter(id => !LARGE.some(([x]) => x === id)).map(picture)]);
  for (const s of document.querySelectorAll('style')) s.remove();
  await openMoney(); await openPast(); if (me.team) guard(shutHere, me.view ? HINT : NOTMINE); else if (me.view) guard(); if (!inScope(comp)) comp = DATA.comps.find(inScope) || comp;
  const sections = [['هدد التحدي', 'hadad'], ['الطلع', 'tala'], ['الدعو', 'dawo'], ['السلوقي', 'saluki']];
  const out = async () => { await Promise.race([stopBell().catch(() => {}), new Promise(ok => setTimeout(ok, 1500))]); badge(0); if (me.team) await Promise.race([call('/api/team/out', { key: crew.key, body: {} }).catch(() => {}), new Promise(ok => setTimeout(ok, 1500))]); store(sessionStorage, SESSION, null); store(localStorage, STAY, null); store(sessionStorage, 'marmi', null); location.reload(); };
  view = h('main');
  root = h('div', { class: 'app' },
    h('header', { class: 'top pg-top' }, h('button', { type: 'button', class: 'pg-logo', 'aria-label': 'اللوحة الرئيسية', title: 'اللوحة الرئيسية', onclick: () => goHome() }, h('img', { src: url('admin/img/marmi.png').href, alt: 'مرمي' }), icon('home')), h('div', {}, h('b', { class: me.view ? 'office' : '' }, me.view ? me.name : me.staff ? [`${YEAR} · `, h('bdi', {}, me.name)] : `إدارة ${YEAR}`), h('span', { class: 'up' })), h('button', { type: 'button', class: 'btn light wide-only', onclick: finder }, 'بحث سريع'), h('button', { type: 'button', class: 'btn light wide-only', 'data-work': 'الحفظ والمزامنة', onclick: () => visit('keep') }, 'الحفظ والمزامنة ', h('i', { hidden: true })), !asBefore() && nightButton(), h('button', { type: 'button', class: 'btn light', onclick: out }, 'تسجيل الخروج')),
    h('div', { class: 'phone' }, back('on-phone'), h('label', {}, h('span', { class: 'sr' }, 'المسابقة'), h('select', { onchange: e => PAGES[e.target.value] ? visit(e.target.value) : go(DATA.comps.find(c => c.name === e.target.value)) }, menu().map(([t, list]) => h('optgroup', { label: t }, list.map(k => h('option', { value: k }, PAGES[k][0])))), h('optgroup', { label: 'المسابقات' }, DATA.comps.filter(c => inScope(c) && hasComps()).map(c => h('option', { value: c.name }, `${nice(c)} (${c.rows.length})`)))))),
    h('nav', { 'aria-label': 'المسابقات' }, menu().map(([t, list]) => [h('h2', {}, t), list.map(k => h('button', { type: 'button', class: 'daily', 'data-c': k, onclick: () => visit(k) }, icon(k), h('span', {}, PAGES[k][0])))]), sections.filter(([, k]) => hasComps() && DATA.comps.some(c => c.kind === k && inScope(c))).map(([t, k]) => [h('h2', {}, t), DATA.comps.filter(c => c.kind === k).map(c => h('button', { type: 'button', 'data-c': c.name, onclick: () => go(c) }, h('span', {}, k === 'dawo' ? called(c.name).replace('دعو ', '') : k === 'saluki' ? c.name.replace('السلوقي ', '') : c.name), h('i', {}, c.rows.length)))])), view);
  document.documentElement.classList.toggle('easy', easy()); document.documentElement.classList.toggle('plus', !asBefore());
  dock = h('div', { class: 'dock', role: 'navigation', 'aria-label': 'اختصارات' }, easy() ? [['home', 'اليوم'], ['names', 'الكشوف'], ['look', 'قرض الطير'], ['again', 'الإعادات'], ['keep', 'الحفظ']].filter(([k]) => sees(k)).map(([k, t]) => h('button', { type: 'button', 'data-p': k, ...(k === 'keep' ? { 'data-work': 'الحفظ والمزامنة' } : {}), onclick: () => turn(() => visit(k), between([...dock.querySelectorAll('[data-p]')].map(b => b.dataset.p), page, k)) }, icon(k), h('span', {}, t), k === 'keep' && h('i', { hidden: true }))) : slider(dockIcons()));
  const up = back('stay'); root.append(dock, up); document.body.replaceChildren(root); const far = () => { up.hidden = page === 'home' || scrollY < 170; }; addEventListener('scroll', far, { passive: true }); far();
  const signal = () => { root.querySelector('.top').classList.toggle('off', !navigator.onLine); root.querySelector('.top .up').textContent = me.view ? 'للعرض فقط' : navigator.onLine ? `آخر تحديث ${DATA.updated}` : 'بدون إنترنت، شغلك ينحفظ'; };
  hearReader(); addEventListener('online', signal); addEventListener('offline', signal); signal();
  navigator.storage?.persist?.().catch(() => {}); navigator.serviceWorker?.register(url('sw.js'), { updateViaCache: 'none' }).catch(e => console.warn(e));
  addEventListener('storage', async e => { if (e.key !== STORE && e.key !== SEALED) return; saved = latest(); if (e.key === SEALED && !lost.sealed) { await loadSealed(); setUp(); } if (!document.querySelector('dialog[open]') && !view.contains(document.activeElement?.closest('input'))) render(); });
  addEventListener('popstate', onBack); root.append(h('footer', {}, versionLine())); comeBack(); if (!asBefore()) { cap = capsule(root, x => openGroup({ c: x.g.c, s: x.g.s, ns: [x.g.n] })); shrink(dock); longPress(document.body, heldRow, holdMenu); } render(); shell(root, view, { refresh: pulled, makeLink: iconLink }); startSync(); bell(); face(); if (ownBar() && crew?.key) { holdBar(dock); startBar({ key: () => crew.key, user: me.user || 'admin', keys: barKeys, name: k => SHORT[k], icon: k => icon(k === 'comps' ? 'comp' : k), put: inOrder, soon: () => syncSoon(0) }); } check(true);
}
