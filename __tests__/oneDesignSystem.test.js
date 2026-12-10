const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// One design system: dlite tokens and the Impacto components. These UI kits
// were removed by the responsive/a11y overhaul (docs/responsive-a11y-overhaul.md)
// and must not come back, as a dependency or as an import. Behaviour-only
// libraries with no styling of their own (@popperjs/core for positioning,
// react-beautiful-dnd for drag) are allowed.
const BANNED = [
  '@material-ui/core',
  '@material-ui/icons',
  '@material-ui/lab',
  '@material-ui/pickers',
  '@date-io/moment',
  'react-native-web',
  'react-toastify',
  'react-select',
  'react-spring',
  'styled-components',
];

const ROOT = path.join(__dirname, '..');

describe('one design system', () => {
  it('depends on no other UI kit', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(BANNED.filter((name) => name in deps)).toEqual([]);
  });

  it('imports no other UI kit', () => {
    const files = execSync("git ls-files 'app/**/*.js' 'app/**/*.jsx' 'app/**/*.ts' 'app/**/*.tsx' 'pages/**/*.js' 'pages/**/*.tsx'", {
      cwd: ROOT,
      encoding: 'utf8',
    }).split('\n').filter(Boolean);
    const offenders = [];
    files.forEach((file) => {
      const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
      BANNED.forEach((name) => {
        if (src.includes(`'${name}`) || src.includes(`"${name}`)) offenders.push(`${file}: ${name}`);
      });
    });
    expect(offenders).toEqual([]);
  });
});
