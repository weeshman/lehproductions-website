import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url)), file=f=>path.join(here,f),read=f=>fs.readFileSync(file(f),'utf8');
const pages=JSON.parse(fs.readFileSync(process.env.LEH_CONTENT||'content.json','utf8')).pages;
const projects=JSON.parse(read('projects.json')).map(x=>({...x,slug:new URL(x.url).pathname.split('/').pop()}));
const preview=process.argv.includes('--preview'), out=process.env.OUT||'docs';
const write=(n,s)=>{const dest=path.join(out,n);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,s)};
const assets=process.env.LEH_ASSETS||'../assets/';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const labels=[['Teaser'],['Film'],['Episode one'],['Teaser'],['Film','Short 01','Short 02'],['Film'],['Performance'],['Teaser'],['Episode nine'],['Film'],['Advertisement','Social promo']];
const watch=['Watch teaser','Watch film','Watch episode','Watch teaser','Watch film','Watch film','Watch live set','Watch teaser','Watch episode','Watch film','Watch film'];
const focal=[39,38,46,54,48,48,46,45,48,50,50];
const clock=s=>s?[Math.floor(s/60),s%60].map(x=>String(x).padStart(2,'0')).join(':'):'';
const arrow=(cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h19M13 4l8 8-8 8"/></svg>`;
const play='<svg class="solid" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2v20L21 12z"/></svg>';
const circle=`<span class="circle">${arrow()}</span>`;
const route=(x,depth=0)=>(preview?(depth?'../':'./'):'/')+(x?'projects/'+x.slug:'projects')+(preview?'.html':'');
const home=depth=>preview?(depth?'../index.html':'./index.html'):'/';
function layout(p,body,info){
 const depth=p?1:0,r=depth?'../':'./',h=home(depth);
 const logo=`<a href="${h}" aria-label="LEH Productions home"><img class="logo" src="${r}media/logo.png" alt="LEH Productions"></a>`;
 const title=esc(info.title),url='https://www.lehproductions.com/'+info.path;
 return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title><meta name="theme-color" content="#101114">
${preview?'<meta name="robots" content="noindex,nofollow">':''}
<link rel="canonical" href="${url}"><meta property="og:title" content="${title}"><meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:site_name" content="LEH Productions">
<meta property="og:image" content="https://www.lehproductions.com/assets/img/share.png"><meta name="twitter:card" content="summary">
<link rel="icon" type="image/png" media="(prefers-color-scheme: light)" href="${process.env.LEH_ASSETS||r+'assets/'}img/favicon-light.png">
<link rel="icon" type="image/png" media="(prefers-color-scheme: dark)" href="${process.env.LEH_ASSETS||r+'assets/'}img/favicon-dark.png">
<link rel="preload" href="${r}media/font.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}portfolio/project.css"></head>
<body class="${p?'detail':'index'}">
<header class="bar">${logo}<nav class="nav" aria-label="Main"><a href="${p?route(null,depth):h+'#work'}">${p?'All projects':'Work'}</a><a href="${h}#about">About</a><a href="${h}#contact">Contact ${arrow('diag')}</a></nav></header>
<main>${body}</main>
<footer class="row">${logo}<nav class="nav" aria-label="Footer"><a href="${p?route(null,1):h}">${p?'All projects':'Home'}</a><a href="mailto:luisrevive@gmail.com">Get in touch ↗</a></nav></footer>
${p?'<script src="../portfolio/project.js" defer></script>':''}</body></html>`
}
assert.equal(projects.length,11);
const tiles=projects.map(x=>`<a class="tile" href="${route(x)}"><figure><img src="${x.poster}" alt=""></figure><span class="over">${x.genre}</span><span class="row"><span class="tileTitle">${esc(x.title)}</span>${circle}</span></a>`).join('\n');
write('projects.html',layout(null,`<h1>All projects</h1><div class="tiles">${tiles}</div>`,pages.find(p=>p.path==='projects')));
projects.forEach((p,i)=>{
 const info=pages.find(x=>x.path==='projects/'+p.slug),next=projects[(i+1)%projects.length],prev=projects[(i+projects.length-1)%projects.length];
 const blocks=info.sections.slice(1).flatMap(x=>x.blocks);
 let story=blocks.filter(x=>x.type==='text').flatMap(x=>x.html).map(x=>x.html).join(' ').replace(/<br>/gi,' ').replace(/\s+/g,' ').replaceAll('target="_blank"','target="_blank" rel="noopener noreferrer"');
 const films=blocks.filter(x=>x.type==='video'||x.type==='youtube').map((f,j)=>f.id?{id:f.id,start:f.start,title:f.title,label:labels[i][j]}:{label:labels[i][j],src:assets+'video/'+f.video+'/index.m3u8',poster:f.poster?assets+'img/'+f.poster+'-1500.webp':assets+'video/'+f.video+'/poster.jpg',seconds:f.seconds,tall:!!f.tall});
 if (p.slug==='efdot') films[0].tall=true;
 assert.equal(films.length,labels[i].length);
 const title=esc(p.title),key=String(i+1).padStart(2,'0'),time=clock(films[0].seconds);
 const pics=[1,2,3].map(k=>`<button class="pic" aria-label="Enlarge still ${k}"><img loading="lazy" src="../portfolio/stills/${key}-${k}.jpg" alt="${title} — still ${k}"><span>${arrow('diag')}</span></button>`).join('');
 const actions=films.map((x,j)=>`<button data-play="${j}">${play} ${j?x.label:watch[i]} ${x.seconds?'&nbsp; '+clock(x.seconds):''}</button>`).join('');
 const detail=`<section class="hero" style="--focus:${focal[i]}%" aria-label="${title}">
<video id="loop" class="bg" muted playsinline loop preload="metadata" poster="../${p.poster}" src="../${p.video}" aria-hidden="true"></video>
<div class="info"><div class="over">${p.genre}</div><h1 class="${p.title.length>18?'long':p.title.length>9?'medium':''}">${title}</h1>
<div class="row"><button class="play" data-play="0"><span class="circle">${play}</span><span class="watch">${watch[i]}</span>${time?'<span class="time">'+time+'</span>':''}</button>
<a class="more over" href="#story">Project details ${arrow()}</a>
<button id="motion" aria-label="Pause preview"><svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" opacity=".47"/><circle id="progress" cx="50" cy="50" r="48" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/></svg><svg class="solid" viewBox="0 0 24 24" aria-hidden="true"><path id="motionIcon" d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></button></div></div></section>
<section id="story"><div><h2>About the<br>project</h2>${i===3?'<div class="credit">Robostrategy / Standard Bots<br>For Delphi Digital</div>':''}</div><div><p>${story}</p><div class="actions">${actions}</div></div></section>
<section class="gallery" aria-label="Selected frames"><div class="row divider"><span class="over">Selected frames</span><a class="link" href="${route(prev,1)}">← Previous project</a></div><div class="pics">${pics}</div></section>
<a class="next" href="${route(next,1)}"><img class="bg" loading="lazy" src="../${next.poster}" alt=""><div><span class="over">Next project</span><span class="nextTitle">${esc(next.title)}</span></div>${circle}</a>
<dialog id="viewer" aria-labelledby="caption"><div class="row"><span id="caption"></span><button id="close" aria-label="Close">×</button></div><div id="screen"></div><div id="message"></div><div id="step" class="row" hidden><button id="back" aria-label="Previous still">←</button><button id="forward" aria-label="Next still">→</button></div></dialog>
<script type="application/json" id="filmData">${JSON.stringify({title:p.title,films,hls:assets+'js/hls.min.js'}).replaceAll('<','\\u003c')}</script>`;
 write(info.path+'.html',layout(p,detail,info))
});
for(const name of ['project.css','project.js','stills'])fs.cpSync(file(name),path.join(out,'portfolio',name),{recursive:true});
console.log('Built the project index and 11 detail pages in '+out);
