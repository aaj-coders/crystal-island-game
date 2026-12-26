import * as THREE from 'three';
export class PlayerController{
  constructor(scene,camera,canvas){
    this.scene=scene;this.camera=camera;this.canvas=canvas;this.keys=new Set();this.velocity=new THREE.Vector3();this.position=new THREE.Vector3(0,1,4);this.yaw=0;this.pitch=-.12;this.jumpVelocity=0;this.grounded=true;this.joy={x:0,y:0};this.dragging=false;this.lastX=0;this.lastY=0;
    const bodyMat=new THREE.MeshStandardMaterial({color:'#d6e4d9',roughness:.72,flatShading:true});
    const accent=new THREE.MeshStandardMaterial({color:'#c27b46',roughness:.8,flatShading:true});
    this.group=new THREE.Group();scene.add(this.group);
    const torso=new THREE.Mesh(new THREE.BoxGeometry(.85,1.05,.48),bodyMat);torso.position.y=1.35;torso.castShadow=true;this.group.add(torso);
    const head=new THREE.Mesh(new THREE.BoxGeometry(.58,.58,.58),accent);head.position.y=2.18;head.castShadow=true;this.group.add(head);
    const pack=new THREE.Mesh(new THREE.BoxGeometry(.55,.75,.25),new THREE.MeshStandardMaterial({color:'#315b55',flatShading:true}));pack.position.set(0,1.45,-.34);this.group.add(pack);
    for(const x of [-.25,.25]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.25,.65,.3),accent);leg.position.set(x,.48,0);leg.castShadow=true;this.group.add(leg);}
    this.group.position.copy(this.position);
    this.onKeyDown=e=>{this.keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();};
    this.onKeyUp=e=>this.keys.delete(e.code);
    this.onPointerDown=e=>{if(e.target.closest('button,.panel'))return;this.dragging=true;this.lastX=e.clientX;this.lastY=e.clientY;};
    this.onPointerMove=e=>{if(!this.dragging)return;const dx=e.clientX-this.lastX,dy=e.clientY-this.lastY;this.lastX=e.clientX;this.lastY=e.clientY;this.yaw-=dx*.004;this.pitch=THREE.MathUtils.clamp(this.pitch-dy*.003,-.55,.35);};
    this.onPointerUp=()=>this.dragging=false;
    window.addEventListener('keydown',this.onKeyDown);window.addEventListener('keyup',this.onKeyUp);
    canvas.addEventListener('pointerdown',this.onPointerDown);window.addEventListener('pointermove',this.onPointerMove);window.addEventListener('pointerup',this.onPointerUp);
    this.setupJoystick();
    this.camera.position.set(0,4.5,9);this.camera.lookAt(this.position.x,this.position.y+1,this.position.z);
  }
  setupJoystick(){
    const zone=document.querySelector('#touch-zone'),base=document.querySelector('#stick-base'),knob=document.querySelector('#stick-knob');if(!zone||!base||!knob)return;
    const update=e=>{const r=base.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=r.width*.34,len=Math.hypot(dx,dy)||1;if(len>max){dx=dx/len*max;dy=dy/len*max;}this.joy.x=dx/max;this.joy.y=dy/max;knob.style.transform=`translate(${dx}px,${dy}px)`;};
    this.joyDown=e=>{e.preventDefault();base.setPointerCapture?.(e.pointerId);update(e);};this.joyMove=e=>{if(this.joyActive)update(e);};this.joyUp=()=>{this.joyActive=false;this.joy.x=0;this.joy.y=0;knob.style.transform='translate(0,0)';};
    base.addEventListener('pointerdown',e=>{this.joyActive=true;this.joyDown(e);});base.addEventListener('pointermove',this.joyMove);base.addEventListener('pointerup',this.joyUp);base.addEventListener('pointercancel',this.joyUp);
    document.querySelector('#jump-btn')?.addEventListener('click',()=>{if(this.grounded){this.jumpVelocity=7;this.grounded=false;}});
  }
  update(dt){
    const forward=(this.keys.has('KeyW')||this.keys.has('ArrowUp')?-1:0)+(this.keys.has('KeyS')||this.keys.has('ArrowDown')?1:0)-this.joy.y;
    const side=(this.keys.has('KeyD')||this.keys.has('ArrowRight')?1:0)-(this.keys.has('KeyA')||this.keys.has('ArrowLeft')?1:0)+this.joy.x;
    const input=new THREE.Vector3(side,0,forward);if(input.lengthSq()>1)input.normalize();
    const speed=this.keys.has('ShiftLeft')?9:5.5;
    const dir=new THREE.Vector3(Math.sin(this.yaw),0,Math.cos(this.yaw));
    const right=new THREE.Vector3(dir.z,0,-dir.x);
    this.position.addScaledVector(dir,-input.z*speed*dt);this.position.addScaledVector(right,input.x*speed*dt);
    this.position.x=THREE.MathUtils.clamp(this.position.x,-43,43);this.position.z=THREE.MathUtils.clamp(this.position.z,-43,43);
    if(this.keys.has('Space')&&this.grounded){this.jumpVelocity=7;this.grounded=false;}
    if(!this.grounded){this.jumpVelocity-=19*dt;this.position.y+=this.jumpVelocity*dt;if(this.position.y<=1){this.position.y=1;this.jumpVelocity=0;this.grounded=true;}}
    this.group.position.copy(this.position);this.group.rotation.y=this.yaw;
    const target=new THREE.Vector3(this.position.x+Math.sin(this.yaw)*8, this.position.y+4.2+this.pitch*3, this.position.z+Math.cos(this.yaw)*8);
    this.camera.position.lerp(target,1-Math.exp(-7*dt));this.camera.lookAt(this.position.x,this.position.y+1.1,this.position.z);
  }
  dispose(){window.removeEventListener('keydown',this.onKeyDown);window.removeEventListener('keyup',this.onKeyUp);this.canvas.removeEventListener('pointerdown',this.onPointerDown);window.removeEventListener('pointermove',this.onPointerMove);window.removeEventListener('pointerup',this.onPointerUp);}
}
