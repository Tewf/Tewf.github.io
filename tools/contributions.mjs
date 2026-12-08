/* Refreshes content/contributions.json: the pull requests of Tewf to other
   people's repositories, merged or still open for review (closed unmerged ones
   are left out), newest first, read from GitHub's search API.

   Run by hand (node tools/contributions.mjs) or in the deploy before the build,
   with GITHUB_TOKEN set there. Any failure keeps the file as it is and exits 0,
   so a rate limit or an offline build never blanks the list or breaks a deploy.

   Own accounts and organisations are excluded: those are not contributions to
   someone else's work. */
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../content/contributions.json', import.meta.url);
const OWN = ['Tewf', 'tewf-lab', 'odophone', 'grenobleweb'];
const q = ['author:Tewf', 'type:pr', ...OWN.map((o) => `-user:${o}`)].join(' ');

try {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'tewf-site-build' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/search/issues?q=${encodeURIComponent(q)}&sort=updated&per_page=100`, { headers });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const { items } = await res.json();
  const list = items
    .filter((i) => i.pull_request?.merged_at || i.state === 'open')
    .map((i) => ({
      repo: i.repository_url.replace('https://api.github.com/repos/', ''),
      title: i.title,
      url: i.html_url,
      state: i.pull_request.merged_at ? 'merged' : 'open',
      date: (i.pull_request.merged_at ?? i.created_at).slice(0, 10),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
  const before = await readFile(FILE, 'utf8').catch(() => '');
  const after = JSON.stringify(list, null, 2) + '\n';
  if (after !== before) await writeFile(FILE, after);
  console.log(`contributions: ${list.filter((c) => c.state === 'merged').length} merged, ${list.filter((c) => c.state === 'open').length} open`);
} catch (error) {
  console.warn(`contributions: kept the file as it was (${error.message})`);
}
