import { CAMPUS_LOCATIONS, CAMPUS_ZONES } from '../data/campusData';

export function buildStandaloneHtmlContent(): string {
  const locationsJson = JSON.stringify(CAMPUS_LOCATIONS);
  const zonesJson = JSON.stringify(CAMPUS_ZONES);

  return `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>แผนที่โรงเรียนศรัทธาสมุทร 3 มิติ (Standalone HTML)</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; font-family: 'Prompt', system-ui, sans-serif; background: #87ceeb; user-select: none; }
    #canvas-wrap { position: fixed; inset: 0; }
    #labels-layer { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 10; }
    .floating-label {
      position: absolute; top: 0; left: 0; pointer-events: auto;
      background: rgba(255,255,255,0.94); color: #0f172a;
      border: 1px solid rgba(15,23,42,0.12); border-radius: 8px;
      padding: 4px 10px; font-size: 12px; font-weight: 600;
      box-shadow: 0 3px 10px rgba(15,23,42,0.16); cursor: pointer;
      white-space: nowrap; transition: background 0.15s, color 0.15s, box-shadow 0.15s;
    }
    .floating-label:hover, .floating-label.active {
      background: #2563eb; color: #ffffff; border-color: #1d4ed8;
    }
    body.night .floating-label {
      background: rgba(15,23,42,0.92); color: #f8fafc; border-color: rgba(148,163,184,0.28);
    }
    body.night .floating-label:hover, body.night .floating-label.active {
      background: #3b82f6; color: #ffffff;
    }
    .hud-card {
      position: fixed; z-index: 20;
      background: rgba(255,255,255,0.94); color: #0f172a;
      border: 1px solid rgba(15,23,42,0.1); border-radius: 14px;
      box-shadow: 0 10px 28px rgba(15,23,42,0.14);
    }
    body.night .hud-card {
      background: rgba(15,23,42,0.92); color: #f1f5f9; border-color: rgba(148,163,184,0.22);
    }
    #top-bar { top: 14px; left: 14px; padding: 10px 16px; display: flex; align-items: center; gap: 14px; }
    #left-menu { top: 76px; left: 14px; width: 256px; max-height: calc(100vh - 100px); overflow-y: auto; padding: 12px; }
    #right-time { top: 14px; right: 14px; width: 240px; padding: 12px 14px; }
    #right-sound { top: 158px; right: 14px; width: 240px; padding: 12px 14px; }
    #info-card { bottom: 18px; left: 50%; transform: translateX(-50%); max-width: 460px; width: 90vw; padding: 14px 18px; display: none; }
    .zone-title { font-size: 11px; font-weight: 700; color: #64748b; margin: 10px 0 6px; }
    .menu-btn {
      display: block; width: 100%; text-align: left; background: transparent;
      border: 0; border-radius: 8px; padding: 6px 10px; font-family: inherit;
      font-size: 13px; font-weight: 500; color: inherit; cursor: pointer;
    }
    .menu-btn:hover { background: rgba(37,99,235,0.1); }
    .menu-btn.active { background: #2563eb; color: #ffffff; }
    .pill-btn {
      border: 1px solid rgba(100,116,139,0.25); background: transparent; color: inherit;
      border-radius: 8px; padding: 5px 10px; font-size: 12px; font-weight: 600;
      font-family: inherit; cursor: pointer;
    }
    .pill-btn:hover { background: rgba(37,99,235,0.1); }
    .pill-btn.active { background: #2563eb; color: #ffffff; border-color: #1d4ed8; }
    input[type="range"] { width: 100%; margin: 10px 0; accent-color: #2563eb; cursor: pointer; }
  </style>
  <script type="importmap">
    {
      "imports": {
        "three": "https://unpkg.com/three@0.170.0/build/three.module.js",
        "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/"
      }
    }
  </script>
</head>
<body>
  <div id="canvas-wrap"></div>
  <div id="labels-layer"></div>

  <div id="top-bar" class="hud-card">
    <div>
      <div style="font-size:15px;font-weight:700;">โรงเรียนศรัทธาสมุทร</div>
      <div style="font-size:11px;opacity:0.7;">แผนที่โรงเรียน 3 มิติ · Low-Poly</div>
    </div>
    <button id="btn-overview" class="pill-btn">มุมมองรวม</button>
    <button id="btn-toggle-labels" class="pill-btn">ซ่อนป้าย</button>
  </div>

  <aside id="left-menu" class="hud-card"></aside>

  <aside id="right-time" class="hud-card">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:13px;font-weight:700;">เวลาในโรงเรียน</span>
      <span id="time-display" style="font-size:13px;font-weight:700;color:#2563eb;">10:30 น.</span>
    </div>
    <input id="time-slider" type="range" min="0" max="24" step="0.25" value="10.5" />
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">
      <button class="pill-btn time-preset" data-hour="7">เช้า</button>
      <button class="pill-btn time-preset" data-hour="12">กลางวัน</button>
      <button class="pill-btn time-preset" data-hour="17.75">เย็น</button>
      <button class="pill-btn time-preset" data-hour="21">กลางคืน</button>
    </div>
  </aside>

  <aside id="right-sound" class="hud-card">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:13px;font-weight:700;">เสียงประกอบ</span>
      <button id="btn-sound-toggle" class="pill-btn active">เปิดอยู่</button>
    </div>
    <div style="display:flex;align-items:center;gap:8px;">
      <input id="volume-slider" type="range" min="0" max="1" step="0.05" value="0.6" />
      <span id="volume-display" style="font-size:11px;font-weight:700;width:36px;text-align:right;">60%</span>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
      <button id="btn-ambience" class="pill-btn active">บรรยากาศ</button>
      <button id="btn-sfx" class="pill-btn active">เอฟเฟกต์</button>
    </div>
    <button id="btn-bell" class="pill-btn" style="width:100%;">ฟังเสียงออดโรงเรียน</button>
  </aside>

  <div id="info-card" class="hud-card">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div>
        <div id="info-cat" style="font-size:11px;font-weight:600;opacity:0.7;"></div>
        <div id="info-title" style="font-size:16px;font-weight:700;margin:2px 0 4px;"></div>
        <div id="info-desc" style="font-size:13px;line-height:1.5;opacity:0.86;"></div>
      </div>
      <button id="info-close" class="pill-btn">ปิด</button>
    </div>
  </div>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

    const LOCATIONS = ${locationsJson};
    const ZONES = ${zonesJson};

    const wrap = document.getElementById('canvas-wrap');
    const labelsLayer = document.getElementById('labels-layer');
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.FogExp2(0x87ceeb, 0.0022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 700);
    camera.position.set(0, 88, 108);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, -4);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.maxPolarAngle = Math.PI * 0.465;
    controls.minDistance = 16;
    controls.maxDistance = 190;

    let isFlying = false;
    const targetCamPos = new THREE.Vector3(0, 88, 108);
    const targetLookAt = new THREE.Vector3(0, 0, -4);
    controls.addEventListener('start', () => { isFlying = false; });

    const hemi = new THREE.HemisphereLight(0xbbe6ff, 0x5c8044, 0.78);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff5e4, 1.85);
    sun.position.set(55, 85, 45);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -92; sun.shadow.camera.right = 92;
    sun.shadow.camera.top = 92; sun.shadow.camera.bottom = -92;
    scene.add(sun);

    const nightLights = [];
    [[5,12,-52],[ -3,14,-22],[-10,14,10],[48,18,14]].forEach(([x,y,z]) => {
      const p = new THREE.PointLight(0xffcf70, 0, 72, 1.4);
      p.position.set(x,y,z);
      scene.add(p);
      nightLights.push(p);
    });

    const std = (c, r=0.72) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const windowGlow = new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0xffc65c, emissiveIntensity: 0, roughness: 0.2 });
    const lampBulb = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xffd166, emissiveIntensity: 0.1 });

    // Ground & Roads
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), std(0x74b848, 0.95));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.15; outer.receiveShadow = true;
    scene.add(outer);

    const campus = new THREE.Mesh(new THREE.BoxGeometry(156, 0.2, 112), std(0x86cb56, 0.92));
    campus.position.set(0, -0.05, -2); campus.receiveShadow = true;
    scene.add(campus);

    const asphalt = std(0x475569, 0.88);
    const addRoad = (x,z,w,d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), asphalt);
      m.position.set(x, 0.05, z); m.receiveShadow = true; scene.add(m);
    };
    addRoad(0, -61, 240, 11.5);
    addRoad(14, -4, 5.2, 106);
    addRoad(-60, -4, 4.4, 104);
    addRoad(-23, -15.5, 76, 4.0);
    addRoad(-23, 22, 76, 4.0);
    addRoad(-23, 48, 76, 4.0);

    const buildingsGroup = new THREE.Group();
    scene.add(buildingsGroup);

    function addBlock(id, x, z, w, h, d, wallColor, roofColor, roofType='gable') {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(wallColor));
      body.position.y = h / 2;
      const win = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h * 0.45, d + 0.14), windowGlow);
      win.position.y = h * 0.58;
      g.add(body, win);

      if (roofType === 'dome') {
        const dome = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, d, 12, 1, false, 0, Math.PI), std(roofColor, 0.4));
        dome.rotation.z = Math.PI / 2; dome.rotation.y = Math.PI / 2;
        dome.position.y = h;
        g.add(dome);
      } else {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.4, 4), std(roofColor, 0.5));
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
        roof.position.y = h + 1.2;
        g.add(roof);
      }
      g.position.set(x, 0, z);
      g.traverse(c => { c.userData.locationId = id; if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
      buildingsGroup.add(g);
    }

    // Core Campus Landmarks
    addBlock('school-sign', -3, -52.5, 14, 3.6, 1.2, 0x0f294a, 0xf5c451, 'flat');
    addBlock('main-gate', 14, -50, 9, 4.5, 3, 0xfaf3e6, 0xea6d28);
    addBlock('st-cafe', -28, -48, 5, 2.6, 3.6, 0xfaf3e6, 0xea6d28);
    addBlock('student-affairs', 22, -45.5, 8.5, 4.4, 7.5, 0xf8fafc, 0xea6d28);
    addBlock('basketball-court', 40, -44.5, 11.5, 0.3, 11.5, 0x2b6cb0, 0xed8936);
    addBlock('sports-center', 59, -39, 16, 7.5, 17, 0xfaf3e6, 0xea6d28);
    addBlock('building-89', 23, -31.5, 10.5, 4.4, 5.5, 0xfaf3e6, 0x0d9488);
    addBlock('library-100', 37, -31.5, 12.5, 4.8, 5.8, 0xf8fafc, 0xef4444);
    addBlock('blue-dome', -3, -33, 21, 5.5, 17, 0xe2e8f0, 0x2563eb, 'dome');
    addBlock('flagpole', -2, -19.5, 4.5, 1.2, 4.5, 0xf8fafc, 0xf59e0b);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 12, 8), std(0xf8fafc, 0.3));
    pole.position.set(-2, 6, -19.5); scene.add(pole);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.8, 0.1), std(0xdc2626));
    flag.position.set(-0.4, 11, -19.5); scene.add(flag);

    addBlock('buddha-shrine', 7.5, -21, 4.5, 3.8, 4.5, 0xfaf3e6, 0xf59e0b);
    addBlock('building-1', -4, -8, 28, 4.8, 5.5, 0xfaf3e6, 0xea6d28);
    addBlock('academic-courtyard', -15.5, 1, 14, 0.5, 9.5, 0xe2e8f0, 0xea6d28);
    addBlock('canteen', 6, 7, 12, 5.2, 20, 0xfaf3e6, 0xea6d28, 'dome');
    addBlock('parking-center', -17, -14.5, 13, 2.4, 4.2, 0x94a3b8, 0x60a5fa);
    addBlock('infirmary', -23, 17.5, 8.5, 3.0, 5.5, 0xd1fae5, 0x0d9488);
    addBlock('yellow-building', -20, 29, 5.2, 4.4, 7.5, 0xfcd34d, 0xea6d28);
    addBlock('building-5', -3, 40, 31, 6.4, 6.2, 0xfaf3e6, 0xea6d28);

    addBlock('swimming-pool', -67, -37, 12, 0.5, 22, 0x22d3ee, 0xf8fafc);
    addBlock('tennis-courts', -46, -38, 22.5, 0.3, 13.5, 0x379e72, 0x2e7d5b);
    addBlock('thong-urai-hall', -52, -4, 10.5, 5.4, 14.5, 0xf8fafc, 0x60a5fa);
    addBlock('red-dome', -37.5, -4, 8.8, 4.8, 14.5, 0xf8fafc, 0xef4444, 'dome');
    addBlock('student-dev-building', -28, -4, 5.5, 4.4, 14.5, 0xf8fafc, 0x0d9488);
    addBlock('workshop', -67, 14, 6.2, 3.2, 28, 0xcbd5e1, 0x475569);
    addBlock('building-4', -41, 29, 24, 6.2, 5.6, 0xfaf3e6, 0xea6d28);
    addBlock('art-dance-buildings', -40, 41, 18, 4.2, 5.5, 0xd1fae5, 0x0d9488);

    addBlock('grandstand', 23.5, 14, 6.2, 4.6, 24, 0xdbe2ea, 0x60a5fa);
    addBlock('football-field', 48, 14, 34, 0.25, 58, 0x3b9c43, 0xc95b3c);

    // Streetlamps
    for (let z = -48; z <= 44; z += 16) {
      [11.2, 16.8].forEach(lx => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.4, 6), std(0x334155));
        p.position.set(lx, 2.2, z);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), lampBulb);
        b.position.set(lx, 4.5, z);
        scene.add(p, b);
      });
    }

    // UI Binding
    const leftMenu = document.getElementById('left-menu');
    const infoCard = document.getElementById('info-card');
    const labelMap = new Map();
    const menuMap = new Map();
    let labelsVisible = true;

    // Web Audio Sound Engine
    let audioCtx = null, masterGain = null, ambGain = null, sfxGain = null;
    let soundOn = true, soundVol = 0.6, ambOn = true, sfxOn = true, curHour = 10.5;
    function ensureAudio() {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = soundOn ? soundVol : 0;
        masterGain.connect(audioCtx.destination);
        ambGain = audioCtx.createGain();
        ambGain.gain.value = ambOn ? 0.5 : 0;
        ambGain.connect(masterGain);
        sfxGain = audioCtx.createGain();
        sfxGain.gain.value = sfxOn ? 0.85 : 0;
        sfxGain.connect(masterGain);
        setInterval(() => {
          if (!audioCtx || audioCtx.state !== 'running' || !soundOn || !ambOn) return;
          const isNight = curHour >= 19 || curHour <= 5;
          const t = audioCtx.currentTime;
          const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
          osc.type = isNight ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(isNight ? 3900 : 2300 + Math.random() * 800, t);
          if (!isNight) osc.frequency.exponentialRampToValueAtTime(3200, t + 0.06);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.025, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
          osc.connect(g); g.connect(ambGain); osc.start(t); osc.stop(t + 0.1);
        }, 1600);
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    }
    function syncAudio() {
      if (!audioCtx) return;
      masterGain.gain.setTargetAtTime(soundOn ? soundVol : 0, audioCtx.currentTime, 0.04);
      ambGain.gain.setTargetAtTime(ambOn ? 0.5 : 0, audioCtx.currentTime, 0.04);
      sfxGain.gain.setTargetAtTime(sfxOn ? 0.85 : 0, audioCtx.currentTime, 0.04);
    }
    function playChime(freqs) {
      const ctx = ensureAudio();
      if (!ctx || !soundOn || !sfxOn) return;
      freqs.forEach((f, i) => {
        const t = ctx.currentTime + i * 0.06;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.14, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.3);
      });
    }
    window.addEventListener('pointerdown', () => ensureAudio(), { once: true });

    const btnSound = document.getElementById('btn-sound-toggle');
    const volSlider = document.getElementById('volume-slider');
    const volDisplay = document.getElementById('volume-display');
    const btnAmb = document.getElementById('btn-ambience');
    const btnSfx = document.getElementById('btn-sfx');
    btnSound.onclick = () => {
      ensureAudio(); soundOn = !soundOn;
      btnSound.textContent = soundOn ? 'เปิดอยู่' : 'ปิดเสียง';
      btnSound.classList.toggle('active', soundOn);
      volDisplay.textContent = soundOn ? Math.round(soundVol * 100) + '%' : '0%';
      syncAudio();
    };
    volSlider.oninput = (e) => {
      ensureAudio(); soundVol = parseFloat(e.target.value); soundOn = soundVol > 0;
      btnSound.textContent = soundOn ? 'เปิดอยู่' : 'ปิดเสียง';
      btnSound.classList.toggle('active', soundOn);
      volDisplay.textContent = Math.round(soundVol * 100) + '%';
      syncAudio();
    };
    btnAmb.onclick = () => { ensureAudio(); ambOn = !ambOn; btnAmb.classList.toggle('active', ambOn); syncAudio(); };
    btnSfx.onclick = () => { ensureAudio(); sfxOn = !sfxOn; btnSfx.classList.toggle('active', sfxOn); syncAudio(); };
    document.getElementById('btn-bell').onclick = () => { playChime([659.25, 523.25, 587.33, 392.0]); };

    function selectLocation(id) {
      const loc = LOCATIONS.find(l => l.id === id);
      if (!loc) return;
      playChime([523.25, 659.25, 783.99]);
      targetLookAt.set(loc.position[0], loc.position[1] + 2, loc.position[2]);
      targetCamPos.set(loc.position[0] + loc.cameraOffset[0], loc.position[1] + loc.cameraOffset[1], loc.position[2] + loc.cameraOffset[2]);
      isFlying = true;
      document.getElementById('info-cat').textContent = loc.category;
      document.getElementById('info-title').textContent = loc.name;
      document.getElementById('info-desc').textContent = loc.description;
      infoCard.style.display = 'block';
      labelMap.forEach((el, k) => el.classList.toggle('active', k === id));
      menuMap.forEach((el, k) => el.classList.toggle('active', k === id));
    }

    ZONES.forEach(z => {
      const h = document.createElement('div');
      h.className = 'zone-title';
      h.textContent = z.label;
      leftMenu.appendChild(h);
      LOCATIONS.filter(l => l.zone === z.id).forEach(loc => {
        const btn = document.createElement('button');
        btn.className = 'menu-btn';
        btn.textContent = loc.shortLabel;
        btn.onclick = () => selectLocation(loc.id);
        leftMenu.appendChild(btn);
        menuMap.set(loc.id, btn);

        const lbl = document.createElement('button');
        lbl.className = 'floating-label';
        lbl.textContent = loc.shortLabel;
        lbl.onclick = () => selectLocation(loc.id);
        labelsLayer.appendChild(lbl);
        labelMap.set(loc.id, lbl);
      });
    });

    document.getElementById('btn-overview').onclick = () => {
      playChime([659.25, 523.25]);
      targetCamPos.set(0, 88, 108);
      targetLookAt.set(0, 0, -4);
      isFlying = true;
      infoCard.style.display = 'none';
      labelMap.forEach(el => el.classList.remove('active'));
      menuMap.forEach(el => el.classList.remove('active'));
    };

    document.getElementById('btn-toggle-labels').onclick = (e) => {
      labelsVisible = !labelsVisible;
      e.target.textContent = labelsVisible ? 'ซ่อนป้าย' : 'แสดงป้าย';
      labelsLayer.style.display = labelsVisible ? 'block' : 'none';
    };

    document.getElementById('info-close').onclick = () => { infoCard.style.display = 'none'; };

    const timeSlider = document.getElementById('time-slider');
    const timeDisplay = document.getElementById('time-display');
    function updateTime(hour) {
      const h = ((hour % 24) + 24) % 24;
      curHour = h;
      const hh = Math.floor(h).toString().padStart(2, '0');
      const mm = Math.floor((h % 1) * 60).toString().padStart(2, '0');
      timeDisplay.textContent = hh + ':' + mm + ' น.';
      let night = 0;
      if (h >= 19 || h <= 5) night = 1;
      else if (h > 16.5 && h < 19) night = (h - 16.5) / 2.5;
      else if (h > 5 && h < 7.5) night = 1 - (h - 5) / 2.5;

      document.body.classList.toggle('night', night > 0.55);
      const sky = new THREE.Color(0x87ceeb).lerp(new THREE.Color(0x0b132b), night);
      scene.background.copy(sky);
      scene.fog.color.copy(sky);
      sun.intensity = THREE.MathUtils.lerp(1.9, 0.45, night);
      hemi.intensity = THREE.MathUtils.lerp(0.78, 0.35, night);
      windowGlow.emissiveIntensity = night * 1.75;
      lampBulb.emissiveIntensity = 0.1 + night * 2.4;
      nightLights.forEach(pt => { pt.intensity = night * 48; });
    }
    timeSlider.oninput = (e) => updateTime(parseFloat(e.target.value));
    document.querySelectorAll('.time-preset').forEach(b => {
      b.onclick = () => {
        const h = parseFloat(b.dataset.hour);
        timeSlider.value = h;
        updateTime(h);
      };
    });

    const vec = new THREE.Vector3();
    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      if (isFlying) {
        camera.position.lerp(targetCamPos, 1 - Math.exp(-5 * dt));
        controls.target.lerp(targetLookAt, 1 - Math.exp(-5 * dt));
      }
      controls.update();
      LOCATIONS.forEach(loc => {
        const el = labelMap.get(loc.id);
        if (!el) return;
        vec.set(loc.position[0], loc.labelHeight, loc.position[2]).project(camera);
        if (vec.z > 1 || vec.z < -1) { el.style.opacity = '0'; return; }
        const sx = (vec.x + 1) / 2 * window.innerWidth;
        const sy = -(vec.y - 1) / 2 * window.innerHeight;
        el.style.opacity = '1';
        el.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-100%)';
      });
      renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  </script>
</body>
</html>`;
}
