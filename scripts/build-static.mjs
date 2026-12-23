// Vercel builds /api separately. Copy only public website files into dist.
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const preview = process.env.VERCEL_ENV === 'preview' && process.env.INCLUDE_TOUR_VIDEOS !== '1';
const output = 'dist';
const marker = '.legalstaff-generated';
if (existsSync(output)) {
  if (!existsSync(output + '/' + marker)) throw Error('Refusing to replace an unrecognized dist directory');
  rmSync(output, { recursive: true });
}
mkdirSync(output);
writeFileSync(output + '/' + marker, '');
const folders = new Set(['assets','blog','compare','courts','features','guide','partners','static','tools','vendor']);
const media = resolve('static/tour-videos');
for (const entry of readdirSync('.', { withFileTypes: true })) {
  const name = entry.name;
  if (entry.isDirectory() ? !folders.has(name) : !/^[^.].*\.(html|js|css|txt|xml)$/.test(name)) continue;
  cpSync(name, output + '/' + name, {
    recursive: true,
    filter: src => !preview || resolve(src) !== media
  });
}
const path = output + '/config.js';
const config = readFileSync(path, 'utf8');
const local = "tourVideoBase: '/static/tour-videos'";
if (!config.includes(local)) throw Error('Review changed tour media configuration');
if (preview) {
  writeFileSync(path, config.replace(local, "tourVideoBase: 'https://legalstaff.in/static/tour-videos'"));
}
console.log('Tour media:', preview ? 'reuse public production files' : 'bundled');
