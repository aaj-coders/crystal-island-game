import * as THREE from 'three';
import { createWorld, terrainHeight } from './world/VoxelWorld.js';
import { PlayerController } from './player/PlayerController.js';
import { UIManager } from './ui/UIManager.js';

const canvas=document.querySelector('#game-canvas');
const loading=document.querySelector('#loading');
if(!canvas)throw new Error('Game canvas was not found.');
const isMobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||window.matchMedia('(pointer: coarse)').matches;
const maxPixelRatio=isMobile?1.15:1.6;
const renderer=new THREE.WebGLRenderer({canvas,antialias:!isMobile,powerPreference:'high-performance',alpha:false,stencil:false,depth:true,preserveDrawingBuffer:false});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,maxPixelRatio));renderer.setSize(window.innerWidth,window.innerHeight,false);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.shadowMap.enabled=!isMobile;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.info.autoReset=true;
const scene=new THREE.Scene();scene.background=new THREE.Color('#a8cbd1');scene.fog=new THREE.FogExp2('#a8cbd1',.0028);
const camera=new THREE.PerspectiveCamera(64,window.innerWidth/window.innerHeight,.1,1200);camera.position.set(0,5.3,10);
const world=createWorld(scene);
const groundHeight=(x,z)=>Math.hypot(x,z)<6.6?1.21:terrainHeight(x,z);
const player=new PlayerController(scene,camera,canvas,groundHeight);
const ui=new UIManager();
let previous=performance.now(),frameId=0,disposed=false,frameTotal=0,frameCount=0,qualityCheckAt=previous;
let pixelRatio=Math.min(window.devicePixelRatio||1,maxPixelRatio);
function resize(){if(disposed)return;const w=Math.max(1,window.innerWidth),h=Math.max(1,window.innerHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
window.addEventListener('resize',resize,{passive:true});
function animate(now){if(disposed)return;frameId=requestAnimationFrame(animate);const frameMs=Math.min(now-previous,50),dt=frameMs/1000;previous=now;
  frameTotal+=frameMs;frameCount++;
  if(now-qualityCheckAt>2200&&frameCount>24){const avg=frameTotal/frameCount;const cap=Math.min(window.devicePixelRatio||1,maxPixelRatio);const next=avg>26?Math.max(.78,pixelRatio-.1):avg<17?Math.min(cap,pixelRatio+.05):pixelRatio;if(Math.abs(next-pixelRatio)>.015){pixelRatio=next;renderer.setPixelRatio(pixelRatio);renderer.setSize(window.innerWidth,window.innerHeight,false);}frameTotal=0;frameCount=0;qualityCheckAt=now;}
  player.update(dt);world.update(dt,player.position);renderer.render(scene,camera);
}
const resourceCounts={wood:0,stone:0,aether:0};
const resourceElements={wood:document.querySelector('#wood-count'),stone:document.querySelector('#stone-count'),aether:document.querySelector('#aether-count')};
const interactButton=document.querySelector('#mine-btn');
function interact(){
  const origin=player.position.clone().add(new THREE.Vector3(0,1.05,0));
  const direction=new THREE.Vector3(Math.sin(player.yaw),-.09,Math.cos(player.yaw)).normalize();
  const found=world.gather(origin,direction);
  if(!found){ui.showToast('NO RESOURCE IN RANGE — FACE A TREE OR ROCK');return;}
  resourceCounts[found.type]=(resourceCounts[found.type]||0)+found.amount;
  const el=resourceElements[found.type];if(el)el.textContent=String(resourceCounts[found.type]);
  ui.showToast(`+${found.amount} ${found.type.toUpperCase()}`);
}
interactButton?.addEventListener('click',interact);
loading?.remove();animate(previous);
function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frameId);window.removeEventListener('resize',resize);player.dispose();interactButton?.removeEventListener('click',interact);ui.dispose();world.dispose?.();renderer.dispose();}
window.addEventListener('pagehide',dispose,{once:true});
