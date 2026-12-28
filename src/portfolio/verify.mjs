import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),base=process.env.OUT||'docs';
const text=f=>fs.readFileSync(path.join(base,f),'utf8'),list=JSON.parse(fs.readFileSync(path.join(dir,'projects.json'),'utf8'));
const grid=text('projects.html'),home=text('index.html');
const src=text('portfolio/project.js');
let streams=0,episodes=0;
const tail=process.argv.includes('--preview')?'.html':'';
const repo=JSON.parse(fs.readFileSync(process.env.LEH_CONTENT||'content.json','utf8'));
const check=n=>assert(fs.statSync(path.join(base,n)).size>0,n);
for(const x of list){
 const route=new URL(x.url).pathname, slug=route.slice(1), page=text(slug+'.html');
 assert(grid.includes('href="'+(tail?'./':'/')+slug+tail+'"'),slug);
 assert(home.includes(slug+tail),slug+' missing from home');
 assert(page.includes('<h1 ')&&page.includes('>'+x.title+'</h1>'),x.title);
 assert(page.includes('../'+x.video)&&page.includes('../'+x.poster));
 for(const s of [x.poster,x.video,'media/logo.png','media/body.woff2','media/font.woff2','portfolio/project.css','portfolio/project.js'])check(s);
 for(let i=1;i<=3;i++)check('portfolio/stills/'+String(x.order).padStart(2,'0')+'-'+i+'.jpg');
 const data=JSON.parse(page.match(/id="filmData">(.+?)<\/script>/)[1]);
 const orig=repo.pages.find(p=>p.path===slug).sections.flatMap(s=>s.blocks).filter(b=>['video','youtube'].includes(b.type));
 assert.equal(data.films.length,orig.length);
 for(const [i,v] of data.films.entries()){
 if(v.id){assert.equal(v.id,orig[i].id);assert.equal(v.start,orig[i].start);episodes++}
 else{assert(v.src.endsWith('/video/'+orig[i].video+'/index.m3u8'));assert.equal(v.seconds,orig[i].seconds);streams++}
 }
 for(const link of page.matchAll(/href="([^"]+)"/g)){
 const n=link[1].split('#')[0];if(!n||/^(?:https:|mailto:)/.test(n))continue;
 let f=n.startsWith('/')?n.slice(1):path.posix.normalize('projects/'+n);
 if(!f)f='index.html';else if(!path.extname(f))f+='.html';check(f)
 }
 // Exercise the reference controls without streaming user media.
 const el=()=>({paused:true,open:false,style:{},classList:{toggle(){}},setAttribute(){},pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},addEventListener(){},getBoundingClientRect(){return {bottom:900}},focus(){},cloneNode(){return el()},append(a){this.child=a},replaceChildren(){this.child=null},querySelector(){return null},showModal(){this.open=true},close(){this.open=false;this.onclose()},canPlayType(){return 'maybe'}});
 const els={},by=id=>els[id]??=el(),events={},pics=[el(),el(),el()],buttons=data.films.map((_,i)=>({...el(),dataset:{play:i}}));
 by('filmData').textContent=JSON.stringify(data);
 const doc={hidden:false,getElementById:by,querySelectorAll:s=>s.includes('.pic')?pics:buttons,createElement:el,addEventListener:(n,cb)=>events[n]=cb};
 const mq={matches:false};
 new Function('document','matchMedia','innerHeight','addEventListener',src)(doc,()=>mq,900,()=>{});
 assert(!by('loop').paused);by('motion').onclick();assert(by('loop').paused);
 for(const [i,b] of buttons.entries()){
 b.onclick();assert(by('viewer').open&&by('loop').paused);
 const film=data.films[i];assert(by('screen').child.src.includes(film.src?.replace('index.m3u8','1080.m3u8')||film.id));by('close').onclick();
 assert(!by('screen').child&&by('loop').paused)
 }
 by('motion').onclick();pics[2].onclick();assert(by('loop').paused);events.keydown({key:'ArrowRight',preventDefault(){}});assert(by('caption').textContent.endsWith('1 / 3'));by('close').onclick();assert(!by('loop').paused);
 mq.matches=true;mq.onchange(mq);assert(by('loop').paused);
}
assert.equal(streams,12);assert.equal(episodes,2);
console.log('Verified 11 detail pages, 33 stills, 12 stream references, 2 episode IDs and start points, navigation and simulated gallery, video and motion controls.');
