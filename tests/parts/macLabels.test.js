import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '@babel/parser';
import { translated, macLabels } from '../../scripts/macLabels.js';

test('macOS language changes static interface labels only', () => {
  const jsx = 'const project="Library"; const view=<button value="Home" title="Home" id="Home">Home {project} {ready ? "Search" : "Find"}</button>';
  const changed = translated(jsx, 'MyBar.jsx');
  parse(changed, { sourceType: 'module', plugins: ['jsx'] });
  assert.match(changed, /const project="Library"/);
  assert.match(changed, /value="Home"/);
  assert.match(changed, /id="Home"/);
  assert.match(changed, /\{project\}/);
  assert.match(changed, /"Start":"Home"/);
  assert.match(changed, /"Suchen":"Search"/);
  assert.equal((changed.match(/filMacLanguage/g) || []).length, 4);
});
test('unrelated modules, user text and conditional data are preserved', () => {
  const plugin = macLabels();
  const code = 'const title="Home"; const view=<p title={title}>{item.name}{item.text}</p>';
  assert.equal(plugin.transform(code, '/src/backend/Item.jsx'), null);
  assert.equal(plugin.transform('const x=<h1>Home</h1>', '/src/other/Item.jsx'), null);
  assert.equal(plugin.transform('const x="Home"', '/src/backend/Item.js'), null);
});
