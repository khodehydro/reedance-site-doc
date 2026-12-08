const crypto = require('node:crypto');
const MAX_LIMIT = 100;
const CURSOR_RE = /^([a-f0-9]{64})\.([1-9]\d{0,14})$/;

// Cursors bind an offset to the exact projected catalogue. A changed catalogue
// must restart from page one rather than silently skipping or duplicating items.
function paginateCatalog(items, params) {
  const limits = params.getAll('limit');
  const cursors = params.getAll('cursor');
  if (!limits.length && !cursors.length) return {catalogVersion:1, items};
  if (limits.length !== 1 || cursors.length > 1 || !/^(?:[1-9]\d{0,2})$/.test(limits[0])) return {error:'limit باید عددی بین ۱ و ۱۰۰ و فقط یک بار باشد',status:400};
  const limit = Number(limits[0]);
  if (limit > MAX_LIMIT) return {error:'حداکثر تعداد هر صفحه ۱۰۰ است',status:400};
  const version = crypto.createHash('sha256').update(JSON.stringify(items)).digest('hex');
  let offset = 0;
  if (cursors.length) {
    const match = CURSOR_RE.exec(cursors[0]);
    if (!match) return {error:'نشانگر صفحه نامعتبر است',status:400};
    if (match[1] !== version) return {error:'کاتالوگ تغییر کرده است؛ از صفحه اول شروع کنید',status:409};
    offset = Number(match[2]);
    if (!Number.isSafeInteger(offset) || offset >= items.length) return {error:'نشانگر صفحه نامعتبر است',status:400};
  }
  const page = items.slice(offset, offset + limit);
  const nextOffset = offset + page.length;
  return {catalogVersion:1, items:page, nextCursor:nextOffset < items.length ? `${version}.${nextOffset}` : null};
}
module.exports = {paginateCatalog, MAX_LIMIT};
