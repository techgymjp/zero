// 多言語対応（15 言語）。文言は js/lang/<言語>.js にあり、選んだ言語のファイルだけを読み込む
// 画面の文言は日本語の原文をキーにする: t('速度 {v} km/h', { v: 300 })
const KEY = 'zero.lang';
export const LANGS = [
  ['ja', '日本語'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch'],
  ['fr', 'Français'], ['it', 'Italiano'], ['ko', '한국어'], ['zh-TW', '繁體中文'], ['id', 'Bahasa Indonesia'],
  ['ru', 'Русский'], ['vi', 'Tiếng Việt'], ['tr', 'Türkçe'], ['th', 'ไทย'], ['ar', 'العربية'],
];
const CODES = LANGS.map(l => l[0]);
const RTL = new Set(['ar']);

// "pt-BR" → "pt", "zh-Hant-TW" → "zh-TW", "in" → "id"。対応していなければ null
function norm(code) {
  if (!code) return null;
  const c = String(code).toLowerCase().replace('_', '-');
  if (c.startsWith('zh')) return 'zh-TW'; // 中国語は繁体字のみ
  const base = c.split('-')[0];
  if (base === 'in') return 'id';
  return CODES.includes(base) ? base : null;
}
function detect() {
  try {
    const q = norm(new URLSearchParams(location.search).get('lang'));
    if (q) { try { localStorage.setItem(KEY, q); } catch (e) {} return q; }
  } catch (e) {}
  try { const s = norm(localStorage.getItem(KEY)); if (s) return s; } catch (e) {}
  const nav = (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || [];
  for (const l of nav) { const c = norm(l); if (c) return c; }
  return 'en';
}

const load = async (code) => (await import(`./lang/${code}.js`)).default;
export let LANG = detect();
// 英語は訳が欠けたときの代わり、日本語はタイムラインの原文
const EN = await load('en');
const JA = await load('ja');
let D = await pick(LANG);
async function pick(code) {
  if (code === 'en') return EN;
  if (code === 'ja') return JA;
  try { return await load(code); } catch (e) { return EN; }
}

export async function setLang(l) {
  const c = norm(l) || 'en';
  D = await pick(c); LANG = c;
  try { localStorage.setItem(KEY, c); } catch (e) {}
  applyHTML();
}

export function t(key, vars) {
  let s = LANG === 'ja' ? key : (D.s[key] ?? EN.s[key] ?? key);
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}
// 史実タイムラインの文言
export function tl(key) { return D.tl[key] ?? EN.tl[key] ?? JA.tl[key] ?? key; }
// 固有名詞（艦名・地名など）
export function nm(name) { return LANG === 'ja' ? name : (D.n[name] ?? EN.n[name] ?? name); }
// 撃沈メッセージ用の短い艦名
export function shortName(name) { return LANG === 'ja' ? name.replace(/^(戦艦|空母)/, '') : nm(name); }
export const isRTL = () => RTL.has(LANG);

// 画面に描く文字（HUD・地図）のフォント。漢字は言語ごとの字形にする
const SANS = {
  ja: '"Hiragino Sans","Noto Sans JP","Yu Gothic","Meiryo"',
  'zh-TW': '"PingFang TC","Noto Sans TC","Noto Sans CJK TC","Microsoft JhengHei"',
  ko: '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic"',
  th: '"Noto Sans Thai","Thonburi","Leelawadee UI","Tahoma"',
  ar: '"Noto Sans Arabic","Noto Naskh Arabic","Geeza Pro","Segoe UI","Tahoma"',
};
export const fontStack = () => `${SANS[LANG] ? SANS[LANG] + ',' : ''}"Hiragino Sans","Noto Sans","Noto Sans JP",sans-serif`;

// ---- HTML（data-i18n 属性の要素を差し替え）----
export function applyHTML() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = isRTL() ? 'rtl' : 'ltr';
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const k = el.dataset.i18n;
    if (el.dataset.ja === undefined) el.dataset.ja = el.innerHTML;
    el.innerHTML = LANG === 'ja' ? el.dataset.ja : (D.h[k] ?? EN.h[k] ?? el.dataset.ja);
  }
  const sel = document.getElementById('langSel');
  if (sel) sel.value = LANG;
  document.dispatchEvent(new Event('langchange'));
}
