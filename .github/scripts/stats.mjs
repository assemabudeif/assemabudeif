// Builds dist/github-stats.svg (+ mobile) from live GitHub data. No dependencies.
import { writeFileSync, mkdirSync } from 'node:fs';
const login = process.env.LOGIN || 'assemabudeif';
const q = `query($l:String!){user(login:$l){createdAt followers{totalCount}
  contributionsCollection{contributionCalendar{totalContributions} totalCommitContributions totalPullRequestContributions}
  repositories(ownerAffiliations:OWNER,privacy:PUBLIC,first:100,isFork:false){totalCount nodes{stargazerCount languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}}}`;
const r = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { Authorization: `bearer ${process.env.GITHUB_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q, variables: { l: login } }) });
const { data, errors } = await r.json();
if (errors) { console.error(errors); process.exit(1); }
const u = data.user, cc = u.contributionsCollection;
const langs = {};
let stars = 0;
for (const n of u.repositories.nodes) { stars += n.stargazerCount; for (const e of n.languages.edges) { const k = e.node.name; langs[k] = langs[k] || { size: 0, color: e.node.color || '#8b95a7' }; langs[k].size += e.size; } }
const skip = new Set(['C++', 'CMake', 'Swift', 'C', 'Objective-C', 'Kotlin', 'Ruby', 'Makefile', 'Batchfile', 'Procfile', 'Shell']); // Flutter platform scaffolding
const top = Object.entries(langs).filter(([k]) => !skip.has(k)).sort((a, b) => b[1].size - a[1].size).slice(0, 6);
const total = top.reduce((s, [, v]) => s + v.size, 0);
const years = new Date().getFullYear() - new Date(u.createdAt).getFullYear();
const nums = [[cc.contributionCalendar.totalContributions, 'contributions', 'last 12 months'], [u.repositories.totalCount, 'public repos', 'owned, not forks'], [cc.totalCommitContributions, 'commits', 'last 12 months'], [years, 'years on GitHub', 'since ' + new Date(u.createdAt).getFullYear()]];
const F = "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Helvetica,Arial,sans-serif";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function build(W, mobile) {
  const pad = 32, big = mobile ? 46 : 40, lab = mobile ? 19 : 16, sub = mobile ? 15 : 13;
  const cols = mobile ? 2 : 4, cw = (W - pad * 2) / cols, rowH = big + lab * 3.2;
  let y = pad + 34, out = `<text x="${pad}" y="${y}" font-size="${mobile ? 30 : 26}" font-weight="800" fill="#fff">GitHub activity</text><text x="${W - pad}" y="${y}" font-size="${sub}" fill="#9db4cf" text-anchor="end">live · updated daily</text>`;
  y += 30;
  nums.forEach(([n, l, s], i) => { const x = pad + (i % cols) * cw, yy = y + Math.floor(i / cols) * rowH + big;
    out += `<g class="c" style="animation-delay:${i * .12}s"><text x="${x}" y="${yy}" font-size="${big}" font-weight="800" fill="#fff">${n.toLocaleString('en-US')}</text><text x="${x}" y="${yy + lab * 1.5}" font-size="${lab}" font-weight="700" fill="#54ddf2">${l}</text><text x="${x}" y="${yy + lab * 1.5 + sub * 1.5}" font-size="${sub}" fill="#9db4cf">${s}</text></g>`; });
  y += Math.ceil(nums.length / cols) * rowH + 18;
  out += `<text x="${pad}" y="${y}" font-size="${lab}" font-weight="700" fill="#fff">Top languages</text>`; y += 18;
  let x = pad; const bw = W - pad * 2;
  out += `<clipPath id="bc"><rect x="${pad}" y="${y}" width="${bw}" height="14" rx="7"/></clipPath><g clip-path="url(#bc)" class="g">`;
  for (const [k, v] of top) { const w = bw * v.size / total; out += `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="14" fill="${v.color}"/>`; x += w; }
  out += `</g>`; y += 40;
  const lc = mobile ? 2 : 3, lw = bw / lc;
  top.forEach(([k, v], i) => { const lx = pad + (i % lc) * lw, ly = y + Math.floor(i / lc) * (lab * 1.9);
    out += `<circle cx="${lx + 7}" cy="${ly - 5}" r="6" fill="${v.color}"/><text x="${lx + 22}" y="${ly}" font-size="${lab}" fill="#e6f4ff">${esc(k)} <tspan fill="#9db4cf">${(v.size / total * 100).toFixed(1)}%</tspan></text>`; });
  y += Math.ceil(top.length / lc) * lab * 1.9 + pad - 8;
  const H = Math.round(y);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="GitHub activity: ${nums.map(n => n[0] + ' ' + n[1]).join(', ')}">
<style>text{font-family:${F}}.c{opacity:0;animation:up .8s cubic-bezier(.2,.7,.2,1) forwards}@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}.g{animation:grow 1.6s cubic-bezier(.2,.7,.2,1) .4s both;transform-box:fill-box;transform-origin:left}@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}@media (prefers-reduced-motion:reduce){*{animation:none!important;opacity:1!important}}</style>
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#070d1f"/><stop offset=".55" stop-color="#0d2140"/><stop offset="1" stop-color="#05303f"/></linearGradient></defs>
<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="26" fill="url(#bg)" stroke="#54ddf2" stroke-opacity=".28" stroke-width="1.5"/>${out}</svg>`;
}
mkdirSync('dist', { recursive: true });
writeFileSync('dist/github-stats.svg', build(1200, false));
writeFileSync('dist/github-stats-mobile.svg', build(600, true));
console.log('stats', nums, top.map(([k]) => k));
