// Joins the landing-page overview and all recorded chapters (in chapter order) into one complete tour + one merged SRT.
// Usage: node product-tour/scripts/join-tour.mjs   (reads product-tour/videos/*.mp4, writes complete-product-tour.mp4 / .hinglish.srt)
import { readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const V = join(dirname(fileURLToPath(import.meta.url)), '..', 'videos');
const chapters = readdirSync(V).filter(f => /^ep\d+-.*\.mp4$/.test(f)).sort();
const parts = ['saas-overview.mp4', ...chapters];
const dur = f => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', join(V, f)]).toString());
const ms = t => { const [h, m, r] = t.split(':'); const [s, x] = r.split(','); return ((+h * 60 + +m) * 60 + +s) * 1000 + +x; };
const fmt = x => new Date(x).toISOString().slice(11, 23).replace('.', ',');
let off = 0, n = 0, srt = [], chap = [];
for (const f of parts) {
  const base = f.replace(/\.mp4$/, '');
  chap.push(`${fmt(off).slice(0, 8).replace(',', '.')} ${base}`);
  for (const blk of readFileSync(join(V, base + '.hinglish.srt'), 'utf8').trim().split(/\n\n+/)) {
    const [, tm, ...txt] = blk.split('\n'); const [a, b] = tm.split(' --> ');
    srt.push(`${++n}\n${fmt(ms(a) + off)} --> ${fmt(ms(b) + off)}\n${txt.join('\n')}\n`);
  }
  off += dur(f) * 1000;
}
writeFileSync(join(V, 'complete-product-tour.hinglish.srt'), srt.join('\n'));
writeFileSync(join(V, 'complete-product-tour.chapters.txt'), chap.join('\n') + '\n');
writeFileSync(join(V, '.list.txt'), parts.map(f => `file '${f}'`).join('\n'));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(V, '.list.txt'), '-c', 'copy', '-movflags', '+faststart', join(V, 'complete-product-tour.mp4')]);
rmSync(join(V, '.list.txt'));
console.log(parts.length + ' parts, ' + Math.round(off / 1000) + ' s');
