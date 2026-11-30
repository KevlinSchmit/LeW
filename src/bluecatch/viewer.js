import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildRod } from './rod.js';

export function createRodViewer(host) {
  const renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = generator.fromScene(room, .02).texture;
  generator.dispose();
  room.dispose();
  scene.add(new THREE.HemisphereLight(0xecf8ff,0x597778,1.5));
  const light = new THREE.DirectionalLight(0xffffff,2.4);
  light.position.set(-3,5,8);
  scene.add(light);
  const rod = buildRod();
  scene.add(rod);
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,150);
  const controls = new OrbitControls(camera,renderer.domElement);
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.5;
  controls.enablePan = false;
  controls.enableZoom = false;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  let selected = rod;
  function draw() {renderer.render(scene,camera);}
  function fit() {
    const {clientWidth:w,clientHeight:h} = host;
    if (!w || !h) return;
    const aspect = w/h;
    const padding = selected === rod ? .59 : .65;
    const half = Math.max(size.y,size.x/aspect,size.z/aspect)*padding;
    camera.left=-half*aspect;camera.right=half*aspect;
    camera.top=half;camera.bottom=-half;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    draw();
  }
  function focus(name) {
    selected = rod.getObjectByName(name) || rod;
    const bounds = new THREE.Box3().setFromObject(selected,true);
    bounds.getSize(size);bounds.getCenter(center);
    camera.position.copy(center).add(new THREE.Vector3(0,0,36));
    controls.target.copy(center);
    controls.update();
    fit();
  }
  controls.addEventListener('change',draw);
  const resize = new ResizeObserver(fit);
  resize.observe(host);
  focus('');
  let lastTime;
  function rotate(time) {
    const dt = lastTime === undefined ? 0 : Math.min((time-lastTime)/1000,.1);
    lastTime = time;
    controls.update(dt);
  }
  function setVisible(visible) {
    lastTime = undefined;
    renderer.setAnimationLoop(visible ? rotate : null);
  }
  return {focus,setVisible};
}
