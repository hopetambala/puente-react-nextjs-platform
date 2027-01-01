/**
 * @jest-environment node
 *
 * Puente's typeface is Roboto, for headings and body, and dlite decides it
 * (font-heading, font-body, since 0.6.1). A family named anywhere else drifts
 * from the token: after the dlite upgrade, a hard-coded `--font-family` would
 * have left form fields in Plus Jakarta Sans beside Roboto labels.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const DIST = path.join(ROOT, 'node_modules/style-dictionary-dlite-tokens/dist/web/puente/default');
const read = (p) => fs.readFileSync(p, 'utf8');
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return /\.(css|scss|js|jsx|ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

const faces = (css) => (css.match(/@font-face\s*{[^}]*}/g) ?? []).map((f) => ({
  family: f.match(/font-family:\s*['"]?([^'";]+)/)[1],
  weight: Number(f.match(/font-weight:\s*(\d+)/)?.[1] ?? 400),
  style: f.match(/font-style:\s*(\w+)/)?.[1] ?? 'normal',
  files: [...f.matchAll(/url\(['"]?([^'")]+)/g)].map((m) => path.basename(m[1])),
}));

describe('Roboto is the only brand typeface', () => {
  const files = ['app', 'pages'].flatMap((d) => walk(path.join(ROOT, d)));

  it('comes from the dlite tokens', () => {
    const tokens = read(path.join(DIST, 'variables.css'));
    expect(tokens).toMatch(/--tk-dlite-semantic-typography-font-heading:\s*Roboto/);
    expect(tokens).toMatch(/--tk-dlite-semantic-typography-font-body:\s*Roboto/);
  });

  it('leaves no retired typeface in a stylesheet, a component or a font request', () => {
    const retired = files
      .filter((f) => /Plus.Jakarta.Sans|Source.Serif/i.test(stripComments(read(f))))
      .map((f) => path.relative(ROOT, f));
    expect(files.length).toBeGreaterThan(100);
    expect(retired).toEqual([]);
  });

  it('points the app font variables at the tokens', () => {
    const vars = stripComments(read(path.join(ROOT, 'app/impacto-design-system/_css/variables.css')));
    expect(vars).toMatch(/--font-family:\s*var\(--tk-dlite-semantic-typography-font-body\)/);
    expect(vars).toMatch(/--font-family-heading:\s*var\(--tk-dlite-semantic-typography-font-heading\)/);
  });

  // dlite ships the upright weights. A second upright face here competes with
  // them, and the one this app had pointed weight 500 at Roboto Black.
  it('adds only the italics dlite does not ship, each from its own weight', () => {
    const app = faces(read(path.join(ROOT, 'app/impacto-design-system/_css/fonts.css')));
    expect(app.map(({ family, weight, style }) => `${family} ${weight} ${style}`))
      .toEqual(['Roboto 400 italic', 'Roboto 700 italic']);
    expect(app.map((f) => f.files)).toEqual([['Roboto-Italic.ttf'], ['Roboto-BoldItalic.ttf']]);

    const dlite = faces(read(path.join(DIST, 'fonts/fonts.css')));
    expect(dlite.map(({ family, weight, style }) => `${family} ${weight} ${style}`))
      .toEqual(['Roboto 400 normal', 'Roboto 500 normal', 'Roboto 600 normal', 'Roboto 700 normal']);
  });
});
