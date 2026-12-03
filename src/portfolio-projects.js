import {mountLuoriea} from './luoriea/project.js';
import {mountTrackKit} from './trackkit/project.js';
import { mountSoundscape } from './soundscape/project.js';
import { mountBlueCatch } from './bluecatch/project.js';
import { mountRemy } from './remy/project.js';
import { mountSynchroNook } from './synchronook/project.js';
import { mountDuoMart } from './duomart/project.js';

// The booklet and recruiting paper share each project's DOM, media and controls.
export function createPortfolioProjects(sounds,playback){
  const paper=document.querySelector('#sushi-story article');
  const exit=paper.querySelector('.paper-exit');
  const mounts=new Map([
    ['DuoMart',mountDuoMart], ['SynchroNook',mountSynchroNook], ['Remy',mountRemy],
    ['BlueCatch',mountBlueCatch], ['LuOriea',mountLuoriea],
    ['Soundscape Visualizer',paper=>mountSoundscape(paper,sounds)],
    ['Track Kit',paper=>mountTrackKit(paper,playback)],
  ]);
  const mounted=new Map();
  return {get(title){
    if(!mounts.has(title))return;
    if(!mounted.has(title)){
      const controller=mounts.get(title)(paper);
      mounted.set(title,{controller,root:exit.previousElementSibling});
    }
    return mounted.get(title);
  }};
}
