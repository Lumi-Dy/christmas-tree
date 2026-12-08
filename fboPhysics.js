/**
 * FboFluidTreeParticles
 * WebGL2 Ping-Pong FBO GPGPU particle physics engine (25,600 GPU-resident particles on desktop,
 * 16,384 on mobile) with 3D Curl-Noise fluid vortex, spring-damper pine-tree coalescing,
 * interactive 3D pointer/touch repulsion & swirl force field, and audio-reactive ripples.
 *
 * Zero CPU readbacks: simulation writes directly to RGBA Float/HalfFloat textures and the
 * Points vertex shader samples live GPU positions & velocity excitation directly.
 */
import * as THREE from 'three';

const TAU = Math.PI * 2;

const SIM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Smooth divergence-free 3D trigonometric curl-noise field (fast, artifact-free, silky fluid vortex)
const CURL_NOISE_GLSL = /* glsl */ `
  vec3 curlField(vec3 p, float t) {
    float a = sin(p.y * 1.45 + t * 0.72) * cos(p.z * 1.35 - t * 0.54);
    float b = sin(p.z * 1.50 - t * 0.63) * cos(p.x * 1.40 + t * 0.48);
    float c = sin(p.x * 1.38 + t * 0.58) * cos(p.y * 1.48 - t * 0.66);

    float a2 = cos(p.y * 2.7 - t * 1.1) * sin(p.z * 2.5 + t * 0.9) * 0.45;
    float b2 = cos(p.z * 2.6 + t * 0.95) * sin(p.x * 2.8 - t * 1.05) * 0.45;
    float c2 = cos(p.x * 2.5 - t * 1.0) * sin(p.y * 2.6 + t * 0.85) * 0.45;

    return vec3(a + a2, b + b2, c + c2);
  }
`;

const VEL_FRAGMENT = /* glsl */ `
  varying vec2 vUv;

  uniform sampler2D uPosTex;
  uniform sampler2D uVelTex;
  uniform sampler2D uTargetTex; // xyz = final sculpted tree pos, w = hNorm (0..1)
  uniform sampler2D uSeedTex;   // xyz = initial gift-swirl origin, w = phase

  uniform float uDt;
  uniform float uTime;
  uniform float uReset;
  uniform float uSpiralProgress;
  uniform float uLightWave;
  uniform float uAudioEnergy;
  uniform float uAudioPulse;

  uniform vec3 uPointerPos;
  uniform vec3 uPointerVel;
  uniform float uPointerActive;

  ${CURL_NOISE_GLSL}

  void main() {
    if (uReset > 0.5) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
      return;
    }

    vec4 posData = texture2D(uPosTex, vUv);
    vec4 velData = texture2D(uVelTex, vUv);
    vec4 tgtData = texture2D(uTargetTex, vUv);
    vec4 seedData = texture2D(uSeedTex, vUv);

    vec3 pos = posData.xyz;
    vec3 vel = velData.xyz;
    vec3 target = tgtData.xyz;
    float hNorm = tgtData.w;
    float phase = seedData.w;

    // 1. Progressive reveal as the starlight comet climbs past this particle's height
    float reveal = smoothstep(hNorm - 0.035, hNorm + 0.13, uSpiralProgress);
    float distBehindComet = clamp((uSpiralProgress - hNorm) * 6.0, 0.0, 1.0);

    vec3 force = vec3(0.0);

    if (reveal < 0.01) {
      // Gently orbit inside the latent seed mist near gift box before awakening
      vec3 home = seedData.xyz;
      force += (home - pos) * 4.0;
      vel *= exp(-4.0 * uDt);
      gl_FragColor = vec4(vel + force * uDt, 0.0);
      return;
    }

    // 2. Sculpted Pine-Tree Spring Attractor (stronger once settled, softer while swirling in)
    float stiffness = mix(5.2, 13.5, distBehindComet);
    vec3 toTarget = target - pos;
    force += toTarget * stiffness;

    // Tangential vortex swirl right as the particle wakes up and coalesces into pine boughs
    float wakeSwirl = (1.0 - distBehindComet) * reveal;
    if (wakeSwirl > 0.01) {
      vec3 tangent = normalize(vec3(-pos.z, 0.18, pos.x) + vec3(0.0001));
      force += tangent * (wakeSwirl * 6.5);
    }

    // 3. Silky 3D Curl-Noise Ambient Fluid Drift
    vec3 curl = curlField(pos * 0.95 + vec3(phase * 0.07), uTime * 0.55);
    float curlAmp = mix(1.85, 0.42, distBehindComet) + uAudioEnergy * 0.55;
    force += curl * curlAmp;

    // 4. Cascade Illumination Wave Impulse (sweeps top-to-bottom right after star ignites)
    float distFromTop = 1.0 - hNorm;
    float waveDelta = uLightWave * 1.25 - distFromTop;
    float waveBell = exp(-waveDelta * waveDelta * 55.0) * step(0.001, uLightWave);
    if (waveBell > 0.005) {
      vec3 radialOut = normalize(vec3(pos.x, 0.15, pos.z) + vec3(0.0001));
      force += radialOut * (waveBell * 3.2);
    }

    // 5. Audio-Reactive Harmonic Ripple synced to "Last Christmas"
    if (uAudioEnergy > 0.02) {
      float ripple = sin(hNorm * 10.5 - uTime * 5.2 + phase * 0.35);
      vec3 radialOut = normalize(vec3(pos.x, 0.12, pos.z) + vec3(0.0001));
      force += radialOut * (ripple * uAudioEnergy * 1.45 + uAudioPulse * 2.4);
      force.y += uAudioPulse * 0.95;
    }

    // 6. Interactive 3D Pointer Fluid Force Field (parts & swirls stardust cleanly, then flows back!)
    float pointerExcite = 0.0;
    if (uPointerActive > 0.01) {
      vec3 diff = pos - uPointerPos;
      // Slightly deeper influence along Z so cursor feels responsive across the whole 3D tree
      vec3 scaledDiff = vec3(diff.x, diff.y, diff.z * 0.55);
      float dist = length(scaledDiff);
      float radius = 1.28;
      if (dist < radius) {
        float falloff = pow(1.0 - dist / radius, 2.0) * uPointerActive;
        vec3 away = normalize(diff + vec3(0.0001, 0.0001, 0.001));
        vec3 swirl = normalize(cross(away, vec3(0.0, 0.35, 1.0)) + vec3(0.0001));
        force += away * (falloff * 24.0);
        force += swirl * (falloff * 14.5);
        force += uPointerVel * (falloff * 4.8);
        pointerExcite = falloff;
      }
    }

    // Integrate & apply smooth viscous air damping
    vel += force * uDt;
    float damping = mix(2.8, 4.4, distBehindComet);
    vel *= exp(-damping * uDt);

    // Clamp max speed for numerical stability
    float spd = length(vel);
    if (spd > 6.5) {
      vel = (vel / spd) * 6.5;
    }

    // Excitation energy stored in .w drives warm golden shimmer when particles swirl
    float prevExcite = velData.w;
    float targetExcite = clamp(spd * 0.42 + waveBell * 0.95 + pointerExcite * 0.85, 0.0, 1.0);
    float excite = mix(prevExcite, targetExcite, clamp(uDt * 8.0, 0.0, 1.0));

    gl_FragColor = vec4(vel, excite);
  }
`;

const POS_FRAGMENT = /* glsl */ `
  varying vec2 vUv;

  uniform sampler2D uPosTex;
  uniform sampler2D uVelTex;
  uniform sampler2D uTargetTex;
  uniform sampler2D uSeedTex;

  uniform float uDt;
  uniform float uReset;
  uniform float uSpiralProgress;

  void main() {
    vec4 seedData = texture2D(uSeedTex, vUv);
    if (uReset > 0.5) {
      gl_FragColor = vec4(seedData.xyz, 0.0);
      return;
    }

    vec4 posData = texture2D(uPosTex, vUv);
    vec4 velData = texture2D(uVelTex, vUv);
    vec4 tgtData = texture2D(uTargetTex, vUv);

    vec3 pos = posData.xyz + velData.xyz * uDt;

    // Guardrail against runaway coordinates
    float rLen = length(pos);
    if (rLen > 12.0 || rLen != rLen) {
      pos = tgtData.xyz;
    }

    float hNorm = tgtData.w;
    float reveal = smoothstep(hNorm - 0.035, hNorm + 0.13, uSpiralProgress);

    gl_FragColor = vec4(pos, reveal);
  }
`;

const RENDER_VERTEX = /* glsl */ `
  attribute vec2 aRefUV;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aHeight;

  uniform sampler2D uPosTex;
  uniform sampler2D uVelTex;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScale;
  uniform float uLightWave;
  uniform float uAudioEnergy;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vExcite;
  varying float vSparkle;

  void main() {
    vec4 posData = texture2D(uPosTex, aRefUV);
    vec4 velData = texture2D(uVelTex, aRefUV);

    vec3 pos = posData.xyz;
    float reveal = posData.w;
    float excite = velData.w;

    float distFromTop = 1.0 - aHeight;
    float lit = smoothstep(distFromTop - 0.14, distFromTop + 0.22, uLightWave * 1.25);
    float waveFlash = exp(-pow((uLightWave * 1.25 - distFromTop) * 8.2, 2.0)) * step(0.001, uLightWave);

    // Rich emerald-to-champagne-gold color shift when lit or displaced by fluid force field
    vec3 goldGlow = vec3(1.0, 0.87, 0.54);
    vec3 litBase = aColor * (0.68 + 0.46 * lit);
    vColor = mix(litBase, goldGlow, clamp(waveFlash * 0.68 + excite * 0.52 + uAudioEnergy * 0.07, 0.0, 0.82));

    float twinkle = 0.62 + 0.38 * sin(uTime * 2.5 + aPhase);
    vSparkle = pow(max(0.0, sin(uTime * 1.9 + aPhase * 2.3)), 10.0) * lit;
    vExcite = excite;
    vAlpha = reveal * (0.52 + 0.36 * lit + 0.28 * excite + 0.24 * waveFlash) * twinkle;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float sizeBoost = 1.0 + waveFlash * 0.32 + excite * 0.26 + vSparkle * 0.22;
    gl_PointSize = aSize * sizeBoost * uScale * uPixelRatio * (8.6 / max(1.0, -mv.z));
  }
`;

const RENDER_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vExcite;
  varying float vSparkle;

  void main() {
    if (vAlpha <= 0.008) discard;
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);
    if (d > 0.5) discard;

    // Ultra-fine diamond-dust core + soft silky halo + subtle star glint on energized grains
    float core = exp(-d * d * 26.0);
    float halo = exp(-d * d * 7.2) * 0.52;
    float glint = (
      exp(-abs(p.x) * 28.0) * exp(-abs(p.y) * 6.5) +
      exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 6.5)
    ) * (vSparkle * 0.45 + vExcite * 0.25);

    float intensity = clamp(core + halo + glint, 0.0, 1.0);
    vec3 col = mix(vColor, vec3(1.0, 0.97, 0.88), clamp(core * 0.38 + glint * 0.55, 0.0, 0.82));
    gl_FragColor = vec4(col, intensity * vAlpha);
  }
`;

export class FboFluidTreeParticles {
  constructor(renderer, options = {}) {
    this.renderer = renderer;
    this.treeBaseY = options.treeBaseY ?? -1.72;
    this.treeTopY = options.treeTopY ?? 2.16;
    this.treeMaxR = options.treeMaxR ?? 1.62;
    this.dpr = options.dpr ?? Math.min(window.devicePixelRatio || 1, 2);

    // Choose optimal GPU-resident particle count: 25,600 on desktop, 16,384 on small/mobile screens
    const isSmall = window.innerWidth < 768;
    this.texSize = isSmall ? 128 : 160;
    this.count = this.texSize * this.texSize;

    // Detect best float render target type (WebGL2 EXT_color_buffer_float -> FloatType, else HalfFloatType)
    const gl = renderer.getContext();
    const hasFloatRT =
      renderer.capabilities.isWebGL2 &&
      Boolean(gl.getExtension('EXT_color_buffer_float'));
    this.rtType = hasFloatRT ? THREE.FloatType : THREE.HalfFloatType;

    this.pingIndex = 0;
    this.needsReset = true;

    this._initSimulationTargets();
    this._buildInitialDataAndRenderPoints();
  }

  _makeRenderTarget() {
    return new THREE.WebGLRenderTarget(this.texSize, this.texSize, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: this.rtType,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    });
  }

  _initSimulationTargets() {
    this.posRT = [this._makeRenderTarget(), this._makeRenderTarget()];
    this.velRT = [this._makeRenderTarget(), this._makeRenderTarget()];

    this.simScene = new THREE.Scene();
    this.simCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    this.velMat = new THREE.ShaderMaterial({
      vertexShader: SIM_VERTEX,
      fragmentShader: VEL_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uPosTex: { value: null },
        uVelTex: { value: null },
        uTargetTex: { value: null },
        uSeedTex: { value: null },
        uDt: { value: 0.016 },
        uTime: { value: 0 },
        uReset: { value: 1 },
        uSpiralProgress: { value: 0 },
        uLightWave: { value: 0 },
        uAudioEnergy: { value: 0 },
        uAudioPulse: { value: 0 },
        uPointerPos: { value: new THREE.Vector3(0, 0, 0) },
        uPointerVel: { value: new THREE.Vector3(0, 0, 0) },
        uPointerActive: { value: 0 },
      },
    });

    this.posMat = new THREE.ShaderMaterial({
      vertexShader: SIM_VERTEX,
      fragmentShader: POS_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uPosTex: { value: null },
        uVelTex: { value: null },
        uTargetTex: { value: null },
        uSeedTex: { value: null },
        uDt: { value: 0.016 },
        uReset: { value: 1 },
        uSpiralProgress: { value: 0 },
      },
    });

    this.simQuad = new THREE.Mesh(this.quadGeo, this.velMat);
    this.simScene.add(this.simQuad);
  }

  _buildInitialDataAndRenderPoints() {
    const N = this.count;
    const S = this.texSize;

    const targetData = new Float32Array(N * 4);
    const seedData = new Float32Array(N * 4);

    // Render geometry attributes
    const dummyPos = new Float32Array(N * 3);
    const refUV = new Float32Array(N * 2);
    const colors = new Float32Array(N * 3);
    const sizes = new Float32Array(N);
    const phases = new Float32Array(N);
    const heights = new Float32Array(N);

    const cDeepSpruce = new THREE.Color('#094235');
    const cEmerald = new THREE.Color('#198262');
    const cPineBright = new THREE.Color('#34b48c');
    const cFrostMist = new THREE.Color('#7eddd2');
    const cGoldTip = new THREE.Color('#fbd67d');
    const cSilverIce = new THREE.Color('#d4f2ff');
    const tmp = new THREE.Color();

    const TIERS = 9;

    for (let i = 0; i < N; i++) {
      const ix = i % S;
      const iy = Math.floor(i / S);
      refUV[i * 2] = (ix + 0.5) / S;
      refUV[i * 2 + 1] = (iy + 0.5) / S;

      // Stratified conical density (richer toward base, refined delicate spire near top)
      const u = Math.pow(Math.random(), 0.76);
      const hNorm = Math.min(0.996, Math.max(0.0, u));

      // Sculpt 9 cascading evergreen bough tiers with realistic drooping tips & branch lobes
      const tierFloat = hNorm * TIERS;
      const tierIdx = Math.floor(tierFloat);
      const tierFrac = tierFloat - tierIdx;
      const tierFlare = 0.68 + 0.39 * Math.pow(1 - tierFrac, 0.8);

      const baseConeR = Math.pow(1 - hNorm, 0.92) * this.treeMaxR;
      const angle = Math.random() * TAU;

      // Organic branch finger lobes
      const lobeCount = Math.max(5, Math.round(6 + (1 - hNorm) * 8));
      const scallop = 0.88 + 0.16 * Math.cos(angle * lobeCount + tierIdx * 1.25);

      // Concentrate fine pine needles along sculpted outer canopy with deep interior volume
      const radialShell = 0.34 + 0.68 * Math.pow(Math.random(), 0.38);
      const r = baseConeR * tierFlare * scallop * radialShell;

      // Graceful downward branch droop at outer pine tips
      const droop = -0.16 * radialShell * (1 - hNorm * 0.62) * Math.pow(1 - tierFrac, 1.35);
      const ty = this.treeBaseY + (this.treeTopY - this.treeBaseY) * hNorm + droop + (Math.random() - 0.5) * 0.032;
      const tx = Math.cos(angle) * r;
      const tz = Math.sin(angle) * r;

      targetData[i * 4] = tx;
      targetData[i * 4 + 1] = ty;
      targetData[i * 4 + 2] = tz;
      targetData[i * 4 + 3] = hNorm;

      // Swirling golden-mist seed origin (slightly lower & wider vortex around the spiral path)
      const swirlAng = angle - 1.15;
      const swirlR = r * 1.48 + 0.35;
      const phase = Math.random() * TAU;
      seedData[i * 4] = Math.cos(swirlAng) * swirlR;
      seedData[i * 4 + 1] = Math.max(this.treeBaseY - 0.15, ty - 0.45 + (Math.random() - 0.5) * 0.25);
      seedData[i * 4 + 2] = Math.sin(swirlAng) * swirlR;
      seedData[i * 4 + 3] = phase;

      dummyPos[i * 3] = tx;
      dummyPos[i * 3 + 1] = ty;
      dummyPos[i * 3 + 2] = tz;

      heights[i] = hNorm;
      phases[i] = phase;

      // Extra-fine diamond-dust grain sizes (smaller than before because density is 3.4x higher!)
      sizes[i] = 1.05 + Math.pow(Math.random(), 2.4) * 2.5;

      // Layered botanical + holiday color gradient (deep spruce core -> emerald -> frosted & gold bough tips)
      const tipFactor = Math.min(1, Math.max(0, (radialShell - 0.72) / 0.28));
      const roll = Math.random();
      if (tipFactor > 0.5 && roll < 0.28) {
        tmp.copy(cGoldTip);
      } else if (tipFactor > 0.62 && roll < 0.48) {
        tmp.copy(cSilverIce);
      } else if (radialShell < 0.62) {
        tmp.copy(cDeepSpruce).lerp(cEmerald, Math.random() * 0.75);
      } else if (roll < 0.65) {
        tmp.copy(cEmerald).lerp(cPineBright, 0.3 + tipFactor * 0.7);
      } else {
        tmp.copy(cPineBright).lerp(cFrostMist, 0.25 + Math.random() * 0.65);
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    this.targetTex = new THREE.DataTexture(targetData, S, S, THREE.RGBAFormat, THREE.FloatType);
    this.targetTex.minFilter = THREE.NearestFilter;
    this.targetTex.magFilter = THREE.NearestFilter;
    this.targetTex.needsUpdate = true;

    this.seedTex = new THREE.DataTexture(seedData, S, S, THREE.RGBAFormat, THREE.FloatType);
    this.seedTex.minFilter = THREE.NearestFilter;
    this.seedTex.magFilter = THREE.NearestFilter;
    this.seedTex.needsUpdate = true;

    this.velMat.uniforms.uTargetTex.value = this.targetTex;
    this.velMat.uniforms.uSeedTex.value = this.seedTex;
    this.posMat.uniforms.uTargetTex.value = this.targetTex;
    this.posMat.uniforms.uSeedTex.value = this.seedTex;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
    geo.setAttribute('aRefUV', new THREE.BufferAttribute(refUV, 2));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
    // Large bounding sphere so frustum culling never clips displaced fluid particles
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 8.0);

    this.renderMat = new THREE.ShaderMaterial({
      vertexShader: RENDER_VERTEX,
      fragmentShader: RENDER_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uPosTex: { value: this.posRT[0].texture },
        uVelTex: { value: this.velRT[0].texture },
        uTime: { value: 0 },
        uPixelRatio: { value: this.dpr },
        uScale: { value: 1.0 },
        uLightWave: { value: 0 },
        uAudioEnergy: { value: 0 },
      },
    });

    this.points = new THREE.Points(geo, this.renderMat);
    this.points.frustumCulled = false;
  }

  reset() {
    this.needsReset = true;
  }

  setViewportScale(scale) {
    this.renderMat.uniforms.uScale.value = scale;
  }

  step(params) {
    const dt = Math.min(0.033, Math.max(0.001, params.dt));
    const readIdx = this.pingIndex;
    const writeIdx = 1 - readIdx;
    const resetFlag = this.needsReset ? 1.0 : 0.0;

    const prevRT = this.renderer.getRenderTarget();

    // Pass 1: Update velocity & excitation texture
    this.velMat.uniforms.uPosTex.value = this.posRT[readIdx].texture;
    this.velMat.uniforms.uVelTex.value = this.velRT[readIdx].texture;
    this.velMat.uniforms.uDt.value = dt;
    this.velMat.uniforms.uTime.value = params.elapsed;
    this.velMat.uniforms.uReset.value = resetFlag;
    this.velMat.uniforms.uSpiralProgress.value = params.spiralProgress;
    this.velMat.uniforms.uLightWave.value = params.lightWave;
    this.velMat.uniforms.uAudioEnergy.value = params.audioEnergy;
    this.velMat.uniforms.uAudioPulse.value = params.audioPulse;
    this.velMat.uniforms.uPointerPos.value.copy(params.pointerLocalPos);
    this.velMat.uniforms.uPointerVel.value.copy(params.pointerLocalVel);
    this.velMat.uniforms.uPointerActive.value = params.pointerActive;

    this.simQuad.material = this.velMat;
    this.renderer.setRenderTarget(this.velRT[writeIdx]);
    this.renderer.render(this.simScene, this.simCamera);

    // Pass 2: Integrate positions using newly computed velocity
    this.posMat.uniforms.uPosTex.value = this.posRT[readIdx].texture;
    this.posMat.uniforms.uVelTex.value = this.velRT[writeIdx].texture;
    this.posMat.uniforms.uDt.value = dt;
    this.posMat.uniforms.uReset.value = resetFlag;
    this.posMat.uniforms.uSpiralProgress.value = params.spiralProgress;

    this.simQuad.material = this.posMat;
    this.renderer.setRenderTarget(this.posRT[writeIdx]);
    this.renderer.render(this.simScene, this.simCamera);

    // Restore default render target
    this.renderer.setRenderTarget(prevRT);

    // Flip ping-pong index & bind live GPU textures to Points render shader
    this.pingIndex = writeIdx;
    this.needsReset = false;

    this.renderMat.uniforms.uPosTex.value = this.posRT[writeIdx].texture;
    this.renderMat.uniforms.uVelTex.value = this.velRT[writeIdx].texture;
    this.renderMat.uniforms.uTime.value = params.elapsed;
    this.renderMat.uniforms.uLightWave.value = params.lightWave;
    this.renderMat.uniforms.uAudioEnergy.value = params.audioEnergy;
  }
}
