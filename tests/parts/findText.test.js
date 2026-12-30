import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseHTML } from 'linkedom';
import {
  findOnPage,
  replaceAllOps,
  replaceOp,
  replaceable,
  searchOf,
} from '../../src/backend/design/findText.js';

const body = (html) =>
  parseHTML(
    `<!doctype html><html><head><title>Slow</title><style>.slow{}</style></head><body>${html}</body></html>`,
  ).document.body;

test('a query is a pattern that reads what the person typed', () => {
  assert.equal(searchOf(''), null);
  assert.equal(searchOf('   '), null);
  assert.ok('Tea'.match(searchOf('tea')));
  assert.equal('Tea'.match(searchOf('tea', { matchCase: true })), null);
  assert.ok('Costs $5.00 (each)'.match(searchOf('$5.00 (each)')));
  assert.equal('Costs $5x00'.match(searchOf('$5.00')), null);
  assert.ok(
    'Slow mornings,\n     steeped well.'.match(searchOf('mornings, steeped')),
  );
});

test('it finds words, alt text and layer names, in page order', () => {
  const root = body(`
    <section class="hero" data-fil-id="a">
      <h1 data-fil-id="b">Slow mornings</h1>
      <img data-fil-id="c" alt="A slow morning" src="x.jpg">
    </section>
    <div data-name="Slow part" data-fil-id="d"><p data-fil-id="e">Quick</p></div>`);
  const hits = findOnPage(root, searchOf('slow'));
  assert.deepEqual(
    hits.map((h) => [h.id, h.kind]),
    [
      ['b', 'text'],
      ['c', 'alt'],
      ['d', 'name'],
    ],
  );
  const first = hits[0];
  assert.equal(first.before, '');
  assert.equal(first.match, 'Slow');
  assert.equal(first.after, ' mornings');
  assert.equal(first.path, '0.0');
});

test('head, scripts and styles aren’t the page', () => {
  const root = body(
    '<script data-fil-id="a">slow()</script><style data-fil-id="b">.slow{}</style><p data-fil-id="c">fast</p>',
  );
  assert.deepEqual(findOnPage(root, searchOf('slow')), []);
});

test('a layer’s words count once, and an element holds only its own', () => {
  const root = body(
    '<p data-fil-id="a">tea and <b data-fil-id="b">tea</b> and tea</p>',
  );
  const hits = findOnPage(root, searchOf('tea'));
  assert.deepEqual(
    hits.map((h) => [h.id, h.count]),
    [
      ['a', 2],
      ['b', 1],
    ],
  );
  assert.equal(replaceable(hits), 3);
});

test('a text’s name isn’t a second hit, but a name of its own is', () => {
  const root = body(
    '<h2 data-fil-id="a">Teas</h2><h2 data-name="Teas heading" data-fil-id="b">Other</h2>',
  );
  assert.deepEqual(
    findOnPage(root, searchOf('teas')).map((h) => [h.id, h.kind]),
    [
      ['a', 'text'],
      ['b', 'name'],
    ],
  );
});

test('a long text shows what’s around its match', () => {
  const long = 'word '.repeat(40) + 'needle ' + 'word '.repeat(40);
  const [hit] = findOnPage(
    body(`<p data-fil-id="a">${long}</p>`),
    searchOf('needle'),
  );
  assert.equal(hit.match, 'needle');
  assert.ok(hit.before.startsWith('…'));
  assert.ok(hit.after.endsWith('…'));
  assert.ok(hit.before.length < 40 && hit.after.length < 40);
});

test('replacing keeps what’s inside and changes only the matches', () => {
  const root = body(
    '<p data-fil-id="a">Tea &amp; <b data-fil-id="b">Tea</b> and tea</p>',
  );
  const op = replaceOp(
    root.querySelector('[data-fil-id="a"]'),
    searchOf('tea'),
    'Coffee',
  );
  assert.equal(op.t, 'html');
  assert.equal(op.id, 'a');
  assert.equal(op.h, 'Coffee &amp; <b data-fil-id="b">Tea</b> and Coffee');
  assert.ok(root.querySelector('p').textContent.startsWith('Tea'));
});

test('case is kept to when asked', () => {
  const root = body('<p data-fil-id="a">Tea and tea</p>');
  const op = replaceOp(
    root.querySelector('p'),
    searchOf('tea', { matchCase: true }),
    'x',
  );
  assert.equal(op.h, 'Tea and x');
});

test('a replacement is words, not a pattern', () => {
  const root = body('<p data-fil-id="a">tea</p>');
  const op = replaceOp(root.querySelector('p'), searchOf('tea'), '$& <b>');
  assert.equal(op.h, '$&amp; &lt;b&gt;');
});

test('alt text is replaced as an attribute', () => {
  const root = body('<img data-fil-id="a" alt="A tin of tea" src="x.jpg">');
  assert.deepEqual(
    replaceOp(root.querySelector('img'), searchOf('tea'), 'coffee'),
    { t: 'attr', id: 'a', n: 'alt', v: 'A tin of coffee' },
  );
});

test('replace all changes every word and leaves names alone', () => {
  const root = body(`
    <div data-name="Tea part" data-fil-id="a">
      <h1 data-fil-id="b">Tea</h1>
      <p data-fil-id="c">tea, tea</p>
      <img data-fil-id="d" alt="tea" src="x.jpg">
    </div>`);
  const { ops, count } = replaceAllOps(root, searchOf('tea'), 'coffee');
  assert.deepEqual(
    ops.map((o) => o.id),
    ['b', 'c', 'd'],
  );
  assert.equal(count, 4);
});

test('a page read from its file is found by place, with no ids', () => {
  const root = body('<main><section><h1>Tea</h1></section></main>');
  const [hit] = findOnPage(root, searchOf('tea'));
  assert.equal(hit.id, null);
  assert.equal(hit.path, '0.0.0');
});

test('words in a drawing are found, its shapes aren’t', () => {
  const root = body(
    '<svg data-fil-id="a" xmlns="http://www.w3.org/2000/svg"><rect data-name="tea" data-fil-id="b"/><text data-fil-id="c">tea</text></svg>',
  );
  const hits = findOnPage(root, searchOf('tea'));
  assert.deepEqual(
    hits.map((h) => h.id),
    ['c'],
  );
});

test('in a design system only its components count', () => {
  const root = body(`
    <section><h2 data-fil-id="a">Tea colours</h2></section>
    <div data-fil-main="card" data-fil-id="b">
      <span data-fil-label data-fil-id="c">Tea card</span>
      <article data-fil-component="card" data-fil-id="d"><h3 data-fil-id="e">A tea</h3></article>
    </div>`);
  assert.deepEqual(
    findOnPage(root, searchOf('tea'), { mains: true }).map((h) => h.id),
    ['e'],
  );
  assert.deepEqual(
    replaceAllOps(root, searchOf('tea'), 'coffee', { mains: true }).ops.map(
      (o) => o.id,
    ),
    ['e'],
  );
});

test('sibling paths count hidden siblings and exact #IDs stay read-only', () => {
  const b = body('<main><script></script><div><span data-fil-id="abc" data-pen-id="cell314">Hi</span><p data-fil-id="def" data-pen-id="cell3140">Hej</p></div></main>');
  for (const q of ['#cell314', '#ABC']) {
    const s = searchOf(q);
    const hits = findOnPage(b, s);
    assert.deepEqual(hits.map(h => [h.path,h.id,h.kind]), [['0.1.0','abc','name']]);
    assert.equal(replaceable(hits), 0);
    assert.deepEqual(replaceAllOps(b, s, 'other').ops, []);
  }
  assert.equal(findOnPage(b, searchOf('#ABC',{matchCase:true})).length, 0);
});
test('large flat search and replacement keep document order across main components', () => {
  const b=body('<aside></aside><div data-fil-main="card"><span data-fil-label></span><article>'+
    Array.from({length:500},(_,i)=>'<p data-fil-id="p'+i+'">same</p>').join('')+'</article></div>');
  const s=searchOf('same'), hits=findOnPage(b,s,{mains:true});
  assert.equal(hits.length,500);
  assert.equal(hits[499].path,'1.1.499');
  const r=replaceAllOps(b,s,'new',{mains:true});
  assert.equal(r.count,500);assert.equal(r.ops[499].id,'p499');
});
