'use strict';
const $=id=>document.getElementById(id), hero=$('opening'),work=$('work'),modal=$('modal'),player=$('player');
const films=JSON.parse($('films').textContent), filmURLs=films.map(f=>f.video);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let selected=0, area=-1, playing=[!reduced.matches,!reduced.matches], lastTouch=null;
const buttons=[$('heroPause'),$('workPause')], videos=[], previews=[], thumbs=[];
const playback=(v,on)=>{if(on){if(v.paused) v.play().catch(e=>{if(e.name==='NotAllowedError'&&v===active()){playing[area]=false;sync()}})}else v.pause()};
function active(){return area===0?hero:area===1?videos[selected]:null}
function initClip(i){
 if(videos[i])return videos[i];
 const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='metadata';v.setAttribute('aria-hidden','true');v.poster=films[i].poster;v.src=filmURLs[i];previews[i].append(v);videos[i]=v;
 return v;
}
function progress(){
 const v=active();
 if(v&&v.duration)buttons[area].querySelector('.progress').style.strokeDashoffset=String(100*(1-v.currentTime/v.duration));
}
function sync(){
 const allowed=!document.hidden&&!modal.open;
 if(area===1&&allowed&&playing[1])initClip(selected);
 playback(hero,allowed&&area===0&&playing[0]);
 videos.forEach((v,i)=>playback(v,allowed&&area===1&&playing[1]&&i===selected));
 buttons.forEach((b,i)=>{b.setAttribute('aria-label',(playing[i]?'Pause ':'Play ')+(i?'project video':'background reel'));b.querySelector('.solid').innerHTML=playing[i]?'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>':'<path d="M5 2v20L21 12z"/>'});
 progress()
}
function scrollWatch(){
 const w=work.getBoundingClientRect(),center=innerHeight/2;
 const next=w.top>center?0:w.bottom>center?1:-1;
 if(area!==next){area=next;sync()}
}
function show(n){
 selected=(n+films.length)%films.length;
 const f=films[selected],first=Math.min(films.length-4,Math.floor(selected/4)*4);
 previews.forEach((p,i)=>{p.classList.toggle('active',i===selected);thumbs[i].hidden=i<first||i>=first+4;thumbs[i].setAttribute('aria-pressed',String(i===selected))});
 $('genre').textContent=f.genre;$('title').textContent=f.title;$('title').className=f.title.length>18?'extra':f.title.length>9?'long':'';
 $('visit').href=f.url;$('visit').setAttribute('aria-label','View '+f.title+' project');$('which').textContent=String(selected+1).padStart(2,'0');
 if(!reduced.matches&&area===1)$('feature').animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:420});
 if(videos[selected])videos[selected].currentTime=0;sync()
}
function openDialog(list){
 modal.classList.toggle('list',list);$('modalTitle').textContent=list?'All projects':'Cinematography Reel';
 player.hidden=list;$('projects').hidden=!list;
 modal.showModal();modal.scrollTop=0;sync();$('close').focus({preventScroll:true});
 if(!list){player.src="{{media}}ReelWebV4.mp4";player.muted=false;player.currentTime=0;player.play().catch(()=>{})}
}
modal.addEventListener('close',()=>{player.pause();player.removeAttribute('src');player.load();sync()});
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
$('close').onclick=()=>modal.close();$('watch').onclick=()=>openDialog(false);$('browse').onclick=()=>openDialog(true);
buttons.forEach((b,i)=>b.onclick=()=>{playing[i]=!playing[i];sync()});
$('next').onclick=()=>show(selected+1);$('prev').onclick=()=>show(selected-1);
films.forEach((f,i)=>{
 const pic=()=>{let a=document.createElement('img');a.alt='';a.src=f.poster;return a};
 let p=document.createElement('div');p.className='scene';p.setAttribute('aria-hidden','true');p.append(pic());$('scenes').append(p);previews.push(p);
 let b=document.createElement('button');b.setAttribute('aria-label','Show '+f.title);b.append(pic());b.onclick=()=>show(i);$('strip').append(b);thumbs.push(b);
 let item=document.createElement('button');item.append(pic(),f.title);item.onclick=()=>{modal.close();show(i);work.scrollIntoView()};$('projects').append(item)
});
document.addEventListener('keydown',e=>{
 if(modal.open||e.ctrlKey||e.metaKey||e.altKey||area<0)return;
 if(area===1&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(selected+(e.key==='ArrowLeft'?-1:1))}
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();buttons[area].click()}
});
work.addEventListener('touchstart',e=>{lastTouch=e.touches[0]},{passive:true});
work.addEventListener('touchend',e=>{if(!lastTouch)return;let x=e.changedTouches[0].clientX-lastTouch.clientX,y=e.changedTouches[0].clientY-lastTouch.clientY;lastTouch=null;if(Math.abs(x)>55&&Math.abs(x)>2*Math.abs(y))show(selected+(x<0?1:-1))},{passive:true});
addEventListener('scroll',scrollWatch,{passive:true});addEventListener('resize',scrollWatch);document.addEventListener('visibilitychange',()=>{if(document.hidden)player.pause();sync()});
document.addEventListener('timeupdate',progress,true);
reduced.addEventListener('change',e=>{playing=[!e.matches,!e.matches];sync()});
hero.muted=true;hero.src="{{media}}Opening.mp4";show(0);scrollWatch();
