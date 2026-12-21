// 言語ファイルの検査: node tools/i18n-check.mjs [言語コード...]
// en.js と同じキーがそろっているか、{n} などの差し込み・HTML のタグと id/class が保たれているかを調べる
import { pathToFileURL } from 'url';
import path from 'path';
const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../js/lang');
const load = async (c) => (await import(pathToFileURL(path.join(dir, c + '.js')).href)).default;
const ALL = ['es', 'pt', 'de', 'fr', 'it', 'ko', 'zh-TW', 'id', 'ru', 'vi', 'tr', 'th', 'ar'];
const codes = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const en = await load('en');
const ph = (s) => (s.match(/\{[a-z]+\}/g) || []).sort().join(',');
const tags = (s) => (s.match(/<\/?[a-z0-9]+|\b(id|class)="[^"]*"/gi) || []).map(x => x.toLowerCase()).sort().join(' ');
let bad = 0;
for (const c of codes) {
  let d; try { d = await load(c); } catch (e) { console.log(`${c}: 読み込めない ${e.message}`); bad++; continue; }
  const errs = [];
  if (!d.appName) errs.push('appName がない');
  for (const sec of ['s', 'n', 'h', 'tl']) {
    for (const k of Object.keys(en[sec])) {
      const v = d[sec] && d[sec][k];
      if (typeof v !== 'string' || !v.trim()) { errs.push(`${sec}.${k} がない`); continue; }
      if (ph(v) !== ph(en[sec][k])) errs.push(`${sec}.${k} 差し込みが違う: ${ph(v)} / ${ph(en[sec][k])}`);
      if (tags(v) !== tags(en[sec][k])) errs.push(`${sec}.${k} HTML のタグか id/class が違う`);
    }
    for (const k of Object.keys(d[sec] || {})) if (!(k in en[sec])) errs.push(`${sec}.${k} は en にないキー`);
  }
  console.log(`${c}: ${errs.length ? errs.length + ' 件\n  ' + errs.slice(0, 30).join('\n  ') : 'OK'}`);
  bad += errs.length;
}
process.exit(bad ? 1 : 0);
