import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// CI needs only the reviewed export. Private research tables never enter GitHub.
const root = process.cwd();
const assets = ['index.html','methodology.html','updates.html','app.js','updates.js','styles.css','data/compton-2026.json'];
const data = JSON.parse(fs.readFileSync(path.join(root,'public/data/compton-2026.json'),'utf8'));
if (data.metadata.city !== 'Compton' || data.metadata.year !== 2026) throw Error('Unexpected dataset');
if (!data.metadata.coverageComplete && data.summary.publicArrestRateVictimLevel !== null) throw Error('Incomplete coverage cannot show a citywide percentage');
const forbidden = /(?:privateNotes|allegedPerpetratorName|BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]+|sk-proj-[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16})/;
const out = path.join(root,'_site');
fs.mkdirSync(out,{recursive:true});
const manifest = [];
const published = new Map(assets.map(file => {
  const from = path.join(root,'public',file);
  if (fs.lstatSync(from).isSymbolicLink()) throw Error('Publication assets cannot be symlinks');
  const content = fs.readFileSync(from,'utf8');
  if (forbidden.test(content)) throw Error(`Potential private information in ${file}`);
  return [file,content];
}));
const digest = content => crypto.createHash('sha256').update(content).digest('hex');
// Content versions invalidate Pages/browser caches whenever reviewed data or code changes.
const dataVersion = digest(published.get('data/compton-2026.json')).slice(0,16);
for (const file of ['app.js','updates.js']) {
  published.set(file,published.get(file).replace('"data/compton-2026.json"',`"data/compton-2026.json?v=${dataVersion}"`));
}
for (const file of assets.filter(file => file.endsWith('.html'))) {
  published.set(file,published.get(file).replace(/(src|href)="(app\.js|updates\.js|styles\.css)"/g,
    (_,attr,asset) => `${attr}="${asset}?v=${digest(published.get(asset)).slice(0,16)}"`));
}
for (const file of assets) {
  const from = path.join(root,'public',file);
  if (fs.lstatSync(from).isSymbolicLink()) throw Error('Publication assets cannot be symlinks');
  const content = published.get(file);
  if (forbidden.test(content)) throw Error(`Potential private information in ${file}`);
  fs.mkdirSync(path.dirname(path.join(out,file)),{recursive:true});
  fs.writeFileSync(path.join(out,file),content);
  manifest.push({file,sha256:crypto.createHash('sha256').update(content).digest('hex')});
}
fs.writeFileSync(path.join(out,'.nojekyll'),'');
fs.writeFileSync(path.join(out,'publication.json'),JSON.stringify({deployedAt:new Date().toISOString(),dataResearchCutoff:data.metadata.lastChecked,commit:process.env.GITHUB_SHA || 'local-preview',files:manifest},null,2)+'\n');
const expected = new Set([...assets,'.nojekyll','publication.json']);
function scan(dir,prefix='') {return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?scan(path.join(dir,e.name),prefix+e.name+'/'):[prefix+e.name]);}
if (scan(out).some(file=>!expected.has(file))) throw Error('Unexpected file in Pages artifact');
console.log(`Prepared ${assets.length} reviewed assets; ${data.victims.length} victims; private research excluded.`);
