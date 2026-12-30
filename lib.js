export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(value) {
  if (!value || typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return url.href;
    }
  } catch {
    return '';
  }
  return '';
}

export function parseFirestoreValue(val) {
  if (!val) return null;
  if (val.stringValue !== undefined) return val.stringValue;
  if (val.integerValue !== undefined) return parseInt(val.integerValue, 10);
  if (val.doubleValue !== undefined) return parseFloat(val.doubleValue);
  if (val.booleanValue !== undefined) return val.booleanValue;
  if (val.arrayValue && val.arrayValue.values) {
    return val.arrayValue.values.map(parseFirestoreValue);
  }
  return null;
}

export function parseFirestoreDoc(doc) {
  const fields = doc.fields || {};
  const res = { id: doc.name.split('/').pop() };
  for (const [key, value] of Object.entries(fields)) {
    res[key] = parseFirestoreValue(value);
  }
  return res;
}

export function isSafeHttpUrl(value) {
  return Boolean(safeUrl(value));
}
