import * as THREE from 'three';
import {drawMenuInk, menuInkWidth} from './menu-lettering.js';

export const directoryProjects = [
  ['DuoMart','DuoMart','Find an outfit in a pop-up shop and scan the tags to learn French clothing words.'],
  ['SynchroNook','SynchroNook x Telemidi','A quiet music nook lets students play together from separate rooms through Telemidi.'],
  ['Remy','Remy x Replit','A camera follows your cutting board while a cooking coach guides each cut. Built in Replit.'],
  ['BlueCatch','BlueCatch','A camera lure spots protected marine animals and retracts its hooks before they bite.'],
  ['Soundscape Visualizer','Soundscape Visualizer','Children with hearing loss can see birdsong, rustling leaves and streams as moving patterns.'],
  ['Track Kit','Track Kit','A listening journal for favorite songs and everyday moods, with crayons and playable record stickers.'],
  ['LuOriea','LuOriea','Fans, tea leaves and lidded cups bring Chinese tea rituals to a collection of tins and sachets.'],
];
const stickerUrls=import.meta.glob('./directory-art/*.webp',{eager:true,query:'?inline',import:'default'});
const ink='#2e251e', red='#824533';
const width=512,height=400;
const printDensity=3;

function printFace(canvas,stock,index,art){
  const ctx=canvas.getContext('2d');
  ctx.setTransform(printDensity,0,0,printDensity,0,0);
  ctx.drawImage(stock,0,0,width,height);
  const small=size=>{ctx.font=size+'px "Tea Story Handwriting"';ctx.fillStyle=ink;};
  const entry=directoryProjects[index];
  if(entry){
    small(21);
    ctx.fillText('Directory',34,30);
    ctx.textAlign='right';ctx.fillText((index+1)+' / 7',478,30);ctx.textAlign='left';
    if(art){
      const scale=Math.min(308/art.width,114/art.height);
      ctx.drawImage(art,(width-art.width*scale)/2,35+(114-art.height*scale)/2,art.width*scale,art.height*scale);
    }
    ctx.strokeStyle=ink;
    drawMenuInk(ctx,entry[1],35,153,Math.min(1.48,439/menuInkWidth(entry[1])));
    small(32);
    let line='',y=229;
    for(const word of entry[2].split(' ')){
      const next=line?line+' '+word:word;
      if(line && ctx.measureText(next).width>446){ctx.fillText(line,35,y);line=word;y+=38;}
      else line=next;
    }
    ctx.fillText(line,35,y);
    small(26);ctx.fillStyle=red;
    ctx.fillText('View project',35,349);
    ctx.fillRect(35,354,ctx.measureText('View project').width,1);
  }
  small(21);
  if(index%2===0){
    if(index>0)ctx.fillText('< Previous',32,387);
  }else{
    if(index<6){ctx.textAlign='right';ctx.fillText('Next >',480,387);ctx.textAlign='left';}
    ctx.fillText('Back to Explore',33,387);
  }
}

// Each sheet has two printed faces on a single hinge in the original menu's coordinates.
export function createProjectDirectory(book,stock,{hingeX,paperCut,pageWidth,pageHeight,openFront,openBack},sounds,openProject,close){
  const binding=new THREE.Group();
  binding.name='Directory leaves';
  binding.position.set(hingeX,paperCut+.060,0);
  binding.visible=false;
  book.add(binding);
  const leaves=[],faces=[],prints=[];
  const lastSpread=Math.floor((directoryProjects.length-1)/2);
  let spread=0,turn=null,enabled=false;
  function face(leaf,index,back){
    const canvas=document.createElement('canvas');
    canvas.width=width*printDensity;canvas.height=height*printDensity;
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    const material=new THREE.MeshStandardMaterial({map:texture,roughness:.95,emissiveMap:texture,emissive:0xc8b18e,emissiveIntensity:.29});
    const geom=new THREE.PlaneGeometry(pageWidth-.10,pageHeight-.09,24,6);
    geom.rotateX(-Math.PI/2);
    if(back)geom.rotateZ(Math.PI);
    geom.translate(pageWidth/2+.018,back?-.002:.002,0);
    const pos=geom.attributes.position,curved=pos.clone();
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),u=x/pageWidth;
      curved.setXYZ(i,x-.16*u**3,pos.getY(i)+.51*u*u,pos.getZ(i));
    }
    geom.morphAttributes.position=[curved];
    const mesh=new THREE.Mesh(geom,material);
    mesh.userData.directoryIndex=index;
    leaf.add(mesh);faces.push(mesh);
    prints.push({canvas,texture,index});
  }
  for(let i=0;i<=lastSpread+1;i++){
    const leaf=new THREE.Group();binding.add(leaf);leaves.push(leaf);
    if(i>0)face(leaf,2*i-1,false);
    if(i<=lastSpread)face(leaf,2*i,true);
  }
  function pose(){
    for(const [i,leaf] of leaves.entries()){
      leaf.visible=true;
      const left=i<=spread;
      leaf.rotation.z=left?openFront:openBack;
      leaf.position.y=.006*(left?i:leaves.length-i);
      leaf.children.forEach(mesh=>{mesh.morphTargetInfluences[0]=0;});
    }
    binding.updateWorldMatrix(true,true);
  }
  const fontReady=document.fonts.load('32px "Tea Story Handwriting"');
  async function preparePrint({canvas,texture,index}){
    const url=stickerUrls['./directory-art/'+index+'.webp'];
    const image=url ? new Image() : null;
    if(image)image.src=url;
    await Promise.all([fontReady,image?.decode()]);
    printFace(canvas,stock,index,image);
    texture.needsUpdate=true;
  }
  const ready=Promise.all(prints.map(preparePrint));

  function openingPose(angle,bend,backAngle){
    binding.visible=true;
    leaves.forEach((leaf,i)=>{
      leaf.visible=i<2;
      leaf.rotation.z=i===0?angle:backAngle;
      leaf.position.y=i===0?0:.006*(leaves.length-i);
      for(const mesh of leaf.children)mesh.morphTargetInfluences[0]=i===0?bend:0;
    });
  }
  function flip(step){
    const dest=spread+step;
    if(!enabled||turn||dest<0||dest>lastSpread)return false;
    turn={dest,step,i:Math.max(spread,dest),time:0};sounds.play('pageSoft',.50);
    return true;
  }
  function update(dt){
    if(!turn)return false;
    turn.time+=dt;
    const t=Math.min(1,turn.time/(matchMedia('(prefers-reduced-motion: reduce)').matches?.08:.62));
    const eased=t*t*(3-2*t),progress=turn.step>0?eased:1-eased;
    const leaf=leaves[turn.i];
    leaf.rotation.z=THREE.MathUtils.lerp(openBack,openFront,progress);
    leaf.position.y=.006*THREE.MathUtils.lerp(leaves.length-turn.i,turn.i,progress);
    leaf.children.forEach(m=>{m.morphTargetInfluences[0]=Math.sin(Math.PI*progress);});
    if(t===1){spread=turn.dest;turn=null;pose();}
    return true;
  }
  function actionAt(ray){
    if(!enabled||turn)return null;
    const hit=ray.intersectObjects(faces,false)[0];
    if(!hit)return null;
    const i=hit.object.userData.directoryIndex,x=hit.uv.x*width,y=(1-hit.uv.y)*height;
    if(i%2===1 && x<240 && y>362)return close;
    if(directoryProjects[i] && x<225 && y>315 && y<363)return ()=>openProject(directoryProjects[i][0]);
    if(i%2===0 && spread>0)return ()=>flip(-1);
    if(i%2===1 && spread<lastSpread)return ()=>flip(1);
    return null;
  }
  return {
    ready,openingPose,
    show(reset=false){if(reset)spread=0;enabled=true;binding.visible=true;pose();},
    hide(){enabled=false;binding.visible=false;turn=null;},
    actionAt,flip,update,
    openSide(side){const item=directoryProjects[spread*2+side];if(enabled&&!turn&&item)openProject(item[0]);},
  };
}
