import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, parseFirestoreDoc, safeUrl } from '../lib.js';
import { isAdminEmail } from '../config.js';
import { mergeProjects, renderProjectCard } from '../projects.js';

test('escapeHtml encodes markup from untrusted project fields', () => {
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
});

test('safeUrl allows http(s) links and rejects javascript URLs', () => {
  assert.equal(safeUrl('https://vicocaregroup.co.uk'), 'https://vicocaregroup.co.uk/');
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('not a url'), '');
});

test('parseFirestoreDoc reads string, bool, and array fields', () => {
  const parsed = parseFirestoreDoc({
    name: 'projects/my-business-1350/databases/(default)/documents/projects/demo',
    fields: {
      title: { stringValue: 'Demo' },
      visible: { booleanValue: true },
      techStack: { arrayValue: { values: [{ stringValue: 'Vite' }] } },
    },
  });
  assert.equal(parsed.id, 'demo');
  assert.equal(parsed.title, 'Demo');
  assert.equal(parsed.visible, true);
  assert.deepEqual(parsed.techStack, ['Vite']);
});

test('admin allowlist accepts the configured email only', () => {
  assert.equal(isAdminEmail('tobybennett22@gmail.com'), true);
  assert.equal(isAdminEmail('someone@example.com'), false);
});

test('mergeProjects keeps Firestore items and adds missing featured URLs', () => {
  const merged = mergeProjects([
    { id: 'vicocaregroup', title: 'VICO', liveUrl: 'https://vicocaregroup.co.uk', visible: true, order: 1 },
  ]);
  assert.equal(merged.some((project) => project.liveUrl === 'https://vicocaregroup.co.uk/'), true);
  assert.equal(merged.some((project) => project.id === 'keep-left'), true);
  assert.equal(merged.some((project) => project.id === 'bespoke-timber-profiles'), true);
});

test('renderProjectCard escapes titles and drops unsafe links', () => {
  const html = renderProjectCard({
    title: '<script>alert(1)</script>',
    liveUrl: 'javascript:alert(1)',
    githubUrl: 'https://github.com/tobybennett22',
  });
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /javascript:alert/);
  assert.match(html, /https:\/\/github.com\/tobybennett22/);
});
