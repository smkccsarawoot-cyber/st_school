import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMPUS_LOCATIONS, CampusLocation, OVERVIEW_CAMERA } from '../data/campusData';
import {
  buildAcademicBuilding,
  buildAcademicCourtyard,
  buildAuditorium,
  buildBasketballCourt,
  buildBuddhaShrine,
  buildCar,
  buildCurvedDomeHall,
  buildFlagpolePlaza,
  buildFootballStadium,
  buildGrandstand,
  buildInfirmary,
  buildMainGate,
  buildParkingShed,
  buildSchoolSign,
  buildSportsCenter,
  buildStCafe,
  buildSwimmingPool,
  buildTennisCourts,
  buildWorkshopCluster,
} from './builders';
import { createCampusMaterials } from './materials';

export interface CampusSceneController {
  focusLocation: (locationId: string) => void;
  resetOverview: () => void;
  setTimeOfDay: (hour: number) => void;
  registerLabelElement: (locationId: string, el: HTMLButtonElement | null) => void;
  setLabelsVisible: (visible: boolean) => void;
  dispose: () => void;
}

interface CreateCampusSceneOptions {
  container: HTMLElement;
  onSelectLocation: (locationId: string | null) => void;
  onWebglError?: (message: string) => void;
}

// Pre-allocated math helpers for zero GC inside render loop
const _vec3 = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3(...OVERVIEW_CAMERA.position);
const _targetLookAt = new THREE.Vector3(...OVERVIEW_CAMERA.target);
const _dayColor = new THREE.Color(0x87ceeb);
const _sunsetColor = new THREE.Color(0xfb923c);
const _dawnColor = new THREE.Color(0xfda4af);
const _nightColor = new THREE.Color(0x0b132b);
const _skyColor = new THREE.Color();
const _sunColor = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _dummy = new THREE.Object3D();

export function createCampusScene({
  container,
  onSelectLocation,
  onWebglError,
}: CreateCampusSceneOptions): CampusSceneController {
  // Detect Software WebGL (SwiftShader, llvmpipe, WARP) from renderer string
  const isSoftwareGl = (() => {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  })();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
  } catch {
    onWebglError?.('เบราว์เซอร์ไม่รองรับ WebGL สำหรับแสดงผลแผนที่ 3 มิติ');
    return {
      focusLocation: () => {},
      resetOverview: () => {},
      setTimeOfDay: () => {},
      registerLabelElement: () => {},
      setLabelsVisible: () => {},
      dispose: () => {},
    };
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    onWebglError?.('การเชื่อมต่อกราฟิก 3D ขัดข้องชั่วคราว กรุณารีเฟรชหน้าเว็บ');
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.FogExp2(0x87ceeb, 0.0022);

  // Studio environment reflection via RoomEnvironment
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.65;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(
    45,
    (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
    0.5,
    700
  );
  camera.position.set(...OVERVIEW_CAMERA.position);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...OVERVIEW_CAMERA.target);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.065;
  controls.enableRotate = true;
  controls.enableZoom = true;
  controls.enablePan = true;
  controls.screenSpacePanning = false;
  controls.minDistance = 16;
  controls.maxDistance = 190;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI * 0.465;

  let isFlying = false;
  controls.addEventListener('start', () => {
    isFlying = false;
  });

  // Materials
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const mats = createCampusMaterials(maxAniso);

  // ================= LIGHTING RIG =================
  const hemiLight = new THREE.HemisphereLight(0xbbe6ff, 0x5c8044, 0.75);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
  sunLight.position.set(55, 85, 45);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  const shadowD = 92;
  sunLight.shadow.camera.left = -shadowD;
  sunLight.shadow.camera.right = shadowD;
  sunLight.shadow.camera.top = shadowD;
  sunLight.shadow.camera.bottom = -shadowD;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 260;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xc7d2fe, 0.45);
  rimLight.position.set(-60, 40, -60);
  scene.add(rimLight);

  // Night accent PointLights (≤ 4 for performance, smoothly ramped at night)
  const nightPoints: THREE.PointLight[] = [];
  const addNightPool = (x: number, y: number, z: number, color = 0xffcf70, distance = 58) => {
    const pt = new THREE.PointLight(color, 0, distance, 1.4);
    pt.position.set(x, y, z);
    scene.add(pt);
    nightPoints.push(pt);
  };
  addNightPool(5, 12, -52, 0xffd27d, 65); // Front entrance & school sign
  addNightPool(-3, 14, -22, 0xffd27d, 72); // Blue Dome & Flagpole plaza
  addNightPool(-10, 14, 10, 0xffcb66, 75); // Center buildings & Canteen
  addNightPool(48, 18, 14, 0xfff3d6, 85); // Football Stadium floodlight glow

  // ================= STARS & CLOUDS =================
  const starCount = 450;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 240;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 25;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfefce8,
    size: 1.45,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Cute Low-Poly Clouds
  const cloudsGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    transparent: true,
    opacity: 0.88,
  });
  const cloudData: { group: THREE.Group; speed: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(3.2 + (p % 2) * 1.4, 1),
        cloudMat
      );
      puff.position.set((p - 1) * 3.1, (p % 2) * 0.9, (p % 3 - 1) * 1.2);
      puff.scale.set(1.2, 0.72, 0.95);
      cg.add(puff);
    }
    cg.position.set(-140 + i * 38, 48 + (i % 3) * 6, -95 + (i % 4) * 52);
    cloudsGroup.add(cg);
    cloudData.push({ group: cg, speed: 1.6 + (i % 3) * 0.65 });
  }
  scene.add(cloudsGroup);

  // ================= GROUND & ROAD NETWORK =================
  // Outer continuous world grass (never floating island)
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(540, 540), mats.grassOuter);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.15;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // Main campus green lawn
  const campusGround = new THREE.Mesh(new THREE.BoxGeometry(156, 0.2, 112), mats.grassMain);
  campusGround.position.set(0, -0.05, -2);
  campusGround.receiveShadow = true;
  scene.add(campusGround);

  // Campus Perimeter Fence (low-poly wall along North, West, South)
  const addWallSegment = (x: number, z: number, w: number, d: number) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.3, d), mats.wallCream);
    wall.position.set(x, 0.65, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
  };
  addWallSegment(-42, -54, 68, 0.5); // North-West fence
  addWallSegment(45, -54, 58, 0.5); // North-East fence
  addWallSegment(-76, -2, 0.5, 104); // West fence
  addWallSegment(0, 52, 152, 0.5); // South fence

  // Helper to place asphalt roads without z-fighting
  const addRoad = (x: number, z: number, w: number, d: number, y = 0.06) => {
    const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), mats.asphalt);
    road.position.set(x, y, z);
    road.receiveShadow = true;
    scene.add(road);
  };

  // 1. ถนนเอกชัย (North Highway)
  const ekachaiRoad = new THREE.Mesh(new THREE.BoxGeometry(260, 0.14, 11.5), mats.ekachaiRoadMat);
  ekachaiRoad.position.set(0, 0.04, -61);
  ekachaiRoad.receiveShadow = true;
  ekachaiRoad.userData.locationId = 'ekachai-road';
  scene.add(ekachaiRoad);

  // 2. Main Entrance Avenue (X = +14, running N-S)
  addRoad(14, -4, 5.2, 106);

  // 3. West Exit Road (X = -60, running N-S)
  addRoad(-60, -4, 4.4, 104);

  // 4. Inner Horizontal Roads
  addRoad(-23, -15.5, 76, 4.0); // Upper inner road (below Blue Dome & Tennis parking)
  addRoad(-23, 22, 76, 4.0); // Middle inner road (below Infirmary & Canteen)
  addRoad(-23, 48, 76, 4.0); // South perimeter road (behind Building 5 & Art)
  addRoad(44, -24.5, 58, 3.2); // North-East connector to Sports Center & Library
  // Center vertical road between Building 4/Activity & Courtyard
  addRoad(-32.5, 29, 3.4, 38);
  addRoad(-12.5, 14.5, 3.4, 16);

  // Dashed white lane lines on main campus avenue
  const dashGeo = new THREE.BoxGeometry(0.24, 0.02, 1.8);
  for (let z = -52; z <= 46; z += 4.2) {
    const dash = new THREE.Mesh(dashGeo, mats.wallWarmWhite);
    dash.position.set(14, 0.11, z);
    scene.add(dash);
  }

  // ================= PLACE ALL CAMPUS BUILDINGS =================
  const buildingRoot = new THREE.Group();
  scene.add(buildingRoot);

  const place = (obj: THREE.Object3D, x: number, z: number, rotY = 0) => {
    obj.position.set(x, 0, z);
    obj.rotation.y = rotY;
    buildingRoot.add(obj);
  };

  // --- NORTH ZONE ---
  place(buildSchoolSign(mats), -3, -52.5);
  place(buildMainGate(mats), 14, -50);
  place(buildStCafe(mats), -28, -48);
  place(
    buildAcademicBuilding(
      {
        locationId: 'student-affairs',
        width: 8.5,
        depth: 7.5,
        floors: 2,
        wallMat: mats.wallWarmWhite,
        roofMat: mats.roofOrange,
      },
      mats
    ),
    22,
    -45.5
  );
  // Motorcycle parking shed beside Student Affairs
  place(buildParkingShed('student-affairs', 6.5, 6.5, mats, 3), 30.5, -45.5);
  place(buildBasketballCourt(mats), 40, -44.5);
  place(buildSportsCenter(mats), 59, -39);
  place(
    buildAcademicBuilding(
      {
        locationId: 'building-89',
        width: 10.5,
        depth: 5.5,
        floors: 2,
        wallMat: mats.wallCream,
        roofMat: mats.roofTeal,
      },
      mats
    ),
    23,
    -31.5
  );
  place(
    buildAcademicBuilding(
      {
        locationId: 'library-100',
        width: 12.5,
        depth: 5.8,
        floors: 2,
        wallMat: mats.wallWarmWhite,
        roofMat: mats.roofRedDome,
      },
      mats
    ),
    37,
    -31.5
  );

  // --- CENTER ZONE ---
  place(
    buildCurvedDomeHall(
      {
        locationId: 'blue-dome',
        width: 21,
        depth: 17,
        height: 10.5,
        roofMat: mats.roofBlueDome,
      },
      mats
    ),
    -3,
    -33
  );
  const { group: flagpoleGroup, flagMesh } = buildFlagpolePlaza(mats);
  place(flagpoleGroup, -2, -19.5);
  place(buildBuddhaShrine(mats), 7.5, -21);

  place(
    buildAcademicBuilding(
      {
        locationId: 'building-1',
        width: 28,
        depth: 5.5,
        floors: 2,
        wallMat: mats.wallCream,
        roofMat: mats.roofOrange,
      },
      mats
    ),
    -4,
    -8
  );
  place(buildAcademicCourtyard(mats), -15.5, 1);
  place(
    buildCurvedDomeHall(
      {
        locationId: 'canteen',
        width: 12,
        depth: 20,
        height: 9.2,
        roofMat: mats.roofOrange,
        isCanteen: true,
      },
      mats
    ),
    6,
    7
  );
  place(buildParkingShed('parking-center', 13, 4.2, mats, 4), -17, -14.5);
  place(buildInfirmary(mats), -23, 17.5);
  place(
    buildAcademicBuilding(
      {
        locationId: 'yellow-building',
        width: 5.2,
        depth: 7.5,
        floors: 2,
        wallMat: mats.wallYellow,
        roofMat: mats.roofOrange,
      },
      mats
    ),
    -20,
    29
  );
  place(
    buildAcademicBuilding(
      {
        locationId: 'building-5',
        width: 31,
        depth: 6.2,
        floors: 3,
        wallMat: mats.wallCream,
        roofMat: mats.roofOrange,
      },
      mats
    ),
    -3,
    40
  );
  place(buildParkingShed('building-5', 22, 3.6, mats, 6), -3, 45.2);

  // --- WEST ZONE ---
  place(buildSwimmingPool(mats), -67, -37);
  place(buildTennisCourts(mats), -46, -38);
  place(buildParkingShed('parking-center', 18, 4.0, mats, 5), -46, -21);
  place(buildAuditorium(mats), -52, -4);
  place(
    buildCurvedDomeHall(
      {
        locationId: 'red-dome',
        width: 8.8,
        depth: 14.5,
        height: 8.6,
        roofMat: mats.roofRedDome,
      },
      mats
    ),
    -37.5,
    -4
  );
  place(
    buildAcademicBuilding(
      {
        locationId: 'student-dev-building',
        width: 5.5,
        depth: 14.5,
        floors: 2,
        wallMat: mats.wallWarmWhite,
        roofMat: mats.roofTeal,
      },
      mats
    ),
    -28,
    -4
  );
  place(buildWorkshopCluster(mats), -67, 14);
  place(
    buildAcademicBuilding(
      {
        locationId: 'building-4',
        width: 24,
        depth: 5.6,
        floors: 3,
        wallMat: mats.wallCream,
        roofMat: mats.roofOrange,
      },
      mats
    ),
    -41,
    29
  );
  place(
    buildAcademicBuilding(
      {
        locationId: 'art-dance-buildings',
        width: 14,
        depth: 5.5,
        floors: 2,
        wallMat: mats.wallMint,
        roofMat: mats.roofTeal,
      },
      mats
    ),
    -43,
    41
  );
  place(
    buildAcademicBuilding(
      {
        locationId: 'art-dance-buildings',
        width: 7.5,
        depth: 5.5,
        floors: 2,
        wallMat: mats.wallYellow,
        roofMat: mats.roofOrange,
      },
      mats
    ),
    -29,
    41
  );

  // --- EAST ZONE ---
  place(buildGrandstand(mats), 23.5, 14);
  place(buildFootballStadium(mats), 48, 14);

  // ================= INSTANCED LOW-POLY TREES =================
  const treeLocations: [number, number, number][] = [];
  // Campus perimeter & avenue trees
  for (let x = -72; x <= 72; x += 8.5) {
    if (Math.abs(x - 14) > 5 && Math.abs(x + 60) > 4) {
      treeLocations.push([x, -55.2, 0.9 + Math.random() * 0.35]);
    }
    treeLocations.push([x, 53.5, 0.95 + Math.random() * 0.35]);
  }
  // Garden grove between Tennis Courts & Blue Dome (just like the 3D render!)
  const groveCoords: [number, number][] = [
    [-25, -39],
    [-21, -36],
    [-26, -32],
    [-22, -28],
    [-27, -25],
    [-19, -24],
    [-33, -29],
    [-55, -28],
    [-34, 12],
    [-40, 12],
    [-46, 11],
    [-52, 12],
    [-36, 17],
    [-45, 17],
    [-53, 17],
    [-6, 17],
    [-6, 10],
    [18, -37],
    [18, -24],
    [18, -10],
    [18, 36],
    [71, -18],
    [71, -6],
    [71, 6],
    [71, 18],
    [71, 30],
    [71, 42],
  ];
  groveCoords.forEach(([tx, tz]) => treeLocations.push([tx, tz, 0.85 + Math.random() * 0.45]));

  // Outer surrounding neighborhood trees (natural perimeter)
  for (let i = 0; i < 95; i++) {
    const ang = (i / 95) * Math.PI * 2;
    const rad = 98 + (i % 5) * 22 + Math.random() * 14;
    const tx = Math.cos(ang) * rad * 1.15;
    const tz = Math.sin(ang) * rad * 0.88;
    if (Math.abs(tz + 61) > 8) {
      treeLocations.push([tx, tz, 1.1 + Math.random() * 0.65]);
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 1.8, 7);
  trunkGeo.translate(0, 0.9, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.9 });
  const crownGeo = new THREE.IcosahedronGeometry(1.55, 1);
  crownGeo.translate(0, 2.8, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });

  const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeLocations.length);
  const crownsInst = new THREE.InstancedMesh(crownGeo, crownMat, treeLocations.length);
  trunksInst.castShadow = !isSoftwareGl;
  crownsInst.castShadow = !isSoftwareGl;
  crownsInst.receiveShadow = true;

  const treePalette = [0x4ade80, 0x22c55e, 0x16a34a, 0x65a30d, 0x34d399];
  const _tint = new THREE.Color();

  treeLocations.forEach(([tx, tz, sc], idx) => {
    _dummy.position.set(tx, 0, tz);
    _dummy.rotation.set(0, (idx * 1.7) % (Math.PI * 2), 0);
    _dummy.scale.setScalar(sc);
    _dummy.updateMatrix();
    trunksInst.setMatrixAt(idx, _dummy.matrix);
    crownsInst.setMatrixAt(idx, _dummy.matrix);

    _tint.setHex(treePalette[idx % treePalette.length]);
    crownsInst.setColorAt(idx, _tint);
  });
  trunksInst.instanceMatrix.needsUpdate = true;
  crownsInst.instanceMatrix.needsUpdate = true;
  if (crownsInst.instanceColor) crownsInst.instanceColor.needsUpdate = true;
  trunksInst.computeBoundingSphere();
  crownsInst.computeBoundingSphere();
  scene.add(trunksInst, crownsInst);

  // ================= INSTANCED STREETLAMPS =================
  const lampPositions: [number, number][] = [];
  for (let x = -72; x <= 72; x += 18) {
    lampPositions.push([x, -55.8]); // Ekachai Road lamps
  }
  for (let z = -48; z <= 44; z += 15) {
    lampPositions.push([11.2, z]); // Main avenue west side
    lampPositions.push([16.8, z]); // Main avenue east side
  }
  for (let x = -56; x <= 8; x += 16) {
    lampPositions.push([x, -13.4]); // Upper inner road
    lampPositions.push([x, 24.1]); // Middle inner road
  }

  const lampPoleGeo = new THREE.CylinderGeometry(0.11, 0.16, 4.4, 6);
  lampPoleGeo.translate(0, 2.2, 0);
  const lampBulbGeo = new THREE.SphereGeometry(0.36, 10, 8);
  lampBulbGeo.translate(0, 4.55, 0);

  const lampPoles = new THREE.InstancedMesh(lampPoleGeo, mats.metalDark, lampPositions.length);
  const lampBulbs = new THREE.InstancedMesh(lampBulbGeo, mats.lampBulb, lampPositions.length);
  lampPositions.forEach(([lx, lz], idx) => {
    _dummy.position.set(lx, 0, lz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    lampPoles.setMatrixAt(idx, _dummy.matrix);
    lampBulbs.setMatrixAt(idx, _dummy.matrix);
  });
  lampPoles.instanceMatrix.needsUpdate = true;
  lampBulbs.instanceMatrix.needsUpdate = true;
  lampPoles.computeBoundingSphere();
  lampBulbs.computeBoundingSphere();
  scene.add(lampPoles, lampBulbs);

  // ================= MOVING CARS ON EKACHAI ROAD =================
  const movingCars: { mesh: THREE.Group; speed: number; laneZ: number }[] = [];
  for (let i = 0; i < 5; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const car = buildCar(mats.carColors[i % mats.carColors.length], mats);
    car.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    const laneZ = dir > 0 ? -58.3 : -63.6;
    car.position.set(-90 + i * 42, 0.12, laneZ);
    scene.add(car);
    movingCars.push({ mesh: car, speed: dir * (7 + (i % 3) * 2.2), laneZ });
  }

  // ================= RAYCASTING FOR CLICK-TO-ZOOM =================
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  const onPointerDown = (e: PointerEvent) => {
    downX = e.clientX;
    downY = e.clientY;
  };

  const onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (dist > 6) return; // Ignore orbit drag

    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(buildingRoot.children, true);
    if (hits.length > 0) {
      const locId = hits[0].object.userData.locationId as string | undefined;
      if (locId) {
        focusLocation(locId);
        onSelectLocation(locId);
      }
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (isSoftwareGl) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(buildingRoot.children, true);
    renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  // ================= FLOATING THAI LABELS PROJECTION =================
  const labelElements = new Map<string, HTMLButtonElement>();
  let labelsVisible = true;
  const locationMap = new Map<string, CampusLocation>();
  CAMPUS_LOCATIONS.forEach((loc) => locationMap.set(loc.id, loc));

  function updateFloatingLabels() {
    const w = renderer.domElement.clientWidth;
    const h = renderer.domElement.clientHeight;
    CAMPUS_LOCATIONS.forEach((loc) => {
      const el = labelElements.get(loc.id);
      if (!el) return;
      if (!labelsVisible || !loc.showLabel) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      _vec3.set(loc.position[0], loc.position[1] + loc.labelHeight, loc.position[2]);
      _vec3.project(camera);

      // Behind camera or outside screen bounds
      if (_vec3.z > 1 || _vec3.z < -1) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      const sx = ((_vec3.x + 1) / 2) * w;
      const sy = ((-_vec3.y + 1) / 2) * h;

      if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    });
  }

  // ================= DAY / NIGHT SYSTEM =================
  function setTimeOfDay(hour: number) {
    // Normalize 0..24
    const h = ((hour % 24) + 24) % 24;

    // Calculate nightFactor: 0 = full day (8..16.5), 1 = full night (19..5)
    let nightFactor = 0;
    if (h >= 19 || h <= 5) {
      nightFactor = 1;
    } else if (h > 16.5 && h < 19) {
      nightFactor = THREE.MathUtils.smoothstep(h, 16.5, 19);
    } else if (h > 5 && h < 7.5) {
      nightFactor = 1 - THREE.MathUtils.smoothstep(h, 5, 7.5);
    }

    // Sky & Fog color interpolation
    if (h >= 5 && h < 7.5) {
      const t = (h - 5) / 2.5;
      _skyColor.copy(_nightColor).lerp(_dawnColor, Math.min(1, t * 2));
      if (t > 0.5) _skyColor.lerp(_dayColor, (t - 0.5) * 2);
    } else if (h >= 7.5 && h <= 16.5) {
      _skyColor.copy(_dayColor);
    } else if (h > 16.5 && h < 19.5) {
      const t = (h - 16.5) / 3.0;
      _skyColor.copy(_dayColor).lerp(_sunsetColor, Math.min(1, t * 2));
      if (t > 0.5) _skyColor.lerp(_nightColor, (t - 0.5) * 2);
    } else {
      _skyColor.copy(_nightColor);
    }

    (scene.background as THREE.Color).copy(_skyColor);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(_skyColor);
      scene.fog.density = THREE.MathUtils.lerp(0.0021, 0.0032, nightFactor);
    }

    // Sun Arc (6:00 East -> 12:00 Overhead -> 18:00 West)
    const sunAngle = ((h - 6) / 12) * Math.PI;
    const sunX = -Math.cos(sunAngle) * 110;
    const sunY = Math.max(12, Math.sin(sunAngle) * 95);
    const sunZ = 45;
    sunLight.position.set(sunX, sunY, sunZ);

    // Sun color & intensity
    const isSunset = h > 16.2 && h < 19.2;
    const isDawn = h > 5.2 && h < 7.8;
    if (nightFactor > 0.85) {
      _sunColor.setHex(0x64748b); // Cool moonlight
      sunLight.intensity = 0.48;
    } else if (isSunset || isDawn) {
      _sunColor.setHex(0xfdba74);
      sunLight.intensity = THREE.MathUtils.lerp(1.4, 0.5, nightFactor);
    } else {
      _sunColor.setHex(0xfff5e4);
      sunLight.intensity = 1.9;
    }
    sunLight.color.copy(_sunColor);

    // Hemisphere & Environment
    _hemiSky.setHex(0xbbe6ff).lerp(new THREE.Color(0x1e293b), nightFactor);
    _hemiGround.setHex(0x5c8044).lerp(new THREE.Color(0x0f172a), nightFactor);
    hemiLight.color.copy(_hemiSky);
    hemiLight.groundColor.copy(_hemiGround);
    hemiLight.intensity = THREE.MathUtils.lerp(0.78, 0.36, nightFactor);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.65, 0.22, nightFactor);
    rimLight.intensity = THREE.MathUtils.lerp(0.45, 0.3, nightFactor);

    // Building Windows, Streetlamps, Stadium Floodlights & Pool Glow!
    const lampGlow = THREE.MathUtils.smoothstep(nightFactor, 0.2, 0.85);
    mats.windowGlow.emissiveIntensity = lampGlow * 1.75;
    mats.lampBulb.emissiveIntensity = 0.1 + lampGlow * 2.4;
    mats.stadiumFlood.emissiveIntensity = 0.05 + lampGlow * 2.6;
    mats.poolWater.emissiveIntensity = 0.04 + lampGlow * 0.55;
    mats.signPlaque.emissiveIntensity = 0.05 + lampGlow * 0.72;
    mats.cafeSignMat.emissiveIntensity = 0.08 + lampGlow * 0.85;

    nightPoints.forEach((pt, idx) => {
      pt.intensity = lampGlow * (idx === 3 ? 65 : 44);
    });

    starMat.opacity = Math.max(0, (nightFactor - 0.35) / 0.65) * 0.9;
    cloudMat.opacity = THREE.MathUtils.lerp(0.88, 0.12, nightFactor);
  }

  // Initialize at bright cheerful morning/noon (10:30 AM)
  setTimeOfDay(10.5);

  // ================= CAMERA FLY-TO CONTROLS =================
  function focusLocation(locationId: string) {
    const loc = locationMap.get(locationId);
    if (!loc) return;
    _targetLookAt.set(loc.position[0], loc.position[1] + 2.2, loc.position[2]);
    _targetCamPos.set(
      loc.position[0] + loc.cameraOffset[0],
      loc.position[1] + loc.cameraOffset[1],
      loc.position[2] + loc.cameraOffset[2]
    );
    isFlying = true;
  }

  function resetOverview() {
    _targetCamPos.set(...OVERVIEW_CAMERA.position);
    _targetLookAt.set(...OVERVIEW_CAMERA.target);
    isFlying = true;
  }

  // Pre-warm shaders on GPU
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // ================= ANIMATION LOOP & SOFTWARE WEBGL PACING =================
  const clock = new THREE.Clock();
  const flagPositions = flagMesh.geometry.attributes.position;
  const flagBaseZ = new Float32Array(flagPositions.count);
  for (let i = 0; i < flagPositions.count; i++) {
    flagBaseZ[i] = flagPositions.getZ(i);
  }

  let frameId = 0;
  let disposed = false;

  function afterDraw(cb: () => void) {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, 80);
    }
  }

  function tick() {
    if (disposed) return;
    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();

    // Smooth exponential damping for camera fly-to
    if (isFlying) {
      const lambda = 5.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, lambda, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, lambda, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, lambda, delta);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, lambda, delta);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, lambda, delta);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, lambda, delta);

      if (
        camera.position.distanceToSquared(_targetCamPos) < 0.08 &&
        controls.target.distanceToSquared(_targetLookAt) < 0.04
      ) {
        isFlying = false;
      }
    }

    controls.update();

    // Gentle waving Thai flag
    for (let i = 0; i < flagPositions.count; i++) {
      const fx = flagPositions.getX(i);
      const wave = Math.sin(fx * 2.2 - elapsed * 4.5) * 0.18 * (fx / 3.2);
      flagPositions.setZ(i, flagBaseZ[i] + wave);
    }
    flagPositions.needsUpdate = true;

    // Gentle Ekachai Road cars
    for (let i = 0; i < movingCars.length; i++) {
      const mc = movingCars[i];
      mc.mesh.position.x += mc.speed * delta;
      if (mc.speed > 0 && mc.mesh.position.x > 120) mc.mesh.position.x = -120;
      if (mc.speed < 0 && mc.mesh.position.x < -120) mc.mesh.position.x = 120;
    }

    // Gentle clouds
    for (let i = 0; i < cloudData.length; i++) {
      const c = cloudData[i];
      c.group.position.x += c.speed * delta;
      if (c.group.position.x > 165) c.group.position.x = -165;
    }

    updateFloatingLabels();
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  // ================= RESIZE HANDLING =================
  const handleResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };
  window.addEventListener('resize', handleResize);

  return {
    focusLocation,
    resetOverview,
    setTimeOfDay,
    registerLabelElement: (id, el) => {
      if (el) labelElements.set(id, el);
      else labelElements.delete(id);
    },
    setLabelsVisible: (visible) => {
      labelsVisible = visible;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      mats.dispose();
      envTex.dispose();
      starGeo.dispose();
      starMat.dispose();
      cloudMat.dispose();
      trunkGeo.dispose();
      trunkMat.dispose();
      crownGeo.dispose();
      crownMat.dispose();
      lampPoleGeo.dispose();
      lampBulbGeo.dispose();
      dashGeo.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
