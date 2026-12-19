'use strict';
// ============================================================
// HSL Hisab - application logic
// ============================================================

/* ---------- icons ---------------------------------------- */
const ICONS = {
  home:     '<rect x="3" y="3" width="7" height="9" rx="1.6"/><rect x="14" y="3" width="7" height="5" rx="1.6"/><rect x="14" y="12" width="7" height="9" rx="1.6"/><rect x="3" y="16" width="7" height="5" rx="1.6"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.6"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  receipt:  '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9.5 8h5M9.5 12h5"/>',
  clock:    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
  sliders:  '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  plus:     '<path d="M12 5v14M5 12h14"/>',
  left:     '<path d="M15 5l-7 7 7 7"/>',
  right:    '<path d="M9 5l7 7-7 7"/>',
  edit:     '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z"/>',
  trash:    '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 13h9.2l.9-13M10 11v6M14 11v6"/>',
  logout:   '<path d="M9 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H9M16 8l4 4-4 4M20 12H9"/>',
  copy:     '<rect x="8" y="8" width="12" height="12" rx="2.4"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  tag:      '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7a1 1 0 0 1 .7.3l7.4 7.4a1 1 0 0 1 0 1.4l-7.7 7.7a1 1 0 0 1-1.4 0l-7.4-7.4a1 1 0 0 1-.3-.7z"/><circle cx="8.2" cy="8.2" r="1.4"/>',
  lock:     '<rect x="5" y="10.5" width="14" height="10" rx="2.4"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  hammer:   '<path d="M13 6.5l4.5 4.5-2 2L11 8.5z"/><path d="M11 8.5L4.5 15a1.8 1.8 0 0 0 2.5 2.5L13.5 11"/><path d="M16 3.5l4.5 4.5"/>',
  image:    '<rect x="3.5" y="4.5" width="17" height="15" rx="2.4"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>',
  flag:     '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'
};
const ic = (name, cls) =>
  `<svg class="i ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

/* ---------- small helpers -------------------------------- */
const $ = (id) => document.getElementById(id);

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmt(n) {
  n = Number(n) || 0;
  if (Math.abs(n) < 0.005) n = 0;
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
function money(n) {
  n = Number(n) || 0;
  if (Math.abs(n) < 0.005) n = 0;
  return (n < 0 ? '\u2212' : '') + 'Rs ' + fmt(Math.abs(n));
}
const METHODS = { easypaisa: 'Easypaisa', nayapay: 'NayaPay', jazzcash: 'JazzCash', bank: 'Bank', cash: 'Cash' };
const sum = (rows, key) => rows.reduce((s, r) => s + (Number(r[key]) || 0), 0);

// local (device) dates - never use toISOString for "today" (it is UTC)
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const thisMonth = () => todayStr().slice(0, 7);
function shiftMonth(m, delta) {
  let [y, mo] = m.split('-').map(Number);
  mo += delta;
  while (mo < 1)  { mo += 12; y -= 1; }
  while (mo > 12) { mo -= 12; y += 1; }
  return `${y}-${String(mo).padStart(2, '0')}`;
}
function monthLabel(m) {
  const [y, mo] = m.split('-').map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}
function dayParts(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    day: String(d),
    dow: dt.toLocaleDateString('en-US', { weekday: 'short' }),
    mon: dt.toLocaleDateString('en-US', { month: 'short' })
  };
}
function fmtClosed(row) {
  const d = new Date(row.closed_at);
  if (isNaN(d)) return 'an earlier date';
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}
function daysLeftIn(m) {            // days still to come in month m (0 when it is over)
  if (m < thisMonth()) return 0;
  const [y, mo] = m.split('-').map(Number);
  const last = new Date(y, mo, 0).getDate();
  return m === thisMonth() ? last - Number(todayStr().slice(8, 10)) : last;
}

/* ----- merged days: one record can cover date .. end_date ----- */
const isMulti = (r) => !!(r.end_date && r.end_date > r.date);
function utcDay(s) { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }
const spanDays = (r) => isMulti(r) ? Math.round((utcDay(r.end_date) - utcDay(r.date)) / 86400000) + 1 : 1;
function rangeShort(r) {            // "15-16" or "10"
  return isMulti(r) ? `${dayParts(r.date).day}\u2013${dayParts(r.end_date).day}` : dayParts(r.date).day;
}
function rangeLong(r) {             // "Thu 10 Dec"  or  "Tue 15 - Wed 16 Dec"
  const a = dayParts(r.date);
  if (!isMulti(r)) return `${a.dow} ${a.day} ${a.mon}`;
  const b = dayParts(r.end_date);
  return `${a.dow} ${a.day} \u2013 ${b.dow} ${b.day} ${b.mon}`;
}

// the one place where the money rules live
//  HSL Bank = a running balance. Daily "HSL Bank" amounts go in, monthly
//  expenses are paid out of it, and what is left carries over to next month.
//  Profit to share = sales - the amounts put into HSL Bank.
function calc(records, items, opening) {
  const sales      = sum(records, 'total_sale');
  const dailyExp   = sum(records, 'expense_amount');     // put into HSL Bank
  const monthlyExp = sum(items, 'amount');               // paid out of HSL Bank
  const sent       = sum(records, 'mubusher_transfer');
  const bankOpen   = Number(opening) || 0;
  const bankClose  = bankOpen + dailyExp - monthlyExp;
  const expenses   = monthlyExp;
  const net        = sales - dailyExp;
  const share      = net / 2;
  const days       = records.reduce((s, r) => s + spanDays(r), 0);
  return { sales, dailyExp, monthlyExp, expenses, sent, net, share, days,
           bankOpen, bankClose, hassan: share, mubusher: share - sent };
}

// HSL Bank balance carried into month m (all earlier months together)
function bankBefore(recs, items, m) {
  return sum(recs.filter(r => r.date.slice(0, 7) < m), 'expense_amount') -
         sum(items.filter(i => i.month < m), 'amount');
}
async function openingFor(m) {
  const [recs, items] = await Promise.all([getAllDailyRecords(), getAllExpenseItems()]);
  return bankBefore(recs, items, m);
}

// real expenses per category
function expenseBreakdown(recs, items) {
  const groups = {};
  items.forEach(i => { groups[i.category_name] = (groups[i.category_name] || 0) + (Number(i.amount) || 0); });
  const rows = Object.entries(groups).map(([name, amt]) => ({ name, amt }));
  return rows.sort((a, b) => b.amt - a.amt);
}

// figures saved when a month was closed -> same shape as calc()
function fromClosing(r) {
  const n = (v) => Number(v) || 0;
  return {
    sales: n(r.total_sales), dailyExp: n(r.daily_expenses), monthlyExp: n(r.monthly_expenses),
    expenses: n(r.monthly_expenses), bankOpen: n(r.bank_opening), bankClose: n(r.bank_closing), net: n(r.net_remaining), share: n(r.each_share),
    sent: n(r.mubusher_sent), hassan: n(r.hassan_due), mubusher: n(r.mubusher_due), days: n(r.days_count)
  };
}

function friendlyError(e) {
  const m = (e && e.message) ? e.message : String(e);
  if (e && e.code === '23P01') return 'These dates overlap another daily record.';
  if (e && e.code === '23505') return 'Another record already uses this date.';
  if (/permission denied/i.test(m)) return 'Database permission error. Run the whole database.sql file in Supabase SQL Editor (it contains the required GRANT lines).';
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(m)) return 'No internet connection. Please try again.';
  if (/JWT|token/i.test(m)) return 'Your session expired. Please sign out and sign in again.';
  if (/bucket not found|storage/i.test(m)) return 'Screenshot storage is not set up. Run the whole database.sql in Supabase SQL Editor, then try again.';
  if (/row-level security/i.test(m)) return 'Not allowed. Please sign out and sign in again, then run database.sql once more.';
  if (/does not exist|schema cache|Could not find the table/i.test(m)) return 'Tables not found. Run database.sql in Supabase SQL Editor first.';
  return m;
}

let toastTimer = null;
function toast(msg, type) {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast show ' + (type || 'ok');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

async function withBusy(btn, fn) {
  if (btn.disabled) return;
  btn.disabled = true;
  btn.classList.add('busy');
  try { return await fn(); }
  finally { btn.disabled = false; btn.classList.remove('busy'); }
}

function formError(id, msg) {
  const el = $(id);
  if (!msg) { el.hidden = true; el.textContent = ''; return; }
  el.textContent = msg;
  el.hidden = false;
}

/* ---------- state ---------------------------------------- */
const TABS = [
  { id: 'dashboard', label: 'Home',     icon: 'home' },
  { id: 'daily',     label: 'Daily',    icon: 'calendar' },
  { id: 'expenses',  label: 'Expenses', icon: 'receipt' },
  { id: 'renovation', label: 'Renovation', icon: 'hammer' },
  { id: 'history',   label: 'History',  icon: 'clock' },
  { id: 'settings',  label: 'Settings', icon: 'sliders' }
];
const FAB = {
  dashboard: 'Add day',
  daily:     'Add day',
  expenses:  'Add expense',
  renovation: 'Add expenditure',
  settings:  'Add category'
};
const MONTH_TABS = ['dashboard', 'daily', 'expenses'];

const state = {
  month: todayStr().slice(0, 7),
  tab: 'dashboard',
  user: null,
  recs: [],
  items: [],
  cats: [],
  reno: [],
  closed: {},            // month -> closing row (a closed month is locked)
  closingsError: '',     // set when the closing table is not available yet
  histMonth: null,       // month shown in the History detail view
  editing: { daily: null, expense: null, cat: null, reno: null },
  confirmRun: null
};

const isClosed = (m) => !!state.closed[m];

// closed months are read from the database every time a screen is built
async function loadClosings() {
  try {
    const rows = await getClosings();
    state.closed = Object.fromEntries(rows.map(r => [r.month, r]));
    state.closingsError = '';
  } catch (e) {
    const m = (e && e.message) || '';
    // table missing / no permission = database not updated yet: app still works, closing is off
    if (/does not exist|schema cache|Could not find the table|permission denied/i.test(m)) {
      state.closed = {};
      state.closingsError = friendlyError(e);
    } else {
      throw e;       // e.g. no internet: do NOT pretend that months are unlocked
    }
  }
  return state.closed;
}

// short sentences for the notifications sent to the other accounts
function dailyText(verb, r) {
  const bank = Number(r.expense_amount) || 0, sent = Number(r.mubusher_transfer) || 0;
  return `${verb} the daily record for ${rangeLong(r)}: sale ${money(r.total_sale)}` +
    (bank > 0 ? `, HSL Bank ${money(bank)}` : '') + (sent > 0 ? `, sent to Mubusher ${money(sent)}` : '') + '.';
}

function guardOpen(month) {
  if (isClosed(month)) {
    toast(monthLabel(month) + ' is closed. Reopen it from History to make changes.', 'err');
    return false;
  }
  return true;
}

/* ---------- shell: nav, month bar, tabs ------------------ */
function buildShell() {
  $('nav').innerHTML = TABS.map(t =>
    `<button class="tab" data-act="tab" data-id="${t.id}" aria-label="${t.label}">${ic(t.icon)}<span>${t.label}</span></button>`
  ).join('');
  document.querySelector('[data-act="month-prev"]').innerHTML = ic('left');
  document.querySelector('[data-act="month-next"]').innerHTML = ic('right');
}

function updateChrome() {
  document.querySelectorAll('.tab').forEach(b =>
    b.classList.toggle('active', b.dataset.id === state.tab));
  document.querySelectorAll('.tab-pane').forEach(p =>
    p.classList.toggle('active', p.id === 'tab-' + state.tab));
  $('month-bar').hidden = !MONTH_TABS.includes(state.tab);
  $('month-label').textContent = monthLabel(state.month);
  const locked = MONTH_TABS.includes(state.tab) && isClosed(state.month);
  const fab = $('fab');
  if (FAB[state.tab] && !locked) {
    fab.innerHTML = ic('plus') + `<span>${FAB[state.tab]}</span>`;
    fab.hidden = false;
  } else {
    fab.hidden = true;
  }
}

function switchTab(tab) {
  state.tab = tab;
  updateChrome();
  $('main').scrollTop = 0;
  refresh();
}

function refresh() {
  return ({
    dashboard: () => renderPane('dashboard', buildDashboard),
    daily:     () => renderPane('daily', buildDaily),
    expenses:  () => renderPane('expenses', buildExpenses),
    renovation: () => renderPane('renovation', buildRenovation),
    history:   () => renderPane('history', buildHistory),
    settings:  () => renderPane('settings', buildSettings)
  })[state.tab]();
}

function changeMonth(month) {
  state.month = month;
  updateChrome();
  refresh();
}

// one render at a time per pane; a slow old response can never overwrite a newer one
const paneToken = {};
async function renderPane(name, builder) {
  const el = $('tab-' + name);
  const token = (paneToken[name] = (paneToken[name] || 0) + 1);
  if (!el.firstChild) el.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
  el.classList.add('is-loading');
  try {
    const html = await builder();
    if (token !== paneToken[name]) return;
    el.innerHTML = html;
    if (name === state.tab) updateChrome();      // lock state may have changed (FAB)
  } catch (e) {
    if (token !== paneToken[name]) return;
    el.innerHTML = `
      <div class="card error-card">
        <div class="error-title">Could not load data</div>
        <div class="error-text">${esc(friendlyError(e))}</div>
        <button class="btn btn-gold" data-act="retry">Try again</button>
      </div>`;
  } finally {
    if (token === paneToken[name]) el.classList.remove('is-loading');
  }
}

/* ---------- shared pieces (dashboard + closed-month view) ---- */
function heroHtml(c) {
  return `
    <div class="hero">
      <div class="hero-label">Profit to share</div>
      <div class="hero-amount ${c.net < 0 ? 'neg' : ''}">${money(c.net)}</div>
      <div class="hero-split">
        <div><span>Total sales</span><b>${money(c.sales)}</b></div>
        <div><span>Put in HSL Bank</span><b>${money(c.dailyExp)}</b></div>
      </div>
    </div>`;
}

function fundHtml(c) {
  const left = c.bankClose;
  return `
    <div class="card fund">
      <div class="split-lines">
        <div><span>Balance brought forward</span><b>${money(c.bankOpen)}</b></div>
        <div><span>Put in this month</span><b>${money(c.dailyExp)}</b></div>
        <div><span>Expenses paid this month</span><b>${money(-c.monthlyExp)}</b></div>
        <div><span>Balance in HSL Bank</span><b class="${left < 0 ? 'neg-text' : 'gold'}">${money(left)}</b></div>
      </div>
      <div class="muted-note pad">${left < 0 ? 'Expenses are more than the money in HSL Bank. The shortfall stays and is covered by next amounts put in.' : 'This balance stays in HSL Bank and carries over to the next month.'}</div>
    </div>`;
}

function partnersHtml(c) {
  const mubLabel = c.mubusher < 0 ? 'Taken in excess' : 'Still to receive';
  return `
    <div class="card partner">
      <div class="avatar">H</div>
      <div class="partner-main">
        <div class="partner-name">Hassan</div>
        <div class="partner-sub">Share of profit</div>
      </div>
      <div class="partner-amt ${c.hassan < 0 ? 'neg' : 'pos'}">${money(c.hassan)}</div>
    </div>
    <div class="card partner stack">
      <div class="partner-head">
        <div class="avatar alt">M</div>
        <div class="partner-main">
          <div class="partner-name">Mubusher</div>
          <div class="partner-sub">${mubLabel}</div>
        </div>
        <div class="partner-amt ${c.mubusher < 0 ? 'neg' : 'pos'}">${money(c.mubusher)}</div>
      </div>
      <div class="split-lines">
        <div><span>Share (50%)</span><b>${money(c.share)}</b></div>
        <div><span>Already sent online</span><b class="${c.sent > 0 ? 'gold' : ''}">${money(-c.sent)}</b></div>
      </div>
    </div>`;
}

function breakdownHtml(rows, total) {
  if (!rows.length) return '<div class="muted-note">No expenses recorded this month.</div>';
  return rows.map(r => {
    const amt = Number(r.amt) || 0;
    const pct = total > 0 ? Math.round(amt / total * 100) : 0;
    return `<div class="bar-row">
      <div class="bar-top"><span>${esc(r.name)}</span><b>${money(amt)}</b></div>
      <div class="bar"><i style="width:${Math.max(pct, 2)}%"></i></div>
    </div>`;
  }).join('');
}

function closedBanner(m, withButton) {
  const row = state.closed[m];
  return `<div class="banner">
    ${ic('lock')}
    <div class="banner-text"><b>${esc(monthLabel(m))} is closed</b><span>Closed on ${esc(fmtClosed(row))}. Entries are locked.</span></div>
    ${withButton ? `<button class="btn btn-ghost btn-sm" data-act="open-closed" data-id="${esc(m)}">Breakdown</button>` : ''}
  </div>`;
}

/* ---------- pane: dashboard ------------------------------ */
async function buildDashboard() {
  const [recs, items, opening] = await Promise.all([getDailyRecords(state.month), getExpenseItems(state.month), openingFor(state.month), loadClosings()]);
  state.recs = recs; state.items = items;
  const m = state.month;
  const c = calc(recs, items, opening);
  const hasData = recs.length > 0 || items.length > 0;
  const closed = isClosed(m);

  let top = '';
  if (closed) {
    top = closedBanner(m, true);
  } else if (m < thisMonth() && hasData && !state.closingsError) {
    top = `<div class="banner nudge">
      ${ic('flag')}
      <div class="banner-text"><b>${esc(monthLabel(m))} has ended</b><span>Close it to lock the final figures.</span></div>
      <button class="btn btn-gold btn-sm" data-act="close-month">Close month</button>
    </div>`;
  }

  const recent = recs.slice(0, 5).map(r => {
    const a = dayParts(r.date);
    const label = isMulti(r) ? `<b>${esc(rangeShort(r))}</b> ${a.mon}` : `<b>${a.day}</b> ${a.mon}, ${a.dow}`;
    return `<div class="mini-row">
      <div class="mini-date">${label}${isMulti(r) ? ` <span class="chip grey">${spanDays(r)} days</span>` : ''}</div>
      <div class="mini-amt">${money(r.total_sale)}</div>
    </div>`;
  }).join('');

  let monthEnd = '';
  if (!closed && hasData) {
    monthEnd = `
      <div class="section-title">Month end</div>
      <div class="card close-card">
        <div class="close-text"><b>Close ${esc(monthLabel(m))}</b><span>Lock this month and keep its final figures in History.</span></div>
        ${state.closingsError ? '' : '<button class="btn btn-gold btn-sm" data-act="close-month">Close month</button>'}
      </div>
      ${state.closingsError ? '<div class="muted-note pad">Month closing needs a database update: run <b>database.sql</b> again in Supabase SQL Editor.</div>' : ''}`;
  }

  return `
    ${top}
    ${heroHtml(c)}

    <div class="section-title">Partner split &middot; 50 / 50</div>
    ${partnersHtml(c)}

    <div class="section-title">HSL Bank</div>
    ${fundHtml(c)}

    <div class="section-title">Where the money went</div>
    <div class="card">${breakdownHtml(expenseBreakdown(recs, items), c.expenses)}</div>

    <div class="section-title">Recent days</div>
    <div class="card">
      ${recent || `<div class="empty-inline">No daily records yet this month.${closed ? '' : '<button class="btn btn-gold btn-sm" data-act="fab">Add the first one</button>'}</div>`}
    </div>
    ${monthEnd}
    <div class="foot-note">${c.days} day${c.days === 1 ? '' : 's'} recorded &middot; ${items.length} monthly expense${items.length === 1 ? '' : 's'}</div>
  `;
}

/* ---------- pane: daily records -------------------------- */
async function buildDaily() {
  const [recs] = await Promise.all([getDailyRecords(state.month), loadClosings()]);
  state.recs = recs;
  const locked = isClosed(state.month);
  const c = calc(recs, []);
  const avg = c.days ? c.sales / c.days : 0;

  const summary = `
    <div class="summary">
      <div><span>Days</span><b>${c.days}</b></div>
      <div><span>Sales</span><b>${money(c.sales)}</b></div>
      <div><span>Avg / day</span><b>${money(avg)}</b></div>
    </div>`;
  const banner = locked ? closedBanner(state.month, true) : '';

  if (!recs.length) {
    return banner + summary + `<div class="card empty">
      <div class="empty-title">No records for ${esc(monthLabel(state.month))}</div>
      ${locked ? '' : '<div class="empty-text">Tap <b>Add day</b> to enter the day&rsquo;s sale.</div>'}</div>`;
  }

  return banner + summary + '<div class="list">' + recs.map(r => {
    const multi = isMulti(r);
    const exp  = Number(r.expense_amount) || 0;
    const xfer = Number(r.mubusher_transfer) || 0;
    const p = dayParts(r.date);
    const box = multi
      ? `<b class="range">${esc(rangeShort(r))}</b><span>${p.mon}</span>`
      : `<b>${p.day}</b><span>${p.dow}</span>`;
    return `<article class="row">
      <div class="datebox">${box}</div>
      <div class="row-main">
        <div class="row-title">${money(r.total_sale)} <small>${multi ? 'for ' + spanDays(r) + ' days' : 'sale'}</small></div>
        <div class="chips">
          ${multi ? `<span class="chip grey">${esc(rangeLong(r))}</span>` : ''}
          ${exp  > 0 ? `<span class="chip red">HSL Bank ${money(exp)}</span>` : ''}
          ${xfer > 0 ? `<span class="chip gold">Mubusher ${money(xfer)}</span>` : ''}
          ${xfer > 0 && r.transfer_method ? `<span class="chip grey">${esc(METHODS[r.transfer_method] || r.transfer_method)}</span>` : ''}
          ${xfer > 0 && r.transfer_proof ? proofChip(r.transfer_proof) : ''}
        </div>
        ${r.notes ? `<div class="row-note">${esc(r.notes)}</div>` : ''}
      </div>
      ${locked ? '' : `<div class="row-actions">
        <button class="icon-btn" data-act="edit-daily" data-id="${esc(r.id)}" aria-label="Edit">${ic('edit')}</button>
        <button class="icon-btn danger" data-act="del-daily" data-id="${esc(r.id)}" aria-label="Delete">${ic('trash')}</button>
      </div>`}
    </article>`;
  }).join('') + '</div>';
}

/* ---------- pane: monthly expenses ----------------------- */
async function buildExpenses() {
  const [items, cats] = await Promise.all([getExpenseItems(state.month), getCategories(), loadClosings()]);
  state.items = items; state.cats = cats;
  const locked = isClosed(state.month);
  const total = sum(items, 'amount');

  const head = (locked ? closedBanner(state.month, true) : '') + `
    <div class="summary single">
      <div><span>Monthly expenses &middot; ${esc(monthLabel(state.month))}</span><b class="neg-text">${money(total)}</b></div>
    </div>`;

  if (!items.length) {
    return head + `<div class="card empty">
      <div class="empty-title">No expenses${locked ? '' : ' yet'}</div>
      ${locked ? '' : `<div class="empty-text">Rent, bills, salaries &hellip; add what applies to this month. Amounts are separate for every month.</div>
      <button class="btn btn-ghost btn-sm" data-act="copy-prev">${ic('copy')} Copy from last month</button>`}
    </div>`;
  }

  return head + '<div class="list">' + items.map(i => `
    <article class="row">
      <div class="datebox round">${esc((i.category_name || '?').trim().charAt(0).toUpperCase())}</div>
      <div class="row-main">
        <div class="row-title">${esc(i.category_name)}</div>
        ${i.notes ? `<div class="row-note">${esc(i.notes)}</div>` : ''}
        ${i.receipt ? `<div class="chips">${proofChip(i.receipt)}</div>` : ''}
      </div>
      <div class="row-right">
        <div class="row-amt neg-text">${money(i.amount)}</div>
        ${locked ? '' : `<div class="row-actions">
          <button class="icon-btn" data-act="edit-exp" data-id="${esc(i.id)}" aria-label="Edit">${ic('edit')}</button>
          <button class="icon-btn danger" data-act="del-exp" data-id="${esc(i.id)}" aria-label="Delete">${ic('trash')}</button>
        </div>`}
      </div>
    </article>`).join('') + '</div>';
}

/* ---------- pane: history -------------------------------- */
function histCard(m, c, closedRow) {
  const act = closedRow ? 'open-closed' : 'goto-month';
  return `<article class="card hist ${closedRow ? 'is-closed' : ''}" data-act="${act}" data-id="${esc(m)}" role="button" tabindex="0">
    <div class="hist-head">
      <div>
        <div class="hist-month">${esc(monthLabel(m))}</div>
        ${closedRow ? `<span class="chip gold">${ic('lock', 'sm')} Closed</span>` : '<span class="chip grey">Open</span>'}
      </div>
      <div class="hist-net ${c.net < 0 ? 'neg-text' : ''}">${money(c.net)}<small>profit</small></div>
    </div>
    <div class="hist-grid">
      <div><span>Sales</span><b>${money(c.sales)}</b></div>
      <div><span>HSL Bank</span><b class="${c.bankClose < 0 ? 'neg-text' : ''}">${money(c.bankClose)}</b></div>
      <div><span>Hassan</span><b class="${c.hassan < 0 ? 'neg-text' : ''}">${money(c.hassan)}</b></div>
      <div><span>Mubusher</span><b class="${c.mubusher < 0 ? 'neg-text' : ''}">${money(c.mubusher)}</b></div>
    </div>
    ${c.sent > 0 ? `<div class="hist-foot">Mubusher already received ${money(c.sent)} online</div>` : ''}
    <div class="hist-link"><span>${closedRow ? 'Closed on ' + esc(fmtClosed(closedRow)) + ' &middot; tap for breakdown' : 'Not closed yet &middot; tap to open'}</span>${ic('right')}</div>
  </article>`;
}

// month-by-month HSL Bank figures, oldest first, with a running balance
function bankMonths(recs, items) {
  const months = [...new Set([...recs.map(r => r.date.slice(0, 7)), ...items.map(i => i.month)])].sort();
  let bal = 0;
  return months.map(m => {
    const put = sum(recs.filter(r => r.date.slice(0, 7) === m), 'expense_amount');
    const out = sum(items.filter(i => i.month === m), 'amount');
    bal += put - out;
    return { month: m, put, out, saved: put - out, balance: bal };
  });
}

async function buildBankDetail() {
  const [recs, items] = await Promise.all([getAllDailyRecords(), getAllExpenseItems()]);
  const rows = bankMonths(recs, items);
  const total = rows.length ? rows[rows.length - 1].balance : 0;
  const cards = rows.slice().reverse().map(r => `
    <article class="card hist">
      <div class="hist-head">
        <div><div class="hist-month">${esc(monthLabel(r.month))}</div></div>
        <div class="hist-net ${r.saved < 0 ? 'neg-text' : ''}">${r.saved < 0 ? '' : '+'}${money(r.saved)}<small>${r.saved < 0 ? 'used' : 'saved'}</small></div>
      </div>
      <div class="hist-grid">
        <div><span>Put in</span><b>${money(r.put)}</b></div>
        <div><span>Expenses paid</span><b>${money(r.out)}</b></div>
        <div><span>Balance after ${esc(monthLabel(r.month).split(' ')[0])}</span><b class="${r.balance < 0 ? 'neg-text' : 'gold'}">${money(r.balance)}</b></div>
      </div>
    </article>`).join('');
  return `
    <button class="back-btn" data-act="hist-back">${ic('left')} History</button>
    <div class="detail-head"><h2 class="detail-title">HSL Bank</h2></div>
    <div class="hero">
      <div class="hero-label">Total left in HSL Bank</div>
      <div class="hero-amount ${total < 0 ? 'neg' : ''}">${money(total)}</div>
      <div class="hero-split"><div><span>Total put in</span><b>${money(sum(rows, 'put'))}</b></div><div><span>Total expenses paid</span><b>${money(sum(rows, 'out'))}</b></div></div>
    </div>
    <div class="section-title">Month by month</div>
    <div class="list">${cards || '<div class="card empty"><div class="empty-title">Nothing yet</div></div>'}</div>`;
}

async function buildHistory() {
  if (state.histMonth === 'bank') return buildBankDetail();
  if (state.histMonth) return buildHistoryDetail(state.histMonth);
  const [recs, items] = await Promise.all([getAllDailyRecords(), getAllExpenseItems(), loadClosings()]);
  const months = [...new Set([...recs.map(r => r.date.slice(0, 7)), ...items.map(i => i.month), ...Object.keys(state.closed)])]
    .sort().reverse();
  if (!months.length) {
    return `<div class="card empty"><div class="empty-title">No history yet</div>
      <div class="empty-text">Months appear here once you add records.</div></div>`;
  }
  const closedHtml = [], openHtml = [];
  months.forEach(m => {
    const row = state.closed[m];
    if (row) closedHtml.push(histCard(m, fromClosing(row), row));
    else openHtml.push(histCard(m, calc(recs.filter(r => r.date.startsWith(m)), items.filter(i => i.month === m), bankBefore(recs, items, m)), null));
  });
  const brows = bankMonths(recs, items);
  const btotal = brows.length ? brows[brows.length - 1].balance : 0;
  let html = `<article class="card hist bank-card" data-act="open-bank" role="button" tabindex="0">
    <div class="hist-head">
      <div><div class="hist-month">HSL Bank</div><span class="chip gold">Total left</span></div>
      <div class="hist-net ${btotal < 0 ? 'neg-text' : ''}">${money(btotal)}</div>
    </div>
    <div class="hist-link"><span>Tap to see how much was saved each month</span>${ic('right')}</div>
  </article>`;
  if (closedHtml.length) html += '<div class="section-title first">Closed months</div><div class="list">' + closedHtml.join('') + '</div>';
  else if (!state.closingsError) html += `<div class="banner nudge">${ic('lock')}<div class="banner-text"><b>No closed months yet</b><span>Open a month&rsquo;s Home screen and tap <b>Close month</b> to keep its final figures here.</span></div></div>`;
  if (openHtml.length) html += `<div class="section-title ${closedHtml.length ? '' : 'first'}">Open months</div><div class="list">` + openHtml.join('') + '</div>';
  return html;
}

async function buildHistoryDetail(m) {
  const [recs, items, opening] = await Promise.all([getDailyRecords(m), getExpenseItems(m), openingFor(m), loadClosings()]);
  const row = state.closed[m];
  if (!row) { state.histMonth = null; return buildHistory(); }   // it was reopened meanwhile

  const c = fromClosing(row);
  const live = calc(recs, items, opening);
  const drift = ['sales', 'expenses', 'dailyExp', 'sent', 'bankOpen'].some(k => Math.abs(live[k] - c[k]) > 0.005);
  const rows = Array.isArray(row.breakdown) ? row.breakdown : [];
  const asc = recs.slice().sort((a, b) => (a.date > b.date ? 1 : -1));

  const dayRows = asc.map(r => {
    const exp = Number(r.expense_amount) || 0, xfer = Number(r.mubusher_transfer) || 0;
    const subs = [];
    if (isMulti(r)) subs.push(spanDays(r) + ' days merged');
    if (exp > 0) subs.push('HSL Bank ' + money(exp));
    if (xfer > 0) subs.push('Mubusher ' + money(xfer) + (r.transfer_method ? ' (' + (METHODS[r.transfer_method] || r.transfer_method) + ')' : ''));
    return `<div class="mini-row top">
      <div>
        <div class="mini-date"><b>${esc(rangeLong(r))}</b></div>
        ${subs.length ? `<div class="mini-sub">${esc(subs.join(' \u00b7 '))}</div>` : ''}
        ${r.notes ? `<div class="mini-note">${esc(r.notes)}</div>` : ''}
      </div>
      <div class="mini-amt">${money(r.total_sale)}</div>
    </div>`;
  }).join('');

  const itemRows = items.map(i => `<div class="mini-row top">
      <div><div class="mini-date"><b>${esc(i.category_name)}</b></div>${i.notes ? `<div class="mini-note">${esc(i.notes)}</div>` : ''}</div>
      <div class="mini-amt">${money(i.amount)}</div>
    </div>`).join('');

  return `
    <button class="back-btn" data-act="hist-back">${ic('left')} History</button>
    <div class="detail-head">
      <h2 class="detail-title">${esc(monthLabel(m))}</h2>
      <span class="chip gold">${ic('lock', 'sm')} Closed on ${esc(fmtClosed(row))}</span>
    </div>
    ${drift ? `<div class="banner warn">${ic('flag')}<div class="banner-text">Records for this month changed after it was closed, so the figures below may not match the entries. Reopen the month and close it again to refresh them.</div></div>` : ''}
    ${heroHtml(c)}

    <div class="section-title">Partner split &middot; 50 / 50</div>
    ${partnersHtml(c)}

    <div class="section-title">HSL Bank</div>
    ${fundHtml(c)}

    <div class="section-title">Where the money went</div>
    <div class="card">${breakdownHtml(rows, c.expenses)}</div>

    <div class="section-title">Daily records &middot; ${c.days} day${c.days === 1 ? '' : 's'}</div>
    <div class="card">${dayRows || '<div class="muted-note">No daily records in this month.</div>'}</div>

    <div class="section-title">Monthly expenses</div>
    <div class="card">${itemRows || '<div class="muted-note">No monthly expenses in this month.</div>'}</div>

    <button class="btn btn-ghost btn-block reopen-btn" data-act="reopen-month" data-id="${esc(m)}">Reopen this month</button>
  `;
}

/* ---------- pane: club renovation ------------------------ */
async function buildRenovation() {
  const items = await getRenovation();
  state.reno = items;
  const total = sum(items, 'cost');
  const thisM = sum(items.filter(i => i.date.startsWith(thisMonth())), 'cost');
  const hero = `
    <div class="hero">
      <div class="hero-label">Total spent on renovation</div>
      <div class="hero-amount">${money(total)}</div>
      <div class="hero-split">
        <div><span>Entries</span><b>${items.length}</b></div>
        <div><span>This month</span><b>${money(thisM)}</b></div>
      </div>
    </div>`;
  if (!items.length) {
    return hero + `<div class="card empty"><div class="empty-title">No renovation expenditure yet</div>
      <div class="empty-text">Tap <b>Add expenditure</b> to record what was spent and its cost.</div></div>`;
  }
  const groups = {};
  items.forEach(i => { (groups[i.date.slice(0, 7)] = groups[i.date.slice(0, 7)] || []).push(i); });
  const body = Object.keys(groups).sort().reverse().map(m => {
    const list = groups[m].slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    return `<div class="section-title">${esc(monthLabel(m))} &middot; ${money(sum(list, 'cost'))}</div>
      <div class="list">${list.map(i => {
        const p = dayParts(i.date);
        return `<article class="row">
          <div class="datebox"><b>${p.day}</b><span>${p.mon}</span></div>
          <div class="row-main">
            <div class="row-title">${esc(i.title)}</div>
            ${i.notes ? `<div class="row-note">${esc(i.notes)}</div>` : ''}
          </div>
          <div class="row-right">
            <div class="row-amt neg-text">${money(i.cost)}</div>
            <div class="row-actions">
              <button class="icon-btn" data-act="edit-reno" data-id="${esc(i.id)}" aria-label="Edit">${ic('edit')}</button>
              <button class="icon-btn danger" data-act="del-reno" data-id="${esc(i.id)}" aria-label="Delete">${ic('trash')}</button>
            </div>
          </div>
        </article>`; }).join('')}</div>`;
  }).join('');
  return hero + body;
}

/* ---------- pane: settings ------------------------------- */
async function pushCard() {
  let status, on = false;
  if (!Push.supported()) status = 'This browser cannot show notifications. On iPhone, first add the app to the Home Screen.';
  else if (Push.permission() === 'denied') status = 'Notifications are blocked for this app. Allow them in the phone settings (Site settings), then come back.';
  else {
    try { on = !!(await pushSubscription()) && Push.permission() === 'granted'; } catch (e) { on = false; }
    status = on ? 'On: this phone gets a message whenever someone else changes anything.' : 'Off: turn it on to get a message whenever someone else changes anything.';
  }
  const canToggle = Push.supported() && Push.permission() !== 'denied';
  return `
    <div class="section-title">Notifications</div>
    <div class="card notif">
      <div class="notif-status ${on ? 'on' : ''}">${esc(status)}</div>
      <label class="field">
        <span class="field-label">Your name (shown to the others)</span>
        <input id="set-name" class="input" type="text" maxlength="30" value="${esc(Push.myName())}">
      </label>
      <div class="notif-btns">
        ${canToggle ? (on
          ? '<button class="btn btn-ghost btn-sm" data-act="push-off">Turn off</button>'
          : '<button class="btn btn-gold btn-sm" data-act="push-on">Turn on notifications</button>') : ''}
        <button class="btn btn-ghost btn-sm" data-act="save-name">Save name</button>
        ${on ? '<button class="btn btn-ghost btn-sm" data-act="push-test">Send test</button>' : ''}
      </div>
      <div id="notif-msg" class="muted-note pad" hidden></div>
    </div>`;
}

async function buildSettings() {
  const [cats, notifHtml] = await Promise.all([getCategories(), pushCard()]);
  state.cats = cats;
  const email = state.user && state.user.email ? state.user.email : '';
  return `
    <div class="section-title first">Expense categories</div>
    <p class="muted-note pad">Categories are reusable labels (Rent, Internet, Salary&hellip;). The amount is entered separately for each month.</p>
    ${cats.length ? '<div class="list">' + cats.map(c => `
      <article class="row slim">
        <div class="datebox round small">${ic('tag')}</div>
        <div class="row-main"><div class="row-title">${esc(c.name)}</div></div>
        <div class="row-actions">
          <button class="icon-btn" data-act="edit-cat" data-id="${esc(c.id)}" aria-label="Rename">${ic('edit')}</button>
          <button class="icon-btn danger" data-act="del-cat" data-id="${esc(c.id)}" aria-label="Delete">${ic('trash')}</button>
        </div>
      </article>`).join('') + '</div>'
      : '<div class="card empty"><div class="empty-title">No categories yet</div><div class="empty-text">Tap <b>Add category</b> to create one.</div></div>'}

    ${notifHtml}

    <div class="section-title">Account</div>
    <div class="card account">
      <div class="avatar">${esc((email || '?').charAt(0).toUpperCase())}</div>
      <div class="partner-main">
        <div class="partner-name">${esc(email || 'Signed in')}</div>
        <div class="partner-sub">HSL Hisab &middot; v9</div>
      </div>
      <button class="btn btn-ghost btn-sm" data-act="logout">${ic('logout')} Sign out</button>
    </div>`;
}

/* ---------- modals --------------------------------------- */
let openModalId = null;
const MODAL_SAVE = { 'modal-daily': 'dm-save', 'modal-expense': 'em-save', 'modal-cat': 'cm-save', 'modal-reno': 'rm-save', 'modal-confirm': 'cf-ok' };

function openModal(id) {
  closeModal();
  $(id).hidden = false;
  openModalId = id;
  document.body.classList.add('modal-open');
}
function closeModal() {
  if (!openModalId) return;
  $(openModalId).hidden = true;
  openModalId = null;
  document.body.classList.remove('modal-open');
}

function askConfirm({ title, msg, okLabel, danger, run }) {
  $('cf-title').textContent = title;
  $('cf-msg').textContent = msg;
  const ok = $('cf-ok');
  ok.textContent = okLabel || 'Confirm';
  ok.className = 'btn ' + (danger === false ? 'btn-gold' : 'btn-danger');
  formError('cf-error', '');
  state.confirmRun = run;
  openModal('modal-confirm');
}

/* ----- optional screenshots ----- */
const proofState = {
  dm: { path: null, blob: null, removed: false },
  em: { path: null, blob: null, removed: false }
};
let proofThumbUrl = {};

function proofChip(path) {
  return `<button type="button" class="chip gold proof-chip" data-act="view-proof" data-id="${esc(path)}">${ic('image')} Screenshot</button>`;
}

// shrink a photo before upload (long side 1400 px, JPEG): small, fast, cheap on storage
function prepImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('Please choose an image (photo or screenshot).'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const max = 1400, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.naturalWidth * k));
        cv.height = Math.max(1, Math.round(img.naturalHeight * k));
        const cx = cv.getContext('2d');
        cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
        cx.drawImage(img, 0, 0, cv.width, cv.height);
        cv.toBlob((b) => { URL.revokeObjectURL(url); b ? resolve(b) : reject(new Error('Could not read this image.')); }, 'image/jpeg', 0.78);
      } catch (e) { URL.revokeObjectURL(url); reject(e); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this image.')); };
    img.src = url;
  });
}

function resetProof(p, path) {
  if (proofThumbUrl[p]) { URL.revokeObjectURL(proofThumbUrl[p]); proofThumbUrl[p] = null; }
  proofState[p] = { path: path || null, blob: null, removed: false };
  $(p + '-proof').value = '';
  renderProof(p);
}
function renderProof(p) {
  const ps = proofState[p], el = $(p + '-proof-prev');
  const label = document.querySelector('#' + p + '-proof-field .file-btn span');
  let html = '';
  if (ps.blob) {
    html = `<img class="proof-thumb" src="${proofThumbUrl[p]}" alt="New screenshot"><span>New screenshot ready</span><button type="button" class="link-btn" data-act="proof-remove" data-id="${p}">Remove</button>`;
  } else if (ps.path && !ps.removed) {
    html = `${ic('image')}<span>Screenshot attached</span><button type="button" class="link-btn" data-act="proof-remove" data-id="${p}">Remove</button>`;
  }
  el.innerHTML = html;
  label.textContent = (ps.blob || (ps.path && !ps.removed)) ? 'Replace screenshot' : 'Choose screenshot';
}
async function onProofPicked(p, input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const errId = p + '-error';
  try {
    const blob = await prepImage(file);
    if (proofThumbUrl[p]) URL.revokeObjectURL(proofThumbUrl[p]);
    proofThumbUrl[p] = URL.createObjectURL(blob);
    proofState[p].blob = blob; proofState[p].removed = false;
    formError(errId, '');
    renderProof(p);
  } catch (e) { formError(errId, friendlyError(e)); }
  input.value = '';
}
// what path should the record keep after saving? (uploads a new file when needed)
async function resolveProof(p, keep) {
  const ps = proofState[p];
  if (!keep) return { path: null, uploaded: null };
  if (ps.blob) { const up = await uploadProof(ps.blob); return { path: up, uploaded: up }; }
  return { path: ps.removed ? null : ps.path, uploaded: null };
}

let proofViewToken = 0;
async function viewProof(path) {
  const token = ++proofViewToken;
  $('pv-img').hidden = true; $('pv-img').removeAttribute('src');
  $('pv-msg').hidden = false; $('pv-msg').textContent = 'Loading\u2026';
  openModal('modal-proof');
  try {
    const url = await proofUrl(path);
    if (token !== proofViewToken) return;
    $('pv-img').onload = () => { if (token === proofViewToken) $('pv-msg').hidden = true; };
    $('pv-img').onerror = () => { if (token === proofViewToken) { $('pv-img').hidden = true; $('pv-msg').hidden = false; $('pv-msg').textContent = 'This screenshot could not be opened.'; } };
    $('pv-img').src = url; $('pv-img').hidden = false;
  } catch (e) {
    if (token !== proofViewToken) return;
    $('pv-msg').textContent = /not found/i.test(e.message || '') ? 'This screenshot no longer exists.' : friendlyError(e);
  }
}

/* ----- daily record modal ----- */
function numField(id) {
  const v = $(id).value.trim();
  return v === '' ? 0 : Number(v);
}

function openDaily(id) {
  const rec = id ? state.recs.find(r => r.id === id) : null;
  if (id && !rec) { toast('Record not found, refreshing', 'err'); refresh(); return; }
  if (!guardOpen(rec ? rec.date.slice(0, 7) : state.month)) return;
  state.editing.daily = rec ? rec.id : null;
  $('dm-title').textContent = rec ? 'Edit daily record' : 'Add daily record';
  const today = todayStr();
  $('dm-date').value  = rec ? rec.date : (today.slice(0, 7) === state.month ? today : state.month + '-01');
  $('dm-multi').checked = !!(rec && isMulti(rec));
  $('dm-end').value   = rec && isMulti(rec) ? rec.end_date : '';
  $('dm-sale').value  = rec ? rec.total_sale : '';
  $('dm-exp').value   = rec && Number(rec.expense_amount) ? rec.expense_amount : '';
  $('dm-xfer').value  = rec && Number(rec.mubusher_transfer) ? rec.mubusher_transfer : '';
  $('dm-method').value = rec && rec.transfer_method ? rec.transfer_method : 'easypaisa';
  $('dm-notes').value = rec && rec.notes ? rec.notes : '';
  formError('dm-error', '');
  resetProof('dm', rec ? rec.transfer_proof : null);
  syncMulti();
  openModal('modal-daily');
}

// show/hide the "To date" field and keep the dates sensible
function syncMulti() {
  const multi = $('dm-multi').checked;
  $('dm-end-field').hidden = !multi;
  $('dm-date-label').textContent = multi ? 'From date' : 'Date';
  $('dm-sale-label').textContent = multi ? 'Total sale for all these days (Rs)' : 'Total sale (Rs)';
  const start = $('dm-date').value;
  if (multi && start && (!$('dm-end').value || $('dm-end').value < start)) $('dm-end').value = start;
  updateDailyPreview();
}

function updateDailyPreview() {
  const sale = numField('dm-sale') || 0;
  const exp  = numField('dm-exp')  || 0;
  const xfer = numField('dm-xfer') || 0;
  $('dm-method-field').hidden = !(xfer > 0);
  $('dm-proof-field').hidden = !(xfer > 0);
  let html = exp > 0 ? `<b>${money(exp)}</b> of this sale goes into HSL Bank for the month&rsquo;s expenses (it is not counted as spent).` : 'Nothing put in HSL Bank on this day.';
  const start = $('dm-date').value, end = $('dm-end').value;
  if ($('dm-multi').checked && start && end && end > start) {
    const days = spanDays({ date: start, end_date: end });
    html = `<b>${days} days</b> merged into one record &middot; average sale ${money(sale / days)} per day<br>` + html;
  }
  if (xfer > 0) html += `<br>${money(xfer)} sent online is deducted from Mubusher&rsquo;s monthly share, not from the sale.`;
  $('dm-preview').innerHTML = html;
}

async function saveDaily(btn) {
  formError('dm-error', '');
  const date = $('dm-date').value;
  const sale = numField('dm-sale'), exp = numField('dm-exp'), xfer = numField('dm-xfer');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return formError('dm-error', 'Please choose a date.');
  if (![sale, exp, xfer].every(Number.isFinite)) return formError('dm-error', 'Amounts must be numbers.');
  if (sale < 0 || exp < 0 || xfer < 0) return formError('dm-error', 'Amounts cannot be negative.');
  if (sale === 0 && exp === 0 && xfer === 0) return formError('dm-error', 'Enter at least the total sale.');

  let endDate = null;
  if ($('dm-multi').checked) {
    const end = $('dm-end').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(end)) return formError('dm-error', 'Please choose the "To date".');
    if (end < date) return formError('dm-error', 'The "To date" cannot be before the "From date".');
    if (end.slice(0, 7) !== date.slice(0, 7)) return formError('dm-error', 'A merged record must stay inside one month. Make one record for each month.');
    if (end > date) endDate = end;
  }

  const month = date.slice(0, 7);
  if (isClosed(month)) return formError('dm-error', `${monthLabel(month)} is closed. Reopen it from History to add or change records.`);

  const editingId = state.editing.daily;
  const lastDay = endDate || date;
  const clash = state.recs.find(r => r.id !== editingId && r.date.slice(0, 7) === month &&
                                     date <= (r.end_date || r.date) && r.date <= lastDay);
  if (clash) return formError('dm-error', `Another record already covers ${rangeLong(clash)}.`);

  const rec = {
    date, end_date: endDate, total_sale: sale, expense_amount: exp, mubusher_transfer: xfer,
    transfer_method: xfer > 0 ? $('dm-method').value : null,
    notes: $('dm-notes').value.trim() || null,
    updated_at: new Date().toISOString()
  };

  const oldRec = editingId ? state.recs.find(r => r.id === editingId) : null;
  const oldProof = (oldRec && oldRec.transfer_proof) || null;
  await withBusy(btn, async () => {
    let uploaded = null;
    try {
      const pr = await resolveProof('dm', xfer > 0);   // no transfer => no screenshot
      uploaded = pr.uploaded;
      if (pr.path !== oldProof) rec.transfer_proof = pr.path;   // only touch the column when it changes
      if (editingId) await updateDailyRecord(editingId, rec);
      else await addDailyRecord(rec);
      if (oldProof && oldProof !== pr.path) removeProof(oldProof);
      closeModal();
      toast(editingId ? 'Record updated' : (endDate ? 'Merged record saved' : 'Record saved'));
      notifyChange(dailyText(editingId ? 'edited' : 'added', rec));
      state.month = month;
      updateChrome();
      refresh();
    } catch (e) { if (uploaded) removeProof(uploaded); formError('dm-error', friendlyError(e)); }
  });
}

/* ----- expense modal ----- */
async function openExpense(id) {
  try {
    const cats = state.cats.length ? state.cats : await getCategories();
    state.cats = cats;
    const item = id ? state.items.find(i => i.id === id) : null;
    if (id && !item) { toast('Expense not found, refreshing', 'err'); refresh(); return; }
    if (!guardOpen(item ? item.month : state.month)) return;
    state.editing.expense = item ? item.id : null;
    $('em-title').textContent = item ? 'Edit expense' : 'Add expense';
    $('em-month-hint').textContent = 'For ' + monthLabel(item ? item.month : state.month);

    let opts = cats.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    const orphan = item && !cats.some(c => c.id === item.category_id);
    if (orphan) opts = `<option value="__keep__">${esc(item.category_name)} (removed category)</option>` + opts;
    opts += '<option value="__new__">+ New category&hellip;</option>';
    $('em-category').innerHTML = opts;
    $('em-category').value = item ? (orphan ? '__keep__' : item.category_id) : (cats.length ? cats[0].id : '__new__');
    $('em-newcat').value = '';
    $('em-amount').value = item ? item.amount : '';
    $('em-notes').value  = item && item.notes ? item.notes : '';
    resetProof('em', item ? item.receipt : null);
    syncNewCatField();
    formError('em-error', '');
    openModal('modal-expense');
  } catch (e) { toast(friendlyError(e), 'err'); }
}
function syncNewCatField() {
  $('em-newcat-field').hidden = $('em-category').value !== '__new__';
}

async function saveExpense(btn) {
  formError('em-error', '');
  const sel = $('em-category').value;
  const amount = numField('em-amount');
  if (!Number.isFinite(amount) || amount <= 0) return formError('em-error', 'Enter an amount greater than zero.');
  let newName = '';
  if (sel === '__new__') {
    newName = $('em-newcat').value.trim();
    if (!newName) return formError('em-error', 'Type a name for the new category.');
  }
  const editingId = state.editing.expense;
  const existing = editingId ? state.items.find(i => i.id === editingId) : null;
  const month = existing ? existing.month : state.month;
  if (isClosed(month)) return formError('em-error', `${monthLabel(month)} is closed. Reopen it from History to change expenses.`);

  await withBusy(btn, async () => {
    let uploaded = null;
    try {
      let catId = null, catName = '';
      if (sel === '__new__') {
        const same = state.cats.find(c => c.name.toLowerCase() === newName.toLowerCase());
        const cat = same || await addCategory(newName);
        if (!same) state.cats = [...state.cats, cat];
        catId = cat.id; catName = cat.name;
      } else if (sel === '__keep__') {
        catId = null; catName = existing.category_name;
      } else {
        const cat = state.cats.find(c => c.id === sel);
        if (!cat) throw new Error('That category no longer exists. Close this window and try again.');
        catId = cat.id; catName = cat.name;
      }
      const payload = {
        category_id: catId, category_name: catName, amount,
        notes: $('em-notes').value.trim() || null,
        updated_at: new Date().toISOString()
      };
      const oldReceipt = (existing && existing.receipt) || null;
      const pr = await resolveProof('em', true);
      uploaded = pr.uploaded;
      if (pr.path !== oldReceipt) payload.receipt = pr.path;
      if (editingId) await updateExpenseItem(editingId, payload);
      else await addExpenseItem({ ...payload, month });
      if (oldReceipt && oldReceipt !== pr.path) removeProof(oldReceipt);
      closeModal();
      toast(editingId ? 'Expense updated' : 'Expense saved');
      notifyChange(`${editingId ? 'edited' : 'added'} the expense ${catName}: ${money(amount)} (${monthLabel(month)})${payload.receipt ? ' with a screenshot' : ''}.`);
      refresh();
    } catch (e) { if (uploaded) removeProof(uploaded); formError('em-error', friendlyError(e)); }
  });
}

/* ----- category modal ----- */
function openCat(id) {
  const cat = id ? state.cats.find(c => c.id === id) : null;
  state.editing.cat = cat ? cat.id : null;
  $('cm-title').textContent = cat ? 'Rename category' : 'Add category';
  $('cm-name').value = cat ? cat.name : '';
  formError('cm-error', '');
  openModal('modal-cat');
}

async function saveCat(btn) {
  formError('cm-error', '');
  const name = $('cm-name').value.trim();
  if (!name) return formError('cm-error', 'Enter a category name.');
  const editingId = state.editing.cat;
  if (state.cats.some(c => c.id !== editingId && c.name.toLowerCase() === name.toLowerCase())) {
    return formError('cm-error', 'That category already exists.');
  }
  const oldCatName = (state.cats.find(c => c.id === editingId) || {}).name || '';
  await withBusy(btn, async () => {
    try {
      if (editingId) {
        await updateCategory(editingId, name);
        await loadClosings();    // closed months keep their old names
        await renameCategoryOnItems(editingId, name, Object.keys(state.closed));
      } else {
        await addCategory(name);
      }
      closeModal();
      toast(editingId ? 'Category renamed' : 'Category added');
      notifyChange(editingId ? `renamed the category ${oldCatName} to ${name}.` : `added the category ${name}.`);
      refresh();
    } catch (e) { formError('cm-error', friendlyError(e)); }
  });
}

/* ----- renovation modal ----- */
function openReno(id) {
  const it = id ? state.reno.find(r => r.id === id) : null;
  if (id && !it) { toast('Entry not found, refreshing', 'err'); refresh(); return; }
  state.editing.reno = it ? it.id : null;
  $('rm-title').textContent = it ? 'Edit expenditure' : 'Add expenditure';
  $('rm-title-input').value = it ? it.title : '';
  $('rm-cost').value  = it ? it.cost : '';
  $('rm-date').value  = it ? it.date : todayStr();
  $('rm-notes').value = it && it.notes ? it.notes : '';
  formError('rm-error', '');
  openModal('modal-reno');
}

async function saveReno(btn) {
  formError('rm-error', '');
  const title = $('rm-title-input').value.trim();
  const cost = numField('rm-cost');
  const date = $('rm-date').value;
  if (!title) return formError('rm-error', 'Write what the money was spent on.');
  if (!Number.isFinite(cost) || cost <= 0) return formError('rm-error', 'Enter a cost greater than zero.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return formError('rm-error', 'Please choose a date.');
  const editingId = state.editing.reno;
  const rec = { title, cost, date, notes: $('rm-notes').value.trim() || null, updated_at: new Date().toISOString() };
  await withBusy(btn, async () => {
    try {
      if (editingId) await updateRenovation(editingId, rec);
      else await addRenovation(rec);
      closeModal();
      toast(editingId ? 'Expenditure updated' : 'Expenditure saved');
      notifyChange(`${editingId ? 'edited' : 'added'} the renovation expenditure ${title}: ${money(cost)} (${rangeLong({ date })}).`);
      refresh();
    } catch (e) { formError('rm-error', friendlyError(e)); }
  });
}

/* ----- month closing ----- */
async function closeMonthNow(m) {
  const [recs, items, opening] = await Promise.all([getDailyRecords(m), getExpenseItems(m), openingFor(m)]);
  if (!recs.length && !items.length) throw new Error('Nothing to close: this month has no records yet.');
  const c = calc(recs, items, opening);
  try {
    return await addClosing({
      month: m,
      total_sales: c.sales, daily_expenses: c.dailyExp, monthly_expenses: c.monthlyExp,
      net_remaining: c.net, each_share: c.share, mubusher_sent: c.sent,
      hassan_due: c.hassan, mubusher_due: c.mubusher, days_count: c.days,
      bank_opening: c.bankOpen, bank_closing: c.bankClose,
      breakdown: expenseBreakdown(recs, items)
    });
  } catch (e) {
    if (e && e.code === '23505') throw new Error(monthLabel(m) + ' is already closed.');
    throw e;
  }
}

async function startClosing() {
  if (state.closingsError) { toast('Run database.sql again in Supabase to enable month closing.', 'err'); return; }
  const m = state.month;
  try {
    const [recs, items, opening] = await Promise.all([getDailyRecords(m), getExpenseItems(m), openingFor(m), loadClosings()]);
    if (isClosed(m)) { toast(monthLabel(m) + ' is already closed.', 'err'); refresh(); return; }
    if (!recs.length && !items.length) { toast('Nothing to close yet: add some records first.', 'err'); return; }
    const c = calc(recs, items, opening);
    const left = daysLeftIn(m);
    let msg = `Profit to share ${money(c.net)}: Hassan ${money(c.hassan)}, Mubusher ${money(c.mubusher)}. HSL Bank balance carried to next month: ${money(c.bankClose)}. ` +
              'Entries for this month will be locked. You can reopen it later from History.';
    if (left > 0) msg += ` Note: this month is not over yet (${left} day${left === 1 ? '' : 's'} left).`;
    askConfirm({
      title: `Close ${monthLabel(m)}?`, msg, okLabel: 'Close month', danger: false,
      run: async () => {
        state.closed[m] = await closeMonthNow(m);
        toast(monthLabel(m) + ' closed');
        notifyChange(`closed ${monthLabel(m)}. Profit to share ${money(state.closed[m].net_remaining)}.`);
        state.histMonth = m;
        switchTab('history');
      }
    });
  } catch (e) { toast(friendlyError(e), 'err'); }
}

/* ---------- click / keyboard routing --------------------- */
const actions = {
  'tab': (id) => { if (id === 'history') state.histMonth = null; switchTab(id); },
  'month-prev':  () => changeMonth(shiftMonth(state.month, -1)),
  'month-next':  () => changeMonth(shiftMonth(state.month, 1)),
  'retry':       () => refresh(),
  'logout':      () => doLogout(),
  'goto-month':  (id) => { state.month = id; switchTab('dashboard'); },
  'fab': () => {
    if (state.tab === 'expenses') openExpense(null);
    else if (state.tab === 'settings') openCat(null);
    else if (state.tab === 'renovation') openReno(null);
    else openDaily(null);
  },
  'edit-daily':  (id) => openDaily(id),
  'edit-exp':    (id) => openExpense(id),
  'edit-cat':    (id) => openCat(id),
  'edit-reno':   (id) => openReno(id),
  'push-on':  (id, btn) => withBusy(btn, async () => {
    try { await enablePush(); toast('Notifications are on'); } catch (e) { toast(friendlyError(e), 'err'); }
    refresh();
  }),
  'push-off': (id, btn) => withBusy(btn, async () => {
    try { await disablePush(); toast('Notifications are off'); } catch (e) { toast(friendlyError(e), 'err'); }
    refresh();
  }),
  'push-test': (id, btn) => withBusy(btn, async () => {
    const msg = $('notif-msg');
    try {
      const r = await sendTestPush();
      msg.textContent = r.total ? `Sent to ${r.sent} phone${r.sent === 1 ? '' : 's'}${r.failed ? ', ' + r.failed + ' failed' : ''}.` : 'No phones have notifications turned on yet.';
    } catch (e) { msg.textContent = friendlyError(e); }
    msg.hidden = false;
  }),
  'save-name': () => {
    const v = $('set-name').value.trim();
    if (!v) { toast('Enter your name', 'err'); return; }
    Push.setName(v); toast('Name saved');
  },
  'save-reno':   (id, btn) => saveReno(btn),
  'view-proof':  (id) => viewProof(id),
  'proof-remove': (id) => { const ps = proofState[id]; if (ps.blob) ps.blob = null; else ps.removed = true; $(id + '-proof').value = ''; renderProof(id); },
  'save-daily':  (id, btn) => saveDaily(btn),
  'save-expense': (id, btn) => saveExpense(btn),
  'save-cat':    (id, btn) => saveCat(btn),

  'close-month': () => startClosing(),
  'open-closed': (id) => {
    state.histMonth = id;
    if (state.tab === 'history') { $('main').scrollTop = 0; refresh(); }
    else switchTab('history');
  },
  'open-bank': () => { state.histMonth = 'bank'; $('main').scrollTop = 0; refresh(); },
  'hist-back': () => { state.histMonth = null; $('main').scrollTop = 0; refresh(); },
  'reopen-month': (id) => {
    askConfirm({
      title: `Reopen ${monthLabel(id)}?`,
      msg: 'Its entries become editable again and the closed summary is removed from History until you close the month again.',
      okLabel: 'Reopen month', danger: false,
      run: async () => {
        await deleteClosing(id);
        delete state.closed[id];
        state.histMonth = null;
        toast(monthLabel(id) + ' reopened');
        notifyChange(`reopened ${monthLabel(id)}.`);
        updateChrome();
        refresh();
      }
    });
  },

  'del-daily': (id) => {
    const r = state.recs.find(x => x.id === id); if (!r) return;
    if (!guardOpen(r.date.slice(0, 7))) return;
    askConfirm({
      title: isMulti(r) ? 'Delete these days?' : 'Delete this day?',
      msg: `The record for ${rangeLong(r)} (${money(r.total_sale)} sale) will be deleted. This cannot be undone.`,
      okLabel: 'Delete',
      run: async () => { await deleteDailyRecord(id); removeProof(r.transfer_proof); toast('Record deleted'); notifyChange(dailyText('deleted', r)); refresh(); }
    });
  },
  'del-exp': (id) => {
    const i = state.items.find(x => x.id === id); if (!i) return;
    if (!guardOpen(i.month)) return;
    askConfirm({
      title: 'Delete this expense?',
      msg: `${i.category_name} (${money(i.amount)}) will be deleted. This cannot be undone.`,
      okLabel: 'Delete',
      run: async () => { await deleteExpenseItem(id); removeProof(i.receipt); toast('Expense deleted'); notifyChange(`deleted the expense ${i.category_name}: ${money(i.amount)} (${monthLabel(i.month)}).`); refresh(); }
    });
  },
  'del-reno': (id) => {
    const r = state.reno.find(x => x.id === id); if (!r) return;
    askConfirm({
      title: 'Delete this expenditure?',
      msg: `${r.title} (${money(r.cost)}) will be deleted. This cannot be undone.`,
      okLabel: 'Delete',
      run: async () => { await deleteRenovation(id); toast('Expenditure deleted'); notifyChange(`deleted the renovation expenditure ${r.title}: ${money(r.cost)}.`); refresh(); }
    });
  },
  'del-cat': (id) => {
    const c = state.cats.find(x => x.id === id); if (!c) return;
    askConfirm({
      title: 'Delete category?',
      msg: `"${c.name}" will be removed from the list. Expenses already saved with this name keep it.`,
      okLabel: 'Delete',
      run: async () => { await deleteCategory(id); toast('Category deleted'); notifyChange(`deleted the category ${c.name}.`); refresh(); }
    });
  },
  'copy-prev': async () => {
    if (!guardOpen(state.month)) return;
    try {
      const prev = shiftMonth(state.month, -1);
      const src = await getExpenseItems(prev);
      if (!src.length) { toast('No expenses found in ' + monthLabel(prev), 'err'); return; }
      askConfirm({
        title: 'Copy last month?',
        msg: `Copy ${src.length} expense${src.length === 1 ? '' : 's'} from ${monthLabel(prev)} into ${monthLabel(state.month)}? You can change any amount afterwards.`,
        okLabel: 'Copy', danger: false,
        run: async () => {
          await addExpenseItems(src.map(s => ({
            month: state.month, category_id: s.category_id, category_name: s.category_name,
            amount: s.amount, notes: s.notes
          })));
          toast('Expenses copied');
          notifyChange(`copied ${src.length} expense${src.length === 1 ? '' : 's'} from ${monthLabel(prev)} into ${monthLabel(state.month)}.`);
          refresh();
        }
      });
    } catch (e) { toast(friendlyError(e), 'err'); }
  },
  'confirm-ok': (id, btn) => withBusy(btn, async () => {
    try { await state.confirmRun(); closeModal(); }
    catch (e) { formError('cf-error', friendlyError(e)); }
  })
};

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) { closeModal(); return; }
  if (e.target.classList && e.target.classList.contains('modal')) { closeModal(); return; }
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = actions[el.dataset.act];
  if (fn) fn(el.dataset.id, el);
});

document.addEventListener('input', (e) => {
  if (e.target.matches('#dm-sale, #dm-exp, #dm-xfer, #dm-date, #dm-end')) updateDailyPreview();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'em-category') syncNewCatField();
  if (e.target.id === 'dm-multi') syncMulti();
  if (e.target.id === 'dm-proof') onProofPicked('dm', e.target);
  if (e.target.id === 'em-proof') onProofPicked('em', e.target);
  if (e.target.id === 'dm-date' || e.target.id === 'dm-end') {
    const start = $('dm-date').value;
    if ($('dm-multi').checked && start && (!$('dm-end').value || $('dm-end').value < start)) $('dm-end').value = start;
    updateDailyPreview();
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && openModalId) { closeModal(); return; }
  if (e.key === 'Enter' || e.key === ' ') {
    const card = e.target.closest && e.target.closest('.hist[data-act]');
    if (card && e.target === card) { e.preventDefault(); card.click(); return; }
  }
  if (e.key === 'Enter' && openModalId && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') {
    const save = $(MODAL_SAVE[openModalId]);
    if (save && !save.disabled) { e.preventDefault(); save.click(); }
  }
});

/* ---------- entry point used by auth.js ------------------ */
function startApp(user) {
  state.user = user || null;
  state.month = todayStr().slice(0, 7);
  state.tab = 'dashboard';
  state.histMonth = null;
  state.closed = {};
  $('header-date').textContent =
    new Date().toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
  ['dashboard', 'daily', 'expenses', 'renovation', 'history', 'settings'].forEach(n => {
    $('tab-' + n).innerHTML = '';
    paneToken[n] = (paneToken[n] || 0) + 1;   // drop any in-flight render from a previous login
  });
  updateChrome();
  refresh();
}
function stopApp() {
  closeModal();
  state.user = null; state.recs = []; state.items = []; state.cats = []; state.reno = []; state.closed = {}; state.histMonth = null;
}

buildShell();
