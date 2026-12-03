import { directoryProjects } from './project-directory.js';
import { paintLabel } from './counter-paper.js';
import resumePdf from './resume/Leanne-Wang-Resume.pdf?inline';
import './recruiting.css';

function letterHeading(heading){
  const text=heading.textContent;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const label=document.createElement('span');
  label.className='visually-hidden';
  label.textContent=text;
  paintLabel(canvas,text,1.6,'#432e21',0);
  heading.replaceChildren(label,canvas);
}

export function setupRecruiting(projects){
  const dialog=document.querySelector('#recruit-paper');
  const open=document.querySelector('#recruit-open');
  const work=dialog.querySelector('#recruit-work');
  const resume=document.querySelector('#recruit-resume');
  const bio=document.querySelector('.tea-story-copy p').textContent.split('a certain way.')[0];
  dialog.querySelector('.recruit-about p').textContent='I’m Leanne. '+bio+'a certain way.';
  dialog.querySelectorAll('.recruit-about h1,.recruit-contact h2').forEach(letterHeading);
  const links=dialog.querySelector('.recruit-links');
  for(const source of document.querySelectorAll('#contact-view .contact-details a')){
    const link=source.cloneNode(true);
    const label=link.querySelector('strong');
    label.textContent=label.textContent.trim();
    links.append(link);
  }
  const viewResume=document.createElement('button');
  viewResume.type='button';
  viewResume.innerHTML= `<svg class="contact-stamp" aria-hidden="true" viewBox="0 0 48 50" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
    <path stroke-width="3.5" d="M4 29 4.5 9Q4 4 10 4L33 3.5 M37 4Q44 3.5 44 10L43.7 36 M43 40Q43 46 37 46L10 46Q4 46 4 40L4 34"/>
    <path stroke-width="2.6" d="M14 11 28 11 35 18 34.5 38 13.5 38ZM28 11 28 18 35 18M19 24 29 24M19 30 27 30"/>
  </svg><span><strong>Resume</strong><span>View resume ↗</span></span>`;
  links.append(viewResume);
  viewResume.onclick=()=>{
    resume.querySelector('img').src=document.querySelector('#resume-story img').src;
    resume.querySelector('a').href=resumePdf;
    resume.showModal();
  };
  resume.querySelector('button').onclick=()=>resume.close();

  const entries=[];
  open.onclick=()=>{
    dialog.showModal();
    for(const [title] of directoryProjects){
      const entry=projects.get(title);
      work.append(entry.root);
      entries.push(entry);
      entry.controller.select(true);
    }
    dialog.scrollTop=0;
  };
  dialog.querySelector('#recruit-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{
    const exit=document.querySelector('#sushi-story .paper-exit');
    for(const {root,controller} of entries.splice(0)){
      controller.stopDeck?.();
      controller.stop?.();
      controller.select(false);
      exit.before(root);
    }
    open.focus({preventScroll:true});
  });
  return dialog;
}
