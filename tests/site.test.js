import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const adminHtml = readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
const firestoreRules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const storageRules = readFileSync(new URL('../storage.rules', import.meta.url), 'utf8');
const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');

test('homepage has landmarks, skip link, and required sections', () => {
  assert.match(indexHtml, /<html lang="en">/);
  assert.match(indexHtml, /Skip to content/);
  assert.match(indexHtml, /id="about"/);
  assert.match(indexHtml, /id="projects"/);
  assert.match(indexHtml, /id="skills"/);
  assert.match(indexHtml, /id="contact"/);
  assert.match(indexHtml, /alt="Portrait of Toby Bennett"/);
  assert.match(indexHtml, /property="og:image"/);
  assert.match(indexHtml, /TODO/);
});

test('admin page is noindex and uses an external module', () => {
  assert.match(adminHtml, /noindex, nofollow/);
  assert.match(adminHtml, /src="\/admin.js"/);
});

test('security rules require a verified admin email for writes', () => {
  assert.match(firestoreRules, /email_verified == true/);
  assert.match(firestoreRules, /tobybennett22@gmail.com/);
  assert.match(firestoreRules, /allow create, update: if isAdmin\(\)/);
  assert.match(storageRules, /allow list: if false/);
  assert.match(storageRules, /allow write: if isAdmin\(\)/);
});

test('build output and Firebase cache are gitignored', () => {
  assert.match(gitignore, /^dist$/m);
  assert.match(gitignore, /^\.firebase$/m);
  assert.equal(existsSync(new URL('../firebase.json', import.meta.url)), true);
});
