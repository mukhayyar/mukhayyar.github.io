/* The desk: a small 3D scene where every object opens a part of the portfolio. */
import * as THREE from '/assets/vendor/three/three.module.min.js';

const canvas = document.getElementById('scene');
const tagsEl = document.getElementById('tags');
const veil = document.getElementById('veil');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const send = (name, detail) => dispatchEvent(new CustomEvent(name, { detail }));

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  renderer = null;
}

if (!renderer) {
  // no WebGL: the windows and the dock still carry the whole site
  document.documentElement.classList.add('no3d');
  veil.classList.add('is-off');
  addEventListener('deck:ready', () => send('deck:open', { id: 'projects' }), { once: true });
} else {
  start();
}

function start() {
  const { PI } = Math;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0a09);
  scene.fog = new THREE.Fog(0x0c0a09, 6, 11);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);

  /* ------------------------------------------------------------ reflections */
  {
    const env = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
    env.add(new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), new THREE.MeshBasicMaterial({ color: 0x1a1c22, side: THREE.BackSide })));
    const lightPanel = (color, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    lightPanel(0xffe2c0, 4, 2.2, -3, 2.6, 3); lightPanel(0xbfd4ff, 3, 2, 3.6, 1.6, 2.4); lightPanel(0xfff2e0, 5, 1.2, 0, 2.95, 0); lightPanel(0x6a4a30, 9, 9, 0, -2.9, 0);
    scene.environment = pm.fromScene(env, 0.035).texture; scene.environmentIntensity = 0.55;
    pm.dispose();
  }

  /* ------------------------------------------------------------ helpers */
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
  const shadow = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; return m; };
  const mesh = (geo, mat) => shadow(new THREE.Mesh(geo, mat));
  const rrect = (w, h, r) => {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  // a rounded slab lying on the desk: w × d footprint, h tall, bottom at y = 0
  const slab = (w, d, h, r, mat, bevel = 0.006) => {
    const g = new THREE.ExtrudeGeometry(rrect(w - bevel * 2, d - bevel * 2, r), { depth: h - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
    g.rotateX(-PI / 2); g.translate(0, bevel, 0);
    return mesh(g, mat);
  };
  // a rounded panel standing up: w × h face, d thick, centred
  const panel = (w, h, d, r, mat, bevel = 0.008) => {
    const g = new THREE.ExtrudeGeometry(rrect(w - bevel * 2, h - bevel * 2, r), { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, 0, -d / 2 + bevel);
    return mesh(g, mat);
  };
  const cyl = (rt, rb, h, mat, seg = 32) => { const m = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.y = h / 2; return m; };
  const box = (w, h, d, mat) => mesh(new THREE.BoxGeometry(w, h, d), mat);
  const paint = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const FONT = '"Geist", system-ui, sans-serif', MONO = '"Geist Mono", ui-monospace, monospace';
  const hot = []; // everything that can be clicked
  // a cable lying along world-space points; `into` makes it part of a group so it moves with it
  const cable = (pts, r = 0.006, color = 0x121316, into = null) => {
    if (into) into.updateMatrixWorld(true);
    const v3 = pts.map(([x, y, z]) => { const p = new THREE.Vector3(x, y, z); return into ? into.worldToLocal(p) : p; });
    const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v3, false, 'catmullrom', 0.5), 80, r, 8), std(color, { roughness: 0.55 }));
    (into || scene).add(m); return m;
  };
  const thing = (group, def) => { group.userData.hs = def; def.group = group; def.base = group.position.clone(); def.lift = 0; hot.push(def); scene.add(group); return group; };

  /* ------------------------------------------------------------ room */
  const wood = paint(1024, 512, (g, w, h) => {
    g.fillStyle = '#5a3a24'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const y = Math.random() * h, l = 80 + Math.random() * 500, x = Math.random() * w;
      g.strokeStyle = `rgba(${Math.random() < 0.5 ? '30,16,8' : '150,100,60'},${0.05 + Math.random() * 0.12})`;
      g.lineWidth = 0.6 + Math.random() * 1.6; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y + 3, x + l * 0.6, y - 3, x + l, y + (Math.random() - 0.5) * 4); g.stroke();
    }
    for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(20,10,5,.45)'; g.fillRect(0, (h / 4) * i, w, 2); }
  });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(2.4, 2.4);
  const desk = mesh(new THREE.BoxGeometry(9, 0.08, 5.4), std(0xffffff, { map: wood, roughness: 0.42 }));
  desk.position.set(0, -0.04, 1.85); desk.castShadow = false; scene.add(desk);
  const plaster = paint(512, 512, (g, w, h) => { g.fillStyle = '#4a5160'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.035})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } });
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping; plaster.repeat.set(5, 3);
  const wall = mesh(new THREE.PlaneGeometry(11, 6), std(0xffffff, { map: plaster, roughness: 0.92 }));
  wall.position.set(0, 1.6, -0.85); wall.castShadow = false; scene.add(wall);
  const skirt = box(9, 0.07, 0.03, std(0x15171a)); skirt.position.set(0, 0.035, -0.83); scene.add(skirt);

  /* ------------------------------------------------------------ light */
  const hemi = new THREE.HemisphereLight(0xa9bbdc, 0x3a2616, 0.95); scene.add(hemi);
  const wash = new THREE.SpotLight(0xffd9b0, 14, 7, 1.0, 0.9, 1.2); wash.position.set(0.4, 3.1, 1.6); wash.target.position.set(0.4, 1.3, -0.85); scene.add(wash, wash.target);
  const key = new THREE.DirectionalLight(0xffe2c0, 2.6);
  key.position.set(-2.2, 3.4, 2.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.4, bottom: -1.4, near: 0.5, far: 9 });
  scene.add(key);
  const glow = new THREE.PointLight(0x9cc4ff, 0.9, 2.6, 2); glow.position.set(0, 0.55, 0.45); scene.add(glow);
  const lampLight = new THREE.SpotLight(0xffc27a, 9, 3.2, 0.75, 0.6, 1.4);
  lampLight.position.set(-1.7, 0.8, 0.05); lampLight.target.position.set(-1.3, 0, 0.6); scene.add(lampLight, lampLight.target);

  /* ------------------------------------------------------------ monitor → projects */
  const scr = { w: 1280, h: 800, canvas: document.createElement('canvas'), img: null, project: null };
  scr.canvas.width = scr.w; scr.canvas.height = scr.h;
  const scrTex = new THREE.CanvasTexture(scr.canvas); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = 8;
  const drawScreen = () => {
    const g = scr.canvas.getContext('2d'), { w, h, img, project: p } = scr;
    g.fillStyle = '#0b0d11'; g.fillRect(0, 0, w, h);
    if (img) g.drawImage(img, 0, 0, w, h);
    else {
      g.strokeStyle = 'rgba(255,192,120,.12)'; g.lineWidth = 1;
      for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.fillStyle = '#f5ece0'; g.textAlign = 'center'; g.font = `600 86px ${FONT}`;
      g.fillText(p ? p.name.split(' — ')[0].slice(0, 22) : 'Projects', w / 2, h / 2);
    }
    const grad = g.createLinearGradient(0, h - 190, 0, h); grad.addColorStop(0, 'rgba(8,8,10,0)'); grad.addColorStop(1, 'rgba(8,8,10,.92)');
    g.fillStyle = grad; g.fillRect(0, h - 190, w, 190);
    if (p) {
      g.textAlign = 'left'; g.fillStyle = '#ffc078'; g.font = `500 22px ${MONO}`;
      g.fillText(String(p.kind || 'Project').toUpperCase(), 44, h - 92);
      g.fillStyle = '#fff'; g.font = `600 54px ${FONT}`; g.fillText(p.name, 44, h - 36);
      g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `500 22px ${MONO}`; g.fillText('CLICK TO OPEN ▸', w - 44, h - 40);
    }
    scrTex.needsUpdate = true;
  };
  const setScreen = (p) => {
    scr.project = p; scr.img = null; drawScreen();
    if (p && p.shot) { const im = new Image(); im.onload = () => { if (scr.project === p) { scr.img = im; drawScreen(); } }; im.src = p.shot; }
  };
  {
    const g = new THREE.Group();
    const dark = std(0x17181b, { roughness: 0.45, metalness: 0.3 });
    const body = panel(1.52, 0.98, 0.07, 0.035, dark); body.position.y = 0.72; g.add(body);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.9), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }));
    screen.position.set(0, 0.72, 0.037); g.add(screen);
    const neck = box(0.1, 0.34, 0.05, dark); neck.position.set(0, 0.2, -0.05); g.add(neck);
    g.add(slab(0.52, 0.3, 0.025, 0.05, dark));
    const pwr = new THREE.Mesh(new THREE.CircleGeometry(0.006, 12), new THREE.MeshBasicMaterial({ color: 0x7be0a6 })); pwr.position.set(0.7, 0.262, 0.0365); g.add(pwr);
    g.position.set(0, 0, -0.32);
    thing(g, { id: 'projects', label: 'Projects', anchor: new THREE.Vector3(0, 1.26, 0) });
  }
  // keyboard
  {
    const g = new THREE.Group();
    g.add(slab(0.92, 0.3, 0.03, 0.025, std(0x26282d, { roughness: 0.5, metalness: 0.2 })));
    const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.014, 0.045), std(0x3c4048, { roughness: 0.7 }), 15 * 5);
    const m = new THREE.Matrix4(); let n = 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) { m.setPosition(-0.42 + c * 0.06, 0.036, -0.115 + r * 0.056); keys.setMatrixAt(n++, m); }
    keys.castShadow = true; g.add(keys);
    g.position.set(0, 0, 0.42); g.rotation.x = 0.02;
    thing(g, { id: 'toolbox', label: 'Toolbox', anchor: new THREE.Vector3(0.3, 0.1, 0.05) });
    cable([[0.3, 0.02, 0.275], [0.34, 0.006, 0.18], [0.3, 0.006, -0.02], [0.16, 0.006, -0.3], [0.08, 0.012, -0.5]], 0.005);
  }

  /* ------------------------------------------------------------ rocket → awards */
  const rocket = { g: null, r: null, flame: null, light: null, y: 0, v: 0, fire: 0, go: false };
  {
    const g = new THREE.Group(); rocket.g = g; const white = std(0xf1ede6, { roughness: 0.35 }), orange = std(0xff5a2c, { roughness: 0.4 }), dark = std(0x1c1d20, { roughness: 0.5 });
    const base = cyl(0.17, 0.19, 0.035, dark, 40); g.add(base);
    const rod = cyl(0.008, 0.008, 0.62, std(0x9aa0a8, { metalness: 0.8, roughness: 0.3 }), 8); rod.position.set(0.1, 0.33, 0); g.add(rod);
    const r = new THREE.Group(); r.position.y = 0.1; g.add(r); rocket.r = r;
    const fl = new THREE.Group(); fl.position.y = -0.055; r.add(fl); rocket.flame = fl;
    const cone = (rad, len, color, op) => { const m = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 20, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = PI; m.position.y = -len / 2; return m; };
    fl.add(cone(0.05, 0.42, 0xff7a2a, 0.75), cone(0.03, 0.26, 0xffe9a8, 0.95)); fl.visible = false;
    rocket.light = new THREE.PointLight(0xff8a3d, 0, 2.4, 2); rocket.light.position.y = -0.15; r.add(rocket.light);
    const body = cyl(0.075, 0.075, 0.72, white); r.add(body);
    const band = cyl(0.0765, 0.0765, 0.07, orange); band.position.y = 0.4 + 0.035; r.add(band);
    const band2 = cyl(0.0765, 0.0765, 0.03, dark); band2.position.y = 0.2; r.add(band2);
    const nose = mesh(new THREE.ConeGeometry(0.075, 0.24, 32), orange); nose.position.y = 0.72 + 0.12; r.add(nose);
    const noz = cyl(0.045, 0.06, 0.05, dark); noz.position.y = -0.03; r.add(noz);
    const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(0.14, -0.05); fin.lineTo(0.14, 0.05); fin.lineTo(0, 0.24); fin.closePath();
    const finG = new THREE.ExtrudeGeometry(fin, { depth: 0.012, bevelEnabled: false }); finG.translate(0.07, 0, -0.006);
    for (let i = 0; i < 4; i++) { const f = mesh(finG, orange); f.rotation.y = (i * PI) / 2 + PI / 4; r.add(f); }
    g.position.set(-1.3, 0, -0.45);
    thing(g, { id: 'awards', label: 'Awards', anchor: new THREE.Vector3(0, 1.12, 0) });
  }

  /* ------------------------------------------------------------ CanSat → experience */
  const leds = [];
  {
    const g = new THREE.Group(), pcb = std(0x1d6b45, { roughness: 0.5 }), metal = std(0xb9bec6, { metalness: 0.85, roughness: 0.3 });
    g.add(cyl(0.15, 0.16, 0.025, std(0x1c1d20)));
    for (let i = 0; i < 4; i++) { const rod = cyl(0.007, 0.007, 0.36, metal, 8); rod.position.set(Math.cos((i * PI) / 2 + 0.4) * 0.095, 0.205, Math.sin((i * PI) / 2 + 0.4) * 0.095); g.add(rod); }
    for (let i = 0; i < 4; i++) {
      const d = cyl(0.11, 0.11, 0.008, pcb, 40); d.position.y = 0.06 + i * 0.1; g.add(d);
      const chip = box(0.05, 0.014, 0.05, std(0x111214, { roughness: 0.4 })); chip.position.set(0.02, 0.075 + i * 0.1, -0.02); g.add(chip);
      const can = box(0.045, 0.02, 0.035, metal); can.position.set(-0.045, 0.078 + i * 0.1, 0.03); g.add(can);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x7be0a6 : 0xff6a3d })); led.position.set(0.07, 0.075 + i * 0.1, 0.05); g.add(led); leds.push(led);
    }
    const top = cyl(0.115, 0.115, 0.02, std(0xff5a2c, { roughness: 0.4 }), 40); top.position.y = 0.385; g.add(top);
    const ant = cyl(0.004, 0.004, 0.22, metal, 6); ant.position.set(0.05, 0.5, 0); g.add(ant);
    const batt = cyl(0.03, 0.03, 0.085, std(0x2e62c9, { roughness: 0.4 })); batt.rotation.z = PI / 2; batt.position.set(0.0, 0.215, 0.0); g.add(batt);
    g.position.set(-0.98, 0, 0.0);
    thing(g, { id: 'experience', label: 'Experience', anchor: new THREE.Vector3(0, 0.68, 0) });
  }

  /* ------------------------------------------------------------ desk lamp (just light) */
  {
    const g = new THREE.Group(), m = std(0x1c1d20, { roughness: 0.4, metalness: 0.4 });
    g.add(cyl(0.13, 0.14, 0.03, m));
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.03, 0), new THREE.Vector3(-0.06, 0.5, 0), new THREE.Vector3(0.1, 0.88, 0), new THREE.Vector3(0.42, 0.92, 0)]);
    g.add(mesh(new THREE.TubeGeometry(path, 40, 0.013, 10), m));
    const shade = mesh(new THREE.CylinderGeometry(0.05, 0.15, 0.17, 32, 1, true), std(0xff5a2c, { roughness: 0.4, side: THREE.DoubleSide })); shade.position.set(0.47, 0.84, 0); shade.rotation.z = 0.35; g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe9c4 })); bulb.position.set(0.485, 0.8, 0); g.add(bulb);
    g.position.set(-2.0, 0, -0.3); g.rotation.y = -0.85;
    thing(g, { id: 'lights', label: 'Light switch', anchor: new THREE.Vector3(0.25, 1.02, 0.25) });
    cable([[-2.1, 0.012, -0.36], [-2.22, 0.006, -0.5], [-2.2, 0.006, -0.7], [-2.35, 0.006, -0.8], [-2.9, 0.006, -0.8]], 0.006);
  }

  /* ------------------------------------------------------------ Yagi antenna → writing */
  {
    const g = new THREE.Group(), al = std(0xc9ced6, { metalness: 0.9, roughness: 0.28 }), dark = std(0x1c1d20, { roughness: 0.5 });
    for (let i = 0; i < 3; i++) { const leg = cyl(0.011, 0.011, 0.5, dark, 8); leg.geometry = leg.geometry.clone(); leg.position.y = 0; leg.geometry.translate(0, -0.25, 0); const p = new THREE.Group(); p.position.y = 0.44; p.rotation.y = (i * 2 * PI) / 3; leg.rotation.x = 0.42; p.add(leg); g.add(p); }
    const mast = cyl(0.014, 0.014, 0.5, al, 10); mast.position.y = 0.42 + 0.25 - 0.02; g.add(mast);
    const head = new THREE.Group(); head.position.y = 0.92; head.rotation.set(0, 0.65, 0.5); g.add(head);
    const boom = box(1.0, 0.022, 0.022, al); head.add(boom);
    const lens = [0.52, 0.48, 0.4, 0.36, 0.33, 0.3, 0.27];
    lens.forEach((l, i) => { const e = mesh(new THREE.CylinderGeometry(0.006, 0.006, l, 8), i === 1 ? std(0xff5a2c, { roughness: 0.4 }) : al); e.rotation.x = PI / 2; e.position.set(-0.46 + i * 0.153, 0.016, 0); head.add(e); });
    g.position.set(1.95, 0, -0.35);
    thing(g, { id: 'writing', label: 'Writing', anchor: new THREE.Vector3(0.2, 0.62, 0.2) });
  }

  /* ------------------------------------------------------------ circuit board → services */
  let heartbeat = null;
  {
    const g = new THREE.Group(), gold = std(0xd8b25a, { metalness: 1, roughness: 0.3 }), black = std(0x131417, { roughness: 0.35 }), steel = std(0xc4c8cf, { metalness: 1, roughness: 0.28 });
    g.add(slab(0.56, 0.38, 0.014, 0.02, std(0x124a31, { roughness: 0.5 }), 0.003));
    const art = paint(1120, 760, (c, w, h) => {
      c.fillStyle = '#17603f'; c.fillRect(0, 0, w, h);
      c.lineCap = 'round'; c.lineJoin = 'round';
      // copper traces: runs with 45° bends, under the solder mask
      for (let i = 0; i < 46; i++) {
        let x = 80 + Math.random() * (w - 160), y = 110 + Math.random() * (h - 220);
        c.strokeStyle = 'rgba(70,170,115,.75)'; c.lineWidth = 3 + (i % 3) * 1.5; c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 4; k++) { const d = 40 + Math.random() * 150, dir = Math.floor(Math.random() * 8) * (Math.PI / 4); x = Math.max(50, Math.min(w - 50, x + Math.cos(dir) * d)); y = Math.max(100, Math.min(h - 100, y + Math.sin(dir) * d)); c.lineTo(x, y); }
        c.stroke(); c.fillStyle = '#d8b25a'; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.fillStyle = '#0d2a1c'; c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fill();
      }
      // header pads, mounting holes, silkscreen
      for (let i = 0; i < 16; i++) for (const y of [50, h - 50]) { c.fillStyle = '#d8b25a'; c.beginPath(); c.arc(80 + i * 64, y, 13, 0, 7); c.fill(); }
      for (const [x, y] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]]) { c.fillStyle = '#d8b25a'; c.beginPath(); c.arc(x, y, 20, 0, 7); c.fill(); c.fillStyle = '#0a0a0a'; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(240,244,240,.92)'; c.font = `600 30px ${MONO}`; c.fillText('MK-DEV  REV C', 96, h - 96); c.font = `500 20px ${MONO}`; c.fillText('PWR', 112, 500); c.fillText('ACT', 176, 500); c.fillText('5V  GND  TX  RX  SDA  SCL', 500, 96); c.fillText('USB', 720, 132);
      c.strokeStyle = 'rgba(240,244,240,.8)'; c.lineWidth = 2; c.strokeRect(96, 150, 330, 250); c.strokeRect(560, 250, 210, 210);
    });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.552, 0.372), std(0xffffff, { map: art, roughness: 0.38, metalness: 0.1 })); top.rotation.x = -PI / 2; top.position.y = 0.0146; top.receiveShadow = true; g.add(top);
    const mod = box(0.16, 0.022, 0.12, steel); mod.position.set(-0.15, 0.026, -0.05); g.add(mod);
    const ant = box(0.16, 0.004, 0.04, std(0x0e1512, { roughness: 0.6 })); ant.position.set(-0.15, 0.017, -0.14); g.add(ant);
    [[0.055, 0.0, 0.1, 0.1], [0.19, 0.09, 0.07, 0.05], [-0.04, 0.11, 0.05, 0.04]].forEach(([x, z, w, d]) => {
      const c = box(w, 0.014, d, black); c.position.set(x, 0.0215, z); g.add(c);
      const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.004, 0.012), steel, 16), m = new THREE.Matrix4();
      for (let i = 0; i < 8; i++) { m.setPosition(x - w / 2 + (w / 9) * (i + 1), 0.0165, z - d / 2 - 0.004); legs.setMatrixAt(i, m); m.setPosition(x - w / 2 + (w / 9) * (i + 1), 0.0165, z + d / 2 + 0.004); legs.setMatrixAt(8 + i, m); }
      g.add(legs);
    });
    const hdr = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.012, 0.02), black, 32), pins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.034, 0.006), gold, 32), m = new THREE.Matrix4();
    for (let i = 0; i < 16; i++) for (const [k, z] of [[0, 0.165], [16, -0.165]]) { const x = -0.24 + i * 0.032; m.setPosition(x, 0.02, z); hdr.setMatrixAt(k + i, m); m.setPosition(x, 0.034, z); pins.setMatrixAt(k + i, m); }
    pins.castShadow = true; g.add(hdr, pins);
    for (let i = 0; i < 2; i++) { const cap = cyl(0.016, 0.016, 0.04, std(0x24262b, { roughness: 0.25, metalness: 0.4 }), 20); cap.position.set(0.21 - i * 0.05, 0.014, -0.1); g.add(cap); const lid = cyl(0.0155, 0.0155, 0.002, steel, 20); lid.position.set(0.21 - i * 0.05, 0.054, -0.1); g.add(lid); }
    const btn = box(0.03, 0.012, 0.03, steel); btn.position.set(0.215, 0.02, 0.0); g.add(btn); const nub = cyl(0.008, 0.008, 0.008, black, 12); nub.position.set(0.215, 0.026, 0.0); g.add(nub);
    // lights: power is steady, activity beats; everything else stays dark
    const ledBody = (x, color) => { const b = box(0.014, 0.008, 0.009, std(0xe9ecef, { roughness: 0.4 })); b.position.set(x, 0.0185, 0.07); g.add(b); const l = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.0085, 0.007), new THREE.MeshBasicMaterial({ color })); l.position.set(x, 0.019, 0.07); g.add(l); return l; };
    ledBody(-0.215, 0x7be0a6); heartbeat = ledBody(-0.185, 0xff8a3d);
    // the USB socket on the back edge, with a plug in it
    const usb = box(0.05, 0.02, 0.045, steel); usb.position.set(0.1, 0.0245, -0.168); g.add(usb);
    const plug = box(0.05, 0.024, 0.07, black); plug.position.set(0.1, 0.0245, -0.225); g.add(plug);
    const boot = cyl(0.009, 0.014, 0.035, black, 12); boot.rotation.x = -PI / 2; boot.position.set(0.1, 0.0245, -0.26); g.add(boot);
    g.position.set(-0.72, 0, 0.92); g.rotation.y = 0.32;
    thing(g, { id: 'services', label: 'Services', anchor: new THREE.Vector3(-0.12, 0.1, 0.1) });
    // power: the cable runs behind the keyboard to the back of the monitor
    cable([[-0.707, 0.0245, 0.655], [-0.74, 0.02, 0.56], [-0.72, 0.007, 0.4], [-0.56, 0.007, 0.16], [-0.34, 0.007, -0.12], [-0.16, 0.007, -0.36], [-0.06, 0.014, -0.5]], 0.0065, 0x121316, g);
  }

  /* ------------------------------------------------------------ mug → FAQ */
  {
    const g = new THREE.Group(), cer = std(0xf1ede6, { roughness: 0.25, side: THREE.DoubleSide });
    const pts = [[0, 0], [0.085, 0], [0.095, 0.02], [0.1, 0.17], [0.092, 0.17], [0.086, 0.03], [0, 0.025]].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(mesh(new THREE.LatheGeometry(pts, 48), cer));
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.089, 40), std(0x3a2314, { roughness: 0.2 })); coffee.rotation.x = -PI / 2; coffee.position.y = 0.15; g.add(coffee);
    const handle = mesh(new THREE.TorusGeometry(0.05, 0.013, 12, 32, PI), cer); handle.rotation.z = -PI / 2; handle.position.set(0.098, 0.09, 0); g.add(handle);
    const coaster = cyl(0.14, 0.14, 0.008, std(0x8a6a4a, { roughness: 0.8 }), 40); g.add(coaster);
    g.position.set(-1.42, 0, 0.72); g.rotation.y = -0.6;
    thing(g, { id: 'faq', label: 'FAQ', anchor: new THREE.Vector3(0, 0.3, 0) });
  }

  /* ------------------------------------------------------------ notebook → about */
  {
    const g = new THREE.Group();
    g.add(slab(0.46, 0.62, 0.045, 0.02, std(0x7a1f2b, { roughness: 0.55 })));
    const pages = box(0.44, 0.03, 0.6, std(0xf1ede6, { roughness: 0.9 })); pages.position.set(0.006, 0.0225, 0); g.add(pages); pages.scale.set(0.985, 1, 0.985);
    const band = box(0.022, 0.05, 0.63, std(0x1c1d20)); band.position.set(0.15, 0.0235, 0); g.add(band);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), new THREE.MeshBasicMaterial({ map: paint(440, 240, (c, w, h) => { c.fillStyle = '#f1ede6'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1c12'; c.textAlign = 'center'; c.font = `600 54px ${FONT}`; c.fillText('About me', w / 2, 110); c.font = `500 28px ${MONO}`; c.fillStyle = '#7a1f2b'; c.fillText('LOGBOOK · 2019 →', w / 2, 170); }), toneMapped: false }));
    lbl.rotation.x = -PI / 2; lbl.position.set(-0.05, 0.0465, -0.12); g.add(lbl);
    const pen = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.3, 12), std(0x111214, { roughness: 0.3, metalness: 0.5 })); pen.rotation.set(PI / 2, 0, 0.5); pen.position.set(0.33, 0.01, 0.1); g.add(pen);
    g.position.set(1.32, 0, 0.78); g.rotation.y = -0.28;
    thing(g, { id: 'about', label: 'About me', anchor: new THREE.Vector3(0, 0.22, 0) });
  }

  /* ------------------------------------------------------------ phone → contact */
  {
    const g = new THREE.Group();
    g.add(slab(0.19, 0.38, 0.016, 0.03, std(0x101114, { roughness: 0.3, metalness: 0.5 }), 0.004));
    const ui = paint(360, 720, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b1a12'); gr.addColorStop(1, '#0f0c0a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.textAlign = 'center'; c.fillStyle = '#a8998a'; c.font = `500 26px ${MONO}`; c.fillText('INCOMING', w / 2, 120);
      c.fillStyle = '#f5ece0'; c.font = `600 48px ${FONT}`; c.fillText('Your idea', w / 2, 200);
      c.fillStyle = '#7be0a6'; c.beginPath(); c.arc(w / 2, 480, 70, 0, 7); c.fill();
      c.fillStyle = '#0f0c0a'; c.font = `600 30px ${FONT}`; c.fillText('Call', w / 2, 492);
      c.fillStyle = '#ffc078'; c.font = `500 24px ${MONO}`; c.fillText('BOOK A FREE CALL', w / 2, 630);
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.355), new THREE.MeshBasicMaterial({ map: ui, toneMapped: false })); face.rotation.x = -PI / 2; face.position.y = 0.0168; g.add(face);
    g.position.set(0.6, 0, 1.02); g.rotation.y = 0.22;
    thing(g, { id: 'contact', label: 'Contact', anchor: new THREE.Vector3(0, 0.08, 0) });
  }

  /* ------------------------------------------------------------ price card → pricing */
  {
    const g = new THREE.Group();
    const card = paint(560, 720, (c, w, h) => {
      c.fillStyle = '#f5ece0'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ff5a2c'; c.fillRect(0, 0, w, 14);
      c.fillStyle = '#7a6a5a'; c.font = `500 26px ${MONO}`; c.fillText('PRICING · USD', 44, 84);
      [['Consult call', '$100'], ['AI feature', 'from $1,500'], ['MVP build', 'from $3,000'], ['Part-time', '$1,500 / mo']].forEach(([a, b], i) => {
        const y = 180 + i * 130; c.fillStyle = '#1c1410'; c.font = `600 40px ${FONT}`; c.fillText(a, 44, y);
        c.fillStyle = '#ff5a2c'; c.font = `600 34px ${FONT}`; c.fillText(b, 44, y + 48);
        c.fillStyle = 'rgba(28,20,16,.15)'; c.fillRect(44, y + 72, w - 88, 2);
      });
    });
    const p = panel(0.34, 0.44, 0.012, 0.012, std(0xf5ece0, { roughness: 0.5 }), 0.003); g.add(p);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.325, 0.42), new THREE.MeshBasicMaterial({ map: card, toneMapped: false })); f.position.z = 0.0068; g.add(f);
    const foot = box(0.2, 0.012, 0.14, std(0x1c1d20)); foot.position.set(0, -0.22, -0.05); g.add(foot);
    const pivot = new THREE.Group(); pivot.add(g); g.position.y = 0.235; g.rotation.x = -0.2;
    pivot.position.set(1.02, 0, 0.12); pivot.rotation.y = -0.38;
    thing(pivot, { id: 'pricing', label: 'Pricing', anchor: new THREE.Vector3(0, 0.56, 0) });
  }

  /* ------------------------------------------------------------ pin board with project photos */
  const board = new THREE.Group();
  {
    const cork = paint(512, 320, (c, w, h) => { c.fillStyle = '#9a6f45'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '60,38,20' : '200,160,110'},${Math.random() * 0.25})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    const frame = panel(1.5, 0.86, 0.04, 0.02, std(0x3a2718, { roughness: 0.6 })); board.add(frame);
    const face = mesh(new THREE.PlaneGeometry(1.42, 0.78), std(0xffffff, { map: cork, roughness: 0.95 })); face.position.z = 0.021; face.castShadow = false; board.add(face);
    board.position.set(1.5, 1.6, -0.82); scene.add(board);
  }
  const pinProjects = (projects) => {
    const withShots = projects.map((p, i) => ({ p, i })).filter((x) => x.p.shot).slice(0, 8);
    const cols = 4, loader = new THREE.TextureLoader();
    withShots.forEach(({ p, i }, n) => {
      const g = new THREE.Group(), w = 0.3, h = 0.27;
      const paper = mesh(new THREE.PlaneGeometry(w, h), std(0xf7f3ec, { roughness: 0.8 })); g.add(paper);
      const tex = loader.load(p.shot); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const photo = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.03, (w - 0.03) / 1.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); photo.position.set(0, 0.025, 0.002); g.add(photo);
      const cap = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.03, 0.045), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: paint(480, 70, (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.fillStyle = '#1c1410'; c.textAlign = 'center'; c.font = `600 38px ${FONT}`; c.fillText(p.name.split(' — ')[0].slice(0, 22), cw / 2, 50); }) })); cap.position.set(0, -0.105, 0.002); g.add(cap);
      const pin = mesh(new THREE.SphereGeometry(0.014, 12, 10), std([0xff5a2c, 0x2e62c9, 0x7be0a6, 0xffc078][n % 4], { roughness: 0.3 })); pin.position.set(0, h / 2 - 0.02, 0.012); g.add(pin);
      const col = n % cols, row = Math.floor(n / cols);
      g.position.set(1.5 - 0.51 + col * 0.34, 1.6 + 0.18 - row * 0.36, -0.79 + n * 0.0015);
      g.rotation.z = ((n * 37) % 11 - 5) * 0.012;
      thing(g, { id: 'projects', project: i, label: p.name, quiet: true, anchor: new THREE.Vector3(0, 0.2, 0) });
    });
  };

  /* ------------------------------------------------------------ a framed mission patch on the left wall */
  {
    const art = paint(600, 600, (c, w, h) => {
      c.fillStyle = '#12151a'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ffc078'; c.lineWidth = 6; c.beginPath(); c.arc(300, 300, 230, 0, 7); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.arc(300, 300, 205, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(255,192,120,.5)'; c.beginPath(); c.ellipse(300, 300, 190, 70, -0.5, 0, 7); c.stroke();
      c.fillStyle = '#ff5a2c'; c.beginPath(); c.arc(300, 300, 62, 0, 7); c.fill();
      c.fillStyle = '#f5ece0'; c.beginPath(); c.arc(452, 208, 12, 0, 7); c.fill();
      c.textAlign = 'center'; c.font = `600 30px ${MONO}`; c.fillText('IDEA → ORBIT', 300, 470);
      c.fillStyle = '#ffc078'; c.font = `500 22px ${MONO}`; c.fillText('SURABAYA · 7.26° S 112.75° E', 300, 150);
    });
    const g = new THREE.Group();
    g.add(panel(0.74, 0.74, 0.035, 0.015, std(0x17181b, { roughness: 0.5 })));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), new THREE.MeshBasicMaterial({ map: art, toneMapped: false })); f.position.z = 0.019; g.add(f);
    g.position.set(-1.05, 1.62, -0.82); g.scale.setScalar(0.85); scene.add(g);
  }

  /* ------------------------------------------------------------ dust in the light */
  const DUST = 140, dustPos = new Float32Array(DUST * 3), dustSeed = [];
  for (let i = 0; i < DUST; i++) { dustPos.set([-2.4 + Math.random() * 4.8, 0.1 + Math.random() * 1.9, -0.6 + Math.random() * 2.2], i * 3); dustSeed.push(Math.random() * 6.28, 0.3 + Math.random() * 0.7); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustTex = paint(32, 32, (g) => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: dustTex, color: 0xffd9a8, size: 0.022, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  if (!still) scene.add(dust);

  /* ------------------------------------------------------------ day and night: it is dark here when it is dark in Surabaya */
  const wibHour = (new Date().getUTCHours() + 7) % 24;
  let night = wibHour >= 18 || wibHour < 6, dusk = night ? 1 : 0;
  try { const saved = sessionStorage.getItem('deck-night'); if (saved) night = saved === '1'; } catch {}
  const mix = (a, b, n) => a + (b - a) * n, bgDay = new THREE.Color(0x0c0a09), bgNight = new THREE.Color(0x030305);
  const light = (n) => {
    hemi.intensity = mix(0.95, 0.07, n); key.intensity = mix(2.6, 0.1, n); wash.intensity = mix(14, 0.8, n);
    lampLight.intensity = mix(9, 34, n); lampLight.distance = mix(3.2, 4.6, n); glow.intensity = mix(0.9, 3.4, n); glow.distance = mix(2.6, 4.2, n);
    scene.environmentIntensity = mix(0.55, 0.1, n); renderer.toneMappingExposure = mix(1.15, 1.3, n);
    scene.background.copy(bgDay).lerp(bgNight, n); scene.fog.color.copy(scene.background); dust.material.opacity = mix(0.22, 0.6, n);
    document.documentElement.classList.toggle('is-night', n > 0.5);
  };
  light(dusk);

  /* ------------------------------------------------------------ labels */
  const tags = hot.filter((d) => !d.quiet).map((d) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tag';
    b.innerHTML = `<b>${d.label}</b><i></i>`; b.setAttribute('aria-label', `Open ${d.label}`);
    b.addEventListener('click', () => open(d));
    b.addEventListener('pointerenter', () => { hover = d; }); b.addEventListener('pointerleave', () => { if (hover === d) hover = null; });
    tagsEl.appendChild(b); d.tag = b; return d;
  });

  /* ------------------------------------------------------------ camera + interaction */
  let W = 1, H = 1, dist = 3.6, panRange = 0, pan = 0, panTo = 0, camY = 1.42, restY = 0.74;
  const mouse = new THREE.Vector2(0, 0), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const v = new THREE.Vector3();
  let hover = null, winsOpen = 0, focus = null, tour = false, zoom = 0, lookX = 0, lookY = 0.74;
  const resize = () => {
    W = innerWidth; H = innerHeight; renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // a tall phone looks down at the desk from higher up and closer, so the scene fills the screen
    const tall = camera.aspect < 0.7;
    camera.fov = tall ? 50 : camera.aspect < 1 ? 46 : 34; camY = tall ? 2.5 : 1.42; restY = tall ? 0.42 : 0.74;
    const t = Math.tan((camera.fov * PI) / 360);
    dist = tall ? 4.7 : Math.min(5.6, Math.max(3.9, 2.3 / (t * camera.aspect)));
    panRange = Math.max(0, 2.2 - t * dist * camera.aspect);
    camera.updateProjectionMatrix();
    if (panRange > 0.3) document.getElementById('hint').textContent = 'Drag sideways to look around · tap things to open them';
  };
  addEventListener('resize', resize); resize();

  const pick = (x, y) => {
    ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(hot.map((d) => d.group), true)[0];
    if (!hit) return null;
    let o = hit.object; while (o && !o.userData.hs) o = o.parent;
    return o ? o.userData.hs : null;
  };
  const open = (d) => {
    if (d.id === 'lights') { night = !night; try { sessionStorage.setItem('deck-night', night ? '1' : '0'); } catch {} return; }
    if (d.id === 'awards' && !still) rocket.go = true;
    focus = d; v.copy(d.anchor).add(d.group.position).project(camera); send('deck:open', { id: d.id, project: d.project, origin: { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H + 30 } }); document.getElementById('hint').classList.add('is-off'); };
  let down = null;
  canvas.addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / W) * 2 - 1, (e.clientY / H) * 2 - 1);
    if (down) { const dx = e.clientX - down.x; if (Math.abs(dx) > 8) down.moved = true; if (down.moved && panRange) panTo = Math.max(-panRange, Math.min(panRange, down.pan - (dx / W) * dist * 0.9)); }
    else { hover = pick(e.clientX, e.clientY); canvas.style.cursor = hover ? 'pointer' : panRange ? 'grab' : ''; }
  });
  // Open on the click, not on pointerup: on a touchscreen the click arrives after pointerup, and it would
  // land on the backdrop that has just appeared and close the sheet again.
  let dragged = false;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, pan: panTo, moved: false }; dragged = false; try { canvas.setPointerCapture(e.pointerId); } catch {} });
  const lift = () => { if (down && down.moved) dragged = true; down = null; };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('click', (e) => { if (dragged) { dragged = false; return; } const h = pick(e.clientX, e.clientY); if (h) open(h); });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  addEventListener('deck:wins', (e) => { winsOpen = e.detail.open.length; if (!winsOpen) focus = null; if (!e.detail.open.includes('awards')) rocket.go = false; });
  addEventListener('deck:project', (e) => setScreen(e.detail.project));
  addEventListener('deck:focus', (e) => { const id = e.detail.id; tour = !!id; focus = id ? hot.find((d) => d.id === id && !d.quiet) || null : null; rocket.go = id === 'awards' && !still; if (id) document.getElementById('hint').classList.add('is-off'); });
  addEventListener('deck:lights', () => { night = !night; try { sessionStorage.setItem('deck-night', night ? '1' : '0'); } catch {} });
  const boot = (projects) => { pinProjects(projects); if (window.DECK) setScreen(projects[window.DECK.index]); };
  if (window.DECK) boot(window.DECK.projects); else addEventListener('deck:ready', (e) => boot(e.detail.projects), { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawScreen);
  setTimeout(() => document.getElementById('hint').classList.add('is-off'), 9000);

  /* ------------------------------------------------------------ loop */
  const clock = new THREE.Clock();
  let first = true, intro = still ? 0 : 1;
  const frame = () => {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const raw = clock.getDelta(), dt = Math.min(0.05, raw), rdt = Math.min(0.3, raw), t = clock.elapsedTime, k = 1 - Math.pow(0.001, dt);
    pan += (panTo - pan) * k;
    zoom += ((focus ? (tour ? 2.1 : 1) : 0) - zoom) * k * 0.7;
    const fx = focus ? focus.base.x * (tour ? 0.85 : 0.45) : 0, fy = focus ? Math.min(1.3, focus.base.y * 0.5 + 0.66) : restY;
    lookX += (pan + fx - lookX) * k * 0.7; lookY += (fy - lookY) * k * 0.7;
    const mx = still ? 0 : mouse.x, my = still ? 0 : mouse.y;
    if (intro > 0.001 && !first) intro += (0 - intro) * (1 - Math.pow(0.02, dt)); else if (!first) intro = 0;
    const e = intro * intro;
    camera.position.set(lookX + mx * 0.22 - e * 1.5, camY - my * 0.1 - zoom * 0.12 + e * 1.1, dist - zoom * 0.55 + e * 2.6);
    camera.lookAt(lookX + mx * 0.04, lookY, -0.2);
    const dn = night ? 1 : 0; if (Math.abs(dn - dusk) > 0.002) { dusk += (dn - dusk) * (1 - Math.pow(0.03, dt)); light(dusk); }
    // rocket: lights its motor and leaves while Awards is open, settles back on the pad after
    if (rocket.go) { rocket.fire = Math.min(1, rocket.fire + rdt * 1.6); if (rocket.fire > 0.8) rocket.v += rdt * 1.5; }
    else { rocket.fire = Math.max(0, rocket.fire - rdt * 3); rocket.v = 0; }
    rocket.y = rocket.go ? Math.min(6, rocket.y + rocket.v * rdt) : rocket.y + (0 - rocket.y) * k * 0.6;
    rocket.r.position.y = 0.1 + rocket.y; rocket.r.position.x = rocket.go && rocket.y < 0.02 ? (Math.random() - 0.5) * 0.004 * rocket.fire : 0;
    rocket.flame.visible = rocket.fire > 0.02; rocket.flame.scale.set(1, rocket.fire * (0.8 + Math.random() * 0.4), 1); rocket.light.intensity = rocket.fire * (2.2 + Math.random() * 1.2);
    if (!still) { const a = dustGeo.attributes.position; for (let i = 0; i < DUST; i++) { const ph = dustSeed[i * 2], sp = dustSeed[i * 2 + 1]; a.array[i * 3] += Math.sin(t * 0.3 * sp + ph) * 0.0006; let y = a.array[i * 3 + 1] + 0.0009 * sp; if (y > 2.1) y = 0.08; a.array[i * 3 + 1] = y; } a.needsUpdate = true; }
    hot.forEach((d) => {
      const on = hover === d && !winsOpen ? 1 : 0;
      d.lift += (on - d.lift) * k * 1.6;
      d.group.position.y = d.base.y + d.lift * (d.quiet ? 0 : 0.03);
      d.group.scale.setScalar(1 + d.lift * 0.045);
      if (d.quiet) d.group.position.z = d.base.z + d.lift * 0.03;
    });
    if (!still) {
      leds.forEach((l, i) => { l.visible = i === 0 ? (t % 2) < 0.12 : i === 2; });
      if (heartbeat) { const b = t % 1.2; heartbeat.visible = b < 0.08 || (b > 0.2 && b < 0.28); }
    }
    renderer.render(scene, camera);
    tags.forEach((d) => {
      v.copy(d.anchor).add(d.group.position).project(camera);
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
      d.tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      d.tag.style.opacity = winsOpen ? '0' : '1'; d.tag.style.pointerEvents = winsOpen ? 'none' : '';
      d.tag.classList.toggle('is-hot', hover === d || (tour && focus === d));
    });
    if (first) { first = false; veil.classList.add('is-off'); }
  };
  frame();
}
