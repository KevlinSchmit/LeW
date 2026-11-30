import {crayons,crayonCursor,waxSegment} from './crayons.js';
import {recordPicker} from './music.js';
import {alignEntry} from './ruled-entry.js';
import {setupTools} from './paper-tools.js';
import './style.css';
const images=import.meta.glob('./art/*.webp',{eager:true,import:'default'});
const art=name=>images['./art/'+name+'.webp'];
const pages=['Cover','Sound sketch','Listening notes','Mood Chord','Tempo Track','Song List','Journal'];
const prompts=['','Draw the shape of a sound.','Which song brought you here today?','How did your mood change?','Write the rhythm in your own words.','Track · Artist · Rating','Where were you when this song found you?'];
const supplies={guitar:'Guitar',note:'Music note',clef:'Treble clef',star:'Music Notes',radio:'Tags',lyrics:'Lyrics Notes',mood:'Mood Chord',daily:'Daily Notes',list:'Song List',diary:'Music Diary',journal:'Journal','music-card':'Music Diary card','record-card':'Record card','tempo-card':'Tempo card','radio-card':'Radio memo','guitar-card':'Guitar memo'};

export function mountTrackKit(paper, playback){
  const root=document.createElement('section');root.className='tk';root.hidden=true;
  root.innerHTML=`<header><small>Stationery design</small><h2 id="tk-title">Track Kit</h2><p>A listening journal for the songs that stick with you. Keep a track list, sketch a rhythm, or write down where a song took you. Over six pages, those small listening moments become a record of your days.</p></header>
  <div class="tk-desk"><div class="tk-bookcol"><div class="tk-book"></div><p class="tk-tip">Drag a page edge to turn it.</p><nav aria-label="Journal pages"><button class="tk-prev" aria-label="Previous page">←</button><output></output><button class="tk-next" aria-label="Next page">→</button></nav></div>
  <aside><h3>Stickers</h3><p class="tk-hint"></p><div class="tk-tray"></div><label class="tk-caption" hidden>Label for this piece<input maxlength="40" placeholder="A lyric, mood or song"></label><button class="tk-remove" hidden>Remove selected sticker</button><fieldset class="tk-pens"><legend>Crayons</legend></fieldset><details class="tk-crate" open><summary>Add a record</summary></details><section class="tk-now" role="dialog" aria-label="Record player" hidden></section></aside></div>`;
  paper.querySelector('.paper-exit').before(root);
  const q=s=>root.querySelector(s),book=q('.tk-book');
  let data, tools, page=0,selected=null,releaseEntry;
  const stickerTray=q('.tk-tray');
  let drawing=false, inkColor=crayons[0][1];
  for(const [name,color] of crayons){
    const pen=element('button','tk-crayon',q('.tk-pens'));
    pen.title=name;pen.ariaLabel=name+' crayon';pen.style.setProperty('--ink',color);
    pen.onclick=()=>{drawing=!(drawing && inkColor===color);inkColor=color;render();};
  }
  document.addEventListener('pointerdown',e=>{
    if(!root.hidden && selected && !e.target.closest('.tk-stuck,.tk-caption,.tk-remove'))choose(null);
  },true);
  const crate=q('.tk-crate'),now=q('.tk-now');
  document.body.append(now);
  let resumeCounter;
  function positionPlayer(){
    if(now.hidden)return;
    const rect=book.getBoundingClientRect();
    const onScreen=rect.bottom>50 && rect.top<innerHeight-50;
    const x=onScreen?rect.left+rect.width/2:innerWidth/2;
    const y=onScreen?rect.top+rect.height/2:innerHeight/2;
    now.style.left=Math.max(8,Math.min(innerWidth-now.offsetWidth-8,x-now.offsetWidth/2))+'px';
    now.style.top=Math.max(8,Math.min(innerHeight-now.offsetHeight-8,y-now.offsetHeight/2))+'px';
  }
  window.addEventListener('resize',positionPlayer);

  function stop(){now.replaceChildren();now.hidden=true;resumeCounter?.();resumeCounter=null;}
  function play(song){
    stop();
    if(song.local){playback().toggleJournalTrack(song.title);return;}
    if(!/^\d+$/.test(song.id))return;
    resumeCounter=playback().pauseForEmbed();
    const head=element('header','tk-player-head',now);
    element('strong','',head).textContent=song.title;
    element('small','',head).textContent=song.artist;
    const close=element('button','',head);close.textContent='×';close.ariaLabel='Close player';close.onclick=stop;
    const frame=element('iframe','',now);frame.title=song.title+' · Apple Music';frame.allow='autoplay; encrypted-media';frame.src=/^\d+$/.test(song.album)?'https://embed.music.apple.com/us/album/'+song.album+'?i='+song.id:'https://embed.music.apple.com/us/song/'+song.id;
    now.hidden=false;positionPlayer();
  }
  function addPiece(piece){
    if(!page)turn(1);
    const items=state().stickers,item={...piece,x:32+(items.length%4)*11,y:38+(items.length%5)*7};
    items.push(item);if(!motion){place(item,book.firstElementChild);choose(item,book.firstElementChild.lastElementChild);}
  }
  function resetJournal(){
    data={};page=0;motion=null;gesture=null;drawing=false;inkColor=crayons[0][1];
    crate.querySelector('.tk-record-picker')?.remove();crate.open=true;
    recordPicker(crate,song=>addPiece({name:'vinyl',song}));
    q('.tk-tools')?.remove();
    tools=setupTools(q('aside'),art,()=>page,next=>turn(next),play);
    render();
  }
  function state(){return data[page]??=( {text:'',strokes:[],stickers:[]} );}
  function element(tag,cls,parent){const el=document.createElement(tag);el.className=cls;parent.append(el);return el;}
  function choose(item,node){
    selected=item;book.querySelector('.tk-picked')?.classList.remove('tk-picked');node?.classList.add('tk-picked');
    q('.tk-remove').hidden=!item;q('.tk-caption').hidden=!item;q('.tk-caption input').value=item?.caption??'';
  }
  function position(e,el){const box=el.getBoundingClientRect();return [(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height];}
  function place(item,sheet){
    const b=element('button','tk-stuck',sheet);b.setAttribute('aria-label',supplies[item.name]+' sticker');b.title='Drag to move';if(item.song){
      b.classList.add('tk-vinyl');b.title='Play the music';b.dataset.finish=item.song.style||0;b.ariaLabel='Play '+item.song.title+' by '+item.song.artist;
      const title=element('span','tk-vtitle',b);title.textContent=item.song.title;
    }else if(art(item.name)){b.style.backgroundImage='url('+art(item.name)+')';}
    else {b.dataset.shape=item.name;b.ariaLabel=supplies[item.name];}
    b.style.setProperty('--scale',item.scale||1);
    element('span','tk-piece-label',b).textContent=item.caption??'';
    const move=()=>{b.style.left=item.x+'%';b.style.top=item.y+'%';};move();
    b.style.setProperty('--angle',(item.angle??-4)+'deg');
    b.onfocus=()=>choose(item,b);
    for(const mode of ['resize','rotate']){
      const handle=element('span','tk-handle tk-'+mode,b);
      handle.title=mode==='resize'?'Drag to resize':'Drag to rotate';
      handle.setAttribute('aria-hidden','true');
    }
    b.setAttribute('aria-description','Drag the corner to resize or the top handle to rotate. Use + and − to resize, [ and ] to rotate.');
    let drag,dragged=false;
    if(item.song)b.onclick=e=>{if(e.detail===0||!dragged)play(item.song);};
    b.onpointerdown=e=>{
      if(e.button!==0 || drag)return;
      const box=b.getBoundingClientRect(),cx=box.left+box.width/2,cy=box.top+box.height/2;
      const mode=e.target.closest('.tk-resize')?'resize':e.target.closest('.tk-rotate')?'rotate':'move';
      drag={id:e.pointerId,mode,cx,cy,x:e.clientX,y:e.clientY,left:item.x,top:item.y,
        radius:Math.max(1,Math.hypot(e.clientX-cx,e.clientY-cy)),heading:Math.atan2(e.clientY-cy,e.clientX-cx),
        scale:item.scale||1,angle:item.angle??-4};
      dragged=mode!=='move';choose(item,b);b.setPointerCapture(e.pointerId);
    };
    function resize(value){item.scale=Math.max(.5,Math.min(2,value));b.style.setProperty('--scale',item.scale);}
    function rotate(value){item.angle=value;b.style.setProperty('--angle',value+'deg');}
    b.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!dragged && Math.hypot(dx,dy)<5)return;
      dragged=true;
      if(drag.mode==='resize')resize(drag.scale*Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)/drag.radius);
      else if(drag.mode==='rotate')rotate(drag.angle+(Math.atan2(e.clientY-drag.cy,e.clientX-drag.cx)-drag.heading)*180/Math.PI);
      else{
        const bounds=sheet.getBoundingClientRect();
        item.x=Math.max(9,Math.min(91,drag.left+dx/bounds.width*100));
        item.y=Math.max(8,Math.min(92,drag.top+dy/bounds.height*100));move();
      }
    };
    b.onlostpointercapture=()=>{drag=null;};
    b.onkeydown=e=>{
      if(['+','=','-','[',']'].includes(e.key)){
        e.preventDefault();
        if(e.key==='['||e.key===']')rotate((item.angle??-4)+(e.key==='['?-10:10));
        else resize((item.scale||1)+(e.key==='-'?-.1:.1));return;
      }
      const d={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];if(d){e.preventDefault();item.x=Math.max(9,Math.min(91,item.x+d[0]));item.y=Math.max(8,Math.min(92,item.y+d[1]));move();}};
  }
  function sketch(sheet){
    const canvas=element('canvas','tk-sketch',sheet);canvas.width=600;canvas.height=700;canvas.setAttribute('aria-label','Draw the rhythm with your pointer');
    const pen=canvas.getContext('2d');pen.strokeStyle='#116257';pen.lineWidth=3;pen.lineCap='round';pen.lineJoin='round';
    canvas.classList.toggle('tk-inking',drawing);canvas.style.cursor=crayonCursor(inkColor);
    function ink(points,color,width){
      pen.strokeStyle=color;pen.fillStyle=color;pen.lineWidth=width;
      pen.beginPath();
      if(points.length===1){const [x,y]=points[0];pen.arc(x*600,y*700,width/2,0,2*Math.PI);pen.fill();return;}
      for(const [x,y] of points)pen.lineTo(x*600,y*700);pen.stroke();
    }
    function paint(s){
      if(s.medium==='wax'){s.points.forEach((_,i)=>waxSegment(pen,s,i));return;}
      if(Array.isArray(s))ink(s,'#116257',3);else ink(s.points,s.color,s.width);
    }
    state().strokes.forEach(paint);let stroke=null;
    canvas.onpointerdown=e=>{if(stroke)return;e.stopPropagation();canvas.setPointerCapture(e.pointerId);stroke={points:[position(e,canvas)],color:inkColor,medium:'wax',seed:Math.floor(Math.random()*4294967296)};state().strokes.push(stroke);paint(stroke);};
    canvas.onpointermove=e=>{if(!stroke||!canvas.hasPointerCapture(e.pointerId))return;stroke.points.push(position(e,canvas));waxSegment(pen,stroke,stroke.points.length-1);};
    canvas.onlostpointercapture=()=>{stroke=null;};
    const undo=element('button','tk-undo',sheet);undo.hidden=!state().strokes.length && !drawing && page!==1;undo.textContent='Undo stroke';undo.onclick=()=>{state().strokes.pop();render();};
  }
  function render(){
    releaseEntry?.();releaseEntry=null;book.replaceChildren();choose(null);const sheet=element('div','tk-sheet',book);sheet.dataset.page=page;
    const img=element('img','tk-stock',sheet);img.src=art(page?'page'+page:'cover');img.alt=pages[page];
    q('output').title='Drag a page edge or use the arrows';q('output').textContent=page?page+' / 6 · '+pages[page]:'Music Diary';q('.tk-prev').disabled=page===0;q('.tk-next').disabled=page===6;
    q('.tk-hint').textContent=page?'Choose a sticker, then drag it onto the page.':'Open the diary to use the stationery.';
    q('.tk-pens').disabled=!page;
    q('.tk-pens').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(drawing && inkColor===crayons[i][1])));
    tools.update(page);for(const b of stickerTray.children)b.disabled=!page;
    if(!page){const open=element('button','tk-open',sheet);open.setAttribute('aria-label','Open music diary');open.onclick=()=>turn(1);return;}
    if(page!==1){const text=element('textarea','tk-entry',sheet);text.setAttribute('aria-label',pages[page]);text.placeholder=prompts[page];text.value=state().text;releaseEntry=alignEntry(book,text,page);text.oninput=()=>{state().text=text.value;};}
    if(page===5){
      const find=element('button','tk-find-song',sheet);find.textContent='Add a record';
      find.onclick=()=>{crate.open=true;crate.querySelector('input').focus({preventScroll:true});};
    }
    sketch(sheet);
    state().stickers.filter(item=>item.song || art(item.name)).forEach(item=>place(item,sheet));
  }
  let motion=null;
  function prepare(next){
    if(motion||next<0||next>6||next===page)return;
    const from=page,old=book.firstElementChild;
    page=next;render();
    const forward=next>from,leaf=forward?old:book.firstElementChild;
    old.inert=true;book.append(old);leaf.classList.add('tk-turn');
    if(!forward)book.append(leaf);
    const set=value=>{
      const angle=(forward?value:1-value)*-104;
      leaf.style.transform='rotateY('+angle+'deg) skewY('+Math.sin(value*Math.PI)*-4+'deg)';
      leaf.style.filter='brightness('+(1-.32*Math.sin(value*Math.PI))+')';
      leaf.style.boxShadow=(10*Math.sin(value*Math.PI))+'px 4px 16px #44302044';
    };
    motion={from,progress:0,set};set(0);
  }
  function settle(commit){
    const active=motion;if(!active||active.settling)return;active.settling=true;
    const start=performance.now(),end=commit?1:0,initial=active.progress;
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:420*Math.abs(end-initial);
    function tick(now){if(active!==motion)return;const t=duration?Math.min(1,(now-start)/duration):1;
      active.set(initial+(end-initial)*(1-(1-t)**3));
      if(t<1)requestAnimationFrame(tick);else{if(!commit)page=active.from;motion=null;render();}
    }requestAnimationFrame(tick);
  }
  function turn(next){if(next===page)return;prepare(next);settle(true);}
  let gesture;
  book.onpointerdown=e=>{
    const r=book.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
    if(motion||!e.isPrimary||e.button!==0||(x>.13&&x<.87)||e.target.closest('textarea,.tk-stuck,.tk-undo,.tk-find-song'))return;
    const next=page+(x>=.87?1:-1);if(next<0||next>6)return;
    e.preventDefault();prepare(next);gesture={id:e.pointerId,x:e.clientX,sign:next>motion.from?-1:1,width:r.width};
    book.setPointerCapture(e.pointerId);
  };
  book.onpointermove=e=>{if(!gesture||gesture.id!==e.pointerId)return;
    motion.progress=Math.max(0,Math.min(1,(e.clientX-gesture.x)*gesture.sign/(gesture.width*.78)));motion.set(motion.progress);
  };
  book.onpointerup=e=>{if(!gesture||gesture.id!==e.pointerId)return;const tap=Math.abs(e.clientX-gesture.x)<5;gesture=null;settle(tap||motion.progress>.25);};
  book.onpointercancel=book.onlostpointercapture=()=>{if(gesture){gesture=null;settle(false);}};
  for(const name of ['guitar','note','clef']){
    const label=supplies[name];
    const b=element('button','tk-supply',stickerTray);b.setAttribute('aria-label','Add '+label);b.title=label;
    const img=element('img','',b);img.src=art(name);img.alt='';
    b.onclick=()=>addPiece({name});
  }
  q('.tk-caption input').oninput=e=>{if(selected){selected.caption=e.target.value;book.querySelector('.tk-picked .tk-piece-label').textContent=selected.caption;}};
  q('.tk-remove').onclick=()=>{state().stickers=state().stickers.filter(s=>s!==selected);render();};
  q('.tk-prev').onclick=()=>turn(page-1);q('.tk-next').onclick=()=>turn(page+1);
  return {stop,select(active){root.hidden=!active;paper.classList.toggle('has-tk',!root.hidden);if(!root.hidden){paper.setAttribute('aria-labelledby','tk-title');resetJournal();}}};
}
