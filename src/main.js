import * as THREE from 'three';
import { createWorld } from './world/VoxelWorld.js';
import { PlayerController } from './player/PlayerController.js';
import { UIManager } from './ui/UIManager.js';

const canvas = document.querySelector('#game-canvas');
const loading = document.querySelector('#loading');
if (!canvas) throw new Error('Game canvas was not found.');

const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fc6c0');
scene.fog = new THREE.Fog('#9fc6c0', 38, 105);
const camera = new THREE.PerspectiveCamera(62, window.innerWidth/window.innerHeight, .1, 180);
const world = createWorld(scene);
const player = new PlayerController(scene, camera, canvas);
const ui = new UIManager();

let previous = performance.now();
let frameId = 0;
let disposed = false;
function resize(){
  if(disposed) return;
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  camera.aspect = w/h; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setSize(w,h,false);
}
window.addEventListener('resize', resize, {passive:true});
function animate(now){
  if(disposed) return;
  frameId = requestAnimationFrame(animate);
  const dt = Math.min((now-previous)/1000, .05); previous=now;
  player.update(dt);
  world.update(dt);
  renderer.render(scene,camera);
}
loading?.remove();
animate(previous);

window.addEventListener('pagehide', () => {
  disposed = true; cancelAnimationFrame(frameId);
  player.dispose(); ui.dispose(); renderer.dispose();
  window.removeEventListener('resize',resize);
},{once:true});
