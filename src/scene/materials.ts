import * as THREE from 'three';

export interface CampusMaterials {
  // Architectural walls & roofs
  wallCream: THREE.MeshStandardMaterial;
  wallWarmWhite: THREE.MeshStandardMaterial;
  wallYellow: THREE.MeshStandardMaterial;
  wallMint: THREE.MeshStandardMaterial;
  wallSlate: THREE.MeshStandardMaterial;
  roofOrange: THREE.MeshStandardMaterial;
  roofBlueDome: THREE.MeshPhysicalMaterial;
  roofRedDome: THREE.MeshPhysicalMaterial;
  roofSkyBlue: THREE.MeshStandardMaterial;
  roofTeal: THREE.MeshStandardMaterial;
  roofGold: THREE.MeshStandardMaterial;
  roofDarkGray: THREE.MeshStandardMaterial;
  metalWhite: THREE.MeshStandardMaterial;
  metalDark: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  grassMain: THREE.MeshStandardMaterial;
  grassOuter: THREE.MeshStandardMaterial;
  courtyardTile: THREE.MeshStandardMaterial;

  // Dynamic night-glowing materials
  windowGlow: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  stadiumFlood: THREE.MeshStandardMaterial;
  poolWater: THREE.MeshPhysicalMaterial;
  signPlaque: THREE.MeshStandardMaterial;
  thaiFlag: THREE.MeshStandardMaterial;

  // Specialized ground textures
  ekachaiRoadMat: THREE.MeshStandardMaterial;
  footballPitchMat: THREE.MeshStandardMaterial;
  runningTrackMat: THREE.MeshStandardMaterial;
  stadiumApronMat: THREE.MeshStandardMaterial;
  tennisCourtMat: THREE.MeshStandardMaterial;
  basketballCourtMat: THREE.MeshStandardMaterial;
  redCrossMat: THREE.MeshStandardMaterial;
  cafeSignMat: THREE.MeshStandardMaterial;

  // Vehicle paints
  carColors: THREE.MeshStandardMaterial[];

  dispose: () => void;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createCampusMaterials(maxAnisotropy: number): CampusMaterials {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. School Sign Texture ("โรงเรียนศรัทธาสมุทร")
  const signTex = trackTex(
    makeCanvasTexture(
      1024,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#0f294a';
        ctx.fillRect(0, 0, w, h);

        // Gold border frame
        ctx.strokeStyle = '#f5c451';
        ctx.lineWidth = 10;
        ctx.strokeRect(14, 14, w - 28, h - 28);

        // Decorative crest circle on left
        ctx.fillStyle = '#f5c451';
        ctx.beginPath();
        ctx.arc(110, h / 2, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f294a';
        ctx.beginPath();
        ctx.arc(110, h / 2, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5c451';
        ctx.font = 'bold 42px "Prompt", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('ศ.ส.', 110, h / 2 + 2);

        // Main School Name
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 66px "Prompt", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('โรงเรียนศรัทธาสมุทร', w / 2 + 56, h / 2 - 14);

        ctx.fillStyle = '#93c5fd';
        ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('SATTHASAMUT SCHOOL · SAMUT SONGKHRAM', w / 2 + 56, h / 2 + 48);
      },
      maxAnisotropy
    )
  );

  // 2. Ekachai Road Texture
  const roadTex = trackTex(
    makeCanvasTexture(
      2048,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#3f4756';
        ctx.fillRect(0, 0, w, h);

        // Side white edge lines
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(0, 14, w, 6);
        ctx.fillRect(0, h - 20, w, 6);

        // Center double yellow dashed line
        ctx.fillStyle = '#facc15';
        for (let x = 0; x < w; x += 64) {
          ctx.fillRect(x, h / 2 - 7, 36, 5);
          ctx.fillRect(x, h / 2 + 2, 36, 5);
        }

        // Crosswalk near main entrance (around x ~ 1200)
        ctx.fillStyle = '#f8fafc';
        for (let y = 28; y < h - 32; y += 26) {
          ctx.fillRect(1140, y, 74, 14);
        }

        // Road labels
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.font = '600 32px "Prompt", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('← เข้าตลาดแม่กลอง', 420, h / 4);
        ctx.fillText('ถนนเอกชัย', 980, h * 0.75);
        ctx.fillText('ไปสมุทรสาคร →', 1620, h / 4);
      },
      maxAnisotropy
    )
  );

  // 3. Football Pitch Texture
  const pitchTex = trackTex(
    makeCanvasTexture(
      512,
      1024,
      (ctx, w, h) => {
        // Alternating mowed grass stripes
        const stripes = 12;
        const sh = h / stripes;
        for (let i = 0; i < stripes; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#3b9c43' : '#45ad4e';
          ctx.fillRect(0, i * sh, w, sh + 1);
        }

        // White pitch markings
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 6;
        const pad = 24;
        ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

        // Halfway line & center circle
        ctx.beginPath();
        ctx.moveTo(pad, h / 2);
        ctx.lineTo(w - pad, h / 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 68, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 6, 0, Math.PI * 2);
        ctx.fill();

        // Top & Bottom Penalty Boxes
        const boxW = 220;
        const boxH = 120;
        ctx.strokeRect((w - boxW) / 2, pad, boxW, boxH);
        ctx.strokeRect((w - boxW) / 2, h - pad - boxH, boxW, boxH);

        const goalBoxW = 110;
        const goalBoxH = 44;
        ctx.strokeRect((w - goalBoxW) / 2, pad, goalBoxW, goalBoxH);
        ctx.strokeRect((w - goalBoxW) / 2, h - pad - goalBoxH, goalBoxW, goalBoxH);
      },
      maxAnisotropy
    )
  );

  // 4. Tennis Courts (3 courts side by side)
  const tennisTex = trackTex(
    makeCanvasTexture(
      1024,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = '#2e7d5b';
        ctx.fillRect(0, 0, w, h);

        const courtCount = 3;
        const slotW = w / courtCount;
        for (let i = 0; i < courtCount; i++) {
          const cx = i * slotW + 24;
          const cw = slotW - 48;
          const cy = 42;
          const ch = h - 84;

          ctx.fillStyle = '#379e72';
          ctx.fillRect(cx, cy, cw, ch);

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5;
          ctx.strokeRect(cx, cy, cw, ch);

          // Singles sidelines
          const alley = 26;
          ctx.beginPath();
          ctx.moveTo(cx + alley, cy);
          ctx.lineTo(cx + alley, cy + ch);
          ctx.moveTo(cx + cw - alley, cy);
          ctx.lineTo(cx + cw - alley, cy + ch);
          // Service lines
          ctx.moveTo(cx + alley, cy + ch * 0.25);
          ctx.lineTo(cx + cw - alley, cy + ch * 0.25);
          ctx.moveTo(cx + alley, cy + ch * 0.75);
          ctx.lineTo(cx + cw - alley, cy + ch * 0.75);
          // Center service line
          ctx.moveTo(cx + cw / 2, cy + ch * 0.25);
          ctx.lineTo(cx + cw / 2, cy + ch * 0.75);
          // Net line
          ctx.moveTo(cx - 6, cy + ch / 2);
          ctx.lineTo(cx + cw + 6, cy + ch / 2);
          ctx.stroke();
        }
      },
      maxAnisotropy
    )
  );

  // 5. Basketball Court
  const basketTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = '#2b6cb0';
        ctx.fillRect(0, 0, w, h);

        const pad = 28;
        ctx.fillStyle = '#3182ce';
        ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);

        // Orange painted keys
        ctx.fillStyle = '#ed8936';
        ctx.fillRect(w / 2 - 48, pad, 96, 110);
        ctx.fillRect(w / 2 - 48, h - pad - 110, 96, 110);
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 52, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
        ctx.beginPath();
        ctx.moveTo(pad, h / 2);
        ctx.lineTo(w - pad, h / 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 52, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeRect(w / 2 - 48, pad, 96, 110);
        ctx.strokeRect(w / 2 - 48, h - pad - 110, 96, 110);
      },
      maxAnisotropy
    )
  );

  // 6. Pool Water Texture
  const poolTex = trackTex(
    makeCanvasTexture(
      256,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(0, 0, w, h);

        // Subtle tiled grid
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        for (let x = 0; x < w; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y < h; y += 32) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }

        // Lane lines
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        for (let i = 1; i < 6; i++) {
          ctx.fillRect((w / 6) * i - 2, 18, 4, h - 36);
        }
      },
      maxAnisotropy
    )
  );

  // 7. Thai Flag Texture
  const flagTex = trackTex(
    makeCanvasTexture(
      256,
      160,
      (ctx, w, h) => {
        const stripe = h / 6;
        ctx.fillStyle = '#dc2626'; // Red
        ctx.fillRect(0, 0, w, stripe);
        ctx.fillStyle = '#ffffff'; // White
        ctx.fillRect(0, stripe, w, stripe);
        ctx.fillStyle = '#1e3a8a'; // Navy Blue (double)
        ctx.fillRect(0, stripe * 2, w, stripe * 2);
        ctx.fillStyle = '#ffffff'; // White
        ctx.fillRect(0, stripe * 4, w, stripe);
        ctx.fillStyle = '#dc2626'; // Red
        ctx.fillRect(0, stripe * 5, w, stripe);
      },
      maxAnisotropy
    )
  );

  // 8. Red Cross Texture (Infirmary)
  const crossTex = trackTex(
    makeCanvasTexture(
      128,
      128,
      (ctx, w, h) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(w * 0.4, h * 0.18, w * 0.2, h * 0.64);
        ctx.fillRect(w * 0.18, h * 0.4, w * 0.64, h * 0.2);
      },
      maxAnisotropy
    )
  );

  // 9. ST CAFE Sign Texture
  const cafeTex = trackTex(
    makeCanvasTexture(
      256,
      96,
      (ctx, w, h) => {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.strokeRect(6, 6, w - 12, h - 12);
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 42px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('ST CAFE', w / 2, h / 2);
      },
      maxAnisotropy
    )
  );

  const std = (color: number, roughness = 0.72, metalness = 0.05) =>
    trackMat(new THREE.MeshStandardMaterial({ color, roughness, metalness }));

  return {
    wallCream: std(0xfaf3e6, 0.78, 0.02),
    wallWarmWhite: std(0xf8fafc, 0.72, 0.04),
    wallYellow: std(0xfcd34d, 0.68, 0.04),
    wallMint: std(0xd1fae5, 0.72, 0.03),
    wallSlate: std(0xcbd5e1, 0.74, 0.06),
    roofOrange: std(0xea6d28, 0.52, 0.08),
    roofBlueDome: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2563eb,
        roughness: 0.34,
        metalness: 0.22,
        clearcoat: 0.4,
        clearcoatRoughness: 0.25,
      })
    ),
    roofRedDome: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xef4444,
        roughness: 0.36,
        metalness: 0.18,
        clearcoat: 0.35,
        clearcoatRoughness: 0.28,
      })
    ),
    roofSkyBlue: std(0x60a5fa, 0.45, 0.12),
    roofTeal: std(0x0d9488, 0.48, 0.1),
    roofGold: std(0xf59e0b, 0.3, 0.65),
    roofDarkGray: std(0x475569, 0.6, 0.22),
    metalWhite: std(0xf1f5f9, 0.32, 0.55),
    metalDark: std(0x334155, 0.38, 0.7),
    woodWarm: std(0xb45309, 0.82, 0.02),
    concrete: std(0xdbe2ea, 0.88, 0.02),
    asphalt: std(0x475569, 0.88, 0.04),
    grassMain: std(0x86cb56, 0.92, 0.0),
    grassOuter: std(0x74b848, 0.95, 0.0),
    courtyardTile: std(0xe2e8f0, 0.82, 0.04),

    windowGlow: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        emissive: 0xffc65c,
        emissiveIntensity: 0.0,
        roughness: 0.18,
        metalness: 0.25,
      })
    ),
    lampBulb: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xffd166,
        emissiveIntensity: 0.1,
        roughness: 0.2,
        metalness: 0.1,
      })
    ),
    stadiumFlood: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xfff7db,
        emissiveIntensity: 0.05,
        roughness: 0.2,
        metalness: 0.2,
      })
    ),
    poolWater: trackMat(
      new THREE.MeshPhysicalMaterial({
        map: poolTex,
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.05,
        roughness: 0.14,
        metalness: 0.05,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      })
    ),
    signPlaque: trackMat(
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.05,
        roughness: 0.35,
        metalness: 0.1,
      })
    ),
    thaiFlag: trackMat(
      new THREE.MeshStandardMaterial({
        map: flagTex,
        roughness: 0.75,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    ),

    ekachaiRoadMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.85,
        metalness: 0.04,
      })
    ),
    footballPitchMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: pitchTex,
        roughness: 0.9,
        metalness: 0.0,
      })
    ),
    runningTrackMat: std(0xc95b3c, 0.82, 0.02),
    stadiumApronMat: std(0x38bdf8, 0.78, 0.04),
    tennisCourtMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: tennisTex,
        roughness: 0.78,
        metalness: 0.02,
      })
    ),
    basketballCourtMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: basketTex,
        roughness: 0.75,
        metalness: 0.03,
      })
    ),
    redCrossMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: crossTex,
        roughness: 0.45,
        metalness: 0.05,
      })
    ),
    cafeSignMat: trackMat(
      new THREE.MeshStandardMaterial({
        map: cafeTex,
        emissiveMap: cafeTex,
        emissive: 0xfef3c7,
        emissiveIntensity: 0.1,
        roughness: 0.4,
      })
    ),

    carColors: [
      std(0xef4444, 0.32, 0.45),
      std(0x3b82f6, 0.32, 0.45),
      std(0xf59e0b, 0.35, 0.4),
      std(0x10b981, 0.35, 0.4),
      std(0xf8fafc, 0.3, 0.35),
      std(0xa855f7, 0.35, 0.4),
    ],

    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
