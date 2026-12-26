import * as THREE from 'three';
import { createWorld } from './world/VoxelWorld.js';
import { PlayerController } from './player/PlayerController.js';
import { UIManager } from './ui/UIManager.js';

const canvas = document.querySelector('#game-canvas');
const loading = document.querySelector('#loading');
if (!canvas) throw new Error('Game canvas was not found.');

const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.matchMedia('(pointer: coarse)').matches;
const maxPixelRatio = isMobile ? 1.2 : 1.65;
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobile,
  powerPreference: 'high-performance',
  alpha: false,
  stencil: false,
  depth: true,
  preserveDrawingBuffer: false
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = !isMobile;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9c9c5');
scene.fog = new THREE.FogExp2('#a9c9c5', 0.0085);
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 220);
camera.position.set(0, 4.5, 9);

const world = createWorld(scene);
const player = new PlayerController(scene, camera, canvas);
const ui = new UIManager();

let previous = performance.now();
let frameId = 0;
let disposed = false;
let frameTotal = 0;
let frameCount = 0;
let qualityCheckAt = previous;
let pixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);

function resize() {
  if (disposed) return;
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}
window.addEventListener('resize', resize, { passive: true });

function animate(now) {
  if (disposed) return;
  frameId = requestAnimationFrame(animate);
  const frameMs = Math.min(now - previous, 50);
  const dt = frameMs / 1000;
  previous = now;

  frameTotal += frameMs;
  frameCount++;
  if (now - qualityCheckAt > 2200 && frameCount > 24) {
    const average = frameTotal / frameCount;
    const nextRatio = average > 26
      ? Math.max(0.8, pixelRatio - 0.1)
      : average < 17
        ? Math.min(Math.min(window.devicePixelRatio || 1, maxPixelRatio), pixelRatio + 0.05)
        : pixelRatio;
    if (Math.abs(nextRatio - pixelRatio) > 0.015) {
      pixelRatio = nextRatio;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    }
    frameTotal = 0;
    frameCount = 0;
    qualityCheckAt = now;
  }

  player.update(dt);
  world.update(dt);
  renderer.render(scene, camera);
}
loading?.remove();
animate(previous);

function dispose() {
  if (disposed) return;
  disposed = true;
  cancelAnimationFrame(frameId);
  window.removeEventListener('resize', resize);
  player.dispose();
  ui.dispose();
  world.dispose?.();
  renderer.dispose();
}
window.addEventListener('pagehide', dispose, { once: true });
