// Turns content.json into the finished pages in docs/. Run: node build.mjs
// Add --preview for relative .html links, so the pages also work from a folder.
import fs from 'node:fs';
import path from 'node:path';

const preview = process.argv.includes('--preview');
const { site, pages } = JSON.parse(fs.readFileSync('content.json', 'utf8'));
const out = process.env.OUT || 'docs';
const version = Date.now().toString(36);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const icons = JSON.parse(fs.readFileSync('src/icons.json', 'utf8'));

function page(p) {
  const depth = p.path.split('/').length - 1;
  const root = preview ? '../'.repeat(depth) || './' : '/';
  const asset = f => `${root}assets/${f}`;
  const link = h => {
    if (!h.startsWith('/') || !preview) return h;
    return root + (h === '/' ? 'index.html' : h.slice(1) + '.html');
  };

  const social = `<nav class="social" aria-label="Social">
${site.social.map(s => `<a href="${link(s.href)}"${s.href.startsWith('/') ? '' : ' target="_blank" rel="noopener"'} aria-label="${s.name}"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30.2" fill="none" stroke="currentColor" stroke-width="3.6"/>${icons[s.name]}</svg></a>`).join('\n')}
</nav>`;

  const img = (name, { alt = '', sizes = '100vw', cls = '', eager = false } = {}) => {
    const [w, h] = site.imageSizes[name];
    const set = [500, 1000, 1500, 2500].map(s => `${asset(`img/${name}-${s}.webp`)} ${s}w`).join(', ');
    return `<img${cls ? ` class="${cls}"` : ''} src="${asset(`img/${name}-1500.webp`)}" srcset="${set}" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
  };

  // Share of the screen width that a grid area covers, in percent.
  const span = (area, columns) => { const [, a, , b] = area.split('/').map(Number); return Math.round((b - a) / columns * 100); };

  const blocks = {
    text: b => `<div class="text">\n${b.html.map(t => {
      const cls = [t.center && 'center', t.color].filter(Boolean).join(' ');
      if (!t.html) return `<div class="blank ${t.tag}" aria-hidden="true"></div>`;
      return `<${t.tag}${cls ? ` class="${cls}"` : ''}>${t.html}</${t.tag}>`;
    }).join('\n')}\n</div>`,
    image: b => img(b.img, { alt: b.alt, cls: 'fill', sizes: `(max-width: 767px) ${span(b.phone, 8)}vw, ${span(b.desktop, 24)}vw` }),
    button: b => `<a class="button" href="${link(b.href)}">${esc(b.text)}</a>`,
    line: () => '<hr>',
    video: b => {
      const poster = b.poster ? asset(`img/${b.poster}-1500.webp`) : asset(`video/${b.video}/poster.jpg`);
      return `<div class="player ${b.fit}${b.tall ? ' tall' : ''}" data-src="${asset(`video/${b.video}/index.m3u8`)}" data-seconds="${b.seconds}">
<video playsinline preload="none" poster="${poster}"></video>
</div>`;
    },
    youtube: b => `<div class="embed"><iframe src="https://www.youtube.com/embed/${b.id}?start=${b.start}" title="${esc(b.title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>`,
  };

  const section = (s, i) => {
    const banner = s.banner
      ? `<div class="banner">${img(s.banner.img, { sizes: '(max-width: 799px) 200vw, 100vw', eager: i === 0 })}<div class="tint ${s.banner.tint}" style="opacity:${s.banner.tintOpacity}"></div></div>\n`
      : '';
    return `<section class="section ${s.height}${s.align ? ' ' + s.align : ''}">
${banner}<div class="wrap"><div class="grid" style="--rows-phone:${s.rows[0]};--rows:${s.rows[1]}">
${s.blocks.map(b => {
      const [jp, jd] = b.justify || ['start', 'start'];
      return `<div class="block" style="--phone:${b.phone};--desktop:${b.desktop};--jp:${jp};--jd:${jd};z-index:${b.z}">
${blocks[b.type](b)}
</div>`;
    }).join('\n')}
</div></div>
</section>`;
  };

  const grid = p.grid && `<section class="section projects"><div class="cards">
${p.grid.map((g, i) => `<a class="card" href="${link(g.href)}">
<div class="thumb">${img(g.img, { sizes: '(max-width: 767px) 100vw, 50vw', eager: i < 2 })}${g.logo ? `<img class="logo-over" src="${asset(`img/${g.logo}.webp`)}" alt="">` : ''}</div>
<h3>${esc(g.title)}</h3>
</a>`).join('\n')}
</div></section>`;

  const chevron = d => `<svg viewBox="0 0 18 32" width="18" height="32" aria-hidden="true"><polyline points="${d === 'prev' ? '14.6,2.4 5,16 14.6,29.4' : '3.2,2.4 13,16 3.2,29.4'}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
  const pager = p.nav && `<nav class="pager" aria-label="Projects">
${p.nav.prev ? `<a class="prev${p.nav.prev.title.length > 30 ? ' long' : ''}" href="${link(p.nav.prev.href)}">${chevron('prev')}<span class="sr">Previous</span><span>${esc(p.nav.prev.title).replace(/\//g, '/<wbr>')}</span></a>` : '<span></span>'}
${p.nav.next ? `<a class="next${p.nav.next.title.length > 30 ? ' long' : ''}" href="${link(p.nav.next.href)}"><span class="sr">Next</span><span>${esc(p.nav.next.title).replace(/\//g, '/<wbr>')}</span>${chevron('next')}</a>` : ''}
</nav>`;

  const url = site.url + (p.path ? '/' + p.path : '');
  const items = [['Projects', '/projects'], ['About', '/about'], ['Contact', '/contact']]
    .map(([t, h]) => `<a href="${link(h)}"${('/' + p.path).startsWith(h) ? ' aria-current="page"' : ''}>${t}</a>`).join('\n');
  const meta = p.missing ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
<meta property="og:site_name" content="${site.name}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}/assets/img/share.png">
<meta name="twitter:card" content="summary">`;

  const favicons = `<link rel="icon" type="image/png" media="(prefers-color-scheme: light)" href="${asset('img/favicon-light.png')}">
<link rel="icon" type="image/png" media="(prefers-color-scheme: dark)" href="${asset('img/favicon-dark.png')}">`;

  // The homepage has its own design. Its CSS and script stay inside the page, so they can't touch the others.
  if (p.films) {
    const media = `${root}media/`;
    const part = f => fs.readFileSync(`src/home.${f}`, 'utf8').trim().replaceAll('{{media}}', media).replaceAll('{{projects}}', link('/projects'));
    const films = p.films.map(f => ({ title: f.title, genre: f.genre, url: link(f.href), poster: media + f.poster, video: media + f.video }));
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0f1011">
<title>${esc(p.title)}</title>
${meta}
${favicons}
<style>
${part('css')}
</style>
</head>
<body>
${part('html')}
<script type="application/json" id="films">${JSON.stringify(films).replace(/</g, '\\u003c')}</script>
<script>${part('js')}
</script>
</body>
</html>
`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
${meta}
${favicons}
<link rel="preload" as="font" type="font/woff2" crossorigin href="${asset('fonts/cormorant-garamond-latin-500-normal.woff2')}">
<link rel="stylesheet" href="${asset('style.css')}?v=${version}">
<script defer src="${asset('js/site.js')}?v=${version}"></script>
</head>
<body>
<a class="skip" href="#page">Skip to Content</a>
<header class="header">
<a class="logo" href="${link('/')}"><img src="${asset('img/logo.png')}" width="1064" height="609" alt="${site.name}"></a>
<nav class="links" aria-label="Main">
${items}
</nav>
<button class="burger" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><i></i><i></i></button>
</header>
<div class="menu" id="menu" hidden><nav aria-label="Menu">
${items}
</nav></div>
<main id="page">
${p.html || grid || p.sections.map(section).join('\n')}
${pager || ''}
</main>
<footer class="footer">
${social}
</footer>
</body>
</html>
`;
}

const write = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
// The projects directory and the project pages are built by src/portfolio/, and About by src/leh-about/ (at the end of this file).
for (const p of pages.filter(p => !/^(projects(\/|$)|about$)/.test(p.path))) write(`${out}/${p.path || 'index'}.html`, page(p));
write(`${out}/404.html`, page({
  path: '404', title: `Page not found — ${site.name}`, missing: true,
  html: '<section class="section medium"><div class="wrap missing"><h2>Page not found</h2><p><a href="/">Back to the homepage</a></p></div></section>',
}));
write(`${out}/assets/style.css`, fs.readFileSync('src/style.css', 'utf8'));
write(`${out}/assets/js/site.js`, fs.readFileSync('src/site.js', 'utf8'));
write(`${out}/.nojekyll`, '');
// The old site also answered at /home.
write(`${out}/home.html`, `<!DOCTYPE html><meta charset="utf-8"><title>${site.name}</title><link rel="canonical" href="${site.url}"><meta http-equiv="refresh" content="0; url=${preview ? 'index.html' : '/'}">\n`);
write(`${out}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
write(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(p => `<url><loc>${site.url}/${p.path}</loc></url>`).join('\n')}
</urlset>
`);
await import('./src/portfolio/build-projects.mjs');
// Last, because it also points every page's About link at the About page.
await import('./src/leh-about/build-about.mjs');
console.log(`Built ${pages.length} pages into ${out}/`);
