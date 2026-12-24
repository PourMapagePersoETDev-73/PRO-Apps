import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  Layers,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  createBumperShellGeometry,
  evaluateCyclePhase,
  HOTRUNNER_DROPS,
  POLYMERS,
  type CameraPreset,
  type InjectionMode,
  type PolymerId,
  type SceneDisplayMode,
} from '../utils/injectionPressModel';

function createFloorGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0d1524';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHmiPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(10, 10, 236, 118);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 236, 118);

  // Graph curve on HMI screen
  ctx.beginPath();
  ctx.strokeStyle = '#f97316';
  ctx.lineWidth = 3;
  ctx.moveTo(22, 110);
  ctx.lineTo(64, 40);
  ctx.lineTo(132, 48);
  ctx.lineTo(165, 85);
  ctx.lineTo(234, 112);
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('HOTRUNNER PRESS', 20, 30);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '11px monospace';
  ctx.fillText('230 C | 1850 T | AUTO', 20, 118);

  // Physical buttons row
  const btns = ['#22c55e', '#38bdf8', '#f59e0b', '#ef4444'];
  btns.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(38 + idx * 54, 158, 12, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh || (obj as THREE.LineSegments).isLineSegments) {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => mat.dispose());
      } else {
        m.material?.dispose();
      }
    }
  });
}

const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _tempMatrix = new THREE.Matrix4();
const _tempQuat = new THREE.Quaternion();
const _tempScale = new THREE.Vector3(1, 1, 1);
const _tempPos = new THREE.Vector3();

const MACHINE_Y = 1.75;

export function BumperInjection3DView() {
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const [mode, setMode] = useState<InjectionMode>('sequential');
  const [displayMode, setDisplayMode] = useState<SceneDisplayMode>('press_cutaway');
  const [polymerId, setPolymerId] = useState<PolymerId>('pp_epdm');
  const [moldTransparent, setMoldTransparent] = useState(true);
  const [progress, setProgress] = useState(0.24);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const canvasMountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    playing: true,
    speed: 1 as 0.5 | 1 | 2,
    mode: 'sequential' as InjectionMode,
    displayMode: 'press_cutaway' as SceneDisplayMode,
    polymerId: 'pp_epdm' as PolymerId,
    moldTransparent: true,
    progress: 0.24,
  });

  stateRef.current.playing = playing;
  stateRef.current.speed = speed;
  stateRef.current.mode = mode;
  stateRef.current.displayMode = displayMode;
  stateRef.current.polymerId = polymerId;
  stateRef.current.moldTransparent = moldTransparent;

  const sceneApiRef = useRef<{
    setProgress: (val: number) => void;
    triggerCamera: (preset: CameraPreset) => void;
  } | null>(null);

  const polymer = POLYMERS[polymerId];
  const phaseInfo = useMemo(() => evaluateCyclePhase(progress, mode), [progress, mode]);

  const currentPressureBar = Math.round(
    phaseInfo.pressurePct *
      (mode === 'sequential' ? polymer.peakBarSeq : polymer.peakBarSimul)
  );
  const currentClampT = Math.round(phaseInfo.clampPct * polymer.clampTonnes);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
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
      setWebglError('Contexte WebGL indisponible dans ce navigateur.');
      return;
    }

    const width = container.clientWidth || 1080;
    const height = container.clientHeight || 640;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Contexte WebGL suspendu.');
    };
    const onRestored = () => setWebglError(null);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    const bgHex = 0x0b1322;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 110);
    camera.position.set(5.4, 4.1, 8.6);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.4;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0.25, MACHINE_Y - 0.1, 0);

    // Studio lighting rig
    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.88));
    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.95);
    keyLight.position.set(7, 11, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.05);
    rimLight.position.set(-8, 6, -7);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 2.0, 9, 2.4);
      softbox.position.set(0.4, 7.2, 4.5);
      softbox.lookAt(0.2, 1.6, 0);
      scene.add(softbox);
    }

    // Floor
    const gridTex = createFloorGridTexture();
    gridTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const floorMat = new THREE.MeshStandardMaterial({
      map: gridTex,
      roughness: 0.88,
      metalness: 0.12,
    });
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // =========================================================================
    // SHARED PBR MATERIALS
    // =========================================================================
    const greenPressMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e4d3b,
      metalness: 0.35,
      roughness: 0.44,
      clearcoat: 0.25,
    });
    const creamCoverMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6d3c9,
      metalness: 0.18,
      roughness: 0.48,
    });
    const darkCastMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.42,
    });
    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.96,
      roughness: 0.14,
      anisotropy: 0.7,
    });
    const machinedSteelMat = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.24,
    });
    const barrelShellMat = new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      metalness: 0.82,
      roughness: 0.3,
      side: THREE.DoubleSide,
    });
    const copperTipMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      metalness: 0.92,
      roughness: 0.22,
    });
    const heaterCoilMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 0.95,
      metalness: 0.65,
      roughness: 0.3,
    });
    const ceramicBandMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.55,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
    const moldFixedMat = new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      metalness: 0.84,
      roughness: 0.28,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const moldMovingMat = new THREE.MeshPhysicalMaterial({
      color: 0x475569,
      metalness: 0.84,
      roughness: 0.3,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });
    const manifoldPlateMat = new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      metalness: 0.88,
      roughness: 0.22,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const moltenRunnerMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xf97316),
      emissiveIntensity: 1.0,
      roughness: 0.25,
      metalness: 0.1,
      transparent: true,
      opacity: 0.92,
    });
    const glassDoorMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      metalness: 0.05,
      roughness: 0.1,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const hydraulicOilMat = new THREE.MeshPhysicalMaterial({
      color: 0x84cc16,
      emissive: new THREE.Color(0x4d7c0f),
      emissiveIntensity: 0.25,
      roughness: 0.2,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const hoseBlackMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.75,
      metalness: 0.15,
    });
    const coolWaterBlueMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.22,
      roughness: 0.4,
    });
    const coolWaterRedMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 0.18,
      roughness: 0.4,
    });

    const hmiTex = createHmiPanelTexture();
    hmiTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const hmiMat = new THREE.MeshBasicMaterial({ map: hmiTex });

    // =========================================================================
    // 1. FULL HORIZONTAL PRESS FRAME & HYDRAULIC / HMI BAYS (pressGroup)
    // =========================================================================
    const pressGroup = new THREE.Group();
    rootGroup.add(pressGroup);

    // Main Machine Bed (green industrial base)
    const bedMain = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.88, 2.75), greenPressMat);
    bedMain.position.set(0.1, 0.44, 0);
    bedMain.receiveShadow = true;
    bedMain.castShadow = true;
    pressGroup.add(bedMain);

    // Sub-platen leveling feet
    [-5.2, -1.8, 1.8, 5.2].forEach((fx) => {
      [-1.15, 1.15].forEach((fz) => {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.1, 14), darkCastMat);
        foot.position.set(fx, 0.05, fz);
        pressGroup.add(foot);
      });
    });

    // Injection unit rear pedestal
    const injPedestal = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 1.95), greenPressMat);
    injPedestal.position.set(3.7, 1.1, 0);
    injPedestal.castShadow = true;
    pressGroup.add(injPedestal);

    // Hydraulic valve block & oil sump bay on front base
    const oilSump = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.42), hydraulicOilMat);
    oilSump.position.set(3.55, 0.56, 1.24);
    pressGroup.add(oilSump);

    const valveBlock = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.52, 0.34), creamCoverMat);
    valveBlock.position.set(1.6, 0.62, 1.28);
    pressGroup.add(valveBlock);

    for (let i = 0; i < 4; i++) {
      const coil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.18), darkCastMat);
      coil.position.set(1.12 + i * 0.32, 0.94, 1.28);
      pressGroup.add(coil);
    }

    // Standalone HMI Operator Console positioned outside the mold & tie-bars (front-right beside injection bed)
    const hmiGroup = new THREE.Group();
    hmiGroup.position.set(2.85, 0, 3.25);
    hmiGroup.rotation.y = -0.22;
    pressGroup.add(hmiGroup);

    const hmiBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.56), darkCastMat);
    hmiBase.position.set(0, 0.05, 0);
    hmiBase.castShadow = true;
    hmiBase.receiveShadow = true;
    hmiGroup.add(hmiBase);

    const hmiStand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.18, 0.18), machinedSteelMat);
    hmiStand.position.set(0, 0.68, -0.02);
    hmiStand.castShadow = true;
    hmiGroup.add(hmiStand);

    const hmiPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.82, 0.32), creamCoverMat);
    hmiPedestal.position.set(0, 1.56, 0);
    hmiPedestal.castShadow = true;
    hmiGroup.add(hmiPedestal);

    const hmiBezel = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.66, 0.04), darkCastMat);
    hmiBezel.position.set(0, 1.58, 0.155);
    hmiGroup.add(hmiBezel);

    const hmiScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.58), hmiMat);
    hmiScreen.position.set(0, 1.58, 0.178);
    hmiGroup.add(hmiScreen);

    // Optional Full Press Closed Safety Hood (visible only in 'press_closed' mode)
    const closedHoodGroup = new THREE.Group();
    pressGroup.add(closedHoodGroup);

    const clampHood = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.85, 2.85), greenPressMat);
    clampHood.position.set(-3.4, 1.8, 0);
    closedHoodGroup.add(clampHood);

    const safetyDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.95, 2.95), creamCoverMat);
    safetyDoorFrame.position.set(-0.4, 1.85, 0);
    closedHoodGroup.add(safetyDoorFrame);

    const safetyDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.35, 3.0), glassDoorMat);
    safetyDoorGlass.position.set(-0.4, 1.9, 0);
    closedHoodGroup.add(safetyDoorGlass);

    const barrelHood = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.15, 1.85), creamCoverMat);
    barrelHood.position.set(3.45, 1.85, 0);
    closedHoodGroup.add(barrelHood);

    // =========================================================================
    // 2. CLAMPING UNIT: TAILSTOCK, 4 TIE BARS, TOGGLE LINKAGE, MOVING PLATEN
    // =========================================================================
    const clampGroup = new THREE.Group();
    pressGroup.add(clampGroup);

    // Tailstock (rear clamp platen, x = -5.15)
    const tailPlaten = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.45, 5.25), darkCastMat);
    tailPlaten.position.set(-5.15, MACHINE_Y, 0);
    tailPlaten.castShadow = true;
    clampGroup.add(tailPlaten);

    // Rear Clamping Cylinder housing
    const clampCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 1.05, 20),
      greenPressMat
    );
    clampCyl.rotation.z = Math.PI / 2;
    clampCyl.position.set(-5.85, MACHINE_Y, 0);
    clampGroup.add(clampCyl);

    const clampRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 1.8, 16),
      chromeMat
    );
    clampRod.rotation.z = Math.PI / 2;
    clampRod.position.set(-4.65, MACHINE_Y, 0);
    clampGroup.add(clampRod);

    const crossHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 0.55), machinedSteelMat);
    crossHead.position.set(-3.9, MACHINE_Y, 0);
    clampGroup.add(crossHead);

    // Fixed Mold Platen (x = +1.36)
    const fixedPlaten = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.45, 5.25), darkCastMat);
    fixedPlaten.position.set(1.36, MACHINE_Y, 0);
    fixedPlaten.castShadow = true;
    clampGroup.add(fixedPlaten);

    // 4 Chrome Tie Bars spanning Tailstock (-5.15) -> Fixed Platen (+1.36)
    const tieOffsets: [number, number][] = [
      [-0.95, -2.36],
      [0.95, -2.36],
      [-0.95, 2.36],
      [0.95, 2.36],
    ];
    tieOffsets.forEach(([dy, dz]) => {
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 6.85, 18), chromeMat);
      tie.rotation.z = Math.PI / 2;
      tie.position.set(-1.9, MACHINE_Y + dy, dz);
      clampGroup.add(tie);
    });

    // Moving Platen (slides on tie bars along X)
    const movingPlaten = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.42, 5.22), darkCastMat);
    movingPlaten.position.set(-1.35, MACHINE_Y, 0);
    movingPlaten.castShadow = true;
    clampGroup.add(movingPlaten);

    // 2 Dual Toggle Arm Pairs (Upper & Lower)
    const armLen = 1.48;
    const armGeo = new THREE.BoxGeometry(armLen, 0.16, 0.38);
    const toggleRearTop = new THREE.Mesh(armGeo, machinedSteelMat);
    const toggleFrontTop = new THREE.Mesh(armGeo, machinedSteelMat);
    const toggleRearBot = new THREE.Mesh(armGeo, machinedSteelMat);
    const toggleFrontBot = new THREE.Mesh(armGeo, machinedSteelMat);
    clampGroup.add(toggleRearTop, toggleFrontTop, toggleRearBot, toggleFrontBot);

    // =========================================================================
    // 3. MOLD CORE HALF (MOVING), COOLING HOSES & EJECTORS
    // =========================================================================
    const movingMoldGroup = new THREE.Group();
    movingMoldGroup.position.set(0, MACHINE_Y, 0);
    rootGroup.add(movingMoldGroup);

    const coreBlock = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.54, 4.78), moldMovingMat);
    coreBlock.position.set(-0.76, 0, 0);
    movingMoldGroup.add(coreBlock);

    const coreEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.84, 1.54, 4.78)),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5 })
    );
    coreEdges.position.copy(coreBlock.position);
    movingMoldGroup.add(coreEdges);

    // Internal conformal cooling channels in moving mold (glow cyan during cooling)
    const internalCoolMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: new THREE.Color(0x06b6d4),
      emissiveIntensity: 0.2,
      roughness: 0.35,
      metalness: 0.45,
    });
    [-0.38, 0.38].forEach((cy) => {
      const cPts = HOTRUNNER_DROPS.map(
        (d) => new THREE.Vector3(d.tipX - 0.34, cy, d.z)
      );
      const cCurve = new THREE.CatmullRomCurve3(cPts);
      const cMesh = new THREE.Mesh(
        new THREE.TubeGeometry(cCurve, 44, 0.036, 10, false),
        internalCoolMat
      );
      movingMoldGroup.add(cMesh);
    });

    // External Blue & Red Cooling Hoses on front face (like Technology video!)
    for (let i = 0; i < 4; i++) {
      const yPort = -0.42 + i * 0.28;
      const isBlue = i % 2 === 0;
      const hoseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.82, yPort, 2.39),
        new THREE.Vector3(-0.88, yPort - 0.1, 2.68),
        new THREE.Vector3(-1.12, -0.78, 2.52),
      ]);
      const hose = new THREE.Mesh(
        new THREE.TubeGeometry(hoseCurve, 16, 0.028, 8, false),
        isBlue ? coolWaterBlueMat : coolWaterRedMat
      );
      movingMoldGroup.add(hose);

      const fitting = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.08, 10),
        copperTipMat
      );
      fitting.rotation.x = Math.PI / 2;
      fitting.position.set(-0.82, yPort, 2.41);
      movingMoldGroup.add(fitting);
    }

    // Ejector Pins & Plate inside moving mold
    const ejectorGroup = new THREE.Group();
    movingMoldGroup.add(ejectorGroup);
    const ejPlate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 3.9), machinedSteelMat);
    ejPlate.position.set(-1.05, 0, 0);
    ejectorGroup.add(ejPlate);

    [-1.65, -0.82, 0, 0.82, 1.65].forEach((ez) => {
      [-0.24, 0.24].forEach((ey) => {
        const pin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, 0.72, 10),
          chromeMat
        );
        pin.rotation.z = Math.PI / 2;
        pin.position.set(-0.68, ey, ez);
        ejectorGroup.add(pin);
      });
    });

    // =========================================================================
    // 4. REAL HOTRUNNER MANIFOLD PLATE + 5 SEQUENTIAL VALVE-GATE NOZZLES
    // =========================================================================
    const hotRunnerGroup = new THREE.Group();
    hotRunnerGroup.position.set(0, MACHINE_Y, 0);
    rootGroup.add(hotRunnerGroup);

    // Fixed Cavity Block (translucent mold plate enclosing bumper face)
    const cavityBlock = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.54, 4.78), moldFixedMat);
    cavityBlock.position.set(0.16, 0, 0);
    hotRunnerGroup.add(cavityBlock);

    const cavityEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.62, 1.54, 4.78)),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
    );
    cavityEdges.position.copy(cavityBlock.position);
    hotRunnerGroup.add(cavityEdges);

    // Real Machined HotRunner Manifold Plate (switches ghost <-> machined steel like video!)
    const hrManifoldPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 1.48, 4.65),
      manifoldPlateMat
    );
    hrManifoldPlate.position.set(0.78, 0, 0);
    hotRunnerGroup.add(hrManifoldPlate);

    const hrPlateEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.42, 1.48, 4.65)),
      new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.52 })
    );
    hrPlateEdges.position.copy(hrManifoldPlate.position);
    hotRunnerGroup.add(hrPlateEdges);

    // 4 Guide Columns + Corner Electrical Terminal Box on HotRunner Plate (like Modulflow video!)
    [-0.62, 0.62].forEach((gy) => {
      [-2.18, 2.18].forEach((gz) => {
        const gPin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.036, 0.92, 12),
          chromeMat
        );
        gPin.rotation.z = Math.PI / 2;
        gPin.position.set(0.55, gy, gz);
        hotRunnerGroup.add(gPin);
      });
    });

    const termBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.44), darkCastMat);
    termBox.position.set(0.78, 0.86, -2.02);
    hotRunnerGroup.add(termBox);

    for (let c = 0; c < 3; c++) {
      const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 12), chromeMat);
      plug.position.set(0.78, 1.04, -2.14 + c * 0.12);
      hotRunnerGroup.add(plug);
    }

    // Internal Balanced HotRunner Melt Channel Tree (visible inside ghost manifold!)
    const mainTrunkPts = HOTRUNNER_DROPS.map(
      (d) => new THREE.Vector3(0.76, d.yOffset, d.z)
    );
    const trunkCurve = new THREE.CatmullRomCurve3(mainTrunkPts);
    const trunkMesh = new THREE.Mesh(
      new THREE.TubeGeometry(trunkCurve, 48, 0.055, 12, false),
      moltenRunnerMat
    );
    hotRunnerGroup.add(trunkMesh);

    // Central Hot Sprue Feed from Machine Nozzle -> Manifold Trunk (clear of offset nozzle #3 at z = +0.32)
    const sprueChannel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.055, 0.80, 16),
      moltenRunnerMat
    );
    sprueChannel.rotation.z = Math.PI / 2;
    sprueChannel.position.set(1.16, 0.055, 0);
    hotRunnerGroup.add(sprueChannel);

    // Sprue manifold inlet collar at the trunk junction (x = 0.78, z = 0)
    const sprueTee = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.092, 0.16, 18),
      copperTipMat
    );
    sprueTee.rotation.z = Math.PI / 2;
    sprueTee.position.set(0.84, 0.055, 0);
    hotRunnerGroup.add(sprueTee);

    // Locating Ring & Sprue Bushing on fixed platen side
    const locatingRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.08, 28),
      copperTipMat
    );
    locatingRing.rotation.z = Math.PI / 2;
    locatingRing.position.set(1.56, 0.055, 0);
    hotRunnerGroup.add(locatingRing);

    // 5 Stepped HotRunner Valve-Gate Nozzles (Body, Tip, Spiral Heater, Actuator, Moving Valve Pin, Melt Core)
    const valvePinMeshes: THREE.Mesh[] = [];
    const gateJetMeshes: THREE.Mesh[] = [];
    const nozzleRingMats: THREE.MeshStandardMaterial[] = [];

    HOTRUNNER_DROPS.forEach((drop) => {
      const dropGroup = new THREE.Group();
      dropGroup.position.set(0, drop.yOffset, drop.z);
      hotRunnerGroup.add(dropGroup);

      const nozzleLen = Math.max(0.45, 0.76 - drop.tipX);
      const bodyLen = Math.max(0.32, nozzleLen - 0.07);

      // Horizontal melt branch inside nozzle bore
      const boreMelt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.024, bodyLen, 12),
        moltenRunnerMat
      );
      boreMelt.rotation.z = Math.PI / 2;
      boreMelt.position.set(drop.tipX + 0.07 + bodyLen / 2, 0, 0);
      dropGroup.add(boreMelt);

      // Stepped Steel Nozzle Housing (LatheGeometry rotated horizontally along X, stopping behind CuBe2 tip)
      const lathePts = [
        new THREE.Vector2(0.032, 0),
        new THREE.Vector2(0.068, 0.08),
        new THREE.Vector2(0.068, bodyLen - 0.14),
        new THREE.Vector2(0.095, bodyLen - 0.10),
        new THREE.Vector2(0.095, bodyLen),
        new THREE.Vector2(0.032, bodyLen),
      ];
      const nzBodyGeo = new THREE.LatheGeometry(lathePts, 22);
      nzBodyGeo.rotateZ(Math.PI / 2);
      const nzBody = new THREE.Mesh(nzBodyGeo, machinedSteelMat);
      nzBody.position.set(0.76, 0, 0);
      dropGroup.add(nzBody);

      // CuBe2 Nozzle Tip protruding forward to land exactly flush on bumper outer surface (x = drop.tipX)
      const tipGeo = new THREE.CylinderGeometry(0.018, 0.056, 0.14, 18);
      tipGeo.rotateZ(Math.PI / 2);
      const tipMesh = new THREE.Mesh(tipGeo, copperTipMat);
      tipMesh.position.set(drop.tipX + 0.07, 0, 0);
      dropGroup.add(tipMesh);

      // Helical Heater Coil around each HotRunner Nozzle
      const coilPts: THREE.Vector3[] = [];
      const turns = 6;
      const steps = turns * 10;
      const startX = drop.tipX + 0.18;
      const endX = 0.62;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const ang = u * turns * Math.PI * 2;
        const cx = startX + u * (endX - startX);
        coilPts.push(new THREE.Vector3(cx, Math.cos(ang) * 0.078, Math.sin(ang) * 0.078));
      }
      const coilMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), steps, 0.015, 6, false),
        heaterCoilMat
      );
      dropGroup.add(coilMesh);

      // Pneumatic/Hydraulic Valve Actuator behind manifold plate
      const actuator = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.22, 18),
        darkCastMat
      );
      actuator.rotation.z = Math.PI / 2;
      actuator.position.set(0.95, 0, 0);
      dropGroup.add(actuator);

      // Moving Chrome Valve Pin (slides along X inside nozzle bore)
      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.016, nozzleLen + 0.24, 12),
        chromeMat
      );
      pin.rotation.z = Math.PI / 2;
      pin.position.set(drop.tipX + (nozzleLen + 0.24) / 2, 0, 0);
      dropGroup.add(pin);
      valvePinMeshes.push(pin);

      // Gate Active Indicator Torus
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: new THREE.Color(0xf97316),
        emissiveIntensity: 0,
      });
      nozzleRingMats.push(ringMat);
      const gateRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 8, 18), ringMat);
      gateRing.rotation.y = Math.PI / 2;
      gateRing.position.set(drop.tipX + 0.14, 0, 0);
      dropGroup.add(gateRing);

      // Active melt jet sphere seated right at the gate contact on bumper outer face
      const jet = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), moltenRunnerMat);
      jet.position.set(drop.tipX + 0.005, 0, 0);
      dropGroup.add(jet);
      gateJetMeshes.push(jet);
    });

    // =========================================================================
    // 5. SCULPTED AUTOMOTIVE BUMPER WITH MELT-FLOW + WELD-LINE SHADER
    // =========================================================================
    const bumperGeo = createBumperShellGeometry();
    const flowUniforms = {
      uFillProgress: { value: 0.45 },
      uCoolFactor: { value: 0.0 },
      uSequential: { value: 1.0 },
      uColdColor: { value: new THREE.Color(POLYMERS.pp_epdm.colorHex) },
      uMeltColor: { value: new THREE.Color(0xf97316) },
    };

    const bumperMat = new THREE.MeshPhysicalMaterial({
      color: POLYMERS.pp_epdm.colorHex,
      roughness: 0.26,
      metalness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
      side: THREE.DoubleSide,
    });

    bumperMat.onBeforeCompile = (shader) => {
      shader.uniforms.uFillProgress = flowUniforms.uFillProgress;
      shader.uniforms.uCoolFactor = flowUniforms.uCoolFactor;
      shader.uniforms.uSequential = flowUniforms.uSequential;
      shader.uniforms.uColdColor = flowUniforms.uColdColor;
      shader.uniforms.uMeltColor = flowUniforms.uMeltColor;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute float aSeqDist;
          attribute float aSimDist;
          attribute float aWeldRisk;
          varying float vSeqDist;
          varying float vSimDist;
          varying float vWeldRisk;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vSeqDist = aSeqDist;
          vSimDist = aSimDist;
          vWeldRisk = aWeldRisk;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uFillProgress;
          uniform float uCoolFactor;
          uniform float uSequential;
          uniform vec3 uColdColor;
          uniform vec3 uMeltColor;
          varying float vSeqDist;
          varying float vSimDist;
          varying float vWeldRisk;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float fDist = mix(vSimDist, vSeqDist, uSequential);
          if (fDist > uFillProgress) discard;
          float frontBand = 1.0 - smoothstep(0.0, 0.085, abs(uFillProgress - fDist));
          float hotTemp = (1.0 - uCoolFactor) * mix(0.35, 1.0, frontBand);
          float weldSignal = (1.0 - uSequential) * vWeldRisk * smoothstep(0.05, 0.22, uFillProgress - fDist);
          vec3 baseTone = mix(uColdColor, uMeltColor, hotTemp);
          baseTone = mix(baseTone, vec3(0.95, 0.18, 0.18), weldSignal * 0.72);
          diffuseColor.rgb = baseTone;`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          float fDistE = mix(vSimDist, vSeqDist, uSequential);
          float frontGlow = 1.0 - smoothstep(0.0, 0.075, abs(uFillProgress - fDistE));
          float weldGlow = (1.0 - uSequential) * vWeldRisk * (1.0 - uCoolFactor * 0.45);
          totalEmissiveRadiance += uMeltColor * (frontGlow * 1.15 * (1.0 - uCoolFactor));
          totalEmissiveRadiance += vec3(0.95, 0.18, 0.12) * (weldGlow * 0.55);`
        );
    };

    const bumperGroup = new THREE.Group();
    bumperGroup.position.set(0, MACHINE_Y, 0);
    rootGroup.add(bumperGroup);

    const bumperMesh = new THREE.Mesh(bumperGeo, bumperMat);
    bumperMesh.castShadow = true;
    bumperMesh.receiveShadow = true;
    bumperGroup.add(bumperMesh);

    const ghostBumper = new THREE.Mesh(
      bumperGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
      })
    );
    bumperGroup.add(ghostBumper);

    // =========================================================================
    // 6. PLASTICIZING & INJECTION UNIT (CUTAWAY BARREL, HEATERS, SCREW, HOPPER)
    // =========================================================================
    const injUnitGroup = new THREE.Group();
    injUnitGroup.position.set(0, MACHINE_Y, 0);
    pressGroup.add(injUnitGroup);

    // Machine Nozzle feeding the Mold Sprue Bushing (x = 1.56..1.98)
    const machNozzleGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.03, 0),
        new THREE.Vector2(0.11, 0.14),
        new THREE.Vector2(0.16, 0.24),
        new THREE.Vector2(0.16, 0.44),
        new THREE.Vector2(0.04, 0.44),
      ],
      20
    );
    machNozzleGeo.rotateZ(-Math.PI / 2);
    const machNozzle = new THREE.Mesh(machNozzleGeo, copperTipMat);
    machNozzle.position.set(1.56, 0, 0);
    injUnitGroup.add(machNozzle);

    // Cutaway Barrel Shell (open-ended double-sided rear/bottom arc so screw, flights, & melt are cleanly framed)
    const barrelLen = 2.65;
    const barrelOuterGeo = new THREE.CylinderGeometry(
      0.26,
      0.26,
      barrelLen,
      28,
      1,
      true,
      Math.PI * 0.62,
      Math.PI * 1.18
    );
    barrelOuterGeo.rotateZ(Math.PI / 2);
    const barrelOuter = new THREE.Mesh(barrelOuterGeo, barrelShellMat);
    barrelOuter.position.set(1.98 + barrelLen / 2, 0, 0);
    injUnitGroup.add(barrelOuter);

    // 5 Ceramic Heater Bands with recessed heating strips attached flush to the band edges
    for (let b = 0; b < 5; b++) {
      const bx = 2.18 + b * 0.48;
      const bandGeo = new THREE.CylinderGeometry(
        0.305,
        0.305,
        0.32,
        24,
        1,
        true,
        Math.PI * 0.62,
        Math.PI * 1.18
      );
      bandGeo.rotateZ(Math.PI / 2);
      const bandMesh = new THREE.Mesh(bandGeo, ceramicBandMat);
      bandMesh.position.set(bx, 0, 0);
      injUnitGroup.add(bandMesh);

      // Flush glowing resistive heater strips mounted right on the cutaway band rims
      [Math.PI * 0.62, Math.PI * 1.8].forEach((theta) => {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.028, 0.05), heaterCoilMat);
        strip.position.set(bx, Math.sin(theta) * 0.305, Math.cos(theta) * 0.305);
        strip.rotation.x = Math.PI / 2 - theta;
        injUnitGroup.add(strip);
      });
    }

    // Hopper & Feed Throat (x = 4.25)
    const throat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.35, 16),
      machinedSteelMat
    );
    throat.position.set(4.25, 0.34, 0);
    injUnitGroup.add(throat);

    const hopperGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.1,
      roughness: 0.2,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const hopperCone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.18, 0.72, 24),
      hopperGlassMat
    );
    hopperCone.position.set(4.25, 0.86, 0);
    injUnitGroup.add(hopperCone);

    const hopperTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.65, 24),
      hopperGlassMat
    );
    hopperTop.position.set(4.25, 1.54, 0);
    injUnitGroup.add(hopperTop);

    const hopperLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 0.06, 24),
      darkCastMat
    );
    hopperLid.position.set(4.25, 1.88, 0);
    injUnitGroup.add(hopperLid);

    // Instanced Polymer Pellets inside Hopper & Feed Throat (120 pellets)
    const pelletCount = 120;
    const pelletMat = new THREE.MeshStandardMaterial({
      color: POLYMERS.pp_epdm.pelletColorHex,
      roughness: 0.45,
    });
    const pelletInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.032, 8, 6),
      pelletMat,
      pelletCount
    );
    const pelletSeeds = Array.from({ length: pelletCount }, (_, i) => ({
      phase: (i / pelletCount) * Math.PI * 2,
      radial01: 0.18 + ((i * 37) % 100) * 0.0076,
      yBase: ((i * 53) % 100) / 100,
      ang: i * 1.73,
    }));
    pelletInst.frustumCulled = false;
    injUnitGroup.add(pelletInst);

    // Dynamic Cylindrical Shot Melt Cushion inside front of barrel (scales cleanly along X with screwPos01)
    const meltCushionMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const meltCushionGeo = new THREE.CylinderGeometry(0.175, 0.175, 1.0, 24);
    meltCushionGeo.rotateZ(Math.PI / 2);
    const meltCushion = new THREE.Mesh(meltCushionGeo, meltCushionMat);
    injUnitGroup.add(meltCushion);

    // Rotating & Reciprocating Screw + Check Ring Valve (screwGroup)
    const screwGroup = new THREE.Group();
    injUnitGroup.add(screwGroup);

    const screwRoot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.145, 2.35, 20),
      chromeMat
    );
    screwRoot.rotation.z = Math.PI / 2;
    screwRoot.position.set(1.32, 0, 0);
    screwGroup.add(screwRoot);

    // Helical Screw Flights
    const flightPts: THREE.Vector3[] = [];
    const flightTurns = 11;
    const flightSteps = flightTurns * 14;
    for (let i = 0; i <= flightSteps; i++) {
      const u = i / flightSteps;
      const ang = u * flightTurns * Math.PI * 2;
      const fx = 0.24 + u * 2.15;
      flightPts.push(new THREE.Vector3(fx, Math.cos(ang) * 0.19, Math.sin(ang) * 0.19));
    }
    const flightMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(flightPts), flightSteps, 0.028, 6, false),
      chromeMat
    );
    screwGroup.add(flightMesh);

    // Conical Screw Tip (torpedo)
    const screwTipGeo = new THREE.ConeGeometry(0.13, 0.26, 20);
    screwTipGeo.rotateZ(Math.PI / 2);
    const screwTip = new THREE.Mesh(screwTipGeo, chromeMat);
    screwTip.position.set(0.02, 0, 0);
    screwGroup.add(screwTip);

    // Non-Return Ring Check Valve (solid machined collar sliding relative to screw tip)
    const checkRingGeo = new THREE.TorusGeometry(0.178, 0.028, 12, 24);
    checkRingGeo.rotateY(Math.PI / 2);
    const checkRing = new THREE.Mesh(checkRingGeo, copperTipMat);
    checkRing.position.set(0.12, 0, 0);
    screwGroup.add(checkRing);

    // Rear Translucent Hydraulic Injection Cylinder + Moving Piston + Screw Drive Motor
    const hydCylGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 1.05, 24),
      hydraulicOilMat
    );
    hydCylGlass.rotation.z = Math.PI / 2;
    hydCylGlass.position.set(5.05, 0, 0);
    injUnitGroup.add(hydCylGlass);

    const hydPiston = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.39, 0.14, 24),
      machinedSteelMat
    );
    hydPiston.rotation.z = Math.PI / 2;
    injUnitGroup.add(hydPiston);

    const hydMotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.3, 0.62, 20),
      creamCoverMat
    );
    hydMotor.rotation.z = Math.PI / 2;
    hydMotor.position.set(5.88, 0, 0);
    injUnitGroup.add(hydMotor);

    // Curved hydraulic hoses connecting motor/cylinder to rear base block
    [-0.18, 0.18].forEach((hz) => {
      const hCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(5.85, -0.22, hz),
        new THREE.Vector3(5.6, -0.95, hz * 2.2),
        new THREE.Vector3(4.5, -1.18, 0.85),
      ]);
      const hMesh = new THREE.Mesh(
        new THREE.TubeGeometry(hCurve, 18, 0.04, 8, false),
        hoseBlackMat
      );
      injUnitGroup.add(hMesh);
    });

    // =========================================================================
    // KINEMATICS & ANIMATION UPDATE
    // =========================================================================
    let frameId = 0;
    let lastTime = performance.now();
    let camTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let syncTimer = 0;
    let screwRotRad = 0;

    function updateToggleArm(
      mesh: THREE.Mesh,
      ax: number,
      ay: number,
      bx: number,
      by: number
    ) {
      mesh.position.set((ax + bx) / 2, (ay + by) / 2, 0);
      mesh.rotation.z = Math.atan2(by - ay, bx - ax);
    }

    function applySceneFromState(
      phase: ReturnType<typeof evaluateCyclePhase>,
      deltaSec: number,
      nowMs: number
    ) {
      const st = stateRef.current;
      const poly = POLYMERS[st.polymerId];

      // 1. Display mode visibility (Full Cutaway Press vs Closed Press vs HotRunner Focus)
      const showPress = st.displayMode !== 'hotrunner_only';
      pressGroup.visible = showPress;
      closedHoodGroup.visible = st.displayMode === 'press_closed';
      movingMoldGroup.visible = st.displayMode !== 'hotrunner_only';
      cavityBlock.visible = st.displayMode !== 'hotrunner_only';
      cavityEdges.visible = st.displayMode !== 'hotrunner_only';

      // Mold & HotRunner plate transparency
      const ghostOp = st.moldTransparent ? 0.18 : 0.78;
      moldFixedMat.opacity = ghostOp;
      moldMovingMat.opacity = st.moldTransparent ? 0.22 : 0.82;
      manifoldPlateMat.opacity = st.moldTransparent ? 0.2 : 0.85;

      // 2. Polymer shader uniforms & pellet tint
      flowUniforms.uFillProgress.value = phase.fillProgress;
      flowUniforms.uCoolFactor.value = phase.coolFactor;
      flowUniforms.uSequential.value = st.mode === 'sequential' ? 1.0 : 0.0;
      flowUniforms.uColdColor.value.setHex(poly.colorHex);
      pelletMat.color.setHex(poly.pelletColorHex);

      // 3. Moving platen, mold core, and toggle linkage kinematics
      const platenClosedX = -1.38;
      const openStroke = 1.68;
      const movingPlatenX = platenClosedX - phase.moldOpenFactor * openStroke;
      movingPlaten.position.x = movingPlatenX;
      movingMoldGroup.position.x = -phase.moldOpenFactor * openStroke;

      // 5-point Toggle link solver between tailstock (-4.95) and moving platen (movingPlatenX - 0.22)
      const xAnchor = -4.95;
      const xPlat = movingPlatenX - 0.22;
      const span = Math.max(0.6, xPlat - xAnchor);
      const halfSpan = Math.min(armLen * 0.995, span / 2);
      const elbowOffset = Math.sqrt(Math.max(0.002, armLen * armLen - halfSpan * halfSpan));
      const xMid = (xAnchor + xPlat) / 2;

      updateToggleArm(toggleRearTop, xAnchor, MACHINE_Y + 0.36, xMid, MACHINE_Y + 0.36 + elbowOffset);
      updateToggleArm(toggleFrontTop, xMid, MACHINE_Y + 0.36 + elbowOffset, xPlat, MACHINE_Y + 0.36);
      updateToggleArm(toggleRearBot, xAnchor, MACHINE_Y - 0.36, xMid, MACHINE_Y - 0.36 - elbowOffset);
      updateToggleArm(toggleFrontBot, xMid, MACHINE_Y - 0.36 - elbowOffset, xPlat, MACHINE_Y - 0.36);
      crossHead.position.x = xMid - 0.28;
      clampRod.position.x = xMid - 1.15;

      // 4. Ejection & bumper demolding
      ejectorGroup.position.x = phase.ejectFactor * 0.42;
      if (phase.id === 'open' || phase.id === 'eject') {
        bumperGroup.position.x =
          -phase.moldOpenFactor * (openStroke * 0.55) - phase.ejectFactor * 0.52;
      } else {
        bumperGroup.position.x = 0;
      }
      bumperMesh.visible = phase.fillProgress > 0.005;

      // 5. HotRunner 5 Valve-Gate Nozzles & Moving Valve Pins
      HOTRUNNER_DROPS.forEach((_, idx) => {
        const isOpen = phase.activeGateIndices.includes(idx);
        nozzleRingMats[idx].emissiveIntensity = isOpen ? 1.8 : 0.06;
        nozzleRingMats[idx].color.setHex(isOpen ? 0xfb923c : 0x475569);
        // Retract valve pin (+X) when gate open; close flush at bumper outer skin when shut
        valvePinMeshes[idx].position.x =
          HOTRUNNER_DROPS[idx].tipX +
          (Math.max(0.45, 0.76 - HOTRUNNER_DROPS[idx].tipX) + 0.24) / 2 +
          (isOpen ? 0.16 : 0.005);
        gateJetMeshes[idx].visible = isOpen && phase.id === 'inject';
      });

      // 6. Cooling channels cyan glow
      internalCoolMat.emissiveIntensity =
        phase.id === 'cool_dose' ? 1.2 : phase.id === 'pack' ? 0.42 : 0.12;

      // 7. Reciprocating Screw, Ring Check Valve & Shot Cushion
      const screwFrontX = 2.12;
      const maxShotStroke = 0.68;
      const screwTipX = screwFrontX + phase.screwPos01 * maxShotStroke;
      screwGroup.position.x = screwTipX;
      if (phase.screwSpinning) {
        screwRotRad += deltaSec * 9.5 * st.speed;
      }
      screwGroup.rotation.x = screwRotRad;

      // Non-return check ring slides open (+0.07) while dosing, seals tight (0.14) while injecting
      checkRing.position.x = phase.ringValveSealed ? 0.15 : 0.07;

      // Melt cushion length ahead of screw tip (scale along X axis since geometry was rotated around Z)
      const cushionLen = Math.max(0.08, screwTipX - 1.98);
      meltCushion.scale.set(cushionLen, 1, 1);
      meltCushion.position.x = 1.98 + cushionLen / 2;

      // Hydraulic cylinder piston follows screw
      hydPiston.position.x = 4.65 + phase.screwPos01 * maxShotStroke;

      // Animate hopper pellets gently cascading strictly inside the throat, cone, and cylinder walls
      const timeSec = nowMs * 0.001;
      const pelletShift = phase.screwSpinning ? timeSec * 0.28 : 0;
      for (let i = 0; i < pelletCount; i++) {
        const s = pelletSeeds[i];
        const yNorm = (s.yBase - pelletShift + 1000) % 1;
        const y = 0.26 + yNorm * 1.42;
        let maxR = 0.125;
        if (y >= 0.52 && y < 1.22) {
          const coneT = (y - 0.52) / 0.7;
          maxR = 0.125 + coneT * (0.48 - 0.125);
        } else if (y >= 1.22) {
          maxR = 0.48;
        }
        const radius = Math.min(maxR, s.radial01 * maxR);
        const angle = s.ang + (phase.screwSpinning ? timeSec * 1.2 : 0);
        _tempPos.set(4.25 + Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        _tempMatrix.compose(_tempPos, _tempQuat, _tempScale);
        pelletInst.setMatrixAt(i, _tempMatrix);
      }
      pelletInst.instanceMatrix.needsUpdate = true;
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const s = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (s === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick(now: number) {
      const delta = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const st = stateRef.current;
      if (st.playing) {
        st.progress = (st.progress + (delta * st.speed) / 13.5) % 1;
        syncTimer += delta;
        if (syncTimer >= 0.06) {
          syncTimer = 0;
          setProgress(st.progress);
        }
      }

      const phase = evaluateCyclePhase(st.progress, st.mode);
      applySceneFromState(phase, delta, now);

      if (camTransition) {
        const factor = 1 - Math.exp(-7 * delta);
        camera.position.lerp(camTransition.pos, factor);
        controls.target.lerp(camTransition.target, factor);
        if (
          camera.position.distanceTo(camTransition.pos) < 0.03 &&
          controls.target.distanceTo(camTransition.target) < 0.03
        ) {
          camera.position.copy(camTransition.pos);
          controls.target.copy(camTransition.target);
          camTransition = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    controls.addEventListener('start', () => {
      camTransition = null;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    frameId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 900;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    sceneApiRef.current = {
      setProgress: (val: number) => {
        stateRef.current.progress = val;
        setProgress(val);
      },
      triggerCamera: (preset: CameraPreset) => {
        if (preset === 'iso') {
          _camPosTarget.set(5.4, 4.1, 8.6);
          _camLookTarget.set(0.25, MACHINE_Y - 0.1, 0);
        } else if (preset === 'hotrunner') {
          _camPosTarget.set(-3.4, 2.55, 3.85);
          _camLookTarget.set(0.22, MACHINE_Y, 0);
        } else if (preset === 'screw') {
          _camPosTarget.set(4.1, 2.85, 3.45);
          _camLookTarget.set(3.55, MACHINE_Y + 0.1, 0);
        } else {
          _camPosTarget.set(-4.2, 2.95, 4.8);
          _camLookTarget.set(-2.3, MACHINE_Y, 0);
        }
        camTransition = {
          pos: _camPosTarget.clone(),
          target: _camLookTarget.clone(),
        };
      },
    };

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      controls.dispose();
      disposeTree(rootGroup);
      floorMat.dispose();
      gridTex.dispose();
      hmiMat.dispose();
      hmiTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      sceneApiRef.current = null;
    };
  }, []);

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
      <div className="relative w-full h-[calc(100dvh-132px)] min-h-[560px] sm:min-h-[640px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
        {/* Isolated 3D WebGL mount */}
        <div ref={canvasMountRef} className="w-full h-full" />

        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950 text-slate-200 text-sm">
            {webglError}
          </div>
        )}

        {/* Top-Left Process & Machine Telemetry Readout */}
        <div
          className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 rounded-xl border border-white/15 px-3.5 py-2.5 sm:px-4 sm:py-3 text-white max-w-[calc(100%-24px)] sm:max-w-[460px]"
          style={{ backgroundColor: 'rgba(11, 19, 34, 0.92)' }}
        >
          <p className="text-[11px] text-sky-400 font-semibold">
            Simulation presse 3D · Bloc Chaud HotRunner (5 Buses)
          </p>
          <h1 className="text-sm font-extrabold mt-0.5 leading-snug">{phaseInfo.label}</h1>
          <p className="text-[11px] text-slate-300 mt-1 leading-snug">{phaseInfo.pedagogyNote}</p>

          <div className="mt-2 grid grid-cols-4 gap-2 text-xs font-mono tabular-nums border-t border-white/10 pt-2">
            <div>
              <span className="block text-[10px] text-slate-400 font-sans">Cycle</span>
              <span className="text-sky-300 font-bold">
                {(progress * polymer.cycleSec).toFixed(1)}s
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400 font-sans">Pression</span>
              <span className="text-orange-300 font-bold">{currentPressureBar} bar</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400 font-sans">Tonnage</span>
              <span className="text-slate-100 font-bold">{currentClampT} T</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-400 font-sans">Clapet Vis</span>
              <span
                className={
                  phaseInfo.ringValveSealed
                    ? 'text-orange-300 font-bold'
                    : 'text-emerald-300 font-bold'
                }
              >
                {phaseInfo.ringValveSealed ? 'Fermé' : 'Ouvert'}
              </span>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-300 font-mono">
              Pointeaux :{' '}
              <strong className="text-white">
                {phaseInfo.activeGateIndices.length > 0
                  ? phaseInfo.activeGateIndices.map((i) => `#${i + 1}`).join(' ')
                  : 'Obturés'}
              </strong>
            </span>
            {mode === 'sequential' ? (
              <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                <Sparkles className="w-3 h-3" />
                0 ligne soudure
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-rose-300 font-semibold">
                <ShieldAlert className="w-3 h-3" />4 lignes soudure
              </span>
            )}
          </div>
        </div>

        {/* Collapsible Unified Bottom Control Dock */}
        <div
          className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(1020px,95%)] transition-transform duration-200"
          style={{
            transform: hudCollapsed
              ? 'translate(-50%, calc(100% - 34px))'
              : 'translate(-50%, 0)',
          }}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setHudCollapsed((c) => !c)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-lg border border-b-0 border-white/15 text-[11px] font-semibold text-slate-200 cursor-pointer"
              style={{ backgroundColor: 'rgba(11, 19, 34, 0.94)' }}
            >
              {hudCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Afficher les contrôles</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Masquer les contrôles</span>
                </>
              )}
            </button>
          </div>

          <div
            className="rounded-xl border border-white/15 p-3 sm:p-3.5 text-white space-y-2.5 max-h-[45dvh] overflow-y-auto"
            style={{ backgroundColor: 'rgba(11, 19, 34, 0.94)' }}
          >
            {/* Row 1: Playback, Speed, Cycle Scrub & Phase Jump Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{playing ? 'Pause' : 'Lecture'}</span>
              </button>

              <div className="flex items-center gap-1 p-0.5 bg-slate-800 rounded-md">
                {([0.5, 1, 2] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`px-2 py-1 text-[11px] font-mono font-bold rounded cursor-pointer ${
                      speed === sp
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                <input
                  type="range"
                  min={0}
                  max={0.999}
                  step={0.004}
                  value={progress}
                  onChange={(e) => {
                    setPlaying(false);
                    sceneApiRef.current?.setProgress(Number(e.target.value));
                  }}
                  className="w-full accent-orange-500 cursor-pointer"
                />
                <span className="text-xs font-mono tabular-nums text-slate-200 w-9 text-right">
                  {Math.round(progress * 100)}%
                </span>
              </div>

              {/* Direct phase jump shortcuts */}
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { label: '1. Ferm.', p: 0.07 },
                    { label: '2. Inject.', p: 0.32 },
                    { label: '3. Maintien', p: 0.55 },
                    { label: '4. Dosage', p: 0.72 },
                    { label: '5. Ouvert.', p: 0.87 },
                    { label: '6. Éject.', p: 0.96 },
                  ] as const
                ).map((step) => (
                  <button
                    key={step.label}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      sceneApiRef.current?.setProgress(step.p);
                    }}
                    className="px-2 py-1 text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded border border-white/10 cursor-pointer whitespace-nowrap"
                  >
                    {step.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 2: Machine Display Mode + HotRunner Gating Mode */}
            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1 p-0.5 bg-slate-800 rounded-md">
                <button
                  type="button"
                  onClick={() => setDisplayMode('press_cutaway')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer whitespace-nowrap ${
                    displayMode === 'press_cutaway'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span>Presse en coupe</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('press_closed')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer whitespace-nowrap ${
                    displayMode === 'press_closed'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Capot fermé
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDisplayMode('hotrunner_only');
                    sceneApiRef.current?.triggerCamera('hotrunner');
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer whitespace-nowrap ${
                    displayMode === 'hotrunner_only'
                      ? 'bg-amber-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  <span>Focus Bloc Chaud</span>
                </button>
              </div>

              <div className="flex items-center gap-1 p-0.5 bg-slate-800 rounded-md">
                <button
                  type="button"
                  onClick={() => setMode('sequential')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer whitespace-nowrap ${
                    mode === 'sequential'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Cascade Séquentielle
                </button>
                <button
                  type="button"
                  onClick={() => setMode('simultaneous')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer whitespace-nowrap ${
                    mode === 'simultaneous'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Simultanée (Soudures)
                </button>
              </div>
            </div>

            {/* Row 3: Polymer, Transparency Toggle, Camera Views */}
            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={polymerId}
                  onChange={(e) => setPolymerId(e.target.value as PolymerId)}
                  className="bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-100 rounded-md px-2.5 py-1 cursor-pointer focus:outline-none focus:border-sky-500"
                >
                  {Object.values(POLYMERS).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} ({p.meltTempC} °C)
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setMoldTransparent((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer whitespace-nowrap ${
                    moldTransparent
                      ? 'border-sky-500 bg-sky-600/25 text-sky-200'
                      : 'border-white/10 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{moldTransparent ? 'Bloc chaud & moule verre' : 'Acier usiné'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { id: 'iso', label: 'Presse complète' },
                    { id: 'hotrunner', label: 'Bloc Chaud & Buses' },
                    { id: 'screw', label: 'Vis / Fourreau' },
                    { id: 'clamp', label: 'Genouillère / Éjection' },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => sceneApiRef.current?.triggerCamera(cam.id)}
                    className="px-2.5 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {cam.label}
                  </button>
                ))}
                <button
                  type="button"
                  title="Réinitialiser vue"
                  onClick={() => {
                    setDisplayMode('press_cutaway');
                    sceneApiRef.current?.triggerCamera('iso');
                    sceneApiRef.current?.setProgress(0.24);
                    setPlaying(true);
                  }}
                  className="p-1.5 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
