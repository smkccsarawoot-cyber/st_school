import * as THREE from 'three';
import { CampusMaterials } from './materials';

function tagGroup(group: THREE.Object3D, locationId: string) {
  group.userData.locationId = locationId;
  group.traverse((child) => {
    child.userData.locationId = locationId;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export interface AcademicBuildingOptions {
  locationId: string;
  width: number;
  depth: number;
  floors: number;
  wallMat: THREE.Material;
  roofMat: THREE.Material;
  orientation?: 'x' | 'z';
}

export function buildAcademicBuilding(
  opts: AcademicBuildingOptions,
  mats: CampusMaterials
): THREE.Group {
  const { locationId, width, depth, floors, wallMat, roofMat } = opts;
  const group = new THREE.Group();
  const floorH = 2.2;
  const bodyH = floors * floorH;

  // 1. Concrete Plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, 0.45, depth + 0.8), mats.concrete);
  plinth.position.y = 0.225;
  group.add(plinth);

  // 2. Main Wall Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, bodyH, depth), wallMat);
  body.position.y = 0.45 + bodyH / 2;
  group.add(body);

  // 3. Corridor Balconies & Glowing Windows on both long sides
  const isLongX = width >= depth;
  const span = isLongX ? width : depth;
  const winCount = Math.max(2, Math.floor(span / 2.2));
  const winW = 1.15;
  const winH = 1.05;

  for (let f = 0; f < floors; f++) {
    const wy = 0.45 + f * floorH + floorH * 0.55;

    // Subtle floor ledge
    const ledge = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.4, 0.22, depth + 0.4),
      mats.wallWarmWhite
    );
    ledge.position.y = 0.45 + f * floorH + 0.1;
    group.add(ledge);

    for (let i = 0; i < winCount; i++) {
      const offset = -span / 2 + (span / winCount) * (i + 0.5);
      if (isLongX) {
        const wFront = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.14), mats.windowGlow);
        wFront.position.set(offset, wy, depth / 2 + 0.04);
        const wBack = wFront.clone();
        wBack.position.z = -depth / 2 - 0.04;
        group.add(wFront, wBack);
      } else {
        const wRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, winH, winW), mats.windowGlow);
        wRight.position.set(width / 2 + 0.04, wy, offset);
        const wLeft = wRight.clone();
        wLeft.position.x = -width / 2 - 0.04;
        group.add(wRight, wLeft);
      }
    }
  }

  // 4. Pitched Roof (4-sided pyramid/hipped roof via CylinderGeometry or ExtrudeGeometry prism)
  const roofH = Math.min(width, depth) * 0.38 + 0.9;
  const roofShape = new THREE.Shape();
  if (isLongX) {
    roofShape.moveTo(-depth / 2 - 0.7, 0);
    roofShape.lineTo(0, roofH);
    roofShape.lineTo(depth / 2 + 0.7, 0);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: width + 1.2,
      bevelEnabled: false,
    });
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(-(width + 1.2) / 2, 0.45 + bodyH, 0);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    group.add(roof);

    // Ridge beam accent
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(width + 1.4, 0.24, 0.34),
      mats.wallWarmWhite
    );
    ridge.position.set(0, 0.45 + bodyH + roofH, 0);
    group.add(ridge);
  } else {
    roofShape.moveTo(-width / 2 - 0.7, 0);
    roofShape.lineTo(0, roofH);
    roofShape.lineTo(width / 2 + 0.7, 0);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: depth + 1.2,
      bevelEnabled: false,
    });
    roofGeo.translate(0, 0.45 + bodyH, -(depth + 1.2) / 2);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    group.add(roof);

    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.24, depth + 1.4),
      mats.wallWarmWhite
    );
    ridge.position.set(0, 0.45 + bodyH + roofH, 0);
    group.add(ridge);
  }

  // 5. Entrance Canopy
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(isLongX ? 3.2 : 1.2, 0.3, isLongX ? 1.4 : 3.2),
    roofMat
  );
  canopy.position.set(
    isLongX ? 0 : width / 2 + 0.6,
    0.45 + 2.0,
    isLongX ? depth / 2 + 0.7 : 0
  );
  group.add(canopy);

  tagGroup(group, locationId);
  return group;
}

export interface DomeHallOptions {
  locationId: string;
  width: number;
  depth: number;
  height: number;
  roofMat: THREE.Material;
  floorColor?: number;
  withColumns?: boolean;
  isCanteen?: boolean;
}

export function buildCurvedDomeHall(
  opts: DomeHallOptions,
  mats: CampusMaterials
): THREE.Group {
  const { locationId, width, depth, height, roofMat, isCanteen } = opts;
  const group = new THREE.Group();

  // 1. Raised Court Floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.4, depth), mats.concrete);
  floor.position.y = 0.2;
  group.add(floor);

  // Inner colored court or dining tile
  const innerPad = new THREE.Mesh(
    new THREE.BoxGeometry(width - 1.4, 0.06, depth - 1.4),
    isCanteen ? mats.courtyardTile : mats.roofSkyBlue
  );
  innerPad.position.y = 0.43;
  group.add(innerPad);

  // 2. Support Columns along perimeter
  const colPositions: [number, number][] = [];
  const stepsZ = 4;
  for (let i = 0; i <= stepsZ; i++) {
    const z = -depth / 2 + 0.6 + ((depth - 1.2) / stepsZ) * i;
    colPositions.push([-width / 2 + 0.5, z], [width / 2 - 0.5, z]);
  }
  const colGeo = new THREE.CylinderGeometry(0.22, 0.26, height * 0.68, 8);
  colPositions.forEach(([cx, cz]) => {
    const col = new THREE.Mesh(colGeo, mats.metalWhite);
    col.position.set(cx, 0.4 + (height * 0.68) / 2, cz);
    group.add(col);
  });

  // 3. Curved Arch Roof Shell using ExtrudeGeometry
  const archW = width + 1.0;
  const archPeak = height * 0.45;
  const archShape = new THREE.Shape();
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = -archW / 2 + t * archW;
    const y = Math.sin(t * Math.PI) * archPeak;
    if (i === 0) archShape.moveTo(x, y);
    else archShape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const x = -archW / 2 + t * archW;
    const y = Math.sin(t * Math.PI) * archPeak - 0.45;
    archShape.lineTo(x, y);
  }
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: depth + 0.8,
    bevelEnabled: false,
  });
  archGeo.translate(0, 0.4 + height * 0.65, -(depth + 0.8) / 2);
  const archRoof = new THREE.Mesh(archGeo, roofMat);
  group.add(archRoof);

  // 4. Translucent Gable End Panels + Glowing Interior Strips
  const gableLight = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.65, 0.35, depth * 0.75),
    mats.windowGlow
  );
  gableLight.position.y = 0.4 + height * 0.66;
  group.add(gableLight);

  if (isCanteen) {
    // Low-poly canteen tables inside
    for (let tx = -width / 2 + 2.5; tx <= width / 2 - 2.5; tx += 3.2) {
      for (let tz = -depth / 2 + 2.5; tz <= depth / 2 - 2.5; tz += 3.0) {
        const table = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 1.0), mats.woodWarm);
        table.position.set(tx, 0.68, tz);
        group.add(table);
      }
    }
    // Side walls (partial)
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, height * 0.45, depth - 2),
      mats.wallCream
    );
    sideWall.position.set(-width / 2 + 0.6, 0.4 + height * 0.225, 0);
    group.add(sideWall);
  } else {
    // Side fascia wall panels
    const sidePanelL = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, height * 0.3, depth - 1),
      mats.wallWarmWhite
    );
    sidePanelL.position.set(-width / 2 + 0.5, 0.4 + height * 0.52, 0);
    const sidePanelR = sidePanelL.clone();
    sidePanelR.position.x = width / 2 - 0.5;
    group.add(sidePanelL, sidePanelR);
  }

  tagGroup(group, locationId);
  return group;
}

export function buildSportsCenter(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();
  const w = 16;
  const d = 17;

  // Base plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 1, 0.6, d + 1), mats.concrete);
  base.position.y = 0.3;
  group.add(base);

  // Lower hall body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 6.2, d), mats.wallCream);
  body.position.y = 0.6 + 3.1;
  group.add(body);

  // Clerestory upper tier
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w - 3.6, 2.4, d - 3.6), mats.wallWarmWhite);
  upper.position.y = 0.6 + 6.2 + 1.2;
  group.add(upper);

  // Clerestory glowing windows
  const winStrip = new THREE.Mesh(new THREE.BoxGeometry(w - 3.2, 1.1, d - 3.2), mats.windowGlow);
  winStrip.position.y = 0.6 + 6.2 + 1.2;
  group.add(winStrip);

  // Lower facade glowing windows
  for (let i = -2; i <= 2; i++) {
    const winF = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 0.16), mats.windowGlow);
    winF.position.set(i * 2.8, 3.8, d / 2 + 0.05);
    const winB = winF.clone();
    winB.position.z = -d / 2 - 0.05;
    group.add(winF, winB);
  }

  // Lower perimeter skirt roof
  const skirtRoof = new THREE.Mesh(
    new THREE.BoxGeometry(w + 1.4, 0.5, d + 1.4),
    mats.roofOrange
  );
  skirtRoof.position.y = 0.6 + 6.2;
  group.add(skirtRoof);

  // Upper gabled roof
  const peakH = 2.8;
  const shape = new THREE.Shape();
  shape.moveTo(-(w - 2.6) / 2, 0);
  shape.lineTo(0, peakH);
  shape.lineTo((w - 2.6) / 2, 0);
  shape.closePath();
  const upperRoofGeo = new THREE.ExtrudeGeometry(shape, { depth: d - 2.4, bevelEnabled: false });
  upperRoofGeo.translate(0, 0.6 + 6.2 + 2.4, -(d - 2.4) / 2);
  const upperRoof = new THREE.Mesh(upperRoofGeo, mats.roofOrange);
  group.add(upperRoof);

  // Entrance steps & portico facing West
  const portico = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.4, 5.2), mats.wallWarmWhite);
  portico.position.set(-w / 2 - 0.9, 0.6 + 1.7, 0);
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 5.8), mats.roofOrange);
  porticoRoof.position.set(-w / 2 - 0.9, 0.6 + 3.6, 0);
  group.add(portico, porticoRoof);

  tagGroup(group, 'sports-center');
  return group;
}

export function buildAuditorium(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();
  const w = 10.5;
  const d = 14.5;

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1, 0.5, d + 1), mats.concrete);
  plinth.position.y = 0.25;
  group.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 5.4, d), mats.wallWarmWhite);
  body.position.y = 0.5 + 2.7;
  group.add(body);

  // Side windows
  for (let i = -2; i <= 2; i++) {
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 1.4), mats.windowGlow);
    winL.position.set(-w / 2 - 0.04, 3.2, i * 2.4);
    const winR = winL.clone();
    winR.position.x = w / 2 + 0.04;
    group.add(winL, winR);
  }

  // Sky-blue pitched gable roof (distinctive Thong Urai 4 roof!)
  const roofH = 2.8;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - 0.8, 0);
  shape.lineTo(0, roofH);
  shape.lineTo(w / 2 + 0.8, 0);
  shape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: d + 1.4, bevelEnabled: false });
  roofGeo.translate(0, 0.5 + 5.4, -(d + 1.4) / 2);
  const roof = new THREE.Mesh(roofGeo, mats.roofSkyBlue);
  group.add(roof);

  // Front pillared portico (South side)
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 2.4), mats.roofSkyBlue);
  porticoRoof.position.set(0, 4.4, d / 2 + 1.1);
  group.add(porticoRoof);
  [-2.4, 2.4].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.9, 8), mats.wallWarmWhite);
    col.position.set(px, 0.5 + 1.95, d / 2 + 1.9);
    group.add(col);
  });

  tagGroup(group, 'thong-urai-hall');
  return group;
}

export function buildFlagpolePlaza(mats: CampusMaterials): {
  group: THREE.Group;
  flagMesh: THREE.Mesh;
} {
  const group = new THREE.Group();

  // Circular ceremony plaza
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.25, 24), mats.courtyardTile);
  plaza.position.y = 0.125;
  group.add(plaza);

  const innerRing = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.45, 20), mats.wallWarmWhite);
  innerRing.position.y = 0.35;
  group.add(innerRing);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 1.0, 12), mats.concrete);
  pedestal.position.y = 0.85;
  group.add(pedestal);

  // Tall white pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 11.5, 10), mats.metalWhite);
  pole.position.y = 1.3 + 5.75;
  group.add(pole);

  // Golden finial sphere
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mats.roofGold);
  finial.position.y = 13.0;
  group.add(finial);

  // Segmented plane for waving Thai flag
  const flagGeo = new THREE.PlaneGeometry(3.2, 2.0, 12, 6);
  flagGeo.translate(1.6, 0, 0); // Pivot at left edge attached to pole
  const flagMesh = new THREE.Mesh(flagGeo, mats.thaiFlag);
  flagMesh.position.set(0.1, 11.7, 0);
  group.add(flagMesh);

  tagGroup(group, 'flagpole');
  return { group, flagMesh };
}

export function buildBuddhaShrine(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  const base1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 5.6), mats.concrete);
  base1.position.y = 0.2;
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.4, 4.4), mats.wallWarmWhite);
  base2.position.y = 0.6;
  group.add(base1, base2);

  // 4 Gold-trimmed Pillars
  [
    [-1.7, -1.7],
    [1.7, -1.7],
    [-1.7, 1.7],
    [1.7, 1.7],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.0, 8), mats.wallWarmWhite);
    col.position.set(px, 0.8 + 1.5, pz);
    group.add(col);
  });

  // Golden Buddha Statue silhouette inside
  const altar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 1.5), mats.roofGold);
  altar.position.y = 1.15;
  const torso = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.25, 8), mats.roofGold);
  torso.position.y = 2.05;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.roofGold);
  head.position.y = 2.85;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.35, 6), mats.roofGold);
  flame.position.y = 3.25;
  group.add(altar, torso, head, flame);

  // Tiered Thai Roof
  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.8, 4), mats.roofOrange);
  roof1.rotation.y = Math.PI / 4;
  roof1.position.y = 4.6;
  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.8, 4), mats.roofGold);
  roof2.rotation.y = Math.PI / 4;
  roof2.position.y = 5.5;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.3, 6), mats.roofGold);
  spire.position.y = 6.7;
  group.add(roof1, roof2, spire);

  tagGroup(group, 'buddha-shrine');
  return group;
}

export function buildFootballStadium(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  // 1. Light-blue outer apron
  const apron = new THREE.Mesh(new THREE.BoxGeometry(37, 0.16, 62), mats.stadiumApronMat);
  apron.position.y = 0.08;
  group.add(apron);

  // 2. Terracotta Oval Running Track (using ExtrudeGeometry stadium shape)
  const trackOuterW = 16.2; // half-width
  const straightHalf = 13.0;
  const trackShape = new THREE.Shape();
  trackShape.absarc(0, straightHalf, trackOuterW, 0, Math.PI, false);
  trackShape.lineTo(-trackOuterW, -straightHalf);
  trackShape.absarc(0, -straightHalf, trackOuterW, Math.PI, Math.PI * 2, false);
  trackShape.closePath();

  const innerW = 11.4;
  const holePath = new THREE.Path();
  holePath.absarc(0, straightHalf, innerW, 0, Math.PI, false);
  holePath.lineTo(-innerW, -straightHalf);
  holePath.absarc(0, -straightHalf, innerW, Math.PI, Math.PI * 2, false);
  holePath.closePath();
  trackShape.holes.push(holePath);

  const trackGeo = new THREE.ExtrudeGeometry(trackShape, { depth: 0.12, bevelEnabled: false });
  trackGeo.rotateX(Math.PI / 2);
  const trackMesh = new THREE.Mesh(trackGeo, mats.runningTrackMat);
  trackMesh.position.y = 0.24;
  group.add(trackMesh);

  // 3. Green Pitch inside oval
  const pitch = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.14, 42), mats.footballPitchMat);
  pitch.position.y = 0.18;
  group.add(pitch);

  // 4. Two 3D Goalposts (North & South)
  [-19.5, 19.5].forEach((gz) => {
    const goalGroup = new THREE.Group();
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 6), mats.metalWhite);
    postL.position.set(-2.3, 0.95, gz);
    const postR = postL.clone();
    postR.position.x = 2.3;
    const crossbar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 4.7, 6),
      mats.metalWhite
    );
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 1.7, gz);
    goalGroup.add(postL, postR, crossbar);
    group.add(goalGroup);
  });

  // 5. Four Corner Stadium Floodlight Towers
  const towerPos: [number, number][] = [
    [-17, -27],
    [17, -27],
    [-17, 27],
    [17, 27],
  ];
  towerPos.forEach(([tx, tz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 11.5, 8), mats.metalDark);
    pole.position.set(tx, 5.75, tz);
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 0.6), mats.metalDark);
    head.position.set(tx, 11.6, tz);
    head.lookAt(0, 0, 0);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.68), mats.stadiumFlood);
    panel.position.copy(head.position);
    panel.rotation.copy(head.rotation);
    group.add(pole, head, panel);
  });

  tagGroup(group, 'football-field');
  return group;
}

export function buildGrandstand(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  // Base platform
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.4, 24), mats.concrete);
  base.position.y = 0.2;
  group.add(base);

  // 4 Stepped Concrete Bleacher Tiers facing East (+X)
  for (let i = 0; i < 4; i++) {
    const tier = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.65 + i * 0.65, 22),
      i % 2 === 0 ? mats.wallWarmWhite : mats.roofSkyBlue
    );
    tier.position.set(2.0 - i * 1.25, 0.4 + (0.65 + i * 0.65) / 2, 0);
    group.add(tier);
  }

  // Steel Back Pillars
  for (let z = -9; z <= 9; z += 4.5) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.8, 8), mats.metalWhite);
    post.position.set(-2.3, 3.1, z);
    group.add(post);
  }

  // Cantilevered Sky-Blue Canopy Roof
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 24.6), mats.roofSkyBlue);
  canopy.position.set(0.3, 6.1, 0);
  canopy.rotation.z = -0.14;
  group.add(canopy);

  // Attached Restroom (สุขา) wings at North & South ends
  [-15, 15].forEach((rz) => {
    const wc = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 3.8), mats.wallMint);
    wc.position.set(-0.5, 1.3, rz);
    const wcRoof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.4, 4.4), mats.roofTeal);
    wcRoof.position.set(-0.5, 2.75, rz);
    group.add(wc, wcRoof);
  });

  tagGroup(group, 'grandstand');
  return group;
}

export function buildSwimmingPool(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  // Raised pool deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.45, 23), mats.courtyardTile);
  deck.position.y = 0.225;
  group.add(deck);

  // Sparkling water surface
  const water = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 18.5), mats.poolWater);
  water.position.set(1.3, 0.46, 0);
  group.add(water);

  // Starting blocks at North end
  for (let i = -2; i <= 2; i++) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.65), mats.wallWarmWhite);
    block.position.set(1.3 + i * 1.35, 0.68, -9.8);
    group.add(block);
  }

  // Shaded Bleacher Canopy on West side of pool
  const bleacher = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.6, 19), mats.concrete);
  bleacher.position.set(-4.3, 1.0, 0);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 20), mats.wallWarmWhite);
  canopy.position.set(-4.1, 4.2, 0);
  canopy.rotation.z = -0.15;
  [-8, 0, 8].forEach((pz) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.8, 8), mats.metalWhite);
    post.position.set(-5.2, 2.3, pz);
    group.add(post);
  });
  group.add(bleacher, canopy);

  tagGroup(group, 'swimming-pool');
  return group;
}

export function buildTennisCourts(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  const pad = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.22, 13.5), mats.tennisCourtMat);
  pad.position.y = 0.11;
  group.add(pad);

  // 3 Nets
  [-6.8, 0, 6.8].forEach((nx) => {
    const net = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.75, 0.12), mats.wallWarmWhite);
    net.position.set(nx, 0.55, 0);
    group.add(net);
  });

  // Corner Fence Posts
  [
    [-11.1, -6.6],
    [11.1, -6.6],
    [-11.1, 6.6],
    [11.1, 6.6],
    [0, -6.6],
    [0, 6.6],
  ].forEach(([fx, fz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.8, 6), mats.metalDark);
    post.position.set(fx, 1.4, fz);
    group.add(post);
  });

  tagGroup(group, 'tennis-courts');
  return group;
}

export function buildBasketballCourt(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  const pad = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.22, 11.5), mats.basketballCourtMat);
  pad.position.y = 0.11;
  group.add(pad);

  // Two Basketball Hoops (North & South)
  [-5.2, 5.2].forEach((hz) => {
    const dir = hz < 0 ? 1 : -1;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.0, 8), mats.metalDark);
    pole.position.set(0, 1.5, hz);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.12), mats.wallWarmWhite);
    board.position.set(0, 2.8, hz + dir * 0.45);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 12), mats.roofOrange);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 2.55, hz + dir * 0.8);
    group.add(pole, board, rim);
  });

  tagGroup(group, 'basketball-court');
  return group;
}

export function buildSchoolSign(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  // Decorative brick/cream base wall
  const base = new THREE.Mesh(new THREE.BoxGeometry(16.5, 1.4, 1.4), mats.wallCream);
  base.position.y = 0.7;
  group.add(base);

  // Signboard Plaque facing Ekachai Road (-Z) and also visible from campus (+Z)
  const board = new THREE.Mesh(new THREE.BoxGeometry(14.5, 3.6, 0.7), mats.wallWarmWhite);
  board.position.y = 3.2;
  group.add(board);

  const plaqueN = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 3.3), mats.signPlaque);
  plaqueN.position.set(0, 3.2, -0.37);
  plaqueN.rotation.y = Math.PI;
  const plaqueS = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 3.3), mats.signPlaque);
  plaqueS.position.set(0, 3.2, 0.37);
  group.add(plaqueN, plaqueS);

  // Side decorative pillars with golden tops
  [-7.8, 7.8].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.2, 1.3), mats.wallCream);
    col.position.set(px, 2.6, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.8, 4), mats.roofGold);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(px, 5.6, 0);
    group.add(col, cap);
  });

  tagGroup(group, 'school-sign');
  return group;
}

export function buildMainGate(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  // Gate Arch over main entrance avenue
  [-3.8, 3.8].forEach((gx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.2, 1.2), mats.wallCream);
    pillar.position.set(gx, 2.6, -2.5);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1.5), mats.roofOrange);
    cap.position.set(gx, 5.4, -2.5);
    group.add(pillar, cap);
  });

  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.3, 1.4), mats.roofOrange);
  archBeam.position.set(0, 5.8, -2.5);
  group.add(archBeam);

  // Guardhouse (ป้อมยาม) on left of gate
  const guardBody = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.4, 2.8), mats.wallWarmWhite);
  guardBody.position.set(-4.5, 1.2, 1.2);
  const guardWin = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.9, 2.9), mats.windowGlow);
  guardWin.position.set(-4.5, 1.65, 1.2);
  const guardRoof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.1, 4), mats.roofOrange);
  guardRoof.rotation.y = Math.PI / 4;
  guardRoof.position.set(-4.5, 2.95, 1.2);
  group.add(guardBody, guardWin, guardRoof);

  // North Pavilion (ศาลา) behind guardhouse
  const salaBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.4, 4.8), mats.concrete);
  salaBase.position.set(-4.5, 0.2, 6.8);
  const salaRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.5, 4), mats.roofTeal);
  salaRoof.rotation.y = Math.PI / 4;
  salaRoof.position.set(-4.5, 3.2, 6.8);
  group.add(salaBase, salaRoof);
  [
    [-5.7, 4.8],
    [-3.3, 4.8],
    [-5.7, 8.8],
    [-3.3, 8.8],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.4, 6), mats.woodWarm);
    p.position.set(px, 1.4, pz);
    group.add(p);
  });

  tagGroup(group, 'main-gate');
  return group;
}

export function buildInfirmary(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();
  const base = buildAcademicBuilding(
    {
      locationId: 'infirmary',
      width: 8.5,
      depth: 5.5,
      floors: 1,
      wallMat: mats.wallMint,
      roofMat: mats.roofTeal,
    },
    mats
  );
  group.add(base);

  // Prominent Red Cross Signboard on front & roof
  const crossFront = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.2), mats.redCrossMat);
  crossFront.position.set(0, 3.3, 3.0);
  group.add(crossFront);

  tagGroup(group, 'infirmary');
  return group;
}

export function buildStCafe(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.3, 5.2), mats.woodWarm);
  deck.position.y = 0.15;
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.7, 3.2), mats.wallCream);
  kiosk.position.set(-0.6, 1.65, -0.5);
  const win = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 0.18), mats.windowGlow);
  win.position.set(-0.6, 1.8, 1.15);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 4.4), mats.roofOrange);
  roof.position.set(-0.6, 3.2, -0.2);
  roof.rotation.x = 0.12;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 0.2), mats.cafeSignMat);
  sign.position.set(-0.6, 3.9, 0.8);
  group.add(deck, kiosk, win, roof, sign);

  // Cute outdoor patio umbrella
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), mats.metalWhite);
  pole.position.set(2.4, 1.2, 1.0);
  const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.65, 8), mats.roofGold);
  umbrella.position.set(2.4, 2.35, 1.0);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.12, 10), mats.wallWarmWhite);
  table.position.set(2.4, 0.9, 1.0);
  group.add(pole, umbrella, table);

  tagGroup(group, 'st-cafe');
  return group;
}

export function buildCar(paintMat: THREE.Material, mats: CampusMaterials): THREE.Group {
  const car = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 2.8), paintMat);
  body.position.y = 0.45;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.48, 1.5), mats.wallWarmWhite);
  cabin.position.set(0, 0.92, -0.1);
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  [
    [-0.75, 0.24, 0.82],
    [0.75, 0.24, 0.82],
    [-0.75, 0.24, -0.82],
    [0.75, 0.24, -0.82],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, mats.metalDark);
    w.position.set(wx, wy, wz);
    car.add(w);
  });
  car.add(body, cabin);
  car.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return car;
}

export function buildParkingShed(
  locationId: string,
  length: number,
  depth: number,
  mats: CampusMaterials,
  carCount = 4
): THREE.Group {
  const group = new THREE.Group();

  const slab = new THREE.Mesh(new THREE.BoxGeometry(length, 0.16, depth), mats.asphalt);
  slab.position.y = 0.08;
  group.add(slab);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 0.6, 0.22, depth + 0.6), mats.roofSkyBlue);
  roof.position.y = 2.6;
  roof.rotation.x = 0.08;
  group.add(roof);

  const postCount = Math.max(2, Math.floor(length / 4) + 1);
  for (let i = 0; i < postCount; i++) {
    const px = -length / 2 + 0.4 + ((length - 0.8) / (postCount - 1)) * i;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.5, 6), mats.metalWhite);
    post.position.set(px, 1.25, -depth / 2 + 0.4);
    group.add(post);
  }

  for (let i = 0; i < carCount; i++) {
    const car = buildCar(mats.carColors[i % mats.carColors.length], mats);
    const cx = -length / 2 + 2.2 + i * ((length - 4.4) / Math.max(1, carCount - 1));
    car.position.set(cx, 0.16, 0);
    car.scale.setScalar(0.82);
    group.add(car);
  }

  tagGroup(group, locationId);
  return group;
}

export function buildAcademicCourtyard(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  const patio = new THREE.Mesh(new THREE.BoxGeometry(14, 0.24, 9.5), mats.courtyardTile);
  patio.position.y = 0.12;
  group.add(patio);

  // Central octagonal learning gazebo
  const gazeboBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.4, 8), mats.concrete);
  gazeboBase.position.y = 0.35;
  const gazeboRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.6, 8), mats.roofOrange);
  gazeboRoof.position.y = 3.5;
  group.add(gazeboBase, gazeboRoof);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.4, 6), mats.metalWhite);
    p.position.set(Math.cos(ang) * 2.1, 1.55, Math.sin(ang) * 2.1);
    group.add(p);
  }

  // Garden benches
  [-4.8, 4.8].forEach((bx) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.8), mats.woodWarm);
    bench.position.set(bx, 0.45, 2.6);
    group.add(bench);
  });

  tagGroup(group, 'academic-courtyard');
  return group;
}

export function buildWorkshopCluster(mats: CampusMaterials): THREE.Group {
  const group = new THREE.Group();

  const sheds: { z: number; w: number; d: number; roof: THREE.Material }[] = [
    { z: -17, w: 6.2, d: 11, roof: mats.roofDarkGray },
    { z: -2, w: 6.2, d: 8.5, roof: mats.roofTeal },
    { z: 8, w: 6.5, d: 5.5, roof: mats.roofSkyBlue },
    { z: 20, w: 6.2, d: 10, roof: mats.roofDarkGray },
  ];

  sheds.forEach((s) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(s.w, 3.0, s.d), mats.wallSlate);
    body.position.set(0, 1.5, s.z);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.8, 0.45, s.d + 0.8), s.roof);
    roof.position.set(0, 3.2, s.z);
    roof.rotation.z = -0.1;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, s.d * 0.65), mats.windowGlow);
    win.position.set(s.w / 2 + 0.05, 1.9, s.z);
    group.add(body, roof, win);
  });

  tagGroup(group, 'workshop');
  return group;
}
