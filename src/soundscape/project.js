import rendering from './render.jpg';
import {createHabitat} from './habitat.js';
import {fieldNotes} from './field-notes.js';
import {drawSound} from './particles.js';

import birds from './june_songbirds.mp3';
import creek from './small_stream_flowing.mp3';
import wind from './forest_wind_summer.mp3';
import rain from './light_rain.mp3';
import './style.css';

const clips=import.meta.glob('./*.mp3',{eager:true,import:'default'});
const library=[
  ['Birdsong','Animals',birds], ['Stream','Water',creek], ['Leaves','Plants',wind], ['Rain','Weather',rain],
  ['Dog','Animals',clips['./dog_barking.mp3']], ['Cat','Animals',clips['./cat_purr.mp3']],
  ['Storm','Weather',clips['./thunderstorm.mp3']], ['Hail','Weather',clips['./hail_or_sleet_falling.mp3']],
  ['Ocean waves','Water',clips['./waves_crashing_on_rock_beach.mp3']], ['Raindrops','Water',clips['./rain_water_dripping_softly.mp3']]
];
const pictures=['Birdsong','Rivers','Wind','Rain & Leaves','Dogs','Cats','Storm','Hail','Ocean Waves','Rain drops'];
const forest=[
  {index:0,x:-208,y:-92,scale:.76,color:'#ffe697',mix:.84,pan:-.3},
  {index:1,x:34,y:82,scale:1.06,color:'#79e6ff',mix:.86,pan:.06},
  {index:2,x:226,y:-47,scale:.75,color:'#bde998',mix:.78,pan:.34}
];
const photo=name=>window.soundscapePhotos[name==='Non-livings'?'Ocean Waves':name];
export function mountSoundscape(paper,sounds) {
  const root=document.createElement('section');
  root.className='ss'; root.hidden=true;
  root.innerHTML=`<div class="ss-intro"><small>Accessible interaction design · AR concept</small><h2 id="ss-title">Children’s Soundscape Visualizer</h2>
    <p>For children with hearing loss, sounds such as birdsong, rustling leaves, and flowing water can be difficult to hear. Children’s Soundscape Visualizer turns these sounds into animated waves so children can see how they change, connect with their surroundings, and learn about the natural processes that produce them.</p>
    <img class="ss-render" src="${rendering}" alt="Concept rendering of a child seeing sound ripples beside a woodland stream">
    <button class="ss-enter">Open soundscape →</button></div>
    <div class="ss-device"><nav class="ss-nav" aria-label="Soundscape navigation"><button class="ss-exit" type="button" aria-label="Exit current Soundscape view">‹ <span>Exit</span></button><button class="ss-home" type="button" aria-label="Soundscape home">⌂ <span>Home</span></button><strong class="ss-screen-name" id="ss-current-screen"></strong></nav><div class="ss-window"><div class="ss-view"><canvas width="960" height="540" aria-label="Landscape with live sound animation"></canvas><div class="ss-spots" aria-label="Discover sounds"></div><div class="ss-bottom"><strong class="ss-name">Lake</strong><button class="ss-play">Play</button></div></div><div class="ss-body"></div></div><p role="status" class="ss-status"></p></div>`;
  paper.querySelector('.paper-exit').before(root);
  const q=s=>root.querySelector(s), body=q('.ss-body'), msg=q('.ss-status'),canvas=q('canvas'),ctx=canvas.getContext('2d');
  let habitat;
  const bg=new Image();bg.onload=()=>{if(!frame)draw(0);};
  const voices=new Map(), buffers=new Map();
  const positions=new Map();
  let audio,gain,frame=0,index=0,tab='Home',color='#69dfff',shape='Source pattern',strength=1,level='Explorer',playing=false,revision=0;

  const key='sushi-nature-collection-v1';
  let saved=[];
  try{saved=JSON.parse(localStorage.getItem(key)||'[]').filter(e=>library[e.index]);}catch{}
  function draw(time){
    if(!bg.complete||!bg.naturalWidth)return;
    const w=canvas.width,h=canvas.height;
    let center={x:w/2,y:h/2};
    if(tab==='Explore'){
      habitat??=createHabitat();
      center=habitat.draw(ctx,bg,time,true);
    }else{
      const scale=Math.max(w/bg.width,h/bg.height);
      ctx.drawImage(bg,(w-bg.width*scale)/2,(h-bg.height*scale)/2,bg.width*scale,bg.height*scale);
    }
    const sources=tab==='Explore'?forest:[{index,x:0,y:0,scale:tab==='Replay'?2.65:1,color}];
    for(const source of sources){
      const x=center.x+source.x,y=center.y+source.y;
      const target=spots.querySelector('[data-source="'+source.index+'"]');
      if(target){
        target.style.left=x/w*100+'%';target.style.top=y/h*100+'%';
      }
      const voice=voices.get(source.index);
      if(!playing||!voice)continue;
      voice.analyser.getByteFrequencyData(voice.bins);
      const focused=target && (target.matches(':hover')||target===document.activeElement);
      const scale=source.scale*(focused?1.09:1);
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
      const preset=tab==='Explore'?saved.find(e=>e.index===source.index):null;
      drawSound(ctx,voice.bins,time*(.55+levels.Frequency/100),{
        index:source.index,color:preset?.color??source.color,opacity:preset?.opacity??opacity,
        strength:preset?.strength??strength,shape:tab==='Explore'?(preset?.shape??'Source pattern'):shape,density:levels.Density
      });
      ctx.restore();
    }
  }
  function animate(t){
    if(!playing)return;
    gain.gain.value=sounds.allMuted||sounds.muted?0:sounds.volume*.7;
    sounds.setSoundscapeDucking(tab==='Explore' && gain.gain.value>0);
    draw(t);frame=requestAnimationFrame(animate);
  }
  function stop(){
    revision++;playing=false;
    for(const [i,voice] of voices){
      positions.set(i,(voice.offset+Math.max(0,audio.currentTime-voice.started))%voice.source.buffer.duration);
      voice.source.stop();
      for(const node of voice.nodes)node.disconnect();
    }
    voices.clear();
    cancelAnimationFrame(frame);frame=0;
    sounds.setSoundscapeDucking(false);q('.ss-play').textContent='Play';
  }
  function loadRecording(i){
    if(!buffers.has(i)){
      const decoded=fetch(library[i][2]).then(response=>{
        if(!response.ok)throw Error('Unable to load '+library[i][0]);
        return response.arrayBuffer();
      }).then(bytes=>audio.decodeAudioData(bytes)).catch(error=>{
        buffers.delete(i);throw error;
      });
      buffers.set(i,decoded);
    }
    return buffers.get(i);
  }
  function startVoice(layer,buffer,started){
    const source=audio.createBufferSource(),analyser=audio.createAnalyser(),mix=audio.createGain();
    source.buffer=buffer;source.loop=true;
    analyser.fftSize=512;mix.gain.value=layer.mix;
    source.connect(analyser).connect(mix);
    const nodes=[source,analyser,mix];
    if(layer.pan && audio.createStereoPanner){
      const stereo=audio.createStereoPanner();stereo.pan.value=layer.pan;
      mix.connect(stereo).connect(gain);nodes.push(stereo);
    }else mix.connect(gain);
    const offset=positions.get(layer.index)??0;
    voices.set(layer.index,{source,nodes,started,offset,analyser,bins:new Uint8Array(analyser.frequencyBinCount)});
    source.start(started,offset);
  }
  async function listen(i){
    stop();const version=revision;index=i;
    try{
      if(!audio){audio=new AudioContext();gain=audio.createGain();gain.connect(audio.destination);}
      gain.gain.value=sounds.allMuted||sounds.muted?0:sounds.volume*.7;
      const layers=tab==='Explore'?forest:[{index:i,mix:1}];
      // Decode first, then schedule all three loops on one audio clock.
      const [,recordings]=await Promise.all([audio.resume(),Promise.all(layers.map(layer=>loadRecording(layer.index)))]);
      if(version!==revision)return;
      const started=audio.currentTime+.035;
      layers.forEach((layer,n)=>startVoice(layer,recordings[n],started));
      playing=true;q('.ss-play').textContent='Pause';animate(performance.now());
    }catch{
      if(version!==revision)return;
      stop();msg.textContent='Audio could not start. ';button(msg,'Retry playback',()=>listen(index));
    }
  }
  function button(parent,label,action){const b=document.createElement('button');b.textContent=label;b.onclick=action;parent.append(b);return b;}
  const device=q('.ss-device'), view=q('.ss-view');
  let category='Animals',opacity=1,setting='k–12 Level',palette='Sliders',period='All Collections';
  const levels={Literacy:22,Academic:38,Memory:52,Frequency:66,Density:82};
  function card(parent,name,action){
    const b=button(parent,name,action);
    b.className='ss-card';
    const img=new Image();img.src=photo(name);img.alt='';const caption=document.createElement('span');caption.textContent=name;
    b.replaceChildren(img,caption);b.setAttribute('aria-label',name);b.title=name;
  }
  function save(){
    const source=forest.find(item=>item.index===index);
    const preset=tab==='Explore'?(saved.find(e=>e.index===index)??{color:source.color,shape:'Source pattern',strength:1,opacity:1}):{color,shape,strength,opacity};
    saved=[{...preset,index,date:new Date().toISOString()},...saved.filter(e=>e.index!==index)];
    try{localStorage.setItem(key,JSON.stringify(saved));}catch{}
    msg.textContent=library[index][0]+' saved to Liked.';
  }
  async function share(){
    const blob=await new Promise(resolve=>canvas.toBlob(resolve));
    const file=new File([blob],'soundscape.png',{type:'image/png'});
    if(navigator.canShare?.({files:[file]})){
      try{await navigator.share({files:[file]});}catch{}
    }else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
  }
  const trail=[];
  const spots=q('.ss-spots');

  function navigate(next,i=index){
    if(next!==tab)trail.push({screen:tab,index});
    index=i;tab=next;render();
  }
  function back(){
    const previous=trail.pop();
    tab=previous?.screen||'Home';index=previous?.index??1;
    render();
  }
  const inline=()=>Boolean(root.closest('#recruit-work'));
  function home(focus=true){trail.length=0;tab='Home';render();if(focus)q('.ss-home').focus({preventScroll:true});}
  function scene(){navigate('Explore',1);}
  function edit(i){navigate('Animation',i);listen(i);}
  function heading(text){const h=document.createElement('h4');h.textContent=text;body.append(h);}
  function paragraph(text){const p=document.createElement('p');p.textContent=text;body.append(p);}
  const simple=['A bird calls from the trees.','Water flows over rocks.','Wind rustles the leaves.','Raindrops patter on the shore.'];
  function notes(parent,i){
    if(level==='First steps' && simple[i])container(parent,'p','').textContent=simple[i];
    ['What you hear','Where it comes from'].forEach((title,n)=>{
      container(parent,'h5','').textContent=title;
      container(parent,'p','').textContent=fieldNotes[i][n];
    });
    if(levels.Academic>70)container(parent,'p','').textContent='Watch one sound pulse. How does its shape change when the sound gets louder or softer?';
  }
  function showDiscovery(i,target){
    index=i;view.querySelector('.ss-discovery')?.remove();
    const sheet=container(view,'section','ss-discovery');
    sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label',library[index][0]+' collection details');
    const close=button(sheet,'Close',()=>{sheet.remove();target.focus({preventScroll:true});});
    close.className='ss-sheet-close';container(sheet,'h4','').textContent=library[index][0];notes(sheet,index);
    button(sheet,'♡ Save to collection',save);close.focus({preventScroll:true});
    sheet.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();close.click();}};
  }
  function option(label,values,current,change){
    const field=document.createElement('label');field.textContent=label;
    const select=document.createElement('select');select.setAttribute('aria-label',label);
    values.forEach(value=>select.add(new Option(value,value)));select.value=current;
    select.onchange=()=>change(select.value);field.append(select);body.append(field);
  }
  function restore(i){
    const entry=saved.find(e=>e.index===i);
    if(entry){color=entry.color;shape=entry.shape;strength=entry.strength;opacity=entry.opacity??1;}
  }
  function launch(screen,i){restore(i);navigate(screen,i);listen(i);}
  function pic(parent,name){
    const img=new Image();img.src=photo(name);img.alt=name;parent.append(img);return img;
  }
  function container(parent,tag,cls){const el=document.createElement(tag);el.className=cls;parent.append(el);return el;}
  function range(parent,name,val,max,apply){
    const label=container(parent,'label','ss-range');label.textContent=name;
    const control=document.createElement('input');control.type='range';control.min=0;control.max=max;control.value=val;control.setAttribute('aria-label',name);
    label.append(control);const out=container(label,'output','');out.textContent=val;
    control.oninput=()=>{out.textContent=control.value;apply(+control.value);};
  }
  function tabs(parent,items,current,change){
    const bar=container(parent,'div','ss-strip');
    items.forEach(item=>button(bar,item,()=>change(item)).setAttribute('aria-pressed',String(item===current)));
  }
  function filmstrip(){
    const strip=container(view,'div','ss-filmstrip');
    library.forEach((entry,i)=>{const b=button(strip,'',()=>launch(tab,i));pic(b,pictures[i]);b.title=entry[0];b.setAttribute('aria-label',entry[0]);});
  }
  function render(){
    stop();msg.textContent='';body.replaceChildren();spots.replaceChildren();
    view.querySelector('.ss-filmstrip')?.remove();view.querySelector('.ss-discovery')?.remove();
    device.dataset.screen=tab;
    const overview=tab==='Overview';
    root.dataset.overview=String(overview);
    q('.ss-intro').hidden=!overview && !inline();device.hidden=overview;
    q('.ss-exit').hidden=inline() && tab==='Home';
    paper.setAttribute('aria-labelledby',overview?'ss-title':'ss-current-screen');
    q('.ss-screen-name').textContent=({Home:'Soundscape',Details:category,Explore:'Forest',Files:'Animation files',Replay:library[index][0]})[tab]||tab;
    if(overview)return;
    view.hidden=!['Explore','Booklet','Animation','Share','Replay'].includes(tab);
    if(!view.hidden){
      const nextImage=photo(tab==='Explore'?'Lake':pictures[index]);
      if(bg.getAttribute('src')!==nextImage)bg.src=nextImage;
    }
    q('.ss-name').textContent=tab==='Explore'?'Forest stream':library[index][0];
    q('.ss-play').hidden=tab==='Explore';
    body.scrollTop=0;
    if(tab==='Home'){
      button(body,'History ◷',()=>navigate('Files')).className='ss-history';
      const grid=container(body,'div','ss-homegrid');
      for(const name of ['Explore','Collection','Game','Custom'])card(grid,name,()=>{
        if(name==='Explore')scene();else if(name==='Game')msg.textContent='Unlock';else navigate(name);
      });
    }else if(tab==='Explore'){
      habitat?.reset();
      for(const source of forest){
        const sound=button(spots,'',()=>showDiscovery(source.index,sound));sound.className='ss-sound-target';
        sound.dataset.source=source.index;sound.setAttribute('aria-label','Inspect '+library[source.index][0]+' animation');
        sound.style.left=(.5+source.x/canvas.width)*100+'%';sound.style.top=(.5+source.y/canvas.height)*100+'%';
      }
      paragraph('High sounds rise. Quick beats sit close together. Select a sound to learn more.');
      button(body,'Collection',()=>navigate('Collection'));button(body,'Customize animation',()=>edit(index));
      listen(index);
    }else if(tab==='Booklet'){
      pic(body,pictures[index]);heading(library[index][0]);notes(body,index);
      button(body,'♡ Save to collection',()=>save());button(body,'Share',()=>launch('Share',index));button(body,'Explore habitat',scene);
    }else if(tab==='Collection'||tab==='Files'){
      const input=document.createElement('input');input.type='search';input.placeholder='Search in Collections';input.setAttribute('aria-label',input.placeholder);body.append(input);
      heading(tab==='Files'?'Animation files':'▦  My Collections');
      const grid=container(body,'div',tab==='Files'?'ss-filegrid':'ss-catgrid');
      function results(){
        grid.replaceChildren();const term=input.value.trim().toLowerCase();
        if(tab==='Collection'){
          for(const folder of ['Plants','Animals','Non-livings','Liked'])if(folder.toLowerCase().includes(term))card(grid,folder,()=>{category=folder;navigate('Details',folder==='Plants'?2:folder==='Non-livings'?1:0);});
          if(term)library.forEach(([name,group],i)=>{
            if(name.toLowerCase().includes(term))button(grid,name,()=>{
              category=['Animals','Plants'].includes(group)?group:'Non-livings';navigate('Details',i);
            });
          });
        }else{
          const order=[0,4,5,3,2,6,7,8,1,9];
          for(const i of order){
            const e=saved.find(e=>e.index===i),now=new Date(),date=e&&new Date(e.date);
            if(period!=='All Collections'&&(!date||date.getFullYear()!==now.getFullYear()||(period!=='Years'&&date.getMonth()!==now.getMonth())||(period==='Days'&&date.getDate()!==now.getDate())))continue;
            if((pictures[i]+library[i][0]).toLowerCase().includes(term))card(grid,pictures[i],()=>launch('Replay',i));
          }
        }
        if(!grid.childElementCount)grid.textContent='No matching discoveries.';
      }
      input.oninput=results;results();
      if(tab==='Collection')button(body,'Animation files',()=>navigate('Files'));
      else tabs(body,['Years','Months','Days','All Collections'],period,v=>{period=v;render();});
    }else if(tab==='Details'){
      const list=category==='Liked'?saved.map(e=>e.index):category==='Plants'?[2]:category==='Animals'?[0,4,5]:[1,3,6,7,8,9];
      const side=container(body,'aside','ss-list');button(side,'‹ Collection',back);container(side,'h4','').textContent=category;
      if(!list.length){paragraph('Save a sound from its booklet to find it here.');button(body,'Explore habitat',scene);return;}
      if(!list.includes(index))index=list[0];
      const detail=container(body,'article','ss-guide');
      for(const i of list)button(side,library[i][0],()=>{index=i;render();}).setAttribute('aria-pressed',String(i===index));
      pic(detail,pictures[index]);container(detail,'h4','').textContent=library[index][0];
      notes(detail,index);
      button(detail,'▷ Play animation',()=>launch('Replay',index));button(detail,'♡ Save',()=>save());button(detail,'↗ Share',()=>launch('Share',index));
    }else if(tab==='Custom'){
      tabs(body,['Bubble','Theme','Font','Animation','k–12 Level','Game Mode'],setting,v=>{if(v==='Game Mode'){msg.textContent='Unlock';return;}if(v==='Animation'){edit(index);return;}setting=v;render();});
      if(setting==='k–12 Level'){
        const panel=container(body,'div','ss-levels');
        for(const k of Object.keys(levels))range(panel,k,levels[k],100,v=>{levels[k]=v;if(k==='Literacy')level=v<45?'First steps':'Explorer';});
      }else if(setting==='Theme')option('Theme',['Charcoal','Moss','Slate'],device.dataset.theme||'Charcoal',v=>{device.dataset.theme=v;device.style.setProperty('--panel',({Charcoal:'#414141',Moss:'#394939',Slate:'#384650'})[v]);});
      else if(setting==='Font')option('Font',['System','Georgia','Verdana'],device.dataset.font||'System',v=>{device.dataset.font=v;device.style.fontFamily=v==='System'?'':v;});
      else option('Shape',['Source pattern','Ribbon','Orb'],shape,v=>shape=v);
    }else if(tab==='Animation'){
      heading('Colors');tabs(body,['Grid','Spectrum','Sliders'],palette,v=>{palette=v;render();listen(index);});
      if(palette==='Spectrum'){const input=document.createElement('input');input.type='color';input.value=color;input.setAttribute('aria-label','Particle color');input.oninput=()=>color=input.value;body.append(input);}
      if(palette==='Sliders')for(let i=0;i<3;i++)range(body,['R','G','B'][i],parseInt(color.slice(i*2+1,i*2+3),16),255,v=>{const k=i*2+1;color=color.slice(0,k)+v.toString(16).padStart(2,'0')+color.slice(k+2);});
      range(body,'Opacity',Math.round(opacity*100),100,v=>opacity=v/100);
      const swatches=container(body,'div','ss-swatches');
      for(const hex of ['#ff5505','#68dfff','#3384ff','#55d091','#ffc935','#ee3b78','#9563ff','#ffffff']){
        const b=button(swatches,'',()=>{color=hex;render();listen(index);});b.style.background=hex;b.setAttribute('aria-label','Use '+hex);
      }
      button(body,'Save animation',()=>save());button(body,'Share',()=>launch('Share',index));
    }else if(tab==='Share'){
      heading(library[index][0]);paragraph('Share your sound animation.');button(body,'Send copy',share);button(body,'Save to collection',()=>save());filmstrip();
    }
  }
  function exitView(){
    const close=view.querySelector('.ss-sheet-close');
    if(close){close.click();return;}
    if(tab==='Home' && inline())return;
    if(tab==='Home'){trail.length=0;tab='Overview';render();q('.ss-enter').focus({preventScroll:true});return;}
    back();
  }
  const enter=q('.ss-enter');
  enter.onclick=()=>{
    if(window.soundscapePhotos){home(!inline());return;}
    enter.disabled=true;
    enter.textContent='Loading photos…';
    const script=document.createElement('script');
    script.src='./soundscape-media/field-photos.js';
    script.onload=()=>{
      enter.disabled=false;
      enter.textContent='Open soundscape →';
      if(!root.hidden && !root.closest('[hidden]') && tab==='Overview')home(!inline());
    };
    script.onerror=()=>{
      script.remove();
      enter.hidden=false;
      enter.disabled=false;
      enter.textContent='Retry loading photos →';
    };
    document.head.append(script);
  };
  q('.ss-home').onclick=()=>home();
  q('.ss-exit').onclick=exitView;
  root.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&tab!=='Overview'&&!(inline()&&tab==='Home')){event.preventDefault();event.stopPropagation();exitView();}
  });
  view.addEventListener('pointermove',event=>{
    if(tab!=='Explore'||view.querySelector('.ss-discovery')||event.target.closest('.ss-sound-target'))return;
    const rect=canvas.getBoundingClientRect();
    habitat?.look((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
  });
  view.addEventListener('keydown',event=>{
    if(tab!=='Explore'||view.querySelector('.ss-discovery'))return;
    const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
    if(directions[event.key]){event.preventDefault();event.stopPropagation();habitat?.look(...directions[event.key]);}
  });
  q('.ss-play').onclick=()=>playing?stop():listen(index);
  let resumeOnReturn=false;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){resumeOnReturn=playing;stop();}
    else if(resumeOnReturn&&!root.hidden&&!paper.closest('[hidden]')&&tab==='Explore'){resumeOnReturn=false;listen(index);}
  });
  return {select(active){root.hidden=!active;paper.classList.toggle('has-ss',!root.hidden);if(!root.hidden){paper.setAttribute('aria-labelledby','ss-title');trail.length=0;tab='Overview';enter.hidden=inline();render();if(inline()&&!enter.disabled)enter.onclick();}},stop};
}
