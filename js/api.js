// ============================================================
// Data access. Every function throws on error (caught by the UI).
// ============================================================

// first day of a month and first day of the NEXT month, as YYYY-MM-DD
// (so we never build invalid dates like 2026-02-31)
function monthBounds(month) {
  const [y, m] = month.split('-').map(Number);
  const start = `${y}-${String(m).padStart(2, '0')}-01`;
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  const next = `${ny}-${String(nm).padStart(2, '0')}-01`;
  return { start, next };
}

// read every row of a table (the server returns at most 1000 per request)
async function fetchAll(table, orderCol, ascending) {
  const PAGE = 1000;
  let all = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await SB.from(table).select('*')
      .order(orderCol, { ascending }).range(from, from + PAGE - 1);
    if (error) throw error;
    all = all.concat(data || []);
    if (!data || data.length < PAGE) break;
  }
  return all;
}

// ---- daily records ---------------------------------------
async function getDailyRecords(month) {
  const { start, next } = monthBounds(month);
  const { data, error } = await SB.from('daily_records').select('*')
    .gte('date', start).lt('date', next)
    .order('date', { ascending: false });
  if (error) throw error;
  return data || [];
}
const getAllDailyRecords = () => fetchAll('daily_records', 'date', false);

async function addDailyRecord(rec) {
  const { data, error } = await SB.from('daily_records').insert([rec]).select();
  if (error) throw error;
  return data[0];
}
async function updateDailyRecord(id, rec) {
  const { error } = await SB.from('daily_records').update(rec).eq('id', id);
  if (error) throw error;
}
async function deleteDailyRecord(id) {
  const { error } = await SB.from('daily_records').delete().eq('id', id);
  if (error) throw error;
}

// ---- monthly expense items -------------------------------
async function getExpenseItems(month) {
  const { data, error } = await SB.from('expense_items').select('*')
    .eq('month', month).order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}
const getAllExpenseItems = () => fetchAll('expense_items', 'month', false);

async function addExpenseItem(item) {
  const { data, error } = await SB.from('expense_items').insert([item]).select();
  if (error) throw error;
  return data[0];
}
async function addExpenseItems(items) {
  if (!items.length) return [];
  const { data, error } = await SB.from('expense_items').insert(items).select();
  if (error) throw error;
  return data;
}
async function updateExpenseItem(id, item) {
  const { error } = await SB.from('expense_items').update(item).eq('id', id);
  if (error) throw error;
}
async function deleteExpenseItem(id) {
  const { error } = await SB.from('expense_items').delete().eq('id', id);
  if (error) throw error;
}

// ---- categories ------------------------------------------
async function getCategories() {
  const { data, error } = await SB.from('expense_categories').select('*')
    .order('name', { ascending: true });
  if (error) throw error;
  return data || [];
}
async function addCategory(name) {
  const { data, error } = await SB.from('expense_categories').insert([{ name }]).select();
  if (error) throw error;
  return data[0];
}
async function updateCategory(id, name) {
  const { error } = await SB.from('expense_categories').update({ name }).eq('id', id);
  if (error) throw error;
}
async function deleteCategory(id) {
  const { error } = await SB.from('expense_categories').delete().eq('id', id);
  if (error) throw error;
}
// keep old expense rows in sync when a category is renamed (e.g. fixing a typo).
// Rows that belong to closed months are left untouched (those months are frozen).
async function renameCategoryOnItems(id, name, skipMonths) {
  const { data, error } = await SB.from('expense_items').select('id, month').eq('category_id', id);
  if (error) throw error;
  const ids = (data || []).filter(r => !(skipMonths || []).includes(r.month)).map(r => r.id);
  if (!ids.length) return;
  const { error: e2 } = await SB.from('expense_items').update({ category_name: name }).in('id', ids);
  if (e2) throw e2;
}

// ---- month closing ---------------------------------------
async function getClosings() {
  const { data, error } = await SB.from('month_closings').select('*')
    .order('month', { ascending: false });
  if (error) throw error;
  return data || [];
}
async function addClosing(row) {
  const { data, error } = await SB.from('month_closings').insert([row]).select();
  if (error) throw error;
  return data[0];
}
async function deleteClosing(month) {
  const { error } = await SB.from('month_closings').delete().eq('month', month);
  if (error) throw error;
}

// ---- club renovation -------------------------------------
const getRenovation = () => fetchAll('renovation_items', 'date', false);
async function addRenovation(item) {
  const { data, error } = await SB.from('renovation_items').insert([item]).select();
  if (error) throw error;
  return data[0];
}
async function updateRenovation(id, item) {
  const { error } = await SB.from('renovation_items').update(item).eq('id', id);
  if (error) throw error;
}
async function deleteRenovation(id) {
  const { error } = await SB.from('renovation_items').delete().eq('id', id);
  if (error) throw error;
}

// ---- optional screenshots (private storage bucket "proofs") ----
async function uploadProof(blob) {
  const rnd = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2);
  const path = new Date().getFullYear() + '/' + rnd + '.jpg';
  const { error } = await SB.storage.from('proofs').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path;
}
async function proofUrl(path) {
  const { data, error } = await SB.storage.from('proofs').createSignedUrl(path, 3600);
  if (error) throw error;
  return data.signedUrl;
}
async function removeProof(path) {          // best effort, never blocks the user
  if (!path) return;
  try { await SB.storage.from('proofs').remove([path]); } catch (e) { /* ignore */ }
}
