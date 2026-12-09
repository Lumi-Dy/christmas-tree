/**
 * ChristmasTreeScene (Three.js + WebGL2 FBO GPGPU + 3D Spinning Vinyl Music Box)
 * - Boutique luxury gift boxes (beveled velvet/lacquer, gold collar/base trim, 6-loop 3D spline satin bows,
 *   flowing silk tails & gift charms): 1 opening hero box + 16 hanging tree boxes + 5 base boxes
 * - 3D Spinning Vinyl Music Box Turntable: glossy 12" vinyl disc with micro-grooves & crimson-gold label,
 *   brushed champagne-gold plinth, and animated metallic tonearm synced to playback!
 * - 25,600 WebGL2 Ping-Pong FBO GPGPU fluid pine-needle particles + 3,800 spiral ribbon + 280 jewel fairy lights
 *   + 32 blown-glass clearcoat baubles + 2,400 6-fold crystalline DOF bokeh snowflakes
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FboFluidTreeParticles } from './fboPhysics.js';

const TAU = Math.PI * 2;

const TIMELINE = {
  BOX_OPEN_START: 1.5,
  BOX_OPEN_END: 2.35,
  SPIRAL_START: 2.0,
  SPIRAL_END: 5.9,
  STAR_IGNITE: 5.9,
  LIGHTS_START: 6.18,
  LIGHTS_DURATION: 1.9,
  SNOW_START: 6.35,
  CALLIGRAPHY_START: 7.45,
  ALBUM_MORPH: 9.4,
};

const TREE_BASE_Y = -1.52;
const TREE_TOP_Y = 2.28;
const TREE_MAX_R = 1.58;
const PLATTER_Y = TREE_BASE_Y - 0.24;
const SPIRAL_TURNS = 6.5;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  t = clamp(t, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  t = clamp(t, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t) {
  t = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function getHelixPoint(t, target = new THREE.Vector3()) {
  const hNorm = Math.pow(clamp(t, 0, 1), 0.94);
  const coneR = Math.pow(1 - hNorm, 0.93) * TREE_MAX_R;
  const tierWave = 1 + 0.08 * Math.sin(hNorm * Math.PI * 13);
  const r = coneR * tierWave;
  const angle = t * TAU * SPIRAL_TURNS - Math.PI * 0.5;
  const y = lerp(TREE_BASE_Y, TREE_TOP_Y, hNorm);
  return target.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
}

function createGlowTexture(innerColor, midColor, outerColor) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.24, midColor);
  grad.addColorStop(0.62, outerColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlareTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const half = size * 0.5;

  const core = ctx.createRadialGradient(half, half, 0, half, half, half * 0.62);
  core.addColorStop(0, 'rgba(255, 255, 248, 1)');
  core.addColorStop(0.18, 'rgba(255, 232, 165, 0.7)');
  core.addColorStop(0.5, 'rgba(245, 186, 72, 0.14)');
  core.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  for (let pass = 0; pass < 2; pass++) {
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(pass * (Math.PI / 2));
    const g = ctx.createLinearGradient(-half, 0, half, 0);
    g.addColorStop(0, 'rgba(255, 235, 180, 0)');
    g.addColorStop(0.45, 'rgba(255, 245, 215, 0.65)');
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
    g.addColorStop(0.55, 'rgba(255, 245, 215, 0.65)');
    g.addColorStop(1, 'rgba(255, 235, 180, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, half * 0.96, 2.8, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  for (let pass = 0; pass < 2; pass++) {
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(Math.PI / 4 + pass * (Math.PI / 2));
    const g = ctx.createLinearGradient(-half * 0.58, 0, half * 0.58, 0);
    g.addColorStop(0, 'rgba(255, 224, 150, 0)');
    g.addColorStop(0.5, 'rgba(255, 246, 214, 0.5)');
    g.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, half * 0.54, 1.8, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a crisp 1024x1024 procedural 12" Vinyl Record texture with:
 * - Deep obsidian lacquer base + fine concentric micro-grooves + 3 track divider bands
 * - Subtle anisotropic specular reflection wedges (champagne gold + cool winter blue)
 * - Sculpted crimson velvet & gold center record label ("LAST CHRISTMAS · 33⅓ RPM")
 */
function createVinylRecordTextures() {
  const size = 1024;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.49;

  // Color map
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#07090f';
  ctx.fillRect(0, 0, size, size);

  // Subtle base vinyl radial gradient
  const baseGrad = ctx.createRadialGradient(cx, cy, maxR * 0.34, cx, cy, maxR);
  baseGrad.addColorStop(0, '#161b26');
  baseGrad.addColorStop(0.45, '#0c0f18');
  baseGrad.addColorStop(0.85, '#131722');
  baseGrad.addColorStop(1, '#090b12');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, TAU);
  ctx.fill();

  // Concentric fine grooves + 3 musical track divider bands
  for (let r = maxR * 0.37; r < maxR * 0.975; r += 2.3) {
    const norm = (r - maxR * 0.37) / (maxR * 0.605);
    const isBandGap =
      Math.abs(norm - 0.33) < 0.012 ||
      Math.abs(norm - 0.66) < 0.012;
    ctx.strokeStyle = isBandGap
      ? 'rgba(255, 240, 200, 0.14)'
      : `rgba(255, 246, 224, ${(0.03 + 0.038 * Math.sin(r * 0.85)).toFixed(3)})`;
    ctx.lineWidth = isBandGap ? 1.5 : 0.9;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.stroke();
  }

  // Anisotropic dual specular light wedges on the vinyl grooves
  ctx.save();
  ctx.translate(cx, cy);
  const sheen = ctx.createConicGradient(0.3, 0, 0);
  sheen.addColorStop(0.0, 'rgba(255, 232, 178, 0.0)');
  sheen.addColorStop(0.09, 'rgba(255, 228, 168, 0.22)');
  sheen.addColorStop(0.16, 'rgba(130, 212, 255, 0.12)');
  sheen.addColorStop(0.25, 'rgba(255, 232, 178, 0.0)');
  sheen.addColorStop(0.5, 'rgba(255, 232, 178, 0.0)');
  sheen.addColorStop(0.59, 'rgba(255, 226, 162, 0.2)');
  sheen.addColorStop(0.67, 'rgba(130, 212, 255, 0.1)');
  sheen.addColorStop(0.76, 'rgba(255, 232, 178, 0.0)');
  sheen.addColorStop(1.0, 'rgba(255, 232, 178, 0.0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(0, 0, maxR * 0.97, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Outer fine champagne-gold rim accent
  ctx.strokeStyle = 'rgba(245, 202, 112, 0.42)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.985, 0, TAU);
  ctx.stroke();

  // Center Crimson Velvet & Gold Record Label
  const labelR = maxR * 0.355;
  const labelGrad = ctx.createRadialGradient(cx - 24, cy - 24, 8, cx, cy, labelR);
  labelGrad.addColorStop(0, '#b92646');
  labelGrad.addColorStop(0.6, '#751228');
  labelGrad.addColorStop(1, '#440917');
  ctx.fillStyle = labelGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, labelR, 0, TAU);
  ctx.fill();

  // Gold double hairline ring on label
  ctx.strokeStyle = '#f4cb70';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, labelR - 5, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 232, 176, 0.48)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, labelR - 18, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp metallic gold typography on center label
  ctx.fillStyle = '#fff0c4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText('LAST CHRISTMAS', cx, cy - labelR * 0.46);
  ctx.font = '500 13px -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(255, 236, 192, 0.8)';
  ctx.fillText('HOLIDAY MUSIC BOX · 2026', cx, cy + labelR * 0.46);
  ctx.font = '600 11px -apple-system, sans-serif';
  ctx.fillText('SIDE A  ·  33⅓ RPM  ·  STEREO', cx, cy + labelR * 0.64);

  const colorMap = new THREE.CanvasTexture(c);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;

  // Roughness map (grooves subtly rougher than glossy divider bands)
  const rc = document.createElement('canvas');
  rc.width = 512;
  rc.height = 512;
  const rctx = rc.getContext('2d');
  rctx.fillStyle = '#383838';
  rctx.fillRect(0, 0, 512, 512);
  for (let r = 95; r < 248; r += 2) {
    const shade = 48 + Math.round(32 * (0.5 + 0.5 * Math.sin(r * 1.4)));
    rctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
    rctx.lineWidth = 1;
    rctx.beginPath();
    rctx.arc(256, 256, r, 0, TAU);
    rctx.stroke();
  }
  rctx.fillStyle = '#707070';
  rctx.beginPath();
  rctx.arc(256, 256, 90, 0, TAU);
  rctx.fill();

  const roughMap = new THREE.CanvasTexture(rc);
  roughMap.anisotropy = 4;

  return { colorMap, roughMap };
}

function buildHolidayStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#071022');
  const panelGeo = new THREE.PlaneGeometry(1, 1);

  const warmKey = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.8, 3.0, 1.9), side: THREE.DoubleSide })
  );
  warmKey.position.set(4.5, 5.2, 4.0);
  warmKey.scale.set(6, 4, 1);
  warmKey.lookAt(0, 0, 0);
  envScene.add(warmKey);

  const coolRim = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 2.5, 3.5), side: THREE.DoubleSide })
  );
  coolRim.position.set(-5.5, 2.8, -3.5);
  coolRim.scale.set(6, 5, 1);
  coolRim.lookAt(0, 0, 0);
  envScene.add(coolRim);

  const rubyAccent = new THREE.Mesh(
    panelGeo,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.72, 1.1), side: THREE.DoubleSide })
  );
  rubyAccent.position.set(4.0, -1.5, -4.2);
  rubyAccent.scale.set(4.5, 3.5, 1);
  rubyAccent.lookAt(0, 0, 0);
  envScene.add(rubyAccent);

  const overheadRing = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 2.9, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 2.5, 1.8), side: THREE.DoubleSide })
  );
  overheadRing.position.set(0, 6.2, 0);
  overheadRing.rotation.x = Math.PI / 2;
  envScene.add(overheadRing);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  panelGeo.dispose();
  overheadRing.geometry.dispose();
  return envRT.texture;
}

/**
 * Curated Boutique Luxury Gift Box Palettes
 */
function createGiftBoxPalettes() {
  const goldRibbon = new THREE.MeshPhysicalMaterial({
    color: '#f5cc72',
    roughness: 0.16,
    metalness: 0.9,
    clearcoat: 0.95,
    clearcoatRoughness: 0.1,
    emissive: '#6e450c',
    emissiveIntensity: 0.22,
    envMapIntensity: 1.65,
  });

  const roseGoldRibbon = new THREE.MeshPhysicalMaterial({
    color: '#f2a4ba',
    roughness: 0.18,
    metalness: 0.86,
    clearcoat: 0.9,
    emissive: '#591a2e',
    emissiveIntensity: 0.2,
    envMapIntensity: 1.55,
  });

  const rubyRibbon = new THREE.MeshPhysicalMaterial({
    color: '#c92246',
    roughness: 0.26,
    metalness: 0.35,
    clearcoat: 0.85,
    sheen: 0.8,
    sheenColor: new THREE.Color('#ff8aa2'),
    emissive: '#3d0614',
    emissiveIntensity: 0.25,
    envMapIntensity: 1.3,
  });

  const trimGold = new THREE.MeshPhysicalMaterial({
    color: '#fae09e',
    roughness: 0.14,
    metalness: 0.96,
    clearcoat: 1.0,
    envMapIntensity: 1.8,
  });

  return {
    trimGold,
    sets: [
      {
        name: 'crimson',
        body: new THREE.MeshPhysicalMaterial({
          color: '#a31736',
          roughness: 0.56,
          metalness: 0.08,
          sheen: 1.0,
          sheenRoughness: 0.48,
          sheenColor: new THREE.Color('#ff7e9d'),
          clearcoat: 0.22,
          emissive: '#330611',
          emissiveIntensity: 0.32,
          envMapIntensity: 1.0,
        }),
        ribbon: goldRibbon,
      },
      {
        name: 'emerald',
        body: new THREE.MeshPhysicalMaterial({
          color: '#0e614a',
          roughness: 0.48,
          metalness: 0.14,
          sheen: 1.0,
          sheenRoughness: 0.45,
          sheenColor: new THREE.Color('#6ef0c8'),
          clearcoat: 0.32,
          emissive: '#05261e',
          emissiveIntensity: 0.34,
          envMapIntensity: 1.15,
        }),
        ribbon: goldRibbon,
      },
      {
        name: 'ivory',
        body: new THREE.MeshPhysicalMaterial({
          color: '#f2eadc',
          roughness: 0.32,
          metalness: 0.08,
          sheen: 0.7,
          sheenColor: new THREE.Color('#ffffff'),
          clearcoat: 0.65,
          emissive: '#2c2419',
          emissiveIntensity: 0.18,
          envMapIntensity: 1.3,
        }),
        ribbon: roseGoldRibbon,
      },
      {
        name: 'sapphire',
        body: new THREE.MeshPhysicalMaterial({
          color: '#193d75',
          roughness: 0.44,
          metalness: 0.2,
          sheen: 1.0,
          sheenColor: new THREE.Color('#7ec2ff'),
          clearcoat: 0.42,
          emissive: '#081833',
          emissiveIntensity: 0.34,
          envMapIntensity: 1.25,
        }),
        ribbon: goldRibbon,
      },
      {
        name: 'champagne',
        body: new THREE.MeshPhysicalMaterial({
          color: '#dfb054',
          roughness: 0.24,
          metalness: 0.76,
          clearcoat: 0.85,
          emissive: '#4d3108',
          emissiveIntensity: 0.24,
          envMapIntensity: 1.65,
        }),
        ribbon: rubyRibbon,
      },
    ],
  };
}

/**
 * Shared unit-dimension luxury boutique gift box geometries for fast instancing/reuse
 */
function createLuxuryGiftBoxMesh(paletteSet, trimGoldMat, opts = {}) {
  const {
    w = 0.86,
    h = 0.68,
    d = 0.86,
    hinged = false,
    hanging = false,
    detailedBow = true,
  } = opts;

  const root = new THREE.Group();
  const bodyMat = paletteSet.body;
  const ribbonMat = paletteSet.ribbon;
  const bevel = Math.min(w, h, d) * 0.075;

  // 1. Beveled velvet/lacquer box body
  const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, bevel), bodyMat);
  root.add(body);

  // 2. Refined metallic gold base plinth & seam lip collar
  const baseTrim = new THREE.Mesh(
    new RoundedBoxGeometry(w + 0.028, h * 0.055, d + 0.028, 2, 0.008),
    trimGoldMat
  );
  baseTrim.position.y = -h * 0.5 + h * 0.026;
  root.add(baseTrim);

  const lipCollar = new THREE.Mesh(
    new RoundedBoxGeometry(w + 0.018, h * 0.04, d + 0.018, 2, 0.007),
    trimGoldMat
  );
  lipCollar.position.y = h * 0.5 - h * 0.02;
  root.add(lipCollar);

  // 3. Satin cross ribbons hugging body
  const ribThick = Math.min(w, d) * 0.165;
  const ribA = new THREE.Mesh(
    new RoundedBoxGeometry(ribThick, h + 0.012, d + 0.024, 3, 0.014),
    ribbonMat
  );
  const ribB = new THREE.Mesh(
    new RoundedBoxGeometry(w + 0.024, h + 0.012, ribThick, 3, 0.014),
    ribbonMat
  );
  root.add(ribA, ribB);

  // 4. Sculpted overhanging beveled lid (hinged for hero box, fixed for ornaments)
  const lidW = w + 0.075;
  const lidH = h * 0.245;
  const lidD = d + 0.075;

  let lidPivot = null;
  const lidHolder = new THREE.Group();
  if (hinged) {
    lidPivot = new THREE.Group();
    lidPivot.position.set(0, h * 0.5, -d * 0.5);
    root.add(lidPivot);
    lidHolder.position.set(0, lidH * 0.5, d * 0.5);
    lidPivot.add(lidHolder);
  } else {
    lidHolder.position.set(0, h * 0.5 + lidH * 0.44, 0);
    root.add(lidHolder);
  }

  const lidMesh = new THREE.Mesh(
    new RoundedBoxGeometry(lidW, lidH, lidD, 4, bevel * 0.78),
    bodyMat
  );
  lidHolder.add(lidMesh);

  // Subtle metallic edge piping at lid lower rim
  const lidPiping = new THREE.Mesh(
    new RoundedBoxGeometry(lidW + 0.012, lidH * 0.16, lidD + 0.012, 2, 0.006),
    trimGoldMat
  );
  lidPiping.position.y = -lidH * 0.38;
  lidHolder.add(lidPiping);

  // Ribbons across lid
  lidHolder.add(
    new THREE.Mesh(new RoundedBoxGeometry(ribThick * 1.04, lidH + 0.015, lidD + 0.018, 3, 0.012), ribbonMat)
  );
  lidHolder.add(
    new THREE.Mesh(new RoundedBoxGeometry(lidW + 0.018, lidH + 0.015, ribThick * 1.04, 3, 0.012), ribbonMat)
  );

  // 5. Boutique 6-Loop Double-Tier 3D Spline Satin Bow + Curving Silk Tails + Gift Tag Charm
  const bowY = lidH * 0.5 + 0.008;
  const scaleBow = Math.min(w, d);

  // 4 plump outer satin loops
  const outerAngles = [Math.PI * 0.2, Math.PI * 0.8, Math.PI * 1.2, Math.PI * 1.8];
  for (const ang of outerAngles) {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, bowY + 0.01, 0),
      new THREE.Vector3(ca * 0.16 * scaleBow, bowY + 0.22 * scaleBow, sa * 0.16 * scaleBow),
      new THREE.Vector3(ca * 0.34 * scaleBow, bowY + 0.15 * scaleBow, sa * 0.34 * scaleBow),
      new THREE.Vector3(ca * 0.22 * scaleBow, bowY + 0.02 * scaleBow, sa * 0.22 * scaleBow),
      new THREE.Vector3(0, bowY + 0.01, 0),
    ]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, detailedBow ? 22 : 14, 0.034 * scaleBow, detailedBow ? 10 : 7, false),
      ribbonMat
    );
    lidHolder.add(tube);
  }

  // 2 delicate inner upright crown loops (creates true haute-couture full bow silhouette!)
  const innerAngles = [0, Math.PI];
  for (const ang of innerAngles) {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, bowY + 0.015, 0),
      new THREE.Vector3(ca * 0.09 * scaleBow, bowY + 0.25 * scaleBow, sa * 0.09 * scaleBow),
      new THREE.Vector3(ca * 0.18 * scaleBow, bowY + 0.16 * scaleBow, sa * 0.18 * scaleBow),
      new THREE.Vector3(0, bowY + 0.02, 0),
    ]);
    lidHolder.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, detailedBow ? 16 : 10, 0.026 * scaleBow, 7, false),
        ribbonMat
      )
    );
  }

  // 2 S-curved silk ribbon tails draping gracefully over lid edges
  if (detailedBow) {
    const tailAngles = [Math.PI * 0.47, Math.PI * 1.48];
    for (const ang of tailAngles) {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const px = -sa;
      const pz = ca;
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, bowY + 0.02, 0),
        new THREE.Vector3((ca * 0.2 + px * 0.04) * scaleBow, bowY + 0.06 * scaleBow, (sa * 0.2 + pz * 0.04) * scaleBow),
        new THREE.Vector3((ca * 0.42 - px * 0.03) * scaleBow, bowY + 0.015 * scaleBow, (sa * 0.42 - pz * 0.03) * scaleBow),
        new THREE.Vector3((ca * 0.56 + px * 0.02) * scaleBow, bowY - 0.06 * scaleBow, (sa * 0.56 + pz * 0.02) * scaleBow),
      ]);
      lidHolder.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.024 * scaleBow, 7, false), ribbonMat));
    }

    // Tiny golden wax-seal gift tag charm tucked next to knot
    const charm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055 * scaleBow, 0.055 * scaleBow, 0.014 * scaleBow, 16),
      trimGoldMat
    );
    charm.position.set(0.18 * scaleBow, bowY + 0.012, 0.22 * scaleBow);
    charm.rotation.z = -0.14;
    lidHolder.add(charm);
  }

  // Crimped satin center knot
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.074 * scaleBow, 16, 16), ribbonMat);
  knot.position.y = bowY + 0.052 * scaleBow;
  knot.scale.set(1.18, 0.84, 1.18);
  lidHolder.add(knot);

  // 6. Optional golden hanging eyelet & slender suspension cord (for boxes hanging on the tree!)
  if (hanging) {
    const eyelet = new THREE.Mesh(
      new THREE.TorusGeometry(0.068 * scaleBow, 0.014 * scaleBow, 8, 18),
      trimGoldMat
    );
    eyelet.position.y = bowY + 0.16 * scaleBow;
    lidHolder.add(eyelet);

    const cordLen = 0.36 * scaleBow;
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008 * scaleBow, 0.008 * scaleBow, cordLen, 6),
      trimGoldMat
    );
    cord.position.y = bowY + 0.21 * scaleBow + cordLen * 0.5;
    lidHolder.add(cord);
  }

  return { root, lidPivot };
}

export class ChristmasTreeScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.width = 0;
    this.height = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.elapsed = 0;
    this.lastFrameTime = 0;
    this.rafId = null;

    this.audioEnergy = 0;
    this.smoothEnergy = 0;
    this.prevSmoothEnergy = 0;
    this.audioPulse = 0;
    this.isMusicPlaying = false;
    this.isAlbumMode = false;
    this.snowMode = 'normal';

    // Music box platter physics
    this.platterAngle = 0;
    this.platterAngularVel = 0.08;
    this.tonearmProgress = 0; // 0 = parked off record, 1 = needle on vinyl groove

    // Pointer interactivity & 3D fluid force-field state
    this.pointerX = 0;
    this.pointerY = 0;
    this.smoothPointerX = 0;
    this.smoothPointerY = 0;
    this.pointerActive = 0;
    this.pointerTargetActive = 0;
    this.pointerWorldPos = new THREE.Vector3();
    this.pointerLocalPos = new THREE.Vector3();
    this.prevPointerLocalPos = new THREE.Vector3();
    this.pointerLocalVel = new THREE.Vector3();
    this.hasPointerSample = false;

    this.fired = {};

    this._initRenderer();
    this._initLights();
    this.giftPalettes = createGiftBoxPalettes();

    this._buildBackgroundStars();
    this._buildVinylMusicBoxTurntable();
    this._buildHeroGiftBox();
    this._buildInnerVolumetricGlow();
    this._buildFboFluidTree();
    this._buildSpiralRibbonParticles();
    this._buildFairyLights();
    this._buildOrnaments();
    this._buildHangingAndBaseGiftBoxes();
    this._buildCometAndSparks();
    this._buildTreeTopperStar();
    this._buildCrystallineSnowfall();

    this.resize();
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#040814');
    this.scene.fog = new THREE.FogExp2('#040a18', 0.032);

    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 85);
    this.camera.position.set(0, 0.35, 4.6);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.environment = buildHolidayStudioEnvironment(this.renderer);

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.34, 0.36, 0.62);
    this.outputPass = new OutputPass();

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);

    // Master Music Box turntable group (stationary pedestal + spinning platter!)
    this.turntableRoot = new THREE.Group();
    this.scene.add(this.turntableRoot);

    // Spinning platter group: holds the 3D Vinyl Record + ENTIRE Christmas tree + gifts!
    this.platterGroup = new THREE.Group();
    this.turntableRoot.add(this.platterGroup);

    // Tree group rides directly on the spinning vinyl platter!
    this.treeGroup = new THREE.Group();
    this.platterGroup.add(this.treeGroup);
  }

  _initLights() {
    const ambient = new THREE.AmbientLight('#82a6d8', 0.42);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#fff1d2', 1.65);
    keyLight.position.set(4.0, 6.2, 5.0);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#54c8e2', 1.0);
    rimLight.position.set(-4.8, 3.6, -3.8);
    this.scene.add(rimLight);

    this.boxLight = new THREE.PointLight('#ffcf6e', 2.8, 7.5, 1.55);
    this.boxLight.position.set(0, 0.1, 0);
    this.scene.add(this.boxLight);

    this.cometLight = new THREE.PointLight('#ffe49a', 0, 6.8, 1.5);
    this.treeGroup.add(this.cometLight);

    this.starLight = new THREE.PointLight('#ffd87a', 0, 10.5, 1.35);
    this.starLight.position.set(0, TREE_TOP_Y + 0.18, 0.12);
    this.treeGroup.add(this.starLight);

    // Subtle warm glow grazing the spinning vinyl grooves
    this.platterLight = new THREE.PointLight('#ffce75', 0, 7.2, 1.6);
    this.platterLight.position.set(1.6, PLATTER_Y + 1.3, 1.8);
    this.scene.add(this.platterLight);
  }

  // =========================================================
  // 1. DEEP STARFIELD BACKDROP (900 fine stars)
  // =========================================================
  _buildBackgroundStars() {
    const count = 900;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const cWarm = new THREE.Color('#fff1d4');
    const cCool = new THREE.Color('#c2e0ff');
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const r = 15 + Math.random() * 26;
      const theta = Math.random() * TAU;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.72 + 2.2;
      positions[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 4.0;

      sizes[i] = 0.95 + Math.random() * 2.1;
      phases[i] = Math.random() * TAU;

      tmp.copy(cWarm).lerp(cCool, Math.random());
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.bgStarMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.dpr },
        uScale: { value: 1.0 },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uScale;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = aColor;
          vAlpha = 0.30 + 0.70 * (0.5 + 0.5 * sin(uTime * 1.4 + aPhase));
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uScale * uPixelRatio * (14.5 / max(1.0, -mv.z));
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float glow = exp(-d * d * 18.0);
          gl_FragColor = vec4(vColor, glow * vAlpha * 0.76);
        }
      `,
    });

    this.scene.add(new THREE.Points(geo, this.bgStarMat));
  }

  // =========================================================
  // 2. 3D SPINNING VINYL MUSIC BOX TURNTABLE + METALLIC TONEARM
  // =========================================================
  _buildVinylMusicBoxTurntable() {
    this.turntableVisuals = new THREE.Group();
    this.turntableVisuals.position.y = PLATTER_Y;
    this.turntableVisuals.scale.setScalar(0.0001);
    this.turntableRoot.add(this.turntableVisuals);

    const brushedGoldMat = new THREE.MeshPhysicalMaterial({
      color: '#e5bc68',
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.85,
      envMapIntensity: 1.7,
    });

    const obsidianBaseMat = new THREE.MeshPhysicalMaterial({
      color: '#101522',
      metalness: 0.55,
      roughness: 0.28,
      clearcoat: 0.9,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.4,
    });

    // A. Stationary luxury circular Music Box Pedestal Base
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.44, 2.58, 0.22, 72), obsidianBaseMat);
    plinth.position.y = -0.15;
    this.turntableVisuals.add(plinth);

    // Chamfered brushed-gold bezel ring framing the spinning vinyl
    const bezelRing = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.036, 18, 84), brushedGoldMat);
    bezelRing.rotation.x = Math.PI / 2;
    bezelRing.position.y = -0.04;
    this.turntableVisuals.add(bezelRing);

    const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.022, 14, 84), brushedGoldMat);
    lowerRing.rotation.x = Math.PI / 2;
    lowerRing.position.y = -0.25;
    this.turntableVisuals.add(lowerRing);

    // Soft floating halo glow underneath music box base
    const baseHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 7.2),
      new THREE.MeshBasicMaterial({
        map: createGlowTexture('rgba(255, 214, 130, 0.28)', 'rgba(92, 166, 224, 0.12)', 'rgba(0,0,0,0)'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    baseHalo.rotation.x = -Math.PI / 2;
    baseHalo.position.y = -0.29;
    this.turntableVisuals.add(baseHalo);

    // B. Animated Metallic 3D Tonearm (mounted at back-right of pedestal)
    const gimbalBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.16, 28), obsidianBaseMat);
    gimbalBase.position.set(2.05, 0.02, -1.25);
    this.turntableVisuals.add(gimbalBase);

    const gimbalRing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 24), brushedGoldMat);
    gimbalRing.position.set(2.05, 0.15, -1.25);
    this.turntableVisuals.add(gimbalRing);

    // Tiny glowing status LED on the turntable base
    this.turntableLedMat = new THREE.MeshBasicMaterial({ color: '#ffd67a' });
    const ledDot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), this.turntableLedMat);
    ledDot.position.set(2.26, -0.02, -0.94);
    this.turntableVisuals.add(ledDot);

    this.tonearmPivot = new THREE.Group();
    this.tonearmPivot.position.set(2.05, 0.23, -1.25);
    this.turntableVisuals.add(this.tonearmPivot);

    // Counterweight cylinder behind pivot
    const counterWeight = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 20), brushedGoldMat);
    counterWeight.rotation.x = Math.PI / 2;
    counterWeight.position.set(0, 0.01, -0.26);
    this.tonearmPivot.add(counterWeight);

    // Graceful S-curved metallic tonearm tube
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.01, -0.18),
      new THREE.Vector3(0, 0.02, 0.65),
      new THREE.Vector3(-0.08, 0.01, 1.35),
      new THREE.Vector3(-0.26, -0.02, 1.88),
    ]);
    const armTube = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 28, 0.024, 10, false), brushedGoldMat);
    this.tonearmPivot.add(armTube);

    // Sleek headshell & gold cartridge at tip of tonearm
    const headshell = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.055, 0.22, 3, 0.012), obsidianBaseMat);
    headshell.position.set(-0.31, -0.04, 1.98);
    headshell.rotation.y = 0.24;
    this.tonearmPivot.add(headshell);

    const stylus = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.07, 8), brushedGoldMat);
    stylus.rotation.x = Math.PI;
    stylus.position.set(-0.32, -0.09, 2.02);
    this.tonearmPivot.add(stylus);

    // C. Spinning 12" Glossy Black Vinyl Record Disc (inside platterGroup so it rotates WITH the tree!)
    const { colorMap, roughMap } = createVinylRecordTextures();
    this.vinylDiscGroup = new THREE.Group();
    this.vinylDiscGroup.position.y = PLATTER_Y;
    this.vinylDiscGroup.scale.setScalar(0.0001);
    this.platterGroup.add(this.vinylDiscGroup);

    const vinylTopMat = new THREE.MeshPhysicalMaterial({
      map: colorMap,
      roughnessMap: roughMap,
      roughness: 0.24,
      metalness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.85,
    });
    const vinylEdgeMat = new THREE.MeshStandardMaterial({
      color: '#111520',
      roughness: 0.3,
      metalness: 0.6,
    });

    const vinylDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.34, 2.34, 0.055, 80),
      [vinylEdgeMat, vinylTopMat, vinylEdgeMat]
    );
    vinylDisc.position.y = -0.01;
    this.vinylDiscGroup.add(vinylDisc);

    // Fine metallic center spindle pin
    const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 16), brushedGoldMat);
    spindle.position.y = 0.1;
    this.vinylDiscGroup.add(spindle);

    // Shimmering stardust mist ring riding right over the spinning vinyl surface
    const dustCount = 1100;
    const dustPos = new Float32Array(dustCount * 3);
    const dustSize = new Float32Array(dustCount);
    const dustPhase = new Float32Array(dustCount);
    const dustCol = new Float32Array(dustCount * 3);
    const cGold = new THREE.Color('#ffdf96');
    const cIce = new THREE.Color('#9cd8f5');
    const tmp = new THREE.Color();

    for (let i = 0; i < dustCount; i++) {
      const r = 0.45 + Math.pow(Math.random(), 0.72) * 2.1;
      const a = Math.random() * TAU;
      dustPos[i * 3] = Math.cos(a) * r;
      dustPos[i * 3 + 1] = 0.05 + Math.random() * 0.09;
      dustPos[i * 3 + 2] = Math.sin(a) * r;
      dustSize[i] = 0.85 + Math.random() * 1.75;
      dustPhase[i] = Math.random() * TAU;
      tmp.copy(cGold).lerp(cIce, Math.random() * 0.55);
      dustCol[i * 3] = tmp.r;
      dustCol[i * 3 + 1] = tmp.g;
      dustCol[i * 3 + 2] = tmp.b;
    }

    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dustSize, 1));
    dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustPhase, 1));
    dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dustCol, 3));

    this.floorMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.dpr },
        uScale: { value: 1.0 },
        uReveal: { value: 0 },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uScale;
        uniform float uReveal;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = aColor;
          float twinkle = 0.45 + 0.55 * sin(uTime * 2.1 + aPhase);
          vAlpha = twinkle * uReveal * 0.34;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uScale * uPixelRatio * (7.0 / max(1.0, -mv.z));
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          gl_FragColor = vec4(vColor, exp(-d * d * 14.0) * vAlpha);
        }
      `,
    });
    this.vinylDiscGroup.add(new THREE.Points(dustGeo, this.floorMat));
  }

  // =========================================================
  // 3. HERO CENTRAL LUXURY VELVET GIFT BOX (OPENS & SETTLES ON VINYL)
  // =========================================================
  _buildHeroGiftBox() {
    const built = createLuxuryGiftBoxMesh(
      this.giftPalettes.sets[0], // Velvet Crimson & Champagne Gold
      this.giftPalettes.trimGold,
      { w: 0.88, h: 0.68, d: 0.88, hinged: true, hanging: false, detailedBow: true }
    );
    this.heroGiftGroup = built.root;
    this.lidPivot = built.lidPivot;

    // Glowing magic interior light plane
    this.boxCoreMat = new THREE.MeshBasicMaterial({
      color: '#fff1bc',
      transparent: true,
      opacity: 0.92,
    });
    const innerGlowPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), this.boxCoreMat);
    innerGlowPlane.rotation.x = -Math.PI / 2;
    innerGlowPlane.position.y = 0.344;
    this.heroGiftGroup.add(innerGlowPlane);

    // Soft upward volumetric golden mist cone
    const beamGeo = new THREE.ConeGeometry(1.06, 2.5, 36, 1, true);
    this.boxBeamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uOpacity: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uOpacity;
        void main() {
          float fadeUp = pow(clamp(vUv.y, 0.0, 1.0), 2.4) * smoothstep(0.0, 0.16, vUv.y);
          vec3 col = mix(vec3(1.0, 0.78, 0.34), vec3(1.0, 0.95, 0.78), fadeUp);
          gl_FragColor = vec4(col, fadeUp * uOpacity * 0.22);
        }
      `,
    });
    const beamMesh = new THREE.Mesh(beamGeo, this.boxBeamMat);
    beamMesh.rotation.x = Math.PI;
    beamMesh.position.y = 0.34 + 1.22;
    this.heroGiftGroup.add(beamMesh);

    // Attach inside platterGroup so once it settles onto the vinyl record, it rotates WITH the music box!
    this.platterGroup.add(this.heroGiftGroup);
  }

  // =========================================================
  // 4. ULTRA-SOFT INNER RADIANCE GLOW (PURE RADIAL SPRITES, ZERO POLYGONS)
  // =========================================================
  _buildInnerVolumetricGlow() {
    const spruceGlowTex = createGlowTexture(
      'rgba(22, 92, 74, 0.34)',
      'rgba(14, 58, 48, 0.15)',
      'rgba(8, 28, 32, 0.0)'
    );
    const warmHeartTex = createGlowTexture(
      'rgba(255, 212, 122, 0.22)',
      'rgba(235, 172, 72, 0.08)',
      'rgba(235, 172, 72, 0.0)'
    );

    this.innerGlowSprites = [];
    const layers = [
      { y: lerp(TREE_BASE_Y, TREE_TOP_Y, 0.26), s: 3.0, tex: spruceGlowTex, baseOp: 0.48 },
      { y: lerp(TREE_BASE_Y, TREE_TOP_Y, 0.52), s: 2.3, tex: spruceGlowTex, baseOp: 0.42 },
      { y: lerp(TREE_BASE_Y, TREE_TOP_Y, 0.76), s: 1.45, tex: spruceGlowTex, baseOp: 0.35 },
      { y: lerp(TREE_BASE_Y, TREE_TOP_Y, 0.42), s: 2.35, tex: warmHeartTex, baseOp: 0.32, warm: true },
    ];

    for (const cfg of layers) {
      const mat = new THREE.SpriteMaterial({
        map: cfg.tex,
        transparent: true,
        depthWrite: false,
        blending: cfg.warm ? THREE.AdditiveBlending : THREE.NormalBlending,
        opacity: 0,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(0, cfg.y, 0);
      sp.scale.set(cfg.s, cfg.s * 1.15, 1);
      sp.userData = { baseOp: cfg.baseOp, warm: Boolean(cfg.warm) };
      this.treeGroup.add(sp);
      this.innerGlowSprites.push(sp);
    }
  }

  // =========================================================
  // 5. WEBGL2 FBO GPGPU FLUID TREE PARTICLES (25,600 particles!)
  // =========================================================
  _buildFboFluidTree() {
    this.fboTree = new FboFluidTreeParticles(this.renderer, {
      treeBaseY: TREE_BASE_Y,
      treeTopY: TREE_TOP_Y,
      treeMaxR: TREE_MAX_R,
      dpr: this.dpr,
    });
    this.treeGroup.add(this.fboTree.points);
  }

  // =========================================================
  // 6. LUMINOUS SPIRAL STARDUST RIBBON (3,800 fine golden particles)
  // =========================================================
  _buildSpiralRibbonParticles() {
    const count = 3800;
    const positions = new Float32Array(count * 3);
    const tAttr = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const cGold = new THREE.Color('#ffd97a');
    const cWhiteGold = new THREE.Color('#fff6dd');
    const cAmber = new THREE.Color('#f2a53e');
    const pt = new THREE.Vector3();
    const tmp = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      getHelixPoint(t, pt);

      const spread = 0.056 * (1 - t * 0.65) * Math.pow(Math.random(), 0.72);
      const a1 = Math.random() * TAU;
      const a2 = (Math.random() - 0.5) * Math.PI;
      positions[i * 3] = pt.x + Math.cos(a1) * Math.cos(a2) * spread;
      positions[i * 3 + 1] = pt.y + Math.sin(a2) * spread * 0.75;
      positions[i * 3 + 2] = pt.z + Math.sin(a1) * Math.cos(a2) * spread;

      tAttr[i] = t;
      sizes[i] = 1.15 + Math.pow(Math.random(), 2.1) * 2.4;
      phases[i] = Math.random() * TAU;

      const r = Math.random();
      if (r < 0.3) tmp.copy(cWhiteGold);
      else if (r < 0.8) tmp.copy(cGold);
      else tmp.copy(cAmber);

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aT', new THREE.BufferAttribute(tAttr, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.ribbonMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.dpr },
        uScale: { value: 1.0 },
        uSpiralProgress: { value: 0 },
        uAudioEnergy: { value: 0 },
      },
      vertexShader: `
        attribute float aT;
        attribute float aSize;
        attribute float aPhase;
        attribute vec3 aColor;

        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uScale;
        uniform float uSpiralProgress;
        uniform float uAudioEnergy;

        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float visible = smoothstep(aT - 0.008, aT + 0.015, uSpiralProgress);
          float distBehind = max(0.0, uSpiralProgress - aT);
          float wake = exp(-distBehind * 22.0) * step(0.001, uSpiralProgress) * (1.0 - smoothstep(0.98, 1.0, uSpiralProgress) * 0.86);

          vec3 pos = position;
          pos.y += sin(uTime * 2.2 + aPhase) * 0.01;

          float twinkle = 0.56 + 0.44 * sin(uTime * 3.1 + aPhase);
          vColor = mix(aColor, vec3(1.0, 0.97, 0.88), clamp(wake * 0.72, 0.0, 0.8));
          vAlpha = visible * (0.20 + wake * 0.52 + uAudioEnergy * 0.08) * twinkle;

          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * (0.85 + wake * 0.8 + uAudioEnergy * 0.09) * uScale * uPixelRatio * (8.2 / max(1.0, -mv.z));
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float glow = exp(-d * d * 24.0) + exp(-d * d * 7.5) * 0.34;
          gl_FragColor = vec4(vColor, glow * vAlpha);
        }
      `,
    });

    this.treeGroup.add(new THREE.Points(geo, this.ribbonMat));
  }

  // =========================================================
  // 7. JEWEL-LIKE COLORFUL FAIRY LIGHTS (280 volumetric bokeh points)
  // =========================================================
  _buildFairyLights() {
    const count = 280;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const delays = new Float32Array(count);

    const palette = [
      new THREE.Color('#ffd874'),
      new THREE.Color('#ff4a6c'),
      new THREE.Color('#5ce4f8'),
      new THREE.Color('#3ee398'),
      new THREE.Color('#ffab54'),
      new THREE.Color('#ff98c4'),
      new THREE.Color('#fff5dc'),
    ];

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const frac = (i + 0.5) / count;
      const hNorm = 0.03 + (1 - Math.sqrt(1 - frac)) * 0.91;
      const coneR = Math.pow(1 - hNorm, 0.92) * TREE_MAX_R * (0.91 + Math.random() * 0.15);
      const angle = i * goldenAngle + (Math.random() - 0.5) * 0.28;

      positions[i * 3] = Math.cos(angle) * coneR;
      positions[i * 3 + 1] = lerp(TREE_BASE_Y, TREE_TOP_Y, hNorm) + (Math.random() - 0.5) * 0.04;
      positions[i * 3 + 2] = Math.sin(angle) * coneR;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = 5.2 + Math.random() * 4.6;
      phases[i] = Math.random() * TAU;
      delays[i] = (1 - hNorm) * 0.92 + Math.random() * 0.14;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aDelay', new THREE.BufferAttribute(delays, 1));

    this.fairyMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.dpr },
        uScale: { value: 1.0 },
        uLightWave: { value: 0 },
        uAudioEnergy: { value: 0 },
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        attribute float aDelay;

        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uScale;
        uniform float uLightWave;
        uniform float uAudioEnergy;

        varying vec3 vColor;
        varying float vAlpha;
        varying float vGlint;

        void main() {
          float ignite = smoothstep(aDelay - 0.06, aDelay + 0.22, uLightWave * 1.15);
          float pop = ignite * (1.0 + 0.35 * exp(-pow((uLightWave * 1.15 - aDelay) * 7.0, 2.0)));

          float twinkle = 0.6 + 0.4 * sin(uTime * 2.6 + aPhase);
          vGlint = pow(max(0.0, sin(uTime * 1.65 + aPhase * 1.7)), 14.0) * ignite;

          vColor = aColor;
          vAlpha = ignite * twinkle * (0.62 + uAudioEnergy * 0.18);

          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * pop * (1.0 + uAudioEnergy * 0.12) * uScale * uPixelRatio * (8.8 / max(1.0, -mv.z));
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        varying float vGlint;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p);
          if (d > 0.5) discard;

          float core = exp(-d * d * 50.0);
          float bulb = exp(-d * d * 12.5) * 0.56;
          float crossRay = (
            exp(-abs(p.x) * 34.0) * exp(-abs(p.y) * 5.8) +
            exp(-abs(p.y) * 34.0) * exp(-abs(p.x) * 5.8)
          ) * vGlint * 0.65;

          vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), clamp(core * 0.62 + crossRay * 0.5, 0.0, 0.84));
          float alpha = (core + bulb + crossRay) * vAlpha;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.treeGroup.add(new THREE.Points(geo, this.fairyMat));
  }

  // =========================================================
  // 8. 30 BLOWN-GLASS STUDIO-REFLECTED BAUBLES
  // =========================================================
  _buildOrnaments() {
    this.ornamentMeshes = [];
    const sphereGeo = new THREE.SphereGeometry(0.072, 22, 22);
    const capGeo = new THREE.CylinderGeometry(0.017, 0.021, 0.022, 12);
    const capMat = this.giftPalettes.trimGold;

    const mats = [
      new THREE.MeshPhysicalMaterial({ color: '#c91f42', metalness: 0.72, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.06, emissive: '#420512', emissiveIntensity: 0.3, envMapIntensity: 1.75 }),
      new THREE.MeshPhysicalMaterial({ color: '#ebbd52', metalness: 0.88, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.06, emissive: '#4d3206', emissiveIntensity: 0.26, envMapIntensity: 1.8 }),
      new THREE.MeshPhysicalMaterial({ color: '#28a4a2', metalness: 0.72, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.06, emissive: '#08363a', emissiveIntensity: 0.28, envMapIntensity: 1.7 }),
      new THREE.MeshPhysicalMaterial({ color: '#d9668c', metalness: 0.74, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.06, emissive: '#450e24', emissiveIntensity: 0.26, envMapIntensity: 1.7 }),
      new THREE.MeshPhysicalMaterial({ color: '#f3ede0', metalness: 0.42, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.05, emissive: '#262018', emissiveIntensity: 0.2, envMapIntensity: 1.65 }),
    ];

    const count = 30;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const hNorm = 0.08 + (i / count) * 0.78;
      const r = Math.pow(1 - hNorm, 0.92) * TREE_MAX_R * 0.94;
      const angle = i * goldenAngle * 1.45;

      const group = new THREE.Group();
      const sphere = new THREE.Mesh(sphereGeo, mats[i % mats.length]);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 0.074;
      group.add(sphere, cap);

      group.position.set(
        Math.cos(angle) * r,
        lerp(TREE_BASE_Y, TREE_TOP_Y, hNorm),
        Math.sin(angle) * r
      );
      group.scale.setScalar(0.0001);
      group.userData = {
        baseScale: 0.74 + Math.random() * 0.48,
        delay: (1 - hNorm) * 0.92 + 0.08,
      };
      this.treeGroup.add(group);
      this.ornamentMeshes.push(group);
    }
  }

  // =========================================================
  // 9. 16 HANGING LUXURY GIFT BOXES ON TREE + 5 RESTING ON VINYL PLATTER
  // =========================================================
  _buildHangingAndBaseGiftBoxes() {
    this.hangingGiftBoxes = [];
    this.baseGiftBoxes = [];

    const sets = this.giftPalettes.sets;
    const trimGold = this.giftPalettes.trimGold;

    // A. 16 miniature boutique gift boxes hanging cleanly across the Christmas tree boughs!
    const HANG_COUNT = 16;
    const shapes = [
      { w: 0.84, h: 0.72, d: 0.84 },
      { w: 0.74, h: 0.92, d: 0.74 },
      { w: 0.98, h: 0.62, d: 0.76 },
      { w: 0.80, h: 0.80, d: 0.80 },
    ];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < HANG_COUNT; i++) {
      const frac = i / (HANG_COUNT - 1);
      const hNorm = 0.1 + frac * 0.68;
      // Hang right along outer pine bough canopy so each luxury box is crisply visible
      const r = Math.pow(1 - hNorm, 0.92) * TREE_MAX_R * 0.96 + 0.05;
      const angle = i * goldenAngle * 2.1 + 0.45;

      const palette = sets[i % sets.length];
      const dim = shapes[i % shapes.length];
      const { root } = createLuxuryGiftBoxMesh(palette, trimGold, {
        ...dim,
        hinged: false,
        hanging: true,
        detailedBow: false,
      });

      const baseScale = lerp(0.245, 0.18, frac) * (0.94 + Math.random() * 0.14);
      root.position.set(
        Math.cos(angle) * r,
        lerp(TREE_BASE_Y, TREE_TOP_Y, hNorm) - 0.05,
        Math.sin(angle) * r
      );
      root.rotation.y = -angle + Math.PI * 0.5 + (Math.random() - 0.5) * 0.4;
      root.scale.setScalar(0.0001);
      root.userData = {
        baseScale,
        delay: (1 - hNorm) * 0.92 + 0.14,
        swayPhase: Math.random() * TAU,
        swaySpeed: 1.35 + Math.random() * 0.85,
      };
      this.treeGroup.add(root);
      this.hangingGiftBoxes.push(root);
    }

    // B. 5 Additional Resting Boutique Gift Boxes arranged around the foot of the tree on the Vinyl Platter!
    const baseConfigs = [
      { paletteIdx: 1, w: 0.92, h: 0.64, d: 0.78, scale: 0.44, angle: -0.92, rad: 1.28, rotY: 0.55 },
      { paletteIdx: 2, w: 0.78, h: 0.86, d: 0.78, scale: 0.40, angle: 2.05, rad: 1.32, rotY: -0.4 },
      { paletteIdx: 3, w: 0.96, h: 0.58, d: 0.74, scale: 0.42, angle: 3.18, rad: 1.24, rotY: 0.9 },
      { paletteIdx: 4, w: 0.76, h: 0.68, d: 0.76, scale: 0.36, angle: 0.95, rad: 1.44, rotY: -0.8 },
      { paletteIdx: 0, w: 0.72, h: 0.62, d: 0.72, scale: 0.33, angle: -2.05, rad: 1.38, rotY: 0.32 },
    ];

    baseConfigs.forEach((cfg, idx) => {
      const { root } = createLuxuryGiftBoxMesh(sets[cfg.paletteIdx], trimGold, {
        w: cfg.w,
        h: cfg.h,
        d: cfg.d,
        hinged: false,
        hanging: false,
        detailedBow: true,
      });
      const yRest = PLATTER_Y + 0.02 + (cfg.h * 0.5) * cfg.scale;
      root.position.set(Math.cos(cfg.angle) * cfg.rad, yRest, Math.sin(cfg.angle) * cfg.rad);
      root.rotation.y = cfg.rotY;
      root.scale.setScalar(0.0001);
      root.userData = {
        baseScale: cfg.scale,
        delay: 0.55 + idx * 0.1,
      };
      this.platterGroup.add(root);
      this.baseGiftBoxes.push(root);
    });
  }

  // =========================================================
  // 10. STARLIGHT COMET & DYNAMIC PHYSICS MICRO-SPARKS (720)
  // =========================================================
  _buildCometAndSparks() {
    const flareTex = createFlareTexture();
    const glowTex = createGlowTexture('rgba(255,255,250,1)', 'rgba(255,228,145,0.72)', 'rgba(255,186,66,0.16)');

    this.cometSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flareTex,
        color: '#fff4cf',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.cometSprite.scale.set(0.001, 0.001, 1);
    this.treeGroup.add(this.cometSprite);

    this.cometHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: '#ffcf68',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.82,
      })
    );
    this.cometHalo.scale.set(0.001, 0.001, 1);
    this.treeGroup.add(this.cometHalo);

    const MAX = 720;
    this.sparkMax = MAX;
    this.sparkCursor = 0;
    this.sparkPos = new Float32Array(MAX * 3);
    this.sparkVel = new Float32Array(MAX * 3);
    this.sparkLife = new Float32Array(MAX);
    this.sparkMaxLife = new Float32Array(MAX);
    this.sparkSize = new Float32Array(MAX);
    this.sparkCol = new Float32Array(MAX * 3);

    for (let i = 0; i < MAX; i++) {
      this.sparkLife[i] = 999;
      this.sparkMaxLife[i] = 1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.sparkPos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.sparkSize, 1));
    geo.setAttribute('aLifeNorm', new THREE.BufferAttribute(new Float32Array(MAX), 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.sparkCol, 3));
    this.sparkGeo = geo;

    this.sparkMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: this.dpr },
        uScale: { value: 1.0 },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aLifeNorm;
        attribute vec3 aColor;
        uniform float uPixelRatio;
        uniform float uScale;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = aColor;
          vAlpha = sin(clamp(aLifeNorm, 0.0, 1.0) * 3.14159265) * 0.72;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * (1.0 - aLifeNorm * 0.4) * uScale * uPixelRatio * (9.2 / max(1.0, -mv.z));
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float g = exp(-d * d * 24.0) + exp(-d * d * 6.5) * 0.42;
          gl_FragColor = vec4(vColor, g * vAlpha);
        }
      `,
    });

    this.treeGroup.add(new THREE.Points(geo, this.sparkMat));
  }

  _emitSpark(x, y, z, vx, vy, vz, maxLife, size, r, g, b) {
    const i = this.sparkCursor;
    this.sparkCursor = (this.sparkCursor + 1) % this.sparkMax;
    this.sparkPos[i * 3] = x;
    this.sparkPos[i * 3 + 1] = y;
    this.sparkPos[i * 3 + 2] = z;
    this.sparkVel[i * 3] = vx;
    this.sparkVel[i * 3 + 1] = vy;
    this.sparkVel[i * 3 + 2] = vz;
    this.sparkLife[i] = 0;
    this.sparkMaxLife[i] = maxLife;
    this.sparkSize[i] = size;
    this.sparkCol[i * 3] = r;
    this.sparkCol[i * 3 + 1] = g;
    this.sparkCol[i * 3 + 2] = b;
  }

  _spawnBoxBurst() {
    const baseY = this.heroGiftGroup.position.y + 0.34;
    for (let i = 0; i < 180; i++) {
      const ang = Math.random() * TAU;
      const spread = Math.random() * 1.2;
      const warm = Math.random() < 0.36;
      this._emitSpark(
        (Math.random() - 0.5) * 0.4,
        baseY,
        (Math.random() - 0.5) * 0.4,
        Math.cos(ang) * spread,
        0.95 + Math.random() * 2.3,
        Math.sin(ang) * spread,
        0.95 + Math.random() * 1.0,
        1.4 + Math.random() * 2.5,
        1.0,
        warm ? 0.97 : 0.84,
        warm ? 0.88 : 0.46
      );
    }
  }

  _spawnStarBurst() {
    for (let i = 0; i < 240; i++) {
      const theta = Math.random() * TAU;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 0.7 + Math.random() * 2.4;
      const isRing = i < 95;
      const vx = isRing ? Math.cos(theta) * (1.7 + Math.random() * 0.65) : Math.sin(phi) * Math.cos(theta) * spd;
      const vy = isRing ? (Math.random() - 0.5) * 0.24 : Math.cos(phi) * spd;
      const vz = isRing ? Math.sin(theta) * (1.7 + Math.random() * 0.65) : Math.sin(phi) * Math.sin(theta) * spd;
      const white = Math.random() < 0.38;
      this._emitSpark(
        0,
        TREE_TOP_Y + 0.14,
        0,
        vx,
        vy,
        vz,
        0.9 + Math.random() * 1.1,
        1.5 + Math.random() * 2.7,
        1.0,
        white ? 0.98 : 0.85,
        white ? 0.9 : 0.45
      );
    }
  }

  // =========================================================
  // 11. CRYSTALLINE 3D BETHLEHEM TREE-TOPPER STAR
  // =========================================================
  _buildTreeTopperStar() {
    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, TREE_TOP_Y + 0.14, 0);

    const starShape = new THREE.Shape();
    const outerR = 0.255;
    const innerR = 0.102;
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? outerR : innerR;
      const ang = (i * Math.PI) / 5 + Math.PI / 2;
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.036,
      bevelSize: 0.024,
      bevelSegments: 3,
    });
    extrudeGeo.center();

    const starMat = new THREE.MeshPhysicalMaterial({
      color: '#fff3c4',
      emissive: '#ffcf64',
      emissiveIntensity: 1.05,
      metalness: 0.78,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.8,
    });

    this.starMesh = new THREE.Mesh(extrudeGeo, starMat);
    this.starGroup.add(this.starMesh);

    this.starFlareSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createFlareTexture(),
        color: '#ffe8a8',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.78,
      })
    );
    this.starFlareSprite.scale.set(1.26, 1.26, 1);
    this.starGroup.add(this.starFlareSprite);

    this.starHaloSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture('rgba(255,252,236,0.72)', 'rgba(255,216,118,0.32)', 'rgba(245,176,54,0.06)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.65,
      })
    );
    this.starHaloSprite.scale.set(1.45, 1.45, 1);
    this.starGroup.add(this.starHaloSprite);

    this.starGroup.scale.setScalar(0.0001);
    this.treeGroup.add(this.starGroup);
  }

  // =========================================================
  // 12. 6-FOLD CRYSTALLINE SNOWFLAKES + OPTICAL DOF BOKEH (2,400)
  // =========================================================
  _buildCrystallineSnowfall() {
    const count = 2400;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    const alphas = new Float32Array(count);
    const spins = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 16.0;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 12.0;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 13.0;

      const isNearBokeh = i < 180;
      const isMidCrystal = i >= 180 && i < 840;
      sizes[i] = isNearBokeh
        ? 7.0 + Math.random() * 6.5
        : isMidCrystal
        ? 3.2 + Math.random() * 3.0
        : 1.05 + Math.pow(Math.random(), 1.8) * 2.2;
      speeds[i] = isNearBokeh ? 0.52 + Math.random() * 0.34 : 0.24 + Math.random() * 0.42;
      phases[i] = Math.random() * TAU;
      alphas[i] = isNearBokeh ? 0.22 + Math.random() * 0.16 : 0.42 + Math.random() * 0.46;
      spins[i] = (Math.random() - 0.5) * 1.4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('aSpin', new THREE.BufferAttribute(spins, 1));

    this.snowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.dpr },
        uScale: { value: 1.0 },
        uOpacity: { value: 0 },
        uWindX: { value: 0 },
        uSpeedMul: { value: 1.0 },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aSpeed;
        attribute float aPhase;
        attribute float aAlpha;
        attribute float aSpin;

        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uScale;
        uniform float uOpacity;
        uniform float uWindX;
        uniform float uSpeedMul;

        varying float vAlpha;
        varying float vAngle;
        varying float vBlurFactor;

        void main() {
          vec3 p = position;
          float fall = uTime * aSpeed * uSpeedMul;
          p.y = mod(p.y - fall + 6.0, 12.0) - 6.0;
          p.x = mod(p.x + uWindX * uTime * 0.45 + sin(uTime * 0.72 + aPhase) * 0.38 + 8.0, 16.0) - 8.0;
          p.z += cos(uTime * 0.62 + aPhase * 1.3) * 0.26;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float camDist = -mv.z;

          float nearBokeh = smoothstep(6.2, 3.0, camDist);
          float farSoft = smoothstep(12.5, 17.5, camDist);
          vBlurFactor = clamp(max(nearBokeh, farSoft * 0.85), 0.0, 1.0);

          vAngle = uTime * aSpin + aPhase;
          vAlpha = aAlpha * uOpacity * (0.76 - nearBokeh * 0.26);

          gl_Position = projectionMatrix * mv;
          float bokehExpand = 1.0 + nearBokeh * 0.85;
          gl_PointSize = aSize * bokehExpand * uScale * uPixelRatio * (8.4 / max(1.2, camDist));
        }
      `,
      fragmentShader: `
        varying float vAlpha;
        varying float vAngle;
        varying float vBlurFactor;

        void main() {
          if (vAlpha <= 0.006) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;

          float c = cos(vAngle);
          float s = sin(vAngle);
          vec2 p = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);

          float ang = atan(p.y, p.x);
          float hexRays = pow(abs(cos(ang * 3.0)), 6.0);
          float crystalCore = exp(-d * d * 32.0);
          float crystalArms = hexRays * smoothstep(0.48, 0.08, d) * smoothstep(0.03, 0.14, d);
          float crystalBranch = pow(abs(cos(ang * 6.0)), 10.0) * smoothstep(0.36, 0.16, d) * 0.45;
          float crystal = clamp(crystalCore + crystalArms * 0.82 + crystalBranch, 0.0, 1.0);

          float disc = smoothstep(0.5, 0.24, d);
          float lensRim = exp(-pow((d - 0.34) * 14.0, 2.0)) * 0.22;
          float bokeh = clamp(disc * 0.72 + lensRim, 0.0, 1.0);

          float shape = mix(crystal, bokeh, vBlurFactor);
          vec3 col = mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.99, 0.96), crystalCore * 0.5);
          gl_FragColor = vec4(col, shape * vAlpha);
        }
      `,
    });

    this.snowPoints = new THREE.Points(geo, this.snowMat);
    this.scene.add(this.snowPoints);
  }

  // =========================================================
  // LIFECYCLE & EXTERNAL CONTROLS
  // =========================================================
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w !== this.width || h !== this.height) {
      this.width = w;
      this.height = h;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
      this.composer.setSize(w, h);
      this.bloomPass.setSize(w, h);

      const vScale = clamp(h / 780, 0.56, 1.15);
      this.bgStarMat.uniforms.uScale.value = vScale;
      this.floorMat.uniforms.uScale.value = vScale;
      this.fboTree.setViewportScale(vScale);
      this.ribbonMat.uniforms.uScale.value = vScale;
      this.fairyMat.uniforms.uScale.value = vScale;
      this.sparkMat.uniforms.uScale.value = vScale;
      this.snowMat.uniforms.uScale.value = vScale;
    }
  }

  start() {
    if (this.rafId) return;
    this.lastFrameTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      this.resize();
      this.update(dt);
      this.composer.render();
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  replay() {
    this.elapsed = 0;
    this.fired = {};
    this.isAlbumMode = false;
    this.platterAngle = 0;
    this.fboTree.reset();
    for (let i = 0; i < this.sparkMax; i++) {
      this.sparkLife[i] = 999;
    }
  }

  triggerImmediateOpen() {
    if (this.elapsed < TIMELINE.BOX_OPEN_START) {
      this.elapsed = TIMELINE.BOX_OPEN_START;
    }
  }

  setAudioEnergy(energy) {
    this.audioEnergy = clamp(energy || 0, 0, 1);
  }

  setPlaying(playing) {
    this.isMusicPlaying = Boolean(playing);
  }

  setPointer(normX, normY, isInside = true) {
    this.pointerX = clamp(normX, -1, 1);
    this.pointerY = clamp(normY, -1, 1);
    this.pointerTargetActive = isInside ? 1.0 : 0.0;
    if (!isInside) {
      this.hasPointerSample = false;
    }
  }

  setSnowMode(mode) {
    this.snowMode = mode;
  }

  spawnCursorSparkle(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ndcY = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

    const vec = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(this.camera);
    const dir = vec.sub(this.camera.position).normalize();
    const dist = -this.camera.position.z / Math.min(-0.1, dir.z);
    const world = this.camera.position.clone().add(dir.multiplyScalar(clamp(dist, 2, 12)));

    this.treeGroup.worldToLocal(world);
    this._emitSpark(
      world.x,
      world.y,
      world.z,
      (Math.random() - 0.5) * 0.25,
      0.18 + Math.random() * 0.25,
      (Math.random() - 0.5) * 0.25,
      0.7 + Math.random() * 0.45,
      1.6 + Math.random() * 1.8,
      1.0,
      0.9,
      0.58
    );
  }

  _updatePointer3DField(dt) {
    this.pointerActive = lerp(this.pointerActive, this.pointerTargetActive, Math.min(1, dt * 8));

    if (this.pointerTargetActive > 0.5) {
      const ndc = new THREE.Vector3(this.pointerX, -this.pointerY, 0.5).unproject(this.camera);
      const dir = ndc.sub(this.camera.position).normalize();
      const denom = Math.abs(dir.z) > 0.05 ? dir.z : -0.05;
      const t = clamp(-this.camera.position.z / denom, 1.5, 17.0);
      this.pointerWorldPos.copy(this.camera.position).addScaledVector(dir, t);

      this.pointerLocalPos.copy(this.pointerWorldPos);
      this.treeGroup.worldToLocal(this.pointerLocalPos);

      if (this.hasPointerSample && dt > 0.0005) {
        this.pointerLocalVel
          .subVectors(this.pointerLocalPos, this.prevPointerLocalPos)
          .divideScalar(Math.max(0.012, dt))
          .clampLength(0, 6.0);
      } else {
        this.pointerLocalVel.set(0, 0, 0);
        this.hasPointerSample = true;
      }
      this.prevPointerLocalPos.copy(this.pointerLocalPos);
    } else {
      this.pointerLocalVel.multiplyScalar(0.85);
    }
  }

  _emitPhase(name) {
    if (this.fired[name]) return;
    this.fired[name] = true;
    if (this.callbacks && typeof this.callbacks[name] === 'function') {
      this.callbacks[name]();
    }
  }

  // =========================================================
  // FRAME UPDATE, MUSIC-BOX ROTATION & FBO PHYSICS STEP
  // =========================================================
  update(dt) {
    this.elapsed += dt;

    this.prevSmoothEnergy = this.smoothEnergy;
    this.smoothEnergy = lerp(this.smoothEnergy, this.audioEnergy, Math.min(1, dt * 11));
    const energyDelta = Math.max(0, this.smoothEnergy - this.prevSmoothEnergy) * 5.0;
    this.audioPulse = clamp(lerp(this.audioPulse, energyDelta, Math.min(1, dt * 14)), 0, 1);

    this.smoothPointerX = lerp(this.smoothPointerX, this.pointerX, Math.min(1, dt * 3.8));
    this.smoothPointerY = lerp(this.smoothPointerY, this.pointerY, Math.min(1, dt * 3.8));

    // Phase triggers
    if (this.elapsed >= TIMELINE.BOX_OPEN_START) {
      if (!this.fired.onBoxOpen) this._spawnBoxBurst();
      this._emitPhase('onBoxOpen');
    }
    if (this.elapsed >= TIMELINE.SPIRAL_START) {
      this._emitPhase('onSpiralStart');
    }
    if (this.elapsed >= TIMELINE.STAR_IGNITE) {
      if (!this.fired.onStarIgnite) this._spawnStarBurst();
      this._emitPhase('onStarIgnite');
    }
    if (this.elapsed >= TIMELINE.LIGHTS_START) {
      this._emitPhase('onLightsStart');
    }
    if (this.elapsed >= TIMELINE.CALLIGRAPHY_START) {
      this._emitPhase('onCalligraphyStart');
    }
    if (this.elapsed >= TIMELINE.ALBUM_MORPH) {
      this.isAlbumMode = true;
      this._emitPhase('onAlbumMorph');
    }

    const spiralT = clamp(
      (this.elapsed - TIMELINE.SPIRAL_START) / (TIMELINE.SPIRAL_END - TIMELINE.SPIRAL_START),
      0,
      1
    );
    const lightWave = clamp(
      (this.elapsed - TIMELINE.LIGHTS_START) / TIMELINE.LIGHTS_DURATION,
      0,
      1
    );

    // 1. 3D Vinyl Music Box Turntable Materialize, Rotation & Tonearm Sync!
    const turntableReveal = easeOutCubic((this.elapsed - (TIMELINE.SPIRAL_START + 0.6)) / 2.2);
    const turntableScale = Math.max(0.0001, turntableReveal);
    this.turntableVisuals.scale.setScalar(turntableScale);
    this.vinylDiscGroup.scale.setScalar(turntableScale);
    this.platterLight.intensity = turntableReveal * (1.8 + this.smoothEnergy * 0.9);

    // Smooth music-box waltz angular velocity: faster & steady when playing, serene slow drift when paused
    const targetVel =
      turntableReveal < 0.1
        ? 0
        : this.isMusicPlaying
        ? 0.36
        : this.isAlbumMode
        ? 0.12
        : 0.16;
    this.platterAngularVel = lerp(this.platterAngularVel, targetVel, Math.min(1, dt * 2.4));
    this.platterAngle += this.platterAngularVel * dt;
    this.platterGroup.rotation.y = this.platterAngle;

    // Animated Tonearm: smoothly swings onto vinyl groove when playing, lifts gently off when paused
    const armTarget = this.isMusicPlaying && turntableReveal > 0.65 ? 1.0 : 0.0;
    this.tonearmProgress = lerp(this.tonearmProgress, armTarget, Math.min(1, dt * 3.2));
    this.tonearmPivot.rotation.y = lerp(-0.18, 0.34, this.tonearmProgress);
    this.tonearmPivot.rotation.x = lerp(-0.07, 0.02, this.tonearmProgress);
    this.turntableLedMat.color.set(this.isMusicPlaying ? '#ffe08a' : '#5e6b85');

    // 2. Hero Luxury Gift Box (opens dead-center -> glides smoothly onto spinning vinyl platter!)
    const moveT = easeInOutCubic(
      (this.elapsed - TIMELINE.BOX_OPEN_START) / (TIMELINE.SPIRAL_START + 2.0 - TIMELINE.BOX_OPEN_START)
    );
    const lidOpen = easeOutBack(
      (this.elapsed - TIMELINE.BOX_OPEN_START) / (TIMELINE.BOX_OPEN_END - TIMELINE.BOX_OPEN_START)
    );

    let shake = 0;
    if (this.elapsed < TIMELINE.BOX_OPEN_START) {
      const pre = clamp((this.elapsed - 0.85) / (TIMELINE.BOX_OPEN_START - 0.85), 0, 1);
      shake = Math.sin(this.elapsed * 34) * 0.04 * pre;
    }

    const heroScale = lerp(1.06, 0.5, moveT);
    const heroRestY = PLATTER_Y + 0.02 + 0.34 * heroScale;
    this.heroGiftGroup.position.set(
      lerp(shake, 0.68, moveT),
      lerp(0.05, heroRestY, moveT),
      lerp(0, 0.96, moveT)
    );
    this.heroGiftGroup.scale.setScalar(heroScale);
    this.heroGiftGroup.rotation.y = lerp(
      Math.sin(this.elapsed * 0.85) * 0.28 + 0.42,
      -0.45,
      moveT
    );
    this.lidPivot.rotation.x = -clamp(lidOpen, 0, 1.15) * 1.46;

    const beamAlpha =
      clamp(lidOpen, 0, 1) * (1 - easeOutCubic((this.elapsed - TIMELINE.SPIRAL_END) / 1.4));
    this.boxBeamMat.uniforms.uOpacity.value = beamAlpha;

    const heroWorld = new THREE.Vector3();
    this.heroGiftGroup.getWorldPosition(heroWorld);
    this.boxLight.position.copy(heroWorld).add(new THREE.Vector3(0, 0.38, 0.18));
    this.boxLight.intensity = lerp(0.55, 3.6, beamAlpha) + this.smoothEnergy * 0.35;

    // 3. Camera Cinematic Choreography: Close Hero Box -> Elevated 3/4 Music-Box Turntable Showcase!
    const camPullT = easeInOutCubic((this.elapsed - TIMELINE.BOX_OPEN_START) / 2.8);
    const albumElevT = easeInOutCubic((this.elapsed - (TIMELINE.ALBUM_MORPH - 1.4)) / 2.4);

    // Extra pull-back on narrow portrait phone screens so full vinyl platter & tonearm stay cleanly visible
    const aspectComp = this.camera.aspect < 1.0 ? (1.0 - this.camera.aspect) * 5.6 : 0;
    const targetZ = lerp(4.55, lerp(8.8, 9.75, albumElevT) + aspectComp, camPullT);
    const targetY = lerp(0.55, lerp(1.05, 1.82, albumElevT) - this.smoothPointerY * 0.45, camPullT);
    const orbitAngle = camPullT * (Math.sin(this.elapsed * 0.18) * 0.1 + this.smoothPointerX * 0.34);

    this.camera.position.set(
      Math.sin(orbitAngle) * targetZ,
      targetY,
      Math.cos(orbitAngle) * targetZ
    );

    // Shift lookAt slightly lower in music-box album mode so the vinyl platter sits cleanly above Merry Christmas & Apple Dock
    const lookY = lerp(0.0, lerp(-0.22, -0.9, albumElevT), camPullT);
    this.camera.lookAt(0, lookY, 0);

    this.platterGroup.updateMatrixWorld();
    this.treeGroup.updateMatrixWorld();

    // Update 3D pointer force field in spinning treeGroup local space
    this._updatePointer3DField(dt);

    // 4. Step WebGL2 Ping-Pong FBO Fluid Particle Physics (25,600 GPU particles!)
    this.fboTree.step({
      dt,
      elapsed: this.elapsed,
      spiralProgress: spiralT,
      lightWave,
      audioEnergy: this.smoothEnergy,
      audioPulse: this.audioPulse,
      pointerLocalPos: this.pointerLocalPos,
      pointerLocalVel: this.pointerLocalVel,
      pointerActive: this.pointerActive * camPullT,
    });

    // Update ultra-soft inner radiance glow sprites
    const coreReveal = easeOutCubic(spiralT * 1.15);
    for (let i = 0; i < this.innerGlowSprites.length; i++) {
      const sp = this.innerGlowSprites[i];
      if (sp.userData.warm) {
        sp.material.opacity = sp.userData.baseOp * lightWave * (0.7 + this.smoothEnergy * 0.5);
      } else {
        sp.material.opacity = sp.userData.baseOp * coreReveal * (0.65 + 0.35 * lightWave);
      }
    }

    this.bgStarMat.uniforms.uTime.value = this.elapsed;
    this.floorMat.uniforms.uTime.value = this.elapsed;
    this.floorMat.uniforms.uReveal.value = turntableReveal;

    this.ribbonMat.uniforms.uTime.value = this.elapsed;
    this.ribbonMat.uniforms.uSpiralProgress.value = spiralT;
    this.ribbonMat.uniforms.uAudioEnergy.value = this.smoothEnergy;

    this.fairyMat.uniforms.uTime.value = this.elapsed;
    this.fairyMat.uniforms.uLightWave.value = lightWave;
    this.fairyMat.uniforms.uAudioEnergy.value = this.smoothEnergy;

    // 5. Starlight Comet & Trail
    const rawSpiral = (this.elapsed - TIMELINE.SPIRAL_START) / (TIMELINE.SPIRAL_END - TIMELINE.SPIRAL_START);
    if (rawSpiral >= 0 && rawSpiral <= 1.03) {
      const pt = getHelixPoint(clamp(rawSpiral, 0, 1));
      const fade = rawSpiral > 0.94 ? 1 - (rawSpiral - 0.94) / 0.09 : 1;
      this.cometSprite.position.copy(pt);
      this.cometHalo.position.copy(pt);
      this.cometLight.position.copy(pt);

      const s = (0.88 + 0.14 * Math.sin(this.elapsed * 16)) * fade;
      this.cometSprite.scale.set(s, s, 1);
      this.cometHalo.scale.set(s * 1.32, s * 1.32, 1);
      this.cometLight.intensity = 4.0 * fade;

      for (let k = 0; k < 5; k++) {
        this._emitSpark(
          pt.x + (Math.random() - 0.5) * 0.08,
          pt.y + (Math.random() - 0.5) * 0.08,
          pt.z + (Math.random() - 0.5) * 0.08,
          (Math.random() - 0.5) * 0.3,
          -0.12 - Math.random() * 0.32,
          (Math.random() - 0.5) * 0.3,
          0.75 + Math.random() * 0.75,
          1.15 + Math.random() * 1.8,
          1.0,
          0.88 + Math.random() * 0.1,
          0.52 + Math.random() * 0.3
        );
      }
    } else {
      this.cometSprite.scale.set(0.0001, 0.0001, 1);
      this.cometHalo.scale.set(0.0001, 0.0001, 1);
      this.cometLight.intensity = 0;
    }

    if (lightWave > 0.2 && Math.random() < dt * (18 + this.smoothEnergy * 24)) {
      const h = Math.random() * 0.95;
      const r = Math.pow(1 - h, 0.92) * TREE_MAX_R * (0.4 + Math.random() * 0.65);
      const a = Math.random() * TAU;
      this._emitSpark(
        Math.cos(a) * r,
        lerp(TREE_BASE_Y, TREE_TOP_Y, h),
        Math.sin(a) * r,
        (Math.random() - 0.5) * 0.14,
        0.22 + Math.random() * 0.3,
        (Math.random() - 0.5) * 0.14,
        1.2 + Math.random() * 1.1,
        1.0 + Math.random() * 1.5,
        1.0,
        0.9,
        0.58
      );
    }

    // 6. Blown-glass Ornaments + 16 Hanging Luxury Gift Boxes + 5 Base Gift Boxes on Vinyl
    for (let i = 0; i < this.ornamentMeshes.length; i++) {
      const m = this.ornamentMeshes[i];
      const pop = easeOutBack((lightWave * 1.15 - m.userData.delay) / 0.25);
      m.scale.setScalar(Math.max(0.0001, pop * m.userData.baseScale));
    }

    for (let i = 0; i < this.hangingGiftBoxes.length; i++) {
      const b = this.hangingGiftBoxes[i];
      const pop = easeOutBack((lightWave * 1.15 - b.userData.delay) / 0.28);
      b.scale.setScalar(Math.max(0.0001, pop * b.userData.baseScale));
      // Gentle natural suspended ornament pendulum sway!
      const sway = Math.sin(this.elapsed * b.userData.swaySpeed + b.userData.swayPhase);
      b.rotation.z = sway * (0.075 + this.smoothEnergy * 0.04);
      b.rotation.x = Math.cos(this.elapsed * b.userData.swaySpeed * 0.7 + b.userData.swayPhase) * 0.05;
    }

    for (let i = 0; i < this.baseGiftBoxes.length; i++) {
      const b = this.baseGiftBoxes[i];
      const pop = easeOutBack((lightWave * 1.25 - b.userData.delay) / 0.32);
      b.scale.setScalar(Math.max(0.0001, pop * b.userData.baseScale));
    }

    // 7. Crystalline 3D Tree-Topper Star
    const starElapsed = this.elapsed - TIMELINE.STAR_IGNITE;
    if (starElapsed > 0) {
      const pop = easeOutBack(starElapsed / 0.65);
      const pulse = 1 + 0.045 * Math.sin(this.elapsed * 3.1) + this.smoothEnergy * 0.22;
      this.starGroup.scale.setScalar(pop * pulse);
      this.starMesh.rotation.y = this.elapsed * 0.55;
      this.starFlareSprite.material.rotation = Math.sin(this.elapsed * 0.7) * 0.18;
      this.starLight.intensity = (3.8 + this.smoothEnergy * 1.8) * clamp(pop, 0, 1.2);
    } else {
      this.starGroup.scale.setScalar(0.0001);
      this.starLight.intensity = 0;
    }

    // 8. Dynamic Physics Micro-Sparks
    const lifeNormAttr = this.sparkGeo.attributes.aLifeNorm;
    const posAttr = this.sparkGeo.attributes.position;
    const sizeAttr = this.sparkGeo.attributes.aSize;
    const colAttr = this.sparkGeo.attributes.aColor;

    for (let i = 0; i < this.sparkMax; i++) {
      if (this.sparkLife[i] < this.sparkMaxLife[i]) {
        this.sparkLife[i] += dt;
        const norm = clamp(this.sparkLife[i] / this.sparkMaxLife[i], 0, 1);
        this.sparkPos[i * 3] += this.sparkVel[i * 3] * dt;
        this.sparkPos[i * 3 + 1] += this.sparkVel[i * 3 + 1] * dt;
        this.sparkPos[i * 3 + 2] += this.sparkVel[i * 3 + 2] * dt;
        this.sparkVel[i * 3] *= 0.985;
        this.sparkVel[i * 3 + 1] = this.sparkVel[i * 3 + 1] * 0.985 - 0.14 * dt;
        this.sparkVel[i * 3 + 2] *= 0.985;
        lifeNormAttr.array[i] = norm;
      } else {
        lifeNormAttr.array[i] = 0;
      }
    }
    posAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    lifeNormAttr.needsUpdate = true;

    // 9. 6-Fold Crystalline Snowfall + Optical DOF Bokeh
    const snowFade =
      this.snowMode === 'off'
        ? 0
        : easeOutCubic((this.elapsed - TIMELINE.SNOW_START) / 2.2) *
          (this.snowMode === 'heavy' ? 1.18 : 0.88);
    this.snowMat.uniforms.uTime.value = this.elapsed;
    this.snowMat.uniforms.uOpacity.value = snowFade;
    this.snowMat.uniforms.uWindX.value = lerp(
      this.snowMat.uniforms.uWindX.value,
      this.smoothPointerX * 1.45 + 0.16,
      Math.min(1, dt * 2.5)
    );
    this.snowMat.uniforms.uSpeedMul.value = this.snowMode === 'heavy' ? 1.46 : 1.0;

    this.bloomPass.strength = 0.33 + this.smoothEnergy * 0.08;
  }
}
