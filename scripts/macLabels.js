// Translate only static display labels in JSX. Never walk the rendered DOM:
// a layer, filename, prompt or paragraph can itself be called "Home".
import { parse } from '@babel/parser';
import { de } from './macGerman.js';

const attrs = new Set(['aria-label', 'title', 'placeholder', 'data-tip', 'label', 'tip', 'emptyLabel']);
const translate = (lit) => {
  const name = lit.trim();
  if (!Object.hasOwn(de, name)) return null;
  const local = lit.replace(name, de[name]);
  return '(globalThis.filMacLanguage==="de"?' + JSON.stringify(local) + ':' + JSON.stringify(lit) + ')';
};
export function translated(code, filename) {
  const ast = parse(code, { sourceType: 'module', plugins: ['jsx'] });
  const changes = [];
  function replace(node, jsx = false) {
    if (!node) return;
    if (node.type === 'ConditionalExpression') {
      replace(node.consequent);
      replace(node.alternate);
    } else if (node.type === 'LogicalExpression' && node.operator === '&&') {
      replace(node.right);
    } else if (node.type === 'JSXExpressionContainer') {
      replace(node.expression);
    } else if (node.type === 'StringLiteral' || node.type === 'JSXText') {
      const whitespace = node.type === 'JSXText';
      const original = whitespace ? node.value.trim() : node.value;
      const str = original && translate(original);
      if (!str) return;
      const l = whitespace ? node.value.length - node.value.trimStart().length : 0;
      const r = whitespace ? node.value.length - node.value.trimEnd().length : 0;
      changes.push([node.start + l, node.end - r, jsx ? '{' + str + '}' : str]);
    }
  }
  function visit(n) {
    if (!n || !n.type) return;
    switch (n.type) {
      case 'JSXText':
        replace(n, true);
        return;
      case 'JSXAttribute':
        if (attrs.has(n.name.name)) replace(n.value, true);
        if (n.value?.type === 'JSXExpressionContainer') visit(n.value.expression);
        return;
      case 'JSXExpressionContainer':
        replace(n.expression);
        break;
      case 'VariableDeclarator':
        if (filename === 'HomePane.jsx' && n.id.name === 'TOOLS')
          for (const row of n.init.elements) { replace(row.elements[2]); replace(row.elements[3]); }
        if (filename === 'HomePane.jsx' && n.id.name === 'TABS')
          for (const row of n.init.elements) replace(row.elements[1]);
        if (filename === 'Workspace.jsx' && n.id.name === 'VIEW_NAMES')
          for (const row of n.init.properties) replace(row.value.elements[0]);
        break;
      case 'ObjectProperty':
        if (!n.computed && !n.shorthand && ['label','tip'].includes(n.key.name)) replace(n.value);
        break;
    }
    for (const val of Object.values(n)) {
      if (Array.isArray(val)) val.forEach(visit);
      else if (val && typeof val.type === 'string') visit(val);
    }
  }
  visit(ast.program);
  if (!changes.length) return null;
  changes.sort((a,b) => a[0]-b[0]);
  let cursor=0;
  const out=[];
  for (const [a,b,text] of changes) {
    if (a<cursor) throw new Error('Overlapping UI labels in '+filename);
    out.push(code.slice(cursor,a),text);
    cursor=b;
  }
  return out.join('') + code.slice(cursor);
}
export function macLabels() {
  return {
    name: 'fil-mac-ui',
    enforce: 'pre',
    transform(code, id) {
      if (!id.includes('/src/backend/') || !id.endsWith('.jsx')) return null;
      return translated(code,id.split('/').pop());
    },
  };
}
