import {cabinet,productNames} from './cabinet.js';
import './style.css';
const images=import.meta.glob('./art/*.webp',{eager:true,import:'default'});
const art=id=>images['./art/'+id+'.webp'];

export function mountLuoriea(paper){
  const project=document.createElement('section');project.className='lu-project';project.hidden=true;
  project.innerHTML=`<header><h2 id="lu-title"><img alt="LuOriea Original Green" src="${art('logo')}"></h2><p>A tea packaging design that blends traditional Chinese tea culture with modern design, incorporating cultural symbols in a clean, contemporary style. It translates tea rituals into a modern visual language, using design to reconnect people with cultural heritage.</p></header>
  <figure><div class="lu-stage" tabindex="0" aria-label="Interactive tea cabinet"><button class="lu-back" hidden>← Cabinet</button></div>
  <figcaption aria-live="polite">Select a package to inspect it.</figcaption>
  <select aria-label="Choose packaging"><option value="-1">Cabinet</option></select></figure>
  <img class="lu-board" alt="Process — tea landscape and ceramics references, olive and ochre palette, pictograms and logo construction" src="${art('process')}">
  <img class="lu-board" alt="Packaging designs — carrier, cups, sachets, labels and unfolded carton layouts" src="${art('design')}">`;
  paper.querySelector('.paper-exit').before(project);
  const stage=project.querySelector('.lu-stage'),back=project.querySelector('button'),caption=project.querySelector('figcaption'),menu=project.querySelector('select');
  productNames.forEach((name,i)=>menu.add(new Option(name,String(i))));
  let view;
  function changed(i){
    menu.value=String(i);back.hidden=i<0;
    caption.textContent=i<0?'Select a package to inspect it.':productNames[i]+' · Drag left or right to rotate.';
  }
  back.onclick=()=>view?.select(-1);menu.onchange=()=>view?.select(Number(menu.value));
  stage.onkeydown=e=>{
    if(e.key==='Escape' && !back.hidden){e.stopPropagation();view?.select(-1);}
    if(!back.hidden && ['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();view?.rotate(e.key==='ArrowLeft'?-.23:.23);}
  };
  return {select(active){
    project.hidden=!active;paper.classList.toggle('has-lu',active);
    if(!active)return;
    paper.setAttribute('aria-labelledby','lu-title');
    if(!view){
      try{view=cabinet(stage,art,changed);}
      catch(error){console.error(error);stage.classList.add('lu-fallback');stage.style.backgroundImage='url('+art('mockups')+')';menu.hidden=true;caption.textContent='LuOriea packaging collection';}
    }else view.select(-1);
  }};
}
