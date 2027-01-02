/**
 * Manage addresses people in Spanish as "usted", never "tú". The catalog mixed
 * both, sometimes on one screen, because each string was written on its own.
 *
 * "Tú" verbs that are also the third person ("quien responde elige") are only
 * an address when they open a sentence, so those are checked there and nowhere
 * else. Two hints that describe what an option does start that way: see DESCRIBES.
 */
const fs = require('fs');
const path = require('path');

const catalog = JSON.parse(fs.readFileSync(
  path.join(__dirname, '..', '..', 'public', 'locales', 'spa', 'common.json'), 'utf8',
));

const words = (list) => `(?<![\\p{L}])(?:${list.join('|')})(?![\\p{L}])`;

const ALWAYS = new RegExp(words([
  'tú', 'tu', 'tus', 'te', 'ti', 'contigo', 'tuy[oa]s?',
  'puedes', 'podrás', 'tienes', 'quieres', 'necesitas', 'debes', 'estás', 'eres', 'has', 'verás', 'olvidaste',
  'quedarte', 'int[eé]ntalo', 'rev[ií]sal[oa]s?', 'comp[aá]ral[oa]s?', 'ingr[eé]sal[oa]s?', 'escr[ií]bel[oa]s?', 'ábrel[oa]s?',
]), 'iu');

const OPENING_VERBS = ['abre', 'actualiza', 'agrega', 'analiza', 'añade', 'arrastra', 'busca', 'cambia', 'comprueba',
  'conserva', 'crea', 'cura', 'dale', 'describe', 'descarga', 'edita', 'elige', 'elimina', 'escribe', 'espera',
  'explora', 'exporta', 'gestiona', 'guarda', 'haz', 'ingresa', 'inicia', 'intenta', 'limpia', 'pide', 'prueba',
  'registra', 'restablece', 'revisa', 'selecciona', 'supervisa', 'toca', 'usa', 'vuelve'];
const OPENING = new RegExp(`(?:^|[.:;?!)]\\s+|\\bo\\s+|^O\\s+)${words(OPENING_VERBS)}`, 'iu');

// "Adds the button…", "records the longitude…": the option is the subject.
const DESCRIBES = ['form_creator_allow_research_export_hint', 'form_creator_hint_geolocation'];

const informal = (key, text) => ALWAYS.test(text) || (!DESCRIBES.includes(key) && OPENING.test(text));

describe('Spanish register', () => {
  it('addresses people as usted in every string', () => {
    expect(Object.entries(catalog).filter(([key, text]) => informal(key, text))).toEqual([]);
  });

  it.each([
    ['Revisa tu conexión e inténtalo de nuevo.', true],
    ['O inicia sesión', true],
    ['Arrastra para reordenar', true],
    ['Revise su conexión e inténtelo de nuevo.', false],
    ['Selección única: quien responde elige una sola opción', false],
    ['Intente iniciar sesión.', false],
  ])('reads "%s" as informal: %s', (text, expected) => {
    expect(informal('any', text)).toBe(expected);
  });
});
