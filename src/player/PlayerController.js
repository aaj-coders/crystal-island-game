import * as THREE from 'three';

export class PlayerController {
  constructor(scene, camera, canvas, getGroundHeight) {
    this.scene=scene; this.camera=camera; this.canvas=canvas; this.getGroundHeight=getGroundHeight;
    this.keys=new Set(); this.position=new THREE.Vector3(0,1.24,4); this.yaw=0; this.pitch=-0.12;
    this.jumpVelocity=0; this.grounded=true; this.joy={x:0,y:0}; this.joyActive=false; this.joyPointerId=null;
    this.lookActive=false; this.lastLookX=0; this.lastLookY=0; this.walkPhase=0; this.moveAmount=0;
    this.group=new THREE.Group(); this.group.name='RiftRunner_Character'; scene.add(this.group);
    const armor=new THREE.MeshStandardMaterial({color:'#d5e4dc',roughness:.48,metalness:.12});
    const dark=new THREE.MeshStandardMaterial({color:'#263b43',roughness:.62,metalness:.25});
    const accent=new THREE.MeshStandardMaterial({color:'#e19a53',roughness:.38,metalness:.18,emissive:'#54230b',emissiveIntensity:.18});
    const glow=new THREE.MeshStandardMaterial({color:'#79f1df',roughness:.22,metalness:.35,emissive:'#168d88',emissiveIntensity:1.1});
    const skin=new THREE.MeshStandardMaterial({color:'#b87951',roughness:.82});
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.39,.55,4,8),armor); torso.position.y=1.36; torso.castShadow=true; this.group.add(torso);
    const chest=new THREE.Mesh(new THREE.BoxGeometry(.58,.38,.12),dark); chest.position.set(0,1.48,.34); this.group.add(chest);
    const core=new THREE.Mesh(new THREE.OctahedronGeometry(.13,0),glow); core.position.set(0,1.5,.42); this.group.add(core);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.29,12,10),skin); head.position.y=2.12; head.castShadow=true; this.group.add(head);
    const helmet=new THREE.Mesh(new THREE.SphereGeometry(.32,12,8,0,Math.PI*2,0,Math.PI*.58),dark); helmet.position.y=2.2; helmet.castShadow=true; this.group.add(helmet);
    const visor=new THREE.Mesh(new THREE.BoxGeometry(.43,.12,.08),glow); visor.position.set(0,2.16,.27); this.group.add(visor);
    const pack=new THREE.Mesh(new THREE.BoxGeometry(.52,.66,.27),dark); pack.position.set(0,1.42,-.36); pack.castShadow=true; this.group.add(pack);
    const packLight=new THREE.Mesh(new THREE.BoxGeometry(.28,.08,.04),glow); packLight.position.set(0,1.55,-.51); this.group.add(packLight);
    this.limbs=[];
    for(const side of [-1,1]){
      const armPivot=new THREE.Group(); armPivot.position.set(side*.48,1.66,0); this.group.add(armPivot);
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.48,3,6),armor); arm.position.y=-.34; arm.castShadow=true; armPivot.add(arm);
      const glove=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),dark); glove.position.y=-.68; armPivot.add(glove);
      this.limbs.push({pivot:armPivot,phase:side===-1?0:Math.PI});
      const legPivot=new THREE.Group(); legPivot.position.set(side*.22,.78,0); this.group.add(legPivot);
      const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.16,.48,3,6),dark); leg.position.y=-.31; leg.castShadow=true; legPivot.add(leg);
      const boot=new THREE.Mesh(new THREE.BoxGeometry(.34,.18,.46),accent); boot.position.set(0,-.62,.09); legPivot.add(boot);
      this.limbs.push({pivot:legPivot,phase:side===-1?Math.PI:0});
    }
    this.group.position.copy(this.position);
    this.onKeyDown=e=>{this.keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();};
    this.onKeyUp=e=>this.keys.delete(e.code);
    this.onCanvasPointerDown=e=>{if(e.target.closest('button,.panel,#stick-base'))return;this.lookActive=true;this.lastLookX=e.clientX;this.lastLookY=e.clientY;};
    this.onLookMove=e=>{if(!this.lookActive)return;const dx=e.clientX-this.lastLookX,dy=e.clientY-this.lastLookY;this.lastLookX=e.clientX;this.lastLookY=e.clientY;this.yaw-=dx*.004;this.pitch=THREE.MathUtils.clamp(this.pitch-dy*.003,-.58,.32);};
    this.onLookEnd=()=>{this.lookActive=false;};
    window.addEventListener('keydown',this.onKeyDown); window.addEventListener('keyup',this.onKeyUp);
    canvas.addEventListener('pointerdown',this.onCanvasPointerDown); window.addEventListener('pointermove',this.onLookMove);
    window.addEventListener('pointerup',this.onLookEnd); window.addEventListener('pointercancel',this.onLookEnd);
    this.setupJoystick(); this.camera.position.set(0,5.3,-5); this.camera.lookAt(0,1.5,0);
  }
  setupJoystick(){
    const base=document.querySelector('#stick-base'),knob=document.querySelector('#stick-knob'); if(!base||!knob)return;
    const update=e=>{const r=base.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=Math.max(1,Math.min(r.width,r.height)*.34),len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max;}this.joy.x=THREE.MathUtils.clamp(dx/max,-1,1);this.joy.y=THREE.MathUtils.clamp(dy/max,-1,1);knob.style.transform=`translate3d(${dx}px,${dy}px,0)`;};
    this.onJoyDown=e=>{e.preventDefault();e.stopPropagation();this.joyActive=true;this.joyPointerId=e.pointerId;try{base.setPointerCapture(e.pointerId);}catch{}update(e);};
    this.onJoyMove=e=>{if(!this.joyActive||e.pointerId!==this.joyPointerId)return;e.preventDefault();update(e);};
    this.onJoyUp=e=>{if(e&&this.joyPointerId!==null&&e.pointerId!==this.joyPointerId)return;this.joyActive=false;this.joyPointerId=null;this.joy.x=0;this.joy.y=0;knob.style.transform='translate3d(0,0,0)';};
    base.addEventListener('pointerdown',this.onJoyDown,{passive:false}); window.addEventListener('pointermove',this.onJoyMove,{passive:false});
    window.addEventListener('pointerup',this.onJoyUp); window.addEventListener('pointercancel',this.onJoyUp); base.addEventListener('lostpointercapture',this.onJoyUp);
    this.onJumpClick=()=>{if(this.grounded){this.jumpVelocity=7;this.grounded=false;}};
    document.querySelector('#jump-btn')?.addEventListener('click',this.onJumpClick);
    this.joystickBase=base; this.joystickKnob=knob;
  }
  update(dt){
    const forward=(this.keys.has('KeyW')||this.keys.has('ArrowUp')?-1:0)+(this.keys.has('KeyS')||this.keys.has('ArrowDown')?1:0)-this.joy.y;
    const side=(this.keys.has('KeyD')||this.keys.has('ArrowRight')?1:0)-(this.keys.has('KeyA')||this.keys.has('ArrowLeft')?1:0)+this.joy.x;
    const input=new THREE.Vector3(side,0,forward); if(input.lengthSq()>1)input.normalize();
    const moving=input.lengthSq()>.015, speed=this.keys.has('ShiftLeft')?9:5.8;
    // Avatar front is local +Z; camera stays behind this forward axis.
    const direction=new THREE.Vector3(Math.sin(this.yaw),0,Math.cos(this.yaw));
    const right=new THREE.Vector3(direction.z,0,-direction.x);
    this.position.addScaledVector(direction,-input.z*speed*dt);
    this.position.addScaledVector(right,input.x*speed*dt);
    const ground=this.getGroundHeight(this.position.x,this.position.z);
    if(this.keys.has('Space')&&this.grounded){this.jumpVelocity=7;this.grounded=false;}
    if(!this.grounded){this.jumpVelocity-=19*dt;this.position.y+=this.jumpVelocity*dt;if(this.position.y<ground){this.position.y=ground;this.jumpVelocity=0;this.grounded=true;}}
    else this.position.y=ground;
    this.moveAmount=THREE.MathUtils.damp(this.moveAmount,moving?1:0,10,dt); this.walkPhase+=dt*(moving?10:2);
    for(const limb of this.limbs)limb.pivot.rotation.x=Math.sin(this.walkPhase+limb.phase)*.48*this.moveAmount;
    this.group.position.copy(this.position); this.group.rotation.y=this.yaw;
    // The old camera offset was +forward, putting the camera in front of the avatar.
    const distance=9.2;
    const target=new THREE.Vector3(this.position.x-Math.sin(this.yaw)*distance,this.position.y+4.7+this.pitch*3.4,this.position.z-Math.cos(this.yaw)*distance);
    this.camera.position.lerp(target,1-Math.exp(-5.5*dt));
    this.camera.lookAt(this.position.x,this.position.y+1.15,this.position.z);
  }
  dispose(){
    window.removeEventListener('keydown',this.onKeyDown); window.removeEventListener('keyup',this.onKeyUp);
    this.canvas.removeEventListener('pointerdown',this.onCanvasPointerDown);
    window.removeEventListener('pointermove',this.onLookMove); window.removeEventListener('pointerup',this.onLookEnd); window.removeEventListener('pointercancel',this.onLookEnd);
    this.joystickBase?.removeEventListener('pointerdown',this.onJoyDown);
    window.removeEventListener('pointermove',this.onJoyMove); window.removeEventListener('pointerup',this.onJoyUp); window.removeEventListener('pointercancel',this.onJoyUp);
    this.joystickBase?.removeEventListener('lostpointercapture',this.onJoyUp);
    document.querySelector('#jump-btn')?.removeEventListener('click',this.onJumpClick);
  }
}
