import { cpSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const scripts = ['signature-intro.js','app.js','arcade.js','corridor.js','room-scenes.js','sketch-art.js','nexus.js','nexus-data.js','experience.js','terminal-chat.js','background-ink.js'];
const files = ['index.html','styles.css','corridor.css','nexus.css','experience.css','terminal.css','anton.ttf','landscape.jpg','paper-button.svg','FONT-LICENSE.txt', ...scripts];
for (const script of [...scripts,'server.mjs']) execFileSync(process.execPath, ['--check', script], { stdio:'inherit' });
for (const file of files) if (!existsSync(file)) throw new Error('Missing build input: ' + file);
const html = readFileSync('index.html', 'utf8');
for (const match of html.matchAll(/(?:src|href)="([^"#?]+)(?:\?[^"]*)?"/g)) {
  const path = match[1];
  if (!/^(?:https?:|mailto:)/.test(path) && !existsSync(path)) throw new Error('Missing HTML asset: ' + path);
}
mkdirSync('dist', { recursive:true });
for (const file of [...files,'vendor','nexus-art']) cpSync(file, 'dist/' + file, { recursive:true });
console.log('Production files written to dist/');
