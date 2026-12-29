// ─────────────────────────────────────────────────────────────
// keys.mjs — Finds every piece of the site's own wording that is
// shown through the translation dictionaries:
//   t('…'), tx('…'), x.t('…'), msg('…'), translate(locale, '…')
// plus the page titles/descriptions in src/seo/pages.ts and the
// default title/description in src/seo/site.ts.
// Used by report.mjs and by tests/11-languages.spec.ts.
// ─────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const CALLS = new Set(['t', 'tx', 'msg']);
const PAGE_FIELDS = new Set(['title', 'heading', 'description', 'intro', 'label', 'singular', 'plural', 'toolLabel']);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name) && !/\.d\.ts$/.test(e.name)) out.push(p);
  }
  return out;
}

const literal = (n) => (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : null);

/** Map of English text → where it is used ("src/file.tsx:12"). */
export function collectKeys(root) {
  const keys = new Map();
  const add = (text, sf, node) => {
    if (!text || !/[A-Za-z]/.test(text)) return;
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    const where = `${path.relative(root, sf.fileName).replace(/\\/g, '/')}:${line + 1}`;
    const list = keys.get(text) ?? [];
    if (list.length < 5) list.push(where);
    keys.set(text, list);
  };
  for (const file of walk(path.join(root, 'src'))) {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const isPages = rel === 'src/seo/pages.ts';
    const isSite = rel === 'src/seo/site.ts';
    const visit = (node) => {
      if (ts.isCallExpression(node)) {
        const callee = node.expression;
        const name = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : '';
        if (CALLS.has(name) && node.arguments[0]) {
          const s = literal(node.arguments[0]);
          if (s !== null) add(s, sf, node);
        } else if (name === 'translate' && node.arguments[1]) {
          const s = literal(node.arguments[1]);
          if (s !== null) add(s, sf, node);
        }
      }
      if (isPages && ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && PAGE_FIELDS.has(node.name.text)) {
        const v = node.initializer;
        if (literal(v) !== null) add(literal(v), sf, v);
        if (ts.isArrayLiteralExpression(v)) v.elements.forEach((e) => literal(e) !== null && add(literal(e), sf, e));
      }
      if (isSite && ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && /^DEFAULT_(TITLE|DESCRIPTION)$/.test(node.name.text) && node.initializer) {
        if (literal(node.initializer) !== null) add(literal(node.initializer), sf, node.initializer);
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
  return keys;
}

export const LANGS = ['zh-Hans', 'zh-Hant', 'ja'];

export function loadMessages(root, lang) {
  const file = path.join(root, 'src', 'i18n', 'messages', `${lang}.json`);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** {placeholder} names in a text, sorted. */
export function placeholders(text) {
  return [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
}

/**
 * Placeholders a translation uses that the English doesn't have (those would
 * show as "{name}" on the page). Leaving one out is fine: Chinese and
 * Japanese often drop the English plural endings ("item{value}" → "项").
 */
export function unknownPlaceholders(english, translation) {
  const known = new Set(placeholders(english));
  return placeholders(translation).filter((p) => !known.has(p));
}

/** The game's own names for a language (public/i18n/game-names.<lang>.json): t() falls back to them. */
export function loadGameNames(root, lang) {
  const prefix = { 'zh-Hans': 'zh-hans', 'zh-Hant': 'zh-hant', ja: 'ja' }[lang];
  try {
    return JSON.parse(fs.readFileSync(path.join(root, 'public', 'i18n', `game-names.${prefix}.json`), 'utf8'));
  } catch {
    return {};
  }
}
