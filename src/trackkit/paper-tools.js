import {recordPicker} from './music.js';
export function setupTools(aside, art, pageNumber, go, play) {
  const shelf = document.createElement('section');
  shelf.className = 'tk-tools';
  aside.closest('.tk-desk').after(shelf);
  const memories = {};
  const marks = [];
  function add(parent, tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  add(shelf, 'h3', '', 'Paper tools');
  function group(title, cls) {
    add(shelf, 'h4', '', title);
    return add(shelf, 'div', 'tk-rack ' + cls);
  }
  function piece(parent, id, name, hint) {
    const slot = add(parent,'article','tk-slot');
    const button = add(slot,'button','tk-object');
    button.setAttribute('aria-label', name + ' · ' + hint);
    button.style.setProperty('--art','url(' + art(id) + ')');
    add(slot,'strong','',name);
    add(slot,'small','',hint);
    const body = add(slot,'div','tk-writing');
    body.hidden = true;
    function open(value) {
      body.hidden = !value;
      slot.classList.toggle('tk-active', value);
      button.setAttribute('aria-expanded', String(value));
    }
    open(false);
    button.onclick = () => open(body.hidden);
    return {slot,button,body,open,memory: memories[id] ??= {}};
  }
  function note(parent, memory, key, caption = key) {
    const label = add(parent,'label','',caption);
    const field = add(label,'textarea','');
    field.rows = 2;
    field.value = memory[key] || '';
    field.oninput = () => {memory[key] = field.value; };
    return field;
  }
  function action(parent, name, fn) {
    const b = add(parent,'button','',name);
    b.onclick = fn;
    return b;
  }

  const spreads = group('Listening spreads','tk-pairs');
  for (const [id,name,mate,first,second] of [
    ['music-card','Music Diary','record-card','Song & artist','What stayed with you?'],
    ['tempo-card','Tempo Track','radio-card','Track','Rhythm notes']
  ]) {
    const p = piece(spreads,id,name,'Open the spread');
    p.button.classList.add('tk-spread');
    p.button.style.setProperty('--mate','url(' + art(mate) + ')');
    note(p.body,p.memory,first);
    note(p.body,p.memory,second);
    if (id === 'tempo-card') {
      let taps = [];
      const tap = action(p.body,p.memory.bpm ? p.memory.bpm + ' BPM · tap again' : 'Tap the beat',() => {
        const now = performance.now();
        if (now - taps.at(-1) > 2400) taps = [];
        taps.push(now);
        taps = taps.slice(-8);
        if (taps.length < 2) { tap.textContent = 'Tap again'; return; }
        p.memory.bpm = Math.round(60000 * (taps.length - 1) / (now - taps[0]));
        tap.textContent = p.memory.bpm + ' BPM';
        
      });
    }
  }

  const cards = group('Folded pocket cards','tk-pocket');
  for (const [id,name] of [['mood','Mood Chord'],['daily','Daily Notes'],['list','Song List']]) {
    const p = piece(cards,id,name,'Lift the lower edge');
    p.button.classList.add('tk-crease');
    const flap = add(p.button,'span','tk-lower');
    add(flap,'i','tk-face');
    add(flap,'i','tk-reverse');
    let start;
    p.button.onpointerdown = e => {
      if (e.button !== 0) return;
      start = {y:e.clientY, opened:!p.body.hidden};
      p.button.setPointerCapture(e.pointerId);
    };
    p.button.onpointermove = e => {
      if (!start) return;
      const travel = (start.y - e.clientY) / (p.button.clientHeight * .55);
      const progress = Math.min(1, Math.max(0, Number(start.opened) + travel));
      flap.style.transition = 'none';
      flap.style.transform = 'rotateX(' + (-178 * progress) + 'deg)';
    };
    function reset() { start = null; flap.style.transition = ''; flap.style.transform = ''; }
    p.button.onpointercancel = reset;
    p.button.onpointerup = e => {
      if (!start) return;
      const dy = start.y - e.clientY;
      p.open(Math.abs(dy) < 6 ? !start.opened : dy > 0);
      reset();
    };
    p.button.onclick = e => { if (e.detail === 0) p.open(p.body.hidden); };
    if (id === 'mood') {
      for (const key of ['Before listening','After listening']) {
        const field = note(p.body,p.memory,key);
        field.rows = 1;
      }
    } else if (id === 'daily') {
      const day = add(p.body,'input','');
      day.type = 'date'; day.ariaLabel = 'Listening date';
      const today = new Date();
      day.valueAsDate = new Date(Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()));
      const entries = p.memory.days ??= {[day.value]:p.memory['Today’s listening moment'] || ''};
      const entry = note(p.body,entries,day.value,'Listening moment');
      day.onchange = () => {entry.value = entries[day.value] || '';};
      entry.oninput = () => {entries[day.value] = entry.value; };
    } else {
      const list=add(p.body,'div','tk-queue');
      recordPicker(p.body,song=>{
        const entry=add(list,'div','tk-song-row');
        const label=add(entry,'label','');
        const check=add(label,'input','');check.type='checkbox';check.ariaLabel='Mark '+song.title+' as played';
        add(label,'span','',song.title+' · '+song.artist);
        const button=action(entry,'▶',()=>play(song));
        button.ariaLabel='Play '+song.title;button.title=button.ariaLabel;
      },false);
    }
  }
  const extras = group('Notes & index','tk-extras');
  const lyric = piece(extras,'lyrics','Lyrics Notes','Pull out the lyric slip');
  lyric.slot.classList.add('tk-slip');
  note(lyric.body,lyric.memory,'A lyric to remember'); note(lyric.body,lyric.memory,'Why this line?');
  const cue = piece(extras,'star','Music Notes','Keep a listening cue');
  note(cue.body,cue.memory,'A sound to listen for');
  const tags = piece(extras,'radio','Tags','Index a journal page');
  const index = tags.memory.index ??= {};
  const tagSelect = add(tags.body,'select',''); tagSelect.ariaLabel = 'Page to index';
  const pages = ['Sound sketch','Listening notes','Mood Chord','Tempo Track','Song List','Journal'];
  pages.forEach((name,i)=>{const opt=add(tagSelect,'option','',name);opt.value=i+1;});
  if (tags.memory['Tags for this page'] && !Object.keys(index).length) index[1]=tags.memory['Tags for this page'];
  const keywords = note(tags.body,index,1,'Page keywords');
  tagSelect.onchange = () => {keywords.value=index[tagSelect.value] || '';};
  keywords.oninput = () => {index[tagSelect.value]=keywords.value;};
  function jump(page) {go(page);aside.closest('.tk').querySelector('.tk-book').scrollIntoView({block:'center'});}
  action(tags.body,'Visit page',()=>jump(Number(tagSelect.value)));
  const tabs = group('Bookmarks','tk-tabs');
  for (const [id,name,target] of [['guitar-card','Tempo Track',4],['diary','Music Diary',2],['journal','Journal',6]]) {
    const p = piece(tabs,id,name,'Return to a marked page');
    p.button.onclick = () => jump(p.memory.page || target);
    p.button.removeAttribute('aria-expanded');
    p.body.hidden=false;
    const mark = action(p.body,'Mark current page',()=>{p.memory.page=pageNumber();refresh();});
    function refresh() {mark.disabled=!pageNumber();p.slot.querySelector('small').textContent='Go to ' + pages[(p.memory.page || target)-1];}
    marks.push(refresh);refresh();
  }
  return {update(){for (const updateMark of marks) updateMark();}};
}
