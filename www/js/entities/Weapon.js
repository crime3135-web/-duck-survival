import * as THREE from 'three';
import { WEAPONS } from '../config.js';

export class WeaponView {
  constructor(weaponId) {
    this.id = weaponId;
    this.cfg = WEAPONS[weaponId];
    this.mesh = new THREE.Group();
    this.build();
    this.recoilOffset = 0;
    this.flashMesh = null;
  }

  build() {
    const c = this.cfg.id;
    const mat = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
    const dark = mat(0x1a1a1a), metal = mat(0x4a4a52), wood = mat(0x6a4a2a);
    if (c === 'pistol') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.35), dark); this.mesh.add(b);
      const g = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.1), dark); g.position.set(0, -0.14, 0.08); this.mesh.add(g);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.25), metal); bar.position.set(0, 0.03, 0.3); this.mesh.add(bar);
    } else if (c === 'rifle') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.9), dark); this.mesh.add(b);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.4), dark); st.position.set(0, -0.12, 0.25); this.mesh.add(st);
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.6), metal); br.position.set(0, 0.02, 0.75); this.mesh.add(br);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.25, 0.12), metal); mag.position.set(0, -0.2, 0.15); this.mesh.add(mag);
    } else if (c === 'shotgun') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.9), wood); this.mesh.add(b);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 8), metal); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, 0.75); this.mesh.add(barrel);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.35), wood); stock.position.set(0, -0.05, -0.45); this.mesh.add(stock);
    } else if (c === 'sniper') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 1.2), dark); this.mesh.add(b);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10), metal); scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.13, 0.1); this.mesh.add(scope);
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), metal); br.rotation.x = Math.PI / 2; br.position.set(0, 0.02, 0.9); this.mesh.add(br);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.5), dark); st.position.set(0, -0.08, -0.45); this.mesh.add(st);
    } else if (c === 'improvised') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.5), mat(0x6a3a1a)); this.mesh.add(b);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), metal); pipe.rotation.x = Math.PI / 2; pipe.position.set(0, 0.02, 0.4); this.mesh.add(pipe);
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.06), mat(0xc0a060)); tape.position.set(0, 0, 0.15); this.mesh.add(tape);
    }
    // muzzle flash
    this.muzzlePos = new THREE.Vector3(0, 0.02, c === 'pistol' ? 0.4 : (c === 'sniper' ? 1.3 : (c === 'rifle' ? 1.05 : 1)));
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xffdd55, transparent: true, opacity: 0 });
    const flash = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), flashMat);
    flash.position.copy(this.muzzlePos);
    this.flashMesh = flash;
    this.mesh.add(flash);
  }

  fireVisual() {
    if (this.flashMesh) {
      this.flashMesh.material.opacity = 1;
      this.flashMesh.scale.setScalar(1 + Math.random() * 0.6);
      setTimeout(() => { if (this.flashMesh) this.flashMesh.material.opacity = 0; }, 45);
    }
    this.recoilOffset = this.cfg.recoil * 3;
  }

  update(dt) {
    if (this.recoilOffset > 0) {
      this.recoilOffset = Math.max(0, this.recoilOffset - dt * 8);
    }
  }
}