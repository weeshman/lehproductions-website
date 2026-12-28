import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const src = path.dirname(fileURLToPath(import.meta.url))
const out = path.resolve(process.env.OUT || 'docs')
const preview = process.argv.includes('--preview')
const read = file => fs.readFileSync(file,'utf8')
const route = (name, nested=false) => preview ? (nested ? '../' : './') + name + '.html' : name === 'index' ? '/' : '/' + name
const files = ['index.html','projects.html', ...['aria-music','connectthedots','delphidigital','dreamlab','efdot','fly-home','flynns','hlavb','ratthew','riverwalk','tigerbob'].map(slug => 'projects/' + slug + '.html')]
assert.notEqual(src,out,'Use a separate site build folder')
const pages = files.map(name => {
  const file = path.join(out, name)
  const html = read(file)
  const link = route('about', name.includes('/'))
  let found = false
  let patched = html.replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, nav => nav.replace(/(<a\b[^>]*?\bhref=)(["'])[^"']*\2([^>]*>\s*About\s*<\/a>)/gi, (_,prefix,q,suffix) => {
    found = true
    return prefix + q + link + q + suffix
  }))
  assert(found, 'Missing About link in ' + name + '. Check the navigation markup before integrating.')
  if (name === 'index.html' && !patched.includes('data-about-link') && patched.includes('<a id="contact"')) {
    patched = patched.replace('<a id="contact"', '<a data-about-link class="link" style="width:fit-content;margin-top:1em" href="' + link + '">More about me <svg viewBox="0 0 24 24" class="diag" aria-hidden="true"><path d="M2 12h19M13 4l8 8-8 8"/></svg></a>\n<a id="contact"')
  }
  return [file,patched]
})
let about = read(path.join(src,'about.html'))
if (!preview) {
  about = about.replace('<meta name="robots" content="noindex,nofollow">','<link rel="canonical" href="https://www.lehproductions.com/about">')
    .replace(/href="\.\/([a-z/-]+)\.html"/g, (_,page) => 'href="' + route(page) + '"')
}
// Share tags and favicons, the same as on the other pages.
const url = 'https://www.lehproductions.com/about'
const title = about.match(/<title>(.*?)<\/title>/)[1]
const description = about.match(/<meta name="description" content="(.*?)">/)[1]
about = about.replace('<link rel="stylesheet"', `${preview ? `<link rel="canonical" href="${url}">\n` : ''}<meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:site_name" content="LEH Productions">
<meta property="og:image" content="https://www.lehproductions.com/assets/img/share.png"><meta name="twitter:card" content="summary">
<link rel="icon" type="image/png" media="(prefers-color-scheme: light)" href="./assets/img/favicon-light.png">
<link rel="icon" type="image/png" media="(prefers-color-scheme: dark)" href="./assets/img/favicon-dark.png">
<link rel="stylesheet"`)
fs.mkdirSync(path.join(out,'media'),{recursive:true})
for (const name of ['logo.png','body.woff2','font.woff2']) {
  const target = path.join(out,'media',name)
  if (!fs.existsSync(target)) fs.copyFileSync(path.join(src,'media',name),target)
}
fs.cpSync(path.join(src,'about-assets'),path.join(out,'about-assets'),{recursive:true})
fs.writeFileSync(path.join(out,'about.html'),about)
for (const [file,html] of pages) fs.writeFileSync(file,html)
console.log('Built About and linked it from ' + pages.length + ' pages in ' + out)
