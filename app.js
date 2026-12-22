'use strict';
const el = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const read = (key, fallback) => {
  try {return localStorage.getItem('mail26.' + key) ?? fallback} catch {return fallback}
};
const save = (key, value) => {
  try {localStorage.setItem('mail26.' + key, String(value))} catch {}
};
function startMailbox(letters) {
const archive = el('#archive'), reader = el('#reader'), paper = el('#paper');
const envelope = el('#envelope'), next = el('.next'), prev = el('.prev');
const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const pretty = date => date.split('-').map((v,i)=>Number(v)+[' 年 ',' 月 ',' 日'][i]).join('');
const markKey = item => 'bookmark.'+item.id;
const bookmark = item => Math.max(0,Math.min(1, Number(read(markKey(item), 0)) || 0));
let index = Math.max(0, letters.findIndex(item=>item.id===read('selected')));
function show(i, animate=false) {
  index = (i+letters.length)%letters.length;
  const item = letters[index];
  envelope.dataset.tone = String(index);
  el('#postDate').textContent=item.date.replaceAll('-','.');
  const from=el('#from');
  from.textContent=item.sender;
  if(item.signature) {
    const signature=new Image();
    signature.alt=item.sender;
    signature.src=item.signature;
    from.replaceChildren(signature);
  }
  envelope.setAttribute('aria-label', '拆开 '+item.sender+' 的来信，'+item.title);
  el('#announce').textContent=item.sender+'，'+item.title;
  el('#readBtn span').textContent=bookmark(item)>.01?'继续阅读':'拆开来信';
  all('#pagination button').forEach((b,j)=>b.setAttribute('aria-current',String(index===j)));
  if(animate && !reduce.matches) envelope.animate([{opacity:.3, transform:'translateY(14px) rotate(-8deg)'},{opacity:1,transform:'rotate(-4deg)'}],{duration:360,easing:'ease-out'});
  save('selected',item.id);
}
function openIndex() {
  if(reader.open) closeReader();
  const list=el('#contents');
  list.replaceChildren();
  letters.forEach((item,i)=>{
    const row=element('button');
    row.dataset.tone=String(i);
    const img=new Image();
    img.src=item.stamp || 'stamp.svg';img.alt='';
    const info=element('span', '', 'item');
    const percent=Math.round(bookmark(item)*100);
    info.append(element('strong',item.sender),element('span',item.title,'subject'),element('small',item.date.replaceAll('-','.')+(percent?'  ·  已读 '+percent+'%':'')));
    const angle=el('.next svg').cloneNode(true);
    row.append(img,info,angle);
    row.onclick=()=>{archive.close();show(i);openLetter()};
    list.append(row);
  });
  archive.showModal();
}
function render(item){
  el('#title').textContent=item.title;
  el('#byline').textContent='来自 '+item.sender;
  all('time').forEach(t=>{t.dateTime=item.date;t.textContent=pretty(item.date)});
  const typeset=(prose,body)=>{
  prose.replaceChildren();
  body.trim().split(/\n\s*\n/).forEach(text=>{
    if(['***','---'].includes(text.trim())) {prose.append(element('hr'));return}
    const p=element('p');
    for(const part of text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)){
      if(part.startsWith('**')&&part.endsWith('**')&&part.length>4)p.append(element('strong',part.slice(2,-2)));
      else if(part.startsWith('*')&&part.endsWith('*')&&part.length>2)p.append(element('em',part.slice(1,-1)));
      else p.append(document.createTextNode(part));
    }
    prose.append(p);
  });
  };
  typeset(el('#prose'),item.text);
  const notes=el('#senderNotes');
  notes.hidden=!item.intro;
  notes.open=false;
  typeset(el('#intro'),item.intro||'');
  el('#postscript').hidden=!item.ps;
  el('#postscript').textContent=item.ps||'';
  el('#closing').textContent=item.closing||'';
  el('#signature').textContent=item.sign||item.sender;
  el('#signature').classList.toggle('personal',!!item.dated);
  if(item.dated)el('article footer time').textContent=item.dated;
}
function fraction(){
  const length=paper.scrollHeight-paper.clientHeight;
  return length>0?Math.min(1,Math.max(0,paper.scrollTop/length)):0;
}
function setPlace(place){
  paper.scrollTop=(paper.scrollHeight-paper.clientHeight)*place;
  drawProgress();
}
function drawProgress(){
  el('#progress').style.transform='scaleX('+fraction()+')';
}
function record(){
  if(!reader.open)return;
  const f=fraction();
  if(!el('#senderNotes').open)save(markKey(letters[index]),f>.985?0:f);
}
let timer;
el('#senderNotes').addEventListener('toggle',drawProgress);
paper.addEventListener('scroll',()=>{
  drawProgress();
  clearTimeout(timer);timer=setTimeout(record,220);
},{passive:true});
window.addEventListener('pagehide',record);
function openLetter(){
  if(reader.open)return;
  const item=letters[index];
  render(item);
  if(!reduce.matches)envelope.animate([{transform:'rotate(-4deg)'},{transform:'rotate(0deg) translateY(-36px) scale(1.06)',opacity:0}],{duration:400});
  reader.showModal();
  paper.focus({preventScroll:true});
  setPlace(bookmark(item));
}
function closeReader(){
  clearTimeout(timer);record();
  reader.close();
  show(index);
}
let size=Math.max(16,Math.min(27,Number(read('size',matchMedia('(max-width:640px)').matches?18:19))||19));
function setSize(delta){
  const f=fraction();
  size=Math.min(27,Math.max(16,size+delta));
  reader.style.setProperty('--size',(size/16)+'rem');
  el('#smaller').disabled=size<=16;
  el('#larger').disabled=size>=27;
  if(reader.open)setPlace(f);
  save('size',size);
}
function theme(dark){
  reader.classList.toggle('night',dark);
  const button=el('#night');
  button.title=dark?'日间阅读':'夜间阅读';
  button.setAttribute('aria-label',button.title);
  button.querySelector('use').setAttribute('href',dark?'#sun':'#crescent');
  save('night',dark);
}
el('#readBtn').onclick=envelope.onclick=openLetter;
el('#archiveBtn').onclick=el('.small-index').onclick=openIndex;
el('#reader .close').onclick=el('#done').onclick=closeReader;
el('#archive .close').onclick=()=>archive.close();
reader.oncancel=e=>{e.preventDefault();closeReader()};
[archive,reader].forEach(d=>d.onclick=e=>{
  if(e.target!==d)return;
  const rect=d.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)d===reader?closeReader():archive.close();
});
el('#smaller').onclick=()=>setSize(-1);
el('#larger').onclick=()=>setSize(1);
el('#night').onclick=()=>theme(!reader.classList.contains('night'));
theme(read('night')==='true');setSize(0);
if(letters.length>1) {
  next.hidden=prev.hidden=el('#pagination').hidden=false;
  letters.forEach((item,i)=>{
    const dot=element('button');
    dot.setAttribute('aria-label',item.sender+' 的来信');
    dot.onclick=()=>show(i,true);
    el('#pagination').append(dot);
  });
  prev.onclick=()=>show(index-1,true);
  next.onclick=()=>show(index+1,true);
  document.addEventListener('keydown',e=>{
    if(reader.open||archive.open)return;
    if(e.key==='ArrowLeft')prev.click();
    if(e.key==='ArrowRight')next.click();
  });
  envelope.style.touchAction='pan-y';
  let point,swiped=false;
  envelope.onpointerdown=e=>{point=e.clientX;swiped=false};
  envelope.onpointerup=e=>{
    if(Math.abs(point-e.clientX)>48) {show(index+(point>e.clientX?1:-1),true);swiped=true}
  };
  envelope.onclick=ev=>{if(!swiped||ev.detail===0)openLetter();swiped=false};
}
show(index);

}
// Sea wash made locally from two slowly varying layers of filtered stereo noise.
let sound=null;
function sea(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)throw new Error('Audio unavailable');
  const context=new Audio();
  const master=context.createGain();
  master.gain.value=0;
  master.connect(context.destination);
  const noise=context.createBuffer(2,context.sampleRate*8,context.sampleRate);
  for(let k=0;k<2;k++){
    const ch=noise.getChannelData(k);
    for(let j=0;j<ch.length;j++)ch[j]=Math.random()*2-1;
  }
  const mod=(param,rate,amount)=>{
    const osc=context.createOscillator(),gain=context.createGain();
    gain.gain.value=amount;osc.frequency.value=rate;
    osc.connect(gain).connect(param);osc.start();
  };
  for(const [freq,rate,level] of [[340,.102,.26],[1450,.143,.068]]){
    const src=context.createBufferSource(),low=context.createBiquadFilter(),amp=context.createGain();
    src.buffer=noise;src.loop=true;src.playbackRate.value=rate*8;
    low.type='lowpass';low.frequency.value=freq;low.Q.value=-5;
    amp.gain.value=level;
    mod(amp.gain,rate,level*.7);mod(low.frequency,rate,freq*.5);
    mod(amp.gain,.056,level*.2);
    src.connect(low).connect(amp).connect(master);src.start();
  }
  return {context,master,playing:false};
}
async function toggleSea(){
  try{
    if(!sound)sound=sea();
    const {context,master}=sound;
    sound.playing=!sound.playing;
    if(sound.playing)await context.resume();
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(sound.playing?.66:0,context.currentTime,.21);
    if(!sound.playing)setTimeout(()=>{if(!sound.playing)context.suspend()},1150);
    all('.ambient').forEach(b=>{
      b.setAttribute('aria-pressed',String(sound.playing));b.title=sound.playing?'暂停海浪声':'播放海浪声';
      b.setAttribute('aria-label',b.title);
    });
  }catch{
    all('.ambient').forEach(b=>{b.hidden=true});
    el('#announce').textContent='浏览器暂不支持播放海浪声。';
  }
}
all('.ambient').forEach(b=>b.onclick=toggleSea);
