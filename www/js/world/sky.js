import * as THREE from 'three';
// День/ночь, солнце/луна, туман, простая погода (облачность/туман).
const DAY_LEN = 360; // секунд на сутки
export class Sky {
  constructor(scene, quality) {
    this.scene = scene; this.t = 0.3; // 0..1, 0.25 = рассвет, 0.5 = полдень
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = quality.shadows;
    if (quality.shadows) { const s = this.sun.shadow; s.mapSize.set(quality.shadowSize, quality.shadowSize); const c = s.camera; c.left = c.bottom = -45; c.right = c.top = 45; c.near = 1; c.far = 260; s.bias = -0.0005; }
    scene.add(this.sun); scene.add(this.sun.target);
    this.amb = new THREE.HemisphereLight(0xbfe3ff, 0x5a4a30, 0.6); scene.add(this.amb);
    this.fogBase = quality.view; this.weather = 0; this.weatherTarget = 0; this.weatherTimer = 60;
    scene.fog = new THREE.Fog(0x9fd4f2, 10, this.fogBase); scene.background = new THREE.Color(0x9fd4f2);
    this.cDay = new THREE.Color(0x8fd0f5); this.cNight = new THREE.Color(0x070b1c); this.cDusk = new THREE.Color(0xf09a5a); this.tmp = new THREE.Color();
    // звёзды
    const sg = new THREE.BufferGeometry(), pts = [];
    for (let i = 0; i < 300; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.4 + 0.1; pts.push(Math.cos(a) * Math.cos(b) * 400, Math.sin(b) * 400, Math.sin(a) * Math.cos(b) * 400); }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, fog: false }));
    scene.add(this.stars);
    this.sunMesh = new THREE.Mesh(new THREE.SphereGeometry(14, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2b0, fog: false })); scene.add(this.sunMesh);
    this.moonMesh = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, fog: false })); scene.add(this.moonMesh);
  }
  get hours() { return (this.t * 24 + 0) % 24; }
  get isNight() { return this.daylight < 0.25; }
  update(dt, center) {
    this.t = (this.t + dt / DAY_LEN) % 1;
    const ang = (this.t - 0.25) * Math.PI * 2;           // t=0.25 -> горизонт, 0.5 -> зенит
    const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0.35).normalize();
    this.daylight = Math.min(1, Math.max(0, dir.y * 2.2 + 0.15));
    this.sun.position.copy(center).addScaledVector(dir, 120); this.sun.target.position.copy(center);
    this.sun.intensity = 0.15 + this.daylight * 1.0 * (1 - this.weather * 0.5);
    this.sun.color.setHex(dir.y < 0.25 ? 0xffc890 : 0xffffff);
    this.amb.intensity = 0.18 + this.daylight * 0.55;
    this.sunMesh.position.copy(center).addScaledVector(dir, 330); this.moonMesh.position.copy(center).addScaledVector(dir, -330);
    this.stars.position.copy(center); this.stars.material.opacity = 1 - this.daylight; this.stars.visible = this.daylight < 0.9;
    const dusk = Math.max(0, 1 - Math.abs(dir.y) * 4);
    this.tmp.copy(this.cNight).lerp(this.cDay, this.daylight).lerp(this.cDusk, dusk * 0.6);
    this.tmp.lerp(new THREE.Color(0x8a96a0), this.weather * 0.6 * this.daylight + this.weather * 0.2);
    this.scene.background.copy(this.tmp); this.scene.fog.color.copy(this.tmp);
    // погода: плавно меняется
    this.weatherTimer -= dt; if (this.weatherTimer <= 0) { this.weatherTarget = Math.random() < 0.4 ? 0.5 + Math.random() * 0.5 : 0; this.weatherTimer = 50 + Math.random() * 80; }
    this.weather += (this.weatherTarget - this.weather) * Math.min(1, dt * 0.2);
    this.scene.fog.far = this.fogBase * (1 - this.weather * 0.55) * (0.75 + this.daylight * 0.25);
  }
  clockText() { const h = Math.floor(this.hours), m = Math.floor((this.hours - h) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
}
