import * as THREE from 'three';
import { createWorld } from './world/VoxelWorld.js';
import { PlayerController } from './player/PlayerController.js';
import { UIManager } from './ui/UIManager.js';

const canvas = document.querySelector('#game-canvas');
const loading = document.querySelector('#loading');
if (!canvas) throw new Error('Game canvas was not found.');

const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.matchMedia('(pointer: coarse)').matches;
const maxPixelRatio = isMobile ? 1.2 : 1.5;
const renderer = new THREE.WebGLRenderer({canvas, antialias:!isMobile, powerPreference:'high-performance', alpha:false});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight, false);
// Real-time shadows are expensive on mobile GPUs; keep them for desktop only for now.
renderer.shadowMap.enabled = !isMobile;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
let currentPixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
let frameSampleTotal = 0, frameSampleCount = 0, lastQualityAdjust = performance.now();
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
  currentPixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
  renderer.setPixelRatio(currentPixelRatio);
  renderer.setSize(w,h,false);
}
window.addEventListener('resize', resize, {passive:true});
function animate(now){
  if(disposed) return;
  frameId = requestAnimationFrame(animate);
  const frameMs = now - previous;
  const dt = Math.min(frameMs/1000, .05); previous=now;
  frameSampleTotal += frameMs; frameSampleCount++;
  if (now - lastQualityAdjust > 1800 && frameSampleCount > 20) {
    const averageFrameMs = frameSampleTotal / frameSampleCount;
    const targetRatio = averageFrameMs > 25 ? Math.max(0.8, currentPixelRatio - 0.15)
      : averageFrameMs < 17 ? Math.min(Math.min(window.devicePixelRatio || 1, maxPixelRatio), currentPixelRatio + 0.05)
      : currentPixelRatio;
    if (Math.abs(targetRatio - currentPixelRatio) > 0.02) {
      currentPixelRatio = targetRatio;
      renderer.setPixelRatio(currentPixelRatio);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    }
    frameSampleTotal = 0; frameSampleCount = 0; lastQualityAdjust = now;
  }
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
