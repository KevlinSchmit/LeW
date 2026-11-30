import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {ParametricGeometry} from 'three/addons/geometries/ParametricGeometry.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const products=[
  ['carrier','Tea clipboard',1.28,1.76,.085,-3.37,2.8],
  ['tall','Loose-leaf pouch',1.02,2.04,.36,-1.85,2.8],
  ['sachet','Kettle sachet',.98,1.02,.08,-.52,2.8],
  ['fan','Fan sachet',.98,1.02,.08,.68,2.8],
  ['tag','Tagged tea bag',.62,.90,.025,1.9,2.8],
  ['tote','Canvas tote',1.21,1.51,.25,-3.2,.28],
  ['tin','Tea tin',1.15,1.53,.83,-1.5,.28],
  ['wide','Window pouch',1.13,1.75,.33,.02,.28],
  ['carton','Presentation box',1.96,.9,.77,2,.28]
];
export const productNames=products.map(p=>p[1]);
const v=(x,y,z)=>new T.Vector3(x,y,z);
const surface=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.73,...extra});
function mesh(parent,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material);m.castShadow=true;m.receiveShadow=true;m.position.set(x,y,z);parent.add(m);return m;
}
function block(parent,w,h,d,mat,x,y,z,r=.035){
  return mesh(parent,new RoundedBoxGeometry(w,h,d,2,r),mat,x,y,z);
}
function strand(parent,points,r,material){
  const path=new T.CatmullRomCurve3(points.map(p=>v(...p)));
  return mesh(parent,new T.TubeGeometry(path,28,r,6,false),material);
}
function print(parent,w,h,z,mat,back=false){
  const m=mesh(parent,new T.PlaneGeometry(w,h),mat,0,0,z);if(back)m.rotation.y=Math.PI;
}
function panel(parent,material,shape,cols=36,rows=24){
  return mesh(parent,new ParametricGeometry((u,v,target)=>target.set(...shape(u,v)),cols,rows),material);
}
function pouchForm(group,id,w,h,d,printMat,texture){
  const laminate={clearcoat:1,clearcoatRoughness:.085,roughness:.26,ior:1.49,side:T.DoubleSide};
  const windowed=id==='wide'||id==='tall';
  const paper={roughness:.65,side:T.DoubleSide};
  const front=windowed ? new T.MeshPhysicalMaterial({...laminate,map:printMat(id).map})
    : surface('#ffffff',{...paper,map:printMat(id).map});
  const back=windowed ? new T.MeshPhysicalMaterial({...laminate,color:'#d5d0b7'})
    : surface('#ffffff',{...paper,map:printMat('fan').map});
  const film=new T.MeshPhysicalMaterial({color:'#f5f2dd',side:T.DoubleSide,transparent:true,opacity:.34,
    roughness:.07,clearcoat:1,clearcoatRoughness:.045,depthWrite:false});
  function shape(u,t,side){
    const a=u*2-1,b=t*2-1;
    const bulge=Math.pow(Math.max(0,1-a*a),.54)*Math.pow(Math.max(0,1-b*b),.65);
    const wrinkle=.014*Math.sin(a*17+b*9)*Math.pow(Math.abs(a),2)*Math.sin(t*Math.PI);
    const notch=.025*Math.exp(-Math.pow((t-.94)/.013,2))*a;
    return [a*w/2-notch,b*h/2,side*(.009+d*.5*bulge+wrinkle)];
  }

  const lo=id==='wide'?.22:.215,hi=id==='wide'?.48:.49;
  const bands=windowed?[[0,lo,front],[lo,hi,film],[hi,1,front]]:[[0,1,front]];
  for(const [v0,v1,mat] of bands){
    const face=panel(group,mat,(u,v)=>shape(u,v0+(v1-v0)*v,1));
    const uv=face.geometry.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setY(j,v0+(v1-v0)*uv.getY(j));
  }
  panel(group,back,(u,v)=>shape(1-u,v,-1));
  if(windowed){
    const contents=surface('#eee9c6',{map:texture('tea-leaves',2,1),roughness:1,side:T.DoubleSide});
    panel(group,contents,(u,v)=>{const [x,y,z]=shape(u,lo+(hi-lo)*v,1);return [x*.994,y,z-.016];});
  }
  const seam=surface('#c4bba1',{side:T.DoubleSide});
  for(const edge of [0,1]){
    panel(group,seam,(u,v)=>{const [x,y,z]=shape(edge,v,1);return [x,y,z*(2*u-1)];},2,32);
    panel(group,seam,(u,v)=>{const [x,y,z]=shape(u,edge,1);return [x,y,z*(2*v-1)];},32,2);
  }
}
function clothBag(group,w,h,d,printMat,texture){
  const weave=texture('linen',5,5,true);
  const fabric=surface('#7b8055',{bumpMap:weave,bumpScale:.013,side:T.DoubleSide});
  function body(u,v,side){
    const x=u*2-1;
    return [x*w*(.47+.025*v),h*(v-.5)-.036*Math.sin(Math.PI*u)*v,
      side*(d*.48*(1-.64*Math.abs(x)**4)+.023*Math.cos(x*14+v*3)*v*v)];
  }
  for(const sign of [-1,1]){
    const cloth=printMat('tote-print').clone();cloth.bumpMap=weave;cloth.bumpScale=.012;cloth.side=T.DoubleSide;
    panel(group,cloth,(u,v)=>body(sign===1?u:1-u,v,sign));
    const seam=surface('#a6a17a');for(const t of [.02,.97]){
      strand(group,Array.from({length:12},(_,i)=>{const p=body(i/11,t,sign);p[2]+=.005*sign;return p;}),.007,seam);
    }
    const bend=new T.CubicBezierCurve3(v(-w*.26,h*.42,sign*d*.53),v(-w*.29,h*.94,sign*d*.64),v(w*.3,h*.94,sign*d*.70),v(w*.26,h*.42,sign*d*.53));
    const strap=(u,t)=>{
      const p=bend.getPoint(t),dir=bend.getTangent(t),offset=(u-.5)*.082;
      return [p.x+offset*dir.y,p.y-offset*dir.x,p.z+.009*Math.sin(Math.PI*u)];
    };
    panel(group,fabric,strap,8,42);
    for(const edge of [.10,.9])strand(group,Array.from({length:22},(_,i)=>strap(edge,i/21)),.0025,seam);
  }
  for(const e of [0,1])panel(group,fabric,(u,v)=>{const [x,y,z]=body(e,v,1);return [x+(e?-.04:.04)*Math.sin(u*Math.PI),y,(2*u-1)*z];});
  block(group,w*.94,.025,d*.6,fabric,0,-h/2,0,.008);
}
function product(spec,printMat,texture){
  const [id,,w,h,d]=spec,group=new T.Group(),olive=surface('#828650'),cream=surface('#e8e0cc');
  const metal=surface('#dfddd0',{metalness:.88,roughness:.25,bumpMap:texture('brushing',2,4,true),bumpScale:.002});
  const pouch=['wide','tall','fan','sachet'].includes(id);
  if(pouch){pouchForm(group,id,w,h,d,printMat,texture);return group;}
  if(id==='tote'){clothBag(group,w,h,d,printMat,texture);return group;}
  if(id==='tag'){
    const paper=surface('#f5eee4',{map:texture('filter-paper'),bumpMap:texture('fiber',4,4,true),bumpScale:.008,transparent:true,opacity:.89,depthWrite:false});
    paper.side=T.DoubleSide;paper.opacity=.97;
    for(const face of [-1,1])panel(group,paper,(u,t)=>{
      const x=(u-.5)*(1-.47*Math.max(0,(t-.75)/.25))*w;
      const belly=Math.sin(Math.PI*u)*Math.sin(Math.PI*t);
      return [x,(t-.5)*h,face*(.002+d*belly)];
    },24,24);
    block(group,w*.51,.026,.007,cream,0,h*.475,.005,.003);
    strand(group,[[0,h*.48,0],[.12,.8,.04],[.39,.72,.08],[.49,.19,.1]],.012,cream);
    const label=block(group,.35,.4,.025,cream,.49,0,.1,.012);
    print(label,.34,.39,.015,printMat(id));return group;
  }
  const paperboard=surface('#ffffff',{map:texture('carton-edge'),roughness:.94,bumpMap:texture('fiber',2,2,true),bumpScale:.001});
  const bodyMat=id==='tin'?metal:id==='carton'?paperboard:cream;
  block(group,w,h,d,bodyMat,0,0,0,id==='tin'?.07:id==='carton'?.009:.025);
  if(id==='tin'){
    const sticker=printMat('tin-decal').clone();sticker.roughness=.84;
    const size=w*.87;
    const base=block(group,size+.012,size+.012,.006,cream,0,-.04,d/2+.002,.002);
    print(base,size,size,.0034,sticker);
    block(group,w+.045,.19,d+.045,metal,0,h/2-.075,0,.055);
    block(group,w+.025,.043,d+.025,metal,0,-h/2+.024,0,.017);
    for(const y of [h/2-.16,-h/2+.021])block(group,w+.072,.034,d+.07,metal,0,y,0,.016);
  }else if(id==='carrier'){
    print(group,w*.96,h*.96,d/2+.002,printMat('carrier-face'));
    print(group,w*.95,h*.93,-d/2-.002,printMat('carrier'),true);
    const z=d/2+.027,y=h/2-.035;
    block(group,w*.51,.048,.071,metal,0,y,z,.019);
    strand(group,[[-w*.24,y,z],[-w*.24,y-.09,z+.027],[0,y-.104,z+.031],[w*.24,y-.09,z+.027],[w*.24,y,z]],.009,metal);
  }else if(id==='carton'){
    print(group,w*.99,h*.99,d/2+.001,printMat('carton'));
    print(group,w*.98,h*.98,-d/2-.001,printMat('reverse'),true);
  }
  return group;
}
function decorate(shelf,texture){
  const oak=surface('#fbefdf',{map:texture('timber'),roughness:.66});
  for(const y of [.21,2.73,5.43])block(shelf,9.75,.14,1.48,oak,0,y,0,.012);
  for(const x of [-4.79,4.79]){
    for(const z of [-.60,.59]){
      const upright=block(shelf,5.49,.12,.13,oak,x,2.74,z,.01);
      upright.rotation.z=Math.PI/2;
    }
  }
  const ceramic=new T.MeshPhysicalMaterial({color:'#49582c',roughness:.24,clearcoat:1,clearcoatRoughness:.13}),stem=surface('#59633b');
  function vessel(x,y,size,mat){
    const profile=[[.23,0],[.29,.025],[.39,.39],[.38,.45],[.34,.45],[.31,.15],[.21,.07],[0,.07]];
    return mesh(shelf,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r*size,h*size)),32),mat,x,y,.02);
  }
  vessel(3.64,2.8,1.4,surface('#39382f',{roughness:.8}));
  const blade=surface('#b1c197',{map:texture('leaf-skin'),side:T.DoubleSide,roughness:.34});
  function leaf(x,y,z,length,width,angle,tilt){
    const leaf=panel(shelf,blade,(u,v)=>{
      const taper=Math.sin(Math.PI*u)**.88;
      return [u*length,(.055*Math.sin(u*Math.PI)-.038*Math.abs(2*v-1))*taper,(v-.5)*width*taper];
    },18,8);
    // Sample only the interior of the photographed leaf.
    const uv=leaf.geometry.attributes.uv;
    for(let j=0;j<uv.count;j++){const u=uv.getX(j);uv.setXY(j,.09+.82*u,.50+(uv.getY(j)-.5)*.66*Math.sin(u*Math.PI));}
    leaf.position.set(x,y,z);leaf.rotation.order='YXZ';leaf.rotation.y=angle;leaf.rotation.z=tilt;leaf.rotation.x=.72*Math.cos(angle);
  }
  for(let i=0;i<38;i++){
    const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a),y=3.45+(i%7)*.115;
    strand(shelf,[[3.64,3.36,0],[3.64+dx*.16,y+.08,dz*.12],[3.64+dx*.31,y+.18,dz*.28]],.011,stem);
    leaf(3.64+dx*.31,y+.18,dz*.28,.46+(i%4)*.05,.32+(i%3)*.035,-a,.1+.55*Math.sin(a));
  }
  vessel(3.99,.28,1.45,ceramic);
  mesh(shelf,new T.CylinderGeometry(.48,.48,.018,32),surface('#752d19',{roughness:.13}),3.99,.82,.02);
  const lemon=mesh(shelf,new T.CylinderGeometry(.21,.21,.038,44),[surface('#ecd168'),surface('#fff2cc',{map:texture('lemon')}),surface('#f4df91')],4.10,.841,.12);
  lemon.rotation.z=.035;
  const handle=mesh(shelf,new T.TorusGeometry(.22,.053,10,28),ceramic,4.49,.67,.02);
  handle.scale.x=.84;
  strand(shelf,[[-.89,2.88,.69],[-.48,2.88,.7],[.03,2.89,.68]],.035,ceramic);
  panel(shelf,new T.MeshPhysicalMaterial({color:'#516035',roughness:.22,clearcoat:1,side:T.DoubleSide}),(u,v)=>{
    const theta=u*Math.PI*2,r=.01+.99*v;
    return [.14+Math.cos(theta)*.22*r,2.828+.073*r*r,.68+Math.sin(theta)*.13*r];
  },32,10);
  leaf(.72,.32,.65,.63,.21,.12,.02);

}
export function cabinet(host,art,onSelection){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  host.prepend(renderer.domElement);
  const scene=new T.Scene();renderer.setClearColor(0x000000,0);
  const camera=new T.OrthographicCamera(),gallery=new T.Group(),shelf=new T.Group(),display=new T.Group();
  const loader=new T.TextureLoader(),maps=new Map();
  const draw=()=>renderer.render(scene,camera);
  function texture(id,x=1,y=1,data=false){
    const k=[id,x,y,data].join('/');
    if(!maps.has(k)){
      const map=loader.load(art(id),draw);
      map.colorSpace=data?T.NoColorSpace:T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
      map.repeat.set(x,y);map.anisotropy=renderer.capabilities.getMaxAnisotropy();maps.set(k,map);
    }return maps.get(k);
  }
  const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(room,.035).texture;scene.environmentIntensity=.56;room.dispose();pmrem.dispose();
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.89;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  scene.add(gallery,display);gallery.add(shelf);decorate(shelf,texture);
  scene.add(new T.HemisphereLight(0xfffaf1,0xb8b396,.68));
  const key=new T.DirectionalLight(0xfff3d9,1.9);key.position.set(-4,9,6);key.target.position.set(0,2,0);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:24});
  key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.009;key.shadow.bias=-.0002;scene.add(key,key.target);
  const prints=new Map();
  function printMat(id){
    if(!prints.has(id)){
      const map=loader.load(art(id),draw);map.colorSpace=T.SRGBColorSpace;map.anisotropy=renderer.capabilities.getMaxAnisotropy();
      prints.set(id,surface('#ffffff',{map}));
    }
    return prints.get(id);
  }
  const items=products.map((spec,i)=>{
    const obj=product(spec,printMat,texture);obj.position.set(spec[5],spec[6]+spec[3]/2,0);
    obj.rotation.y=i%2?-.09:.09;obj.userData.index=i;gallery.add(obj);return obj;
  });
  let selected=-1,copy,drag=null;
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);
    const half=selected<0?Math.max(3.11,5.17*h/w):Math.max(1.56,1.74*h/w);
    camera.left=-half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half;camera.near=.1;camera.far=80;
    const target=selected<0?2.76:.05;
    camera.position.set(selected<0?.7:0,target+(selected<0?3.2:2.4),16);camera.lookAt(0,target,0);camera.updateProjectionMatrix();draw();
  }
  function select(i){
    if(copy)display.remove(copy);copy=null;selected=i;gallery.visible=i<0;
    if(i>=0){copy=items[i].clone();copy.position.set(0,0,0);copy.rotation.y=-.23;display.add(copy);}
    onSelection(i);resize();
  }
  const ray=new T.Raycaster(),canvas=renderer.domElement;
  function hit(e){
    const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
    const obj=ray.intersectObjects(gallery.children,true)[0]?.object;
    for(let p=obj;p && p!==gallery;p=p.parent)if(p.userData.index!==undefined)return p.userData.index;
    return -1;
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    if(selected<0){const i=hit(e);if(i<0)return;select(i);}
    drag={x:e.clientX,yaw:copy.rotation.y,id:e.pointerId};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
  };
  canvas.onpointermove=e=>{
    if(drag?.id===e.pointerId && copy){copy.rotation.y=drag.yaw+(e.clientX-drag.x)*.014;draw();}
    else canvas.style.cursor=selected>=0?'grab':hit(e)>=0?'pointer':'default';
  };
  canvas.onlostpointercapture=()=>{drag=null;canvas.style.cursor=selected>=0?'grab':'default';};
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  return {select,rotate(d){if(copy){copy.rotation.y+=d;draw();}}};
}
