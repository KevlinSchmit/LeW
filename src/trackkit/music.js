import {tracks} from '../counter-playlist.js';

const styles = ['Classic','Cherry','Mint','Midnight'];
const localSongs = tracks.map(({title,artist})=>({title,artist,local:true}));
let requestId = 0;
function catalog(query) {
  return new Promise((resolve,reject)=>{
    const name = 'trackKitSearch' + ++requestId;
    const script = document.createElement('script');
    const url = new URL('https://itunes.apple.com/search');
    url.search = new URLSearchParams({term:query,country:'US',entity:'song',limit:'8',callback:name});
    function finish() {clearTimeout(timer);script.remove();delete window[name];}
    function fail() {finish();reject(new Error('Catalog unavailable'));}
    const timer = setTimeout(fail,8000);
    window[name] = data=>{
      finish();
      resolve((data.results || []).filter(t=>t.trackId && t.trackName).map(t=>({title:t.trackName,artist:t.artistName,id:String(t.trackId),album:String(t.collectionId || '')})));
    };
    script.onerror = fail;
    script.src = url;
    document.head.append(script);
  });
}

export function recordPicker(parent,onPick,chooseStyle=true) {
  const box=document.createElement('div');
  box.className='tk-record-picker';
  box.innerHTML='<form><input type="search" aria-label="Song or artist" placeholder="Song or artist"><button>Search</button></form><div class="tk-record-styles" aria-label="Record label styles"></div><small role="status"></small><div class="tk-matches"></div>';
  parent.append(box);
  const input=box.querySelector('input'),status=box.querySelector('small'),results=box.querySelector('.tk-matches');
  let style=0, revision=0;
  if(!chooseStyle)box.querySelector('.tk-record-styles').remove();
  if(chooseStyle)styles.forEach((name,i)=>{
    const b=document.createElement('button'); b.type='button'; b.title=name; b.ariaLabel=name+' record label'; b.dataset.finish=i;
    b.setAttribute('aria-pressed',String(i===0));
    b.onclick=()=>{style=i;for(const button of b.parentElement.children)button.setAttribute('aria-pressed',String(button===b));};
    box.querySelector('.tk-record-styles').append(b);
  });
  function row(song) {
    const b=document.createElement('button'); b.type='button';
    b.textContent=song.title+' · '+song.artist;
    b.onclick=()=>{onPick({...song,style});status.textContent='Added '+song.title;};
    results.append(b);
  }
  function local(){
    revision++;
    const query=input.value.trim().toLowerCase();
    results.replaceChildren();
    localSongs.filter(s=>(s.title+' '+s.artist).toLowerCase().includes(query)).forEach(row);
    status.textContent=query?'Search Apple Music for more songs.':'From the counter playlist';
  }
  input.setAttribute('aria-label','Search Apple Music by song or artist');
  input.placeholder='Search Apple Music';
  input.oninput=local;local();
  box.querySelector('form').onsubmit=async e=>{
    e.preventDefault();local();
    const query=input.value.trim();if(!query)return;
    const version=revision;status.textContent='Searching Apple Music…';
    try{
      const songs=await catalog(query);if(version!==revision)return;
      songs.forEach(row);status.textContent=results.children.length?'Choose a song to add.':'No songs found.';
    }catch{if(version===revision)status.textContent='Online search unavailable. Counter tracks are available offline.';}
  };
}
