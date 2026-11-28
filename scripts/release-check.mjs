import {OFFICERS} from '../data.js';
import assert from 'node:assert/strict';
import {readFile, stat} from 'node:fs/promises';
assert.ok(Object.keys(OFFICERS).length >= 48, 'Require 48 unique officers, not the prior 12-officer build.');
const required = [
  'index.html', 'styles.css', 'app.js', 'engine.js', 'data.js', 'cartography.js', 'CREDITS.md', 'docs/ASSET_NOTES.md',
  'docs/GAME_DESIGN.md', 'docs/VISUAL_QA.md', 'docs/PLAY_QA.md',
  'battlefield.js','battlefield-engine.js','battlefield.css','docs/TACTICAL_GAME.md','docs/TACTICAL_VISUAL_QA.md','docs/TACTICAL_PLAY_QA.md',
  'docs/screenshots/01-map-desktop.png', 'docs/screenshots/02-officer-mobile.png',
  'docs/screenshots/03-battle-desktop.png',
  "docs/screenshots/06-tactical-mobile.png", "docs/screenshots/07-tactical-desktop.png", "docs/screenshots/08-tactical-attack.png",
];
for (const path of required) assert.ok((await stat(path)).size > 0, path + ' is empty');
for (const path of ['assets/cover.webp', ...Object.keys(OFFICERS).map(id => 'assets/portraits/' + id + '.webp')]) {
  const bytes = await readFile(path);
  assert.ok(bytes.length > 5000 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP', path + ' is not a valid production WebP');
}
const readme = await readFile('README.md','utf8');
for (const path of required.filter(x => x.includes('screenshots'))) assert.ok(readme.includes(path), path + ' is missing from README');
assert.match(readme,/https:\/\/michaelmeicp\.github\.io\/sengoku-mei-ichito\//);
for (const path of ['docs/VISUAL_QA.md', 'docs/PLAY_QA.md', 'docs/TACTICAL_VISUAL_QA.md', 'docs/TACTICAL_PLAY_QA.md']) {
  assert.match(await readFile(path,'utf8'),/<!-- RELEASE_GATE: PASS -->/,path+' does not yet pass its independent release gate');
}
console.log('Release structure, README image links and both signed-off QA gates are present.');
