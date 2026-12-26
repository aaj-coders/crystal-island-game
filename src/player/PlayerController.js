import * as THREE from 'three';

export class PlayerController {
  constructor(scene, camera, canvas) {
    this.scene = scene;
    this.camera = camera;
    this.canvas = canvas;
    this.keys = new Set();
    this.position = new THREE.Vector3(0, 1, 4);
    this.yaw = 0;
    this.pitch = -0.12;
    this.jumpVelocity = 0;
    this.grounded = true;
    this.joy = { x: 0, y: 0 };
    this.joyActive = false;
    this.joyPointerId = null;
    this.lookActive = false;
    this.lastLookX = 0;
    this.lastLookY = 0;

    const bodyMat = new THREE.MeshStandardMaterial({ color: '#d6e4d9', roughness: .72, flatShading: true });
    const accent = new THREE.MeshStandardMaterial({ color: '#c27b46', roughness: .8, flatShading: true });
    this.group = new THREE.Group();
    scene.add(this.group);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(.85, 1.05, .48), bodyMat);
    torso.position.y = 1.35;
    this.group.add(torso);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.58, .58, .58), accent);
    head.position.y = 2.18;
    this.group.add(head);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(.55, .75, .25), new THREE.MeshStandardMaterial({ color: '#315b55', flatShading: true }));
    pack.position.set(0, 1.45, -.34);
    this.group.add(pack);
    for (const x of [-.25, .25]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(.25, .65, .3), accent);
      leg.position.set(x, .48, 0);
      this.group.add(leg);
    }
    this.group.position.copy(this.position);

    this.onKeyDown = e => {
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    };
    this.onKeyUp = e => this.keys.delete(e.code);
    this.onCanvasPointerDown = e => {
      if (e.target.closest('button, .panel, #stick-base')) return;
      this.lookActive = true;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
    };
    this.onLookMove = e => {
      if (!this.lookActive) return;
      const dx = e.clientX - this.lastLookX;
      const dy = e.clientY - this.lastLookY;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
      this.yaw -= dx * .004;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * .003, -.55, .35);
    };
    this.onLookEnd = () => { this.lookActive = false; };

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    window.addEventListener('pointermove', this.onLookMove);
    window.addEventListener('pointerup', this.onLookEnd);
    window.addEventListener('pointercancel', this.onLookEnd);
    this.setupJoystick();
    this.camera.position.set(0, 4.5, 9);
    this.camera.lookAt(0, 2, 0);
  }

  setupJoystick() {
    const base = document.querySelector('#stick-base');
    const knob = document.querySelector('#stick-knob');
    if (!base || !knob) return;

    const update = e => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const max = Math.max(1, Math.min(rect.width, rect.height) * .34);
      const len = Math.hypot(dx, dy);
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      this.joy.x = THREE.MathUtils.clamp(dx / max, -1, 1);
      this.joy.y = THREE.MathUtils.clamp(dy / max, -1, 1);
      knob.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    };

    this.onJoyDown = e => {
      e.preventDefault();
      e.stopPropagation();
      this.joyActive = true;
      this.joyPointerId = e.pointerId;
      try { base.setPointerCapture(e.pointerId); } catch {}
      update(e);
    };
    this.onJoyMove = e => {
      if (!this.joyActive || e.pointerId !== this.joyPointerId) return;
      e.preventDefault();
      update(e);
    };
    this.onJoyUp = e => {
      if (e && this.joyPointerId !== null && e.pointerId !== this.joyPointerId) return;
      this.joyActive = false;
      this.joyPointerId = null;
      this.joy.x = 0;
      this.joy.y = 0;
      knob.style.transform = 'translate3d(0,0,0)';
    };
    base.addEventListener('pointerdown', this.onJoyDown, { passive: false });
    window.addEventListener('pointermove', this.onJoyMove, { passive: false });
    window.addEventListener('pointerup', this.onJoyUp);
    window.addEventListener('pointercancel', this.onJoyUp);
    base.addEventListener('lostpointercapture', this.onJoyUp);

    this.onJumpClick = () => {
      if (this.grounded) { this.jumpVelocity = 7; this.grounded = false; }
    };
    document.querySelector('#jump-btn')?.addEventListener('click', this.onJumpClick);
    this.joystickBase = base;
    this.joystickKnob = knob;
  }

  update(dt) {
    const forward = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? -1 : 0) +
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) - this.joy.y;
    const side = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) + this.joy.x;
    const input = new THREE.Vector3(side, 0, forward);
    if (input.lengthSq() > 1) input.normalize();
    const speed = this.keys.has('ShiftLeft') ? 9 : 5.5;
    const direction = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const right = new THREE.Vector3(-direction.z, 0, direction.x);
    this.position.addScaledVector(direction, -input.z * speed * dt);
    this.position.addScaledVector(right, input.x * speed * dt);
    this.position.x = THREE.MathUtils.clamp(this.position.x, -43, 43);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -43, 43);
    if (this.keys.has('Space') && this.grounded) {
      this.jumpVelocity = 7;
      this.grounded = false;
    }
    if (!this.grounded) {
      this.jumpVelocity -= 19 * dt;
      this.position.y += this.jumpVelocity * dt;
      if (this.position.y <= 1) {
        this.position.y = 1;
        this.jumpVelocity = 0;
        this.grounded = true;
      }
    }
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
    const target = new THREE.Vector3(
      this.position.x + Math.sin(this.yaw) * 8,
      this.position.y + 4.2 + this.pitch * 3,
      this.position.z + Math.cos(this.yaw) * 8
    );
    this.camera.position.lerp(target, 1 - Math.exp(-7 * dt));
    this.camera.lookAt(this.position.x, this.position.y + 1.1, this.position.z);
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    window.removeEventListener('pointermove', this.onLookMove);
    window.removeEventListener('pointerup', this.onLookEnd);
    window.removeEventListener('pointercancel', this.onLookEnd);
    this.joystickBase?.removeEventListener('pointerdown', this.onJoyDown);
    window.removeEventListener('pointermove', this.onJoyMove);
    window.removeEventListener('pointerup', this.onJoyUp);
    window.removeEventListener('pointercancel', this.onJoyUp);
    this.joystickBase?.removeEventListener('lostpointercapture', this.onJoyUp);
    document.querySelector('#jump-btn')?.removeEventListener('click', this.onJumpClick);
  }
}