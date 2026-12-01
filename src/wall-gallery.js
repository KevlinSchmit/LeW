import * as THREE from 'three';
import walnutGrain from './walnut-grain.jpg?inline';

const images = import.meta.glob('./wall-art/*.jpg', { eager: true, import: 'default', query: '?inline' });
// Widths are in room units. The original aspect ratio determines each hanging height.
const works = [
  ['round', 'Round portrait', 7.05, 5.45, 4.1, 1, .55],
  ['restful', 'A Restful Feeling', -9.8, 10.95, 5.6, 1938/1280, .97],
  ['totora', 'Totora', -16.8, 5.55, 4.05, 8056/8547, .70],
  ['spread', 'Illustrated book spread', 16.1, 5.4, 3.85, 1.6, .89],
  ['tea-drops', 'TeaDrops', -22.2, 5.4, 3.15, 1622/1984, .62],
  ['instruments', 'Instrument still life', -23.45, 11.0, 4.8, 1786/1268, .91],
  ['jazz-panels', 'Jazz panels', -16.4, 11.0, 4.65, 1633/831, .92],
  ['painted-portrait', 'Painted portrait', 8.1, 11.0, 5.6, 4630/2595, .78],
  ['red-canvas', 'Red canvas', 14.1, 11.0, 4.45, 1575/1180, .60],
  ['yearbook', 'Yearbook', 19.4, 11.15, 2.65, 4167/5893, .65],
];

function frameGeometry(width,height,round,border) {
  // Cross section from the recessed sight edge to the rounded outer shoulder.
  const profile = [[0,-.012],[0,.038],[.09,.063],[.16,.064],[.20,.044],
    [.29,.044],[.58,.094],[.82,.109],[.94,.106],[1,.086],[1,-.08]];
  const vertices=[], uvs=[], indices=[];
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const rails=round ? 1 : 4;
  const steps=round ? 128 : 1;
  for(let rail=0;rail<rails;rail++){
    const [ax,ay]=corners[rail], [bx,by]=corners[(rail+1)%4];
    const length=round ? Math.PI*width : rail%2 ? height : width;
    const start=vertices.length/3;
    for(let i=0;i<=steps;i++){
      const t=i/steps, angle=t*Math.PI*2;
      for(const [fraction,z] of profile){
        const offset=fraction*border;
        const x=round ? Math.cos(angle) : THREE.MathUtils.lerp(ax,bx,t);
        const y=round ? Math.sin(angle) : THREE.MathUtils.lerp(ay,by,t);
        vertices.push(x*(width/2+offset),y*(height/2+offset),z);
        uvs.push(t*length/3.2+rail*.31,.12+fraction*.64+rail*.05);
      }
    }
    for(let i=0;i<steps;i++)for(let j=0;j<profile.length-1;j++){
      const a=start+i*profile.length+j, next=a+profile.length;
      indices.push(a,a+1,next,next,a+1,next+1);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function hangWallGallery(wall) {
  const loader = new THREE.TextureLoader();
  const grain = loader.load(walnutGrain);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.wrapS = THREE.MirroredRepeatWrapping;
  grain.anisotropy = 4;
  const edge = new THREE.MeshPhysicalMaterial({
    map:grain, bumpMap:grain, bumpScale:.003, roughness:.52,
    clearcoat:.21, clearcoatRoughness:.48,
  });
  for (const [id, title, x, y, width, ratio, roughness] of works) {
    const height = width / ratio;
    const round = id === 'round';
    const mount = new THREE.Group();
    mount.name = title;
    const border = .18;
    mount.userData.artSize = {width:width+2*border, height:height+2*border};
    mount.position.set(x, y, .18);
    wall.add(mount);
    const frame = new THREE.Mesh(frameGeometry(width,height,round,border),edge);
    mount.add(frame);
    const map = loader.load(images['./wall-art/'+id+'.jpg']);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const material = new THREE.MeshStandardMaterial({
      map, roughness, emissive:0xffffff, emissiveMap:map, emissiveIntensity:.56,
      bumpMap:map, bumpScale:round ? .016 : id === 'restful' ? .012 : .0015,
    });
    const geometry = round ? new THREE.CircleGeometry(width/2,96) : new THREE.PlaneGeometry(width,height);
    const face = new THREE.Mesh(geometry,material);
    mount.add(face);
  }
}

export function createArtFocus(camera, reducedMotion, onReturn) {
  const close = new THREE.PerspectiveCamera();
  const origin = new THREE.PerspectiveCamera();
  const normal = new THREE.Vector3();
  let work, progress = 0, direction = 1;
  return {
    get active() { return Boolean(work); },
    get focusAmount() { return THREE.MathUtils.smootherstep(progress,0,1); },
    begin(selected) {
      work = selected;
      origin.copy(camera, false);
      progress = 0;
      direction = 1;
    },
    leave() { direction = -1; },
    update(dt) {
      const {width,height} = work.userData.artSize;
      const distance = .58*Math.max(height,width/camera.aspect)/Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
      work.getWorldPosition(close.position);
      work.getWorldQuaternion(close.quaternion);
      normal.set(0,0,1).applyQuaternion(close.quaternion);
      close.position.addScaledVector(normal,distance);
      progress = THREE.MathUtils.clamp(progress + direction*(reducedMotion ? 1 : dt/.95),0,1);
      const t = THREE.MathUtils.smootherstep(progress,0,1);
      camera.position.lerpVectors(origin.position,close.position,t);
      camera.position.y += 3*Math.sin(Math.PI*t);
      camera.quaternion.slerpQuaternions(origin.quaternion,close.quaternion,t);
      camera.updateMatrixWorld();
      if (direction < 0 && progress === 0) {
        work = undefined;
        onReturn();
      }
    }
  };
}
