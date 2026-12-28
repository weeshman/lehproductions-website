(() => {
const by=id=>document.getElementById(id), hero=by('loop'), modal=by('viewer'), screen=by('screen'), motion=by('motion'), msg=by('message');
if(!hero)return;
const data=JSON.parse(by('filmData').textContent), mq=matchMedia('(prefers-reduced-motion: reduce)');
let enabled=!mq.matches, current=-1, stream, source, seq=0, hlsLib;
function sync(){
 const run=enabled&&!document.hidden&&!modal.open&&hero.getBoundingClientRect().bottom>innerHeight*.25;
 if(run&&hero.paused)hero.play().catch(e=>{if(e.name==='NotAllowedError'){enabled=false;sync()}});
 if(!run&&!hero.paused)hero.pause();
 motion.setAttribute('aria-label',enabled?'Pause preview':'Play preview');
 by('motionIcon').setAttribute('d',enabled?'M6 4h4v16H6zM14 4h4v16h-4z':'M5 2v20L21 12z')
}
motion.onclick=()=>{enabled=!enabled;sync()};
hero.ontimeupdate=()=>{if(hero.duration)by('progress').style.strokeDashoffset=100-100*hero.currentTime/hero.duration};
mq.onchange=()=>{enabled=!mq.matches;sync()};
addEventListener('scroll',sync,{passive:true});addEventListener('resize',sync);addEventListener('pageshow',sync);
document.addEventListener('visibilitychange',()=>{if(document.hidden)screen.querySelector('video')?.pause();sync()});
function reset(){
 seq++;stream?.destroy();stream=null;
 const v=screen.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load()}
 screen.replaceChildren();msg.replaceChildren()
}
function open(label,tall=false){
 reset();by('caption').textContent=label;modal.classList.toggle('tall',!!tall);
 if(!modal.open){modal.showModal();sync();by('close').focus({preventScroll:true})}
}
function showFrame(i){
 const all=document.querySelectorAll('.pic img');current=(i+all.length)%all.length;
 open(data.title+' · '+(current+1)+' / '+all.length);screen.append(all[current].cloneNode());by('step').hidden=false
}
document.querySelectorAll('.pic').forEach((el,i)=>el.onclick=()=>showFrame(i));
by('back').onclick=()=>showFrame(current-1);by('forward').onclick=()=>showFrame(current+1);
document.addEventListener('keydown',e=>{if(modal.open&&current>=0&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();showFrame(current+(e.key==='ArrowLeft'?-1:1))}});
by('close').onclick=()=>modal.close();modal.onclick=e=>{if(e.target===modal)modal.close()};
modal.onclose=()=>{reset();current=-1;sync()};
function watch(i){
 const f=data.films[i];current=-1;open(data.title+' · '+f.label,f.tall);by('step').hidden=true;
 const stamp=seq;
 if(f.id){
 const box=document.createElement('iframe');box.title=f.title;box.allowFullscreen=true;
 box.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';box.referrerPolicy='strict-origin-when-cross-origin';
 box.src='https://www.youtube.com/embed/'+f.id+'?start='+f.start+'&autoplay=1&playsinline=1';screen.append(box);
 const alt=document.createElement('a');alt.href='https://www.youtube.com/watch?v='+f.id+'&t='+f.start+'s';alt.target='_blank';alt.rel='noopener';alt.textContent='Watch on YouTube ↗';msg.append(alt);return
 }
 const v=document.createElement('video');v.controls=true;v.playsInline=true;v.setAttribute('aria-label',f.label);v.poster=f.poster;screen.append(v);
 function fail(){if(stamp!==seq)return;msg.textContent='Playback interrupted. ';const retry=document.createElement('a');retry.href='#';retry.textContent='Try again';retry.onclick=e=>{e.preventDefault();watch(i)};msg.append(retry)}
 const play=()=>{if(stamp===seq)v.play().catch(()=>{})};
 v.onerror=fail;
 // Films start at full 1080p. iPhones have no MediaSource, so they get the 1080p stream directly.
 if(typeof MediaSource==='undefined'&&v.canPlayType('application/vnd.apple.mpegurl')){v.src=f.src.replace('index.m3u8','1080.m3u8');play();return}
 if(!hlsLib)hlsLib=new Promise((ok,err)=>{const script=document.createElement('script');script.src=data.hls;script.onload=()=>ok(window.Hls);script.onerror=()=>{hlsLib=null;err()};document.head.append(script)});
 hlsLib.then(Hls=>{
 if(stamp!==seq)return;if(!Hls.isSupported())return fail();
 const h=stream=new Hls({autoStartLoad:false});
 // Quality only becomes automatic if the connection can't keep up with 1080p.
 h.on(Hls.Events.ERROR,(_,d)=>{if(d.fatal)fail();else if(d.details===Hls.ErrorDetails.BUFFER_STALLED_ERROR&&v.currentTime>0)h.nextLevel=-1});
 h.once(Hls.Events.MANIFEST_PARSED,()=>{h.currentLevel=h.levels.length-1;h.startLoad();play()});h.loadSource(f.src);h.attachMedia(v)
 }).catch(fail)
}
document.querySelectorAll('[data-play]').forEach(el=>el.onclick=()=>watch(Number(el.dataset.play)));
addEventListener('pagehide',()=>{hero.pause();if(modal.open)modal.close()});
hero.muted=true;sync()
})();
