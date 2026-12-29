import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { parts } from './data.js';

export class RobotViewer {
  constructor(host, select) {
    this.host = host;
    this.select = select;
    this.selected = 'lidar';
    this.labels = true;
    this.coverage = false;
    this.exploded = false;
    this.motion = null;
    this.time = 0;
    this.dead = false;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scene = new T.Scene();
    this.scene.background = new T.Color('#edf0e9');
    this.scene.fog = new T.Fog('#edf0e9', 3, 7);
    this.camera = new T.PerspectiveCamera(34, 1, 0.01, 15);
    this.camera.position.set(0.95, 0.67, 1.07);
    try {
      this.renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch {
      this.fallback('3D needs WebGL. The part list and field quiz still work.');
      return;
    }
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.35;
    this.renderer.domElement.setAttribute(
      'aria-label',
      'Rotatable 3D Go2. Use the view controls and parts list for keyboard access.',
    );
    host.append(this.renderer.domElement);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0.025, 0.23, 0);
    this.controls.enableDamping = !this.reduced;
    this.controls.addEventListener('change', () => this.invalidate());
    this.controls.dampingFactor = 0.12;
    this.controls.minDistance = 0.75;
    this.controls.maxDistance = 2.8;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.enablePan = false;
    this.scene.add(new T.HemisphereLight(0xffffff, 0x596a60, 3));
    const sun = new T.DirectionalLight(0xfff9e8, 4);
    sun.position.set(1, 2, 1.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -1;
    sun.shadow.camera.right = 1;
    sun.shadow.camera.top = 1;
    sun.shadow.camera.bottom = -1;
    sun.shadow.normalBias = 0.008;
    sun.shadow.bias = -0.0001;
    this.scene.add(sun);
    const fill = new T.DirectionalLight(0xcce4ea, 2);
    fill.position.set(-1, 0.5, -1);
    this.scene.add(fill);
    const floor = new T.Mesh(
      new T.PlaneGeometry(200, 200),
      new T.MeshStandardMaterial({ color: 0xedf0e9, roughness: 1, metalness: 0 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.005;
    floor.receiveShadow = true;
    this.scene.add(floor);
    const grid = new T.GridHelper(3, 30, 0x9ba99d, 0xb7c1b8);
    grid.material.transparent = true;
    grid.material.opacity = 0.18;
    grid.position.y = -0.003;
    this.scene.add(grid);
    const ring = new T.Mesh(
      new T.RingGeometry(0.54, 0.542, 100),
      new T.MeshBasicMaterial({ color: 0x879d87, transparent: true, opacity: 0.28, side: T.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.001;
    this.scene.add(ring);
    this.overlay = document.createElement('div');
    this.overlay.className = 'model-markers';
    this.overlay.style.visibility = 'hidden';
    host.append(this.overlay);
    this.markers = parts
      .filter((p) => !['light', 'wireless'].includes(p.id))
      .map((p) => {
        const button = document.createElement('button');
        button.className = 'part-marker';
        button.dataset.part = p.id;
        button.setAttribute('aria-label', `${p.number} ${p.title}`);
        button.innerHTML = `<span>${p.number}</span> <b>${p.title}</b>`;
        // The app handles marker clicks through its delegated [data-part] listener.
        this.overlay.append(button);
        return { button, part: p };
      });
    this.ray = new T.Raycaster();
    this.pointer = new T.Vector2();
    let down;
    this.renderer.domElement.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
    this.renderer.domElement.addEventListener('pointerup', (e) => {
      if (this.quizChoices || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || !this.model) return;
      const r = this.renderer.domElement.getBoundingClientRect();
      this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(this.pointer, this.camera);
      const hit = this.ray.intersectObject(this.model, true)[0];
      if (hit) {
        let o = hit.object;
        while (o && !o.userData.part) o = o.parent;
        select(o?.userData.part || 'chassis');
      }
    });
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(host);
    this.resize();
    this.makeCoverage();
    this.loading = document.createElement('div');
    this.loading.className = 'model-loading';
    this.loading.innerHTML =
      '<span class="loading-orbit"></span><span>Loading the official Go2 model…</span>';
    host.append(this.loading);
    new GLTFLoader().load(
      document.getElementById('offline-model')?.textContent || './model/go2.glb',
      (g) => {
        if (this.dead) return;
        this.model = g.scene;
        this.scene.add(this.model);
        this.body = this.model.getObjectByName('base_link');
        this.body.position.z = 0.32;
        this.model.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
            o.userData.original = o.material.clone();
          }
        });
        this.legs = ['FL', 'FR', 'RL', 'RR'].map((id) => ({
          id,
          hip: this.model.getObjectByName(`${id}_hip`),
          thigh: this.model.getObjectByName(`${id}_thigh`),
          calf: this.model.getObjectByName(`${id}_calf`),
        }));
        this.legs.forEach((l) => (l.rest = l.hip.position.clone()));
        this.loading.remove();
        this.overlay.style.visibility = 'visible';
        this.setSelected(this.selected);
        this.host.dataset.ready = 'true';
        this.render();
      },
      undefined,
      () => {
        this.loading.remove();
        this.fallback(
          'The model could not load. Reload the page, or continue with the complete parts list below.',
        );
      },
    );
    this.last = performance.now();
    this.invalidate();
    this.visibility = () => {
      this.last = performance.now();
      this.invalidate();
    };
    document.addEventListener('visibilitychange', this.visibility);
  }
  fallback(message) {
    const p = document.createElement('p');
    p.className = 'model-error';
    p.setAttribute('role', 'status');
    p.textContent = message;
    this.host.append(p);
  }
  resize() {
    const w = this.host.clientWidth,
      h = this.host.clientHeight;
    if (!w || !h || !this.renderer) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.invalidate();
  }
  makeCoverage() {
    this.sensorGroup = new T.Group();
    this.scene.add(this.sensorGroup);
    const lidar = new T.Group();
    lidar.position.set(0.293, 0.265, 0);
    for (const radius of [0.2, 0.36, 0.52]) {
      const points = [];
      for (let i = 0; i <= 100; i++) {
        const a = (i / 100) * Math.PI * 2;
        points.push(new T.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
      }
      const line = new T.Line(
        new T.BufferGeometry().setFromPoints(points),
        new T.LineBasicMaterial({ color: 0x56865a, transparent: true, opacity: 0.4 }),
      );
      lidar.add(line);
    }
    const dome = new T.Mesh(
      new T.SphereGeometry(0.52, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      new T.MeshBasicMaterial({
        color: 0x9fbf68,
        transparent: true,
        opacity: 0.065,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    lidar.add(dome);
    this.sensorGroup.add(lidar);
    this.lidarCoverage = lidar;
    const a = new T.Vector3(0.32, 0.35, 0),
      ends = [
        new T.Vector3(0.92, 0.65, -0.34),
        new T.Vector3(0.92, 0.65, 0.34),
        new T.Vector3(0.92, 0.1, 0.34),
        new T.Vector3(0.92, 0.1, -0.34),
      ];
    const positions = [];
    for (let i = 0; i < 4; i++)
      positions.push(
        ...a.toArray(),
        ...ends[i].toArray(),
        ...ends[i].toArray(),
        ...ends[(i + 1) % 4].toArray(),
      );
    const cam = new T.LineSegments(
      new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(positions, 3)),
      new T.LineBasicMaterial({ color: 0x578fa7, transparent: true, opacity: 0.65 }),
    );
    this.sensorGroup.add(cam);
    this.cameraCoverage = cam;
    this.sensorGroup.visible = false;
  }
  setQuizMarkers(choices, answered = false) {
    this.quizChoices = choices;
    this.markers?.forEach(({ button, part }) => {
      button.hidden = choices !== null && !choices.includes(part.id);
      button.disabled = answered;
    });
  }
  setSelected(id) {
    this.invalidate();
    this.selected = id;
    this.markers?.forEach((m) => {
      m.button.classList.toggle('selected', m.part.id === id);
      m.button.setAttribute('aria-pressed', String(m.part.id === id));
    });
    if (this.model)
      this.model.traverse((o) => {
        if (o.isMesh && o.userData.original) {
          o.material.copy(o.userData.original);
          if (o.userData.part === id && ['motors', 'feet'].includes(id)) {
            o.material.emissive.set(0x688c39);
            o.material.emissiveIntensity = 0.23;
          }
        }
      });
    if (this.lidarCoverage) {
      this.lidarCoverage.visible = id !== 'camera';
      this.cameraCoverage.visible = id === 'camera' || id === 'lidar';
    }
  }
  toggleCoverage(value) {
    this.invalidate();
    this.coverage = value;
    if (this.sensorGroup) this.sensorGroup.visible = value;
  }
  toggleLabels(value) {
    this.invalidate();
    this.labels = value;
    if (this.overlay) this.overlay.style.display = value ? '' : 'none';
  }
  toggleExploded(value) {
    this.invalidate();
    this.exploded = value;
  }
  view(name) {
    this.invalidate();
    if (!this.controls) return;
    const views = {
      perspective: [0.95, 0.67, 1.07],
      side: [0, 0.38, 1.5],
      front: [1.45, 0.4, 0],
      top: [0.001, 1.7, 0.001],
    };
    this.camera.position.fromArray(views[name] || views.perspective);
    this.controls.target.set(0.025, 0.23, 0);
    this.controls.update();
  }
  zoom(amount) {
    this.invalidate();
    if (!this.controls) return;
    const dir = this.camera.position.clone().sub(this.controls.target);
    dir.multiplyScalar(amount);
    const len = dir.length();
    if (len >= 0.75 && len <= 2.8) this.camera.position.copy(this.controls.target).add(dir);
    this.controls.update();
  }
  play(type) {
    this.invalidate();
    this.motion = type;
    this.time = 0;
    this.motionStart = performance.now();
  }
  stop() {
    this.invalidate();
    this.motion = null;
    this.time = 0;
  }
  updatePose(dt) {
    if (!this.body) return;
    this.time += dt;
    let thigh = 0.8,
      calf = -1.6,
      height = 0.32;
    if (this.motion === 'crouch') {
      const s = (1 - Math.cos(this.time * 1.8)) / 2;
      thigh = 0.8 + s * 0.42;
      calf = -thigh * 2;
      height = 0.426 * Math.cos(thigh) + 0.022;
    }
    this.body.position.z = height;
    this.body.rotation.x = this.motion === 'walk' && !this.reduced ? Math.sin(this.time * 7) * 0.018 : 0;
    this.legs.forEach((l, i) => {
      const target = l.rest.clone();
      if (this.exploded) {
        target.x += l.rest.x > 0 ? 0.12 : -0.12;
        target.y += l.rest.y > 0 ? 0.12 : -0.12;
      }
      l.hip.position.lerp(target, this.reduced ? 1 : Math.min(1, dt * 8));
      if (l.hip.position.distanceToSquared(target) > 1e-8) this.invalidate();
      else l.hip.position.copy(target);
      const phase = this.time * 6 + (i === 0 || i === 3 ? 0 : Math.PI),
        swing = this.motion === 'walk' ? Math.sin(phase) * 0.21 : 0;
      l.thigh.rotation.y = thigh + swing;
      l.calf.rotation.y = calf + (this.motion === 'walk' ? Math.max(0, -Math.sin(phase)) * 0.32 : 0);
    });
    if (this.motion && performance.now() - this.motionStart > 8000) {
      this.stop();
      this.host.dispatchEvent(new CustomEvent('motionend'));
    }
  }
  positionMarkers() {
    if (!this.body || !this.labels) return;
    this.model.updateMatrixWorld(true);
    const w = this.host.clientWidth,
      h = this.host.clientHeight;
    this.markers.forEach(({ button, part }) => {
      let v = new T.Vector3(...part.pos);
      if (part.id === 'feet') {
        const l = this.legs[1];
        v = new T.Vector3(0, 0, -0.213);
        l.calf.localToWorld(v);
      } else this.body.localToWorld(v);
      v.project(this.camera);
      const x = (v.x * 0.5 + 0.5) * w,
        y = (-v.y * 0.5 + 0.5) * h;
      button.style.left = `${x}px`;
      button.style.top = `${y}px`;
      button.style.visibility =
        v.z < 1 && x > 20 && x < w - 20 && y > 20 && y < h - 20 ? 'visible' : 'hidden';
      button.style.zIndex = part.id === this.selected ? '5' : String(Math.round((1 - v.z) * 100));
    });
  }
  render() {
    this.controls?.update();
    this.positionMarkers();
    this.renderer?.render(this.scene, this.camera);
  }
  // OrbitControls emits change events through the last damping frame.
  // A static view needs no render loop.
  invalidate() {
    if (this.dead || this.frame || !this.renderer) return;
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }
  tick(t) {
    this.frame = null;
    if (this.dead || document.hidden || !this.host.isConnected || !this.host.clientWidth) return;
    const dt = Math.max(0.001, Math.min((t - (this.last ?? t)) / 1000, 0.05));
    this.last = t;
    this.updatePose(dt);
    this.render();
    if (this.motion) this.invalidate();
  }
  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver?.disconnect();
    this.controls?.dispose();
    this.renderer?.dispose();
    document.removeEventListener('visibilitychange', this.visibility);
  }
}
