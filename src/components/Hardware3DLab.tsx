import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Cpu,
  Eye,
  EyeOff,
  Focus,
  HardDrive,
  Layers,
  Lightbulb,
  Monitor,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  Tag
} from 'lucide-react';
import {
  HARDWARE_BY_ID,
  HARDWARE_CATALOG,
  HARDWARE_CATEGORY_OPTIONS,
  type HardwareCategory,
  type HardwareItemSpec
} from '../data/hardwareCatalog.ts';
import { createHardwareTextures } from '../lib/hardware3d/textures.ts';
import { createHardwareMaterials } from '../lib/hardware3d/materials.ts';
import { buildInternalHardwareAssembly } from '../lib/hardware3d/buildersInternal.ts';
import { buildExternalHardwareAssembly } from '../lib/hardware3d/buildersExternal.ts';
import type {
  BuiltHardwareEntry,
  HardwareAnimationHandles
} from '../lib/hardware3d/types.ts';

export type SceneMode = 'internal' | 'external' | 'solo';

interface Hardware3DLabProps {
  initialTopicFilter?: number | null;
}

const _projVec = new THREE.Vector3();
const _targetWorldPos = new THREE.Vector3();
const _box = new THREE.Box3();
const _boxCenter = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function Hardware3DLab({ initialTopicFilter }: Hardware3DLabProps) {
  const [sceneMode, setSceneMode] = useState<SceneMode>(() => {
    if (initialTopicFilter && initialTopicFilter >= 2 && initialTopicFilter <= 4) {
      return 'external';
    }
    return 'internal';
  });
  const [categoryFilter, setCategoryFilter] = useState<'all' | HardwareCategory>(() => {
    if (initialTopicFilter === 2) return 'input';
    if (initialTopicFilter === 3) return 'storage';
    if (initialTopicFilter === 4) return 'network';
    return 'all';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialTopicFilter === 2) return 'keyboard';
    if (initialTopicFilter === 3) return 'hdd';
    if (initialTopicFilter === 4) return 'router';
    return 'cpu';
  });
  const [activeSubPartId, setActiveSubPartId] = useState<string | null>(null);
  const [explodePercent, setExplodePercent] = useState<number>(70);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const selectedSpec: HardwareItemSpec =
    HARDWARE_BY_ID[selectedId] || HARDWARE_CATALOG[0];

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HARDWARE_CATALOG.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortLabel.toLowerCase().includes(q) ||
        item.syllabusCodes.some((c) => c.includes(q)) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  // DOM Refs for isolated WebGL canvas + zero-React-render label positioning
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const mainLabelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const subLabelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Mutable state synced to the Three.js animation loop without tearing down WebGL
  const stateRef = useRef({
    sceneMode,
    selectedId,
    activeSubPartId,
    explodeFactor: explodePercent / 100,
    showLabels,
    autoRotate
  });
  stateRef.current = {
    sceneMode,
    selectedId,
    activeSubPartId,
    explodeFactor: explodePercent / 100,
    showLabels,
    autoRotate
  };

  // Three.js scene controller refs for imperative fly-to / reset actions
  const threeCtrlRef = useRef<{
    applyModeAndSelection: (
      mode: SceneMode,
      itemId: string,
      flyCamera: boolean
    ) => void;
    resetView: (mode: SceneMode) => void;
    flyToSubPart: (subId: string) => void;
  } | null>(null);

  // Sync external initialTopicFilter if changed via "Explore in 3D Hardware Lab"
  useEffect(() => {
    if (!initialTopicFilter) return;
    if (initialTopicFilter === 1) {
      setSceneMode('internal');
      setCategoryFilter('internal');
      setSelectedId('cpu');
    } else if (initialTopicFilter === 2) {
      setSceneMode('external');
      setCategoryFilter('input');
      setSelectedId('monitor');
    } else if (initialTopicFilter === 3) {
      setSceneMode('external');
      setCategoryFilter('storage');
      setSelectedId('optical_disc');
    } else if (initialTopicFilter === 4) {
      setSceneMode('external');
      setCategoryFilter('network');
      setSelectedId('router');
    }
  }, [initialTopicFilter]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    const isSoftwareGl = detectSoftwareWebGL();
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance'
      });
    } catch {
      setWebglError(
        'WebGL 3D acceleration could not initialise in this browser. You can still inspect the full Cambridge 0417 hardware syllabus notes on the right.'
      );
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(mount.clientWidth || 800, mount.clientHeight || 520);

    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.outline = 'none';
    renderer.domElement.style.touchAction = 'none';
    mount.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context temporarily paused. Restoring...');
    };
    const handleContextRestored = () => {
      setWebglError(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      handleContextRestored
    );

    // Scene, Fog & Procedural RoomEnvironment
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a211f);
    scene.fog = new THREE.FogExp2(0x0a211f, 0.014);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera & OrbitControls
    const width = mount.clientWidth || 800;
    const height = mount.clientHeight || 520;
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
    camera.position.set(-0.9, 2.45, 5.15);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.0;
    controls.maxDistance = 22;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0.05, 1.38, 0.05);

    // 4-Point Studio Lighting + RectAreaLight softboxes on GPU
    const hemiLight = new THREE.HemisphereLight(0xbef7ee, 0x183c38, 1.25);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e2, 2.6);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.45);
    rimLight.position.set(-6, 5, -6);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x7ff5e3, 1.1);
    fillLight.position.set(-5, 3, 5);
    scene.add(fillLight);

    const frontBounceLight = new THREE.DirectionalLight(0xa7f3d0, 0.7);
    frontBounceLight.position.set(0.5, 2.2, 7.5);
    scene.add(frontBounceLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xd7f9f4, 2.4, 5, 2.5);
      softbox.position.set(0, 5.5, 2.5);
      softbox.lookAt(0, 0.5, 0);
      scene.add(softbox);
    }

    // Procedural textures & materials
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const textures = createHardwareTextures(maxAniso);
    const mats = createHardwareMaterials(textures, isSoftwareGl);

    // Studio Workbench Floor & Solo Pedestal Plinth
    const benchFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      mats.studioBench
    );
    benchFloor.rotation.x = -Math.PI / 2;
    benchFloor.position.y = 0;
    benchFloor.receiveShadow = true;
    scene.add(benchFloor);

    const soloPlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.65, 0.04, 48),
      mats.obsidianChassis
    );
    soloPlinth.position.y = -0.01;
    soloPlinth.receiveShadow = true;
    scene.add(soloPlinth);

    const plinthRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.015, 10, 48),
      mats.ledTeal
    );
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = 0.01;
    scene.add(plinthRing);

    // Build Internal & External 3D Hardware Assemblies
    const clickableMeshes: THREE.Object3D[] = [];
    const anim: HardwareAnimationHandles = {
      fans: [],
      hddPlatter: null,
      hddArm: null,
      opticalDiscSpin: null,
      opticalTray: null,
      scannerBar: null,
      printer3dHead: null,
      plotterCarriage: null,
      actuatorPiston: null,
      barcodeBeam: null,
      temperedGlassPanel: null
    };

    const internalBuilt = buildInternalHardwareAssembly(
      mats,
      clickableMeshes,
      anim
    );
    const externalBuilt = buildExternalHardwareAssembly(
      mats,
      clickableMeshes,
      anim
    );

    scene.add(internalBuilt.root);
    scene.add(externalBuilt.root);

    const allEntries: BuiltHardwareEntry[] = [
      ...internalBuilt.entries,
      ...externalBuilt.entries
    ];
    const entryById = new Map<string, BuiltHardwareEntry>();
    const initialRotById = new Map<string, THREE.Euler>();
    allEntries.forEach((e) => {
      entryById.set(e.id, e);
      initialRotById.set(e.id, e.group.rotation.clone());
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth camera fly-to targets (cancelled immediately if user grabs OrbitControls)
    const camGoalPos = new THREE.Vector3(-0.9, 2.45, 5.15);
    const orbitGoalTarget = new THREE.Vector3(0.05, 1.38, 0.05);
    let camTransitionActive = false;

    const handleControlStart = () => {
      camTransitionActive = false;
    };
    controls.addEventListener('start', handleControlStart);

    const setCameraGoal = (
      pos: [number, number, number],
      target: [number, number, number]
    ) => {
      camGoalPos.set(pos[0], pos[1], pos[2]);
      orbitGoalTarget.set(target[0], target[1], target[2]);
      camTransitionActive = true;
    };

    const getAspectZoomMultiplier = () => {
      const aspect = camera.aspect || 1;
      return aspect < 1 ? 1 / Math.max(aspect, 0.56) : 1;
    };

    const frameBoxToCamera = (
      box: THREE.Box3,
      dir: [number, number, number],
      padding = 1.32
    ) => {
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const radius = Math.max(size.length() * 0.5, 0.35);
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const aspect = Math.max(camera.aspect || 1, 0.5);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
      const halfFov = Math.min(vFov / 2, hFov / 2);
      const distance = Math.max(1.35, (radius / Math.sin(halfFov)) * padding);

      const dirVec = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
      setCameraGoal(
        [
          center.x + dirVec.x * distance,
          center.y + dirVec.y * distance,
          center.z + dirVec.z * distance
        ],
        [center.x, center.y, center.z]
      );
    };

    const setContactShadowsVisible = (
      group: THREE.Object3D,
      visible: boolean
    ) => {
      group.traverse((child) => {
        if (child.userData.noShadow && child !== anim.temperedGlassPanel) {
          child.visible = visible;
        }
      });
    };

    let hasAppliedInitialMount = false;

    const applyModeAndSelection = (
      mode: SceneMode,
      itemId: string,
      flyCamera: boolean
    ) => {
      const targetSpec = HARDWARE_BY_ID[itemId];
      const aspectZoom = getAspectZoomMultiplier();

      if (mode === 'internal') {
        internalBuilt.root.visible = true;
        internalBuilt.chassisGroup.visible = true;
        externalBuilt.root.visible = false;
        soloPlinth.visible = false;
        plinthRing.visible = false;

        internalBuilt.entries.forEach((entry) => {
          entry.group.visible = true;
          entry.group.scale.setScalar(1);
          setContactShadowsVisible(entry.group, true);
          const origRot = initialRotById.get(entry.id);
          if (origRot) entry.group.rotation.copy(origRot);
        });

        if (flyCamera) {
          if (
            hasAppliedInitialMount &&
            targetSpec &&
            targetSpec.group === 'internal'
          ) {
            const e = entryById.get(itemId);
            if (e) {
              const exp = stateRef.current.explodeFactor;
              const focusX = e.assembledPos.x + e.explodedOffset.x * exp;
              const focusY = e.assembledPos.y + e.explodedOffset.y * exp;
              const focusZ = e.assembledPos.z + e.explodedOffset.z * exp;
              if (itemId === 'motherboard') {
                // Frame motherboard cleanly from front-left so drive column and front cards never block it
                setCameraGoal(
                  [
                    focusX - 0.35 * aspectZoom,
                    focusY + 0.3 * aspectZoom,
                    focusZ + 2.85 * aspectZoom
                  ],
                  [focusX, focusY, focusZ]
                );
              } else {
                setCameraGoal(
                  [
                    focusX + 1.55 * aspectZoom,
                    focusY + 0.85 * aspectZoom,
                    focusZ + 2.35 * aspectZoom
                  ],
                  [focusX, focusY, focusZ]
                );
              }
            }
          } else {
            setCameraGoal(
              [-0.95 * aspectZoom, 2.45 * aspectZoom, 5.15 * aspectZoom],
              [0.05, 1.38, 0.05]
            );
          }
        }
      } else if (mode === 'external') {
        internalBuilt.root.visible = false;
        externalBuilt.root.visible = true;
        soloPlinth.visible = false;
        plinthRing.visible = false;

        externalBuilt.entries.forEach((entry) => {
          entry.group.visible = true;
          entry.group.scale.setScalar(1);
          setContactShadowsVisible(entry.group, true);
          entry.group.position.copy(entry.assembledPos);
          const origRot = initialRotById.get(entry.id);
          if (origRot) entry.group.rotation.copy(origRot);
        });

        if (flyCamera) {
          const e = entryById.get(itemId);
          if (e && targetSpec?.group === 'external') {
            setCameraGoal(
              [
                e.assembledPos.x + 1.65 * aspectZoom,
                e.assembledPos.y + 1.45 * aspectZoom,
                e.assembledPos.z + 2.35 * aspectZoom
              ],
              [e.assembledPos.x, e.assembledPos.y + 0.25, e.assembledPos.z]
            );
          } else {
            setCameraGoal(
              [1.2 * aspectZoom, 5.4 * aspectZoom, 7.8 * aspectZoom],
              [1.0, 0.35, -0.3]
            );
          }
        }
      } else {
        // SOLO 360° CLOSE-UP MODE
        internalBuilt.root.visible = targetSpec?.group === 'internal';
        internalBuilt.chassisGroup.visible = false;
        externalBuilt.root.visible = targetSpec?.group === 'external';
        soloPlinth.visible = true;
        plinthRing.visible = true;

        allEntries.forEach((entry) => {
          const isMatch = entry.id === itemId;
          entry.group.visible = isMatch;
          if (isMatch && targetSpec) {
            setContactShadowsVisible(entry.group, false);
            entry.group.position.set(0, 0, 0);
            entry.group.rotation.set(0, 0, 0);
            entry.group.scale.setScalar(targetSpec.soloScale);
            entry.group.updateMatrixWorld(true);
            _box.setFromObject(entry.group);
            _box.getCenter(_boxCenter);
            entry.group.position.set(
              -_boxCenter.x,
              0.02 - _box.min.y,
              -_boxCenter.z
            );
            entry.group.updateMatrixWorld(true);
            _box.setFromObject(entry.group);

            if (flyCamera) {
              const [cx, cy, cz] = targetSpec.cameraOffset;
              frameBoxToCamera(_box, [cx, Math.max(cy * 0.72, 0.6), cz], 1.28);
            }
          }
        });
      }
      hasAppliedInitialMount = true;
    };

    const resetView = (mode: SceneMode) => {
      const aspectZoom = getAspectZoomMultiplier();
      if (mode === 'internal') {
        setCameraGoal(
          [-0.95 * aspectZoom, 2.45 * aspectZoom, 5.15 * aspectZoom],
          [0.05, 1.38, 0.05]
        );
      } else if (mode === 'external') {
        setCameraGoal(
          [1.2 * aspectZoom, 5.6 * aspectZoom, 8.2 * aspectZoom],
          [1.1, 0.3, -0.3]
        );
      } else {
        applyModeAndSelection('solo', stateRef.current.selectedId, true);
      }
    };

    const flyToSubPart = (subId: string) => {
      const e = entryById.get(stateRef.current.selectedId);
      if (!e) return;
      const sub = e.subAnchors.find((s) => s.id === subId);
      if (!sub) return;
      const aspectZoom = getAspectZoomMultiplier();
      sub.anchor.getWorldPosition(_targetWorldPos);
      setCameraGoal(
        [
          _targetWorldPos.x + 1.15 * aspectZoom,
          _targetWorldPos.y + 0.78 * aspectZoom,
          _targetWorldPos.z + 1.35 * aspectZoom
        ],
        [_targetWorldPos.x, _targetWorldPos.y, _targetWorldPos.z]
      );
    };

    threeCtrlRef.current = {
      applyModeAndSelection,
      resetView,
      flyToSubPart
    };

    // Initialise starting mode cleanly (overview in Internal PC, or focused topic item)
    applyModeAndSelection(stateRef.current.sceneMode, stateRef.current.selectedId, true);

    // Raycasting for direct 3D click & hover
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastMoveCheck = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      if (dist > 6) return; // Dragged to orbit; ignore click

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const visibleHit = hits.find((h) => {
        let cur: THREE.Object3D | null = h.object;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return Boolean(h.object.userData.hardwareId);
      });

      if (visibleHit) {
        const hitId = visibleHit.object.userData.hardwareId as string;
        setSelectedId(hitId);
        setActiveSubPartId(null);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveCheck < 60) return;
      lastMoveCheck = now;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const hasHit = hits.some((h) => {
        let cur: THREE.Object3D | null = h.object;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return Boolean(h.object.userData.hardwareId);
      });
      renderer.domElement.style.cursor = hasHit ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // ResizeObserver for crisp responsive aspect ratio
    const resizeObserver = new ResizeObserver(() => {
      if (!mount) return;
      const w = mount.clientWidth || 800;
      const h = mount.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(mount);

    // Animation & Label Projection Loop (zero GC allocations)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const projectToDom = (
      worldObj: THREE.Object3D,
      btn: HTMLButtonElement | null,
      viewW: number,
      viewH: number
    ) => {
      if (!btn) return;
      worldObj.getWorldPosition(_projVec);
      _projVec.project(camera);
      if (_projVec.z > 1 || _projVec.z < -1) {
        btn.style.opacity = '0';
        btn.style.pointerEvents = 'none';
        return;
      }
      const x = ((_projVec.x + 1) / 2) * viewW;
      const y = ((-_projVec.y + 1) / 2) * viewH;
      if (x < -40 || x > viewW + 40 || y < -20 || y > viewH + 20) {
        btn.style.opacity = '0';
        btn.style.pointerEvents = 'none';
        return;
      }
      btn.style.opacity = '1';
      btn.style.pointerEvents = 'auto';
      btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    };

    const tick = () => {
      if (disposed) return;
      const rawDelta = clock.getDelta();
      const delta = Math.min(rawDelta, 0.05);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      // 1. Hardware micro-animations
      anim.fans.forEach((rotor) => {
        rotor.rotation.y += delta * 7.5;
      });
      if (anim.hddPlatter) {
        anim.hddPlatter.rotation.y += delta * 5.2;
      }
      if (anim.hddArm) {
        anim.hddArm.rotation.y = 0.42 + Math.sin(elapsed * 2.4) * 0.14;
      }
      if (anim.opticalDiscSpin) {
        anim.opticalDiscSpin.rotation.y += delta * 3.8;
      }
      if (anim.opticalTray) {
        const trayOut = st.sceneMode === 'internal' ? 0.26 + st.explodeFactor * 0.22 : 0.42;
        anim.opticalTray.position.x = THREE.MathUtils.damp(
          anim.opticalTray.position.x,
          trayOut,
          6,
          delta
        );
      }
      if (anim.scannerBar) {
        anim.scannerBar.position.z = Math.sin(elapsed * 1.4) * 0.36;
      }
      if (anim.printer3dHead) {
        anim.printer3dHead.position.x = Math.sin(elapsed * 1.8) * 0.24;
        anim.printer3dHead.position.y = 0.62 + Math.sin(elapsed * 0.6) * 0.06;
      }
      if (anim.plotterCarriage) {
        anim.plotterCarriage.position.x = Math.sin(elapsed * 1.3) * 0.42;
      }
      if (anim.actuatorPiston) {
        anim.actuatorPiston.position.x = 0.42 + Math.sin(elapsed * 1.6) * 0.14;
      }
      if (anim.barcodeBeam) {
        anim.barcodeBeam.scale.x = 0.92 + Math.sin(elapsed * 6) * 0.08;
      }

      // 2. Smooth Exploded View & Tempered Glass Panel Slide (Internal PC Mode)
      if (st.sceneMode === 'internal') {
        internalBuilt.entries.forEach((entry) => {
          const tx = entry.assembledPos.x + entry.explodedOffset.x * st.explodeFactor;
          const ty = entry.assembledPos.y + entry.explodedOffset.y * st.explodeFactor;
          const tz = entry.assembledPos.z + entry.explodedOffset.z * st.explodeFactor;
          entry.group.position.x = THREE.MathUtils.damp(entry.group.position.x, tx, 7, delta);
          entry.group.position.y = THREE.MathUtils.damp(entry.group.position.y, ty, 7, delta);
          entry.group.position.z = THREE.MathUtils.damp(entry.group.position.z, tz, 7, delta);
        });

        if (anim.temperedGlassPanel) {
          const glassZ = 0.72 + st.explodeFactor * 1.65;
          anim.temperedGlassPanel.position.z = THREE.MathUtils.damp(
            anim.temperedGlassPanel.position.z,
            glassZ,
            7,
            delta
          );
          anim.temperedGlassPanel.visible = st.explodeFactor < 0.25;
        }
      }

      // 3. Smooth Camera Fly-To Transitions
      if (camTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camGoalPos.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camGoalPos.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camGoalPos.z, 5.5, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, orbitGoalTarget.x, 5.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, orbitGoalTarget.y, 5.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, orbitGoalTarget.z, 5.5, delta);

        if (
          camera.position.distanceTo(camGoalPos) < 0.02 &&
          controls.target.distanceTo(orbitGoalTarget) < 0.02
        ) {
          camTransitionActive = false;
        }
      }

      controls.autoRotate = st.autoRotate && !isSoftwareGl;
      controls.autoRotateSpeed = 1.4;
      controls.update();

      renderer.render(scene, camera);

      // 4. Update floating 3D DOM Label projections
      const vw = mount.clientWidth || 800;
      const vh = mount.clientHeight || 560;
      if (st.showLabels) {
        if (st.sceneMode === 'solo') {
          const activeEntry = entryById.get(st.selectedId);
          if (activeEntry) {
            activeEntry.subAnchors.forEach((sub) => {
              projectToDom(sub.anchor, subLabelRefs.current[sub.id] || null, vw, vh);
            });
          }
        } else {
          const list =
            st.sceneMode === 'internal'
              ? internalBuilt.entries
              : externalBuilt.entries;
          list.forEach((entry) => {
            projectToDom(entry.anchor, mainLabelRefs.current[entry.id] || null, vw, vh);
          });
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored
      );

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
      });
      mats.dispose();
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Trigger Three.js scene mode / item focus transitions when user changes mode or selection
  const firstEffectRunRef = useRef(true);
  useEffect(() => {
    if (firstEffectRunRef.current) {
      firstEffectRunRef.current = false;
      return;
    }
    threeCtrlRef.current?.applyModeAndSelection(sceneMode, selectedId, true);
  }, [sceneMode, selectedId]);

  function handleSelectHardware(item: HardwareItemSpec) {
    setSelectedId(item.id);
    setActiveSubPartId(null);
    if (item.id === 'motherboard' && explodePercent < 70) {
      setExplodePercent(70);
    }
    if (sceneMode !== 'solo') {
      const neededMode: SceneMode =
        item.group === 'internal' ? 'internal' : 'external';
      if (sceneMode !== neededMode) {
        setSceneMode(neededMode);
      }
    }
  }

  function handleSwitchMode(nextMode: SceneMode) {
    setActiveSubPartId(null);
    if (nextMode === 'internal' && selectedSpec.group !== 'internal') {
      setSelectedId('cpu');
    } else if (nextMode === 'external' && selectedSpec.group !== 'external') {
      setSelectedId('monitor');
    }
    setSceneMode(nextMode);
  }

  function handleCategoryClick(cat: 'all' | HardwareCategory) {
    setCategoryFilter(cat);
    if (cat === 'internal') {
      if (selectedSpec.group !== 'internal') setSelectedId('cpu');
      if (sceneMode === 'external') setSceneMode('internal');
    } else if (cat !== 'all') {
      const firstMatch = HARDWARE_CATALOG.find((h) => h.category === cat);
      if (firstMatch && selectedSpec.category !== cat) {
        setSelectedId(firstMatch.id);
      }
      if (sceneMode === 'internal') setSceneMode('external');
    }
  }

  const visibleMainPins = useMemo(() => {
    if (!showLabels || sceneMode === 'solo') return [];
    return HARDWARE_CATALOG.filter((item) => {
      if (sceneMode === 'internal') return item.group === 'internal';
      if (categoryFilter !== 'all' && categoryFilter !== 'internal') {
        return item.group === 'external' && item.category === categoryFilter;
      }
      return item.group === 'external';
    });
  }, [showLabels, sceneMode, categoryFilter]);

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-4 sm:py-6">
      {/* Two-Zone Hardware Simulation Layout: 3D Stage + Controls (left) + Syllabus Concept Deck (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT ZONE: UNOBSTRUCTED 3D HARDWARE VIEWPORT + DEDICATED CONTROL DOCK BELOW */}
        <div className="xl:col-span-8 flex flex-col gap-3">
          {/* Clean, Unobstructed 3D Viewport */}
          <div className="relative bg-[#0A211F] border border-[#1E4D48] rounded-2xl overflow-hidden h-[380px] sm:h-[520px] lg:h-[620px] flex flex-col">
            {/* Isolated WebGL Mount Container */}
            <div
              ref={canvasMountRef}
              className="absolute inset-0 w-full h-full"
              aria-label="Interactive 3D computer hardware scene"
            />

            {/* Projected 3D Labels Overlay (Updated via DOM refs, zero React re-renders) */}
            {showLabels && !webglError && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
                {sceneMode !== 'solo'
                  ? visibleMainPins.map((item) => {
                      const isSelected = item.id === selectedId;
                      return (
                        <button
                          key={item.id}
                          ref={(el) => {
                            mainLabelRefs.current[item.id] = el;
                          }}
                          type="button"
                          onClick={() => handleSelectHardware(item)}
                          style={{ opacity: 0 }}
                          className={`pointer-events-auto absolute top-0 left-0 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg border text-[10px] sm:text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1 sm:gap-1.5 shadow-md ${
                            isSelected
                              ? 'bg-[#14B8A6] text-[#041816] border-[#99F6E4] font-semibold z-20'
                              : 'bg-[#09201E]/92 text-[#E9F5F2] border-[#255A54] hover:border-[#38BDF8] hover:text-[#7DD3FC]'
                          }`}
                        >
                          <span
                            className={`font-mono text-[9px] sm:text-[10px] ${
                              isSelected ? 'text-[#052320]' : 'text-[#5EEAD4]'
                            }`}
                          >
                            {item.syllabusCodes[0]}
                          </span>
                          <span>{item.shortLabel}</span>
                        </button>
                      );
                    })
                  : selectedSpec.subParts.map((sub, idx) => {
                      const isSubActive = activeSubPartId === sub.id;
                      return (
                        <button
                          key={`${selectedSpec.id}-${sub.id}`}
                          ref={(el) => {
                            subLabelRefs.current[sub.id] = el;
                          }}
                          type="button"
                          onClick={() => {
                            setActiveSubPartId(sub.id);
                            threeCtrlRef.current?.flyToSubPart(sub.id);
                          }}
                          style={{ opacity: 0 }}
                          className={`pointer-events-auto absolute top-0 left-0 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg border text-[10px] sm:text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1 sm:gap-1.5 shadow-md ${
                            isSubActive
                              ? 'bg-[#38BDF8] text-[#051B29] border-[#BAE6FD] font-semibold z-20'
                              : 'bg-[#09201E]/95 text-[#E9F5F2] border-[#2B665F] hover:border-[#38BDF8]'
                          }`}
                        >
                          <span
                            className={`font-mono text-[9px] sm:text-[10px] ${
                              isSubActive ? 'text-[#051B29]' : 'text-[#5EEAD4]'
                            }`}
                          >
                            0{idx + 1}
                          </span>
                          <span>{sub.label}</span>
                        </button>
                      );
                    })}
              </div>
            )}

            {/* Compact Top Strip inside Viewport (zero center occlusion) */}
            <div className="relative z-10 pointer-events-none p-2.5 sm:p-4 flex items-start justify-between gap-2">
              <div className="pointer-events-auto bg-[#091D1B]/92 border border-[#1E4D48] rounded-xl px-3 py-2 max-w-[62%] sm:max-w-md">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px] text-[#98BEB6]">
                  <span className="font-mono font-semibold text-[#5EEAD4]">
                    {sceneMode === 'internal'
                      ? 'Internal PC (11)'
                      : sceneMode === 'external'
                        ? 'External Bench (23)'
                        : `360° Solo · ${selectedSpec.categoryLabel}`}
                  </span>
                  <span className="hidden sm:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden sm:inline">
                    Drag to orbit · Pinch/scroll to zoom
                  </span>
                </div>
                <h1 className="font-display text-sm sm:text-lg font-bold text-[#E9F5F2] mt-0.5 truncate">
                  {selectedSpec.name}
                </h1>
              </div>

              {sceneMode !== 'solo' ? (
                <button
                  type="button"
                  onClick={() => setSceneMode('solo')}
                  className="pointer-events-auto px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#14B8A6] hover:bg-[#0D9488] text-[#051B19] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
                >
                  <Focus className="w-3.5 h-3.5" />
                  <span>360° Zoom</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setSceneMode(
                      selectedSpec.group === 'internal' ? 'internal' : 'external'
                    )
                  }
                  className="pointer-events-auto px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#0E2927] hover:bg-[#153D39] border border-[#255A54] text-[#E9F5F2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-lg"
                >
                  <Layers className="w-3.5 h-3.5 text-[#5EEAD4]" />
                  <span>
                    Back to{' '}
                    {selectedSpec.group === 'internal' ? 'PC' : 'Bench'}
                  </span>
                </button>
              )}
            </div>

            {webglError && (
              <div className="relative z-20 m-auto max-w-md bg-[#0E2927] border border-[#255A54] rounded-2xl p-6 text-center space-y-2">
                <Cpu className="w-8 h-8 text-[#5EEAD4] mx-auto" />
                <div className="font-display font-semibold text-[#E9F5F2]">
                  3D Viewport Notice
                </div>
                <p className="text-xs text-[#98BEB6] leading-relaxed">
                  {webglError}
                </p>
              </div>
            )}
          </div>

          {/* Dedicated Non-Overlapping Control Dock Below the 3D Stage (No Swipe on Mobile) */}
          <div className="bg-[#0B2220] border border-[#1E4D48] rounded-2xl p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#98BEB6]">
                3D Stage Controls
              </span>
              <button
                type="button"
                onClick={() => setControlsCollapsed((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-[#091D1B] border border-[#1E4D48] text-[11px] font-medium text-[#98BEB6] hover:text-[#E9F5F2] flex items-center gap-1 cursor-pointer"
              >
                {controlsCollapsed ? (
                  <>
                    <ChevronDown className="w-3.5 h-3.5 text-[#5EEAD4]" />
                    <span>Show Controls</span>
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-3.5 h-3.5 text-[#5EEAD4]" />
                    <span>Hide Controls</span>
                  </>
                )}
              </button>
            </div>

            {!controlsCollapsed && (
              <div className="flex flex-col gap-3">
                {/* No-Swipe Mode Tabs (3-column grid on mobile) */}
                <div className="grid grid-cols-3 sm:inline-flex sm:w-fit items-center gap-1 bg-[#071716] p-1 rounded-xl border border-[#193E3A]">
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('internal')}
                    className={`px-2 sm:px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      sceneMode === 'internal'
                        ? 'bg-[#14B8A6] text-[#041816] font-semibold'
                        : 'text-[#98BEB6] hover:text-[#E9F5F2]'
                    }`}
                  >
                    <Cpu className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Internal (11)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('external')}
                    className={`px-2 sm:px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      sceneMode === 'external'
                        ? 'bg-[#14B8A6] text-[#041816] font-semibold'
                        : 'text-[#98BEB6] hover:text-[#E9F5F2]'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">External (23)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('solo')}
                    className={`px-2 sm:px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      sceneMode === 'solo'
                        ? 'bg-[#38BDF8] text-[#051B29] font-semibold'
                        : 'text-[#98BEB6] hover:text-[#E9F5F2]'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Solo 360°</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {/* Explode Slider (Active in Internal PC Mode) */}
                  {sceneMode === 'internal' && (
                    <div className="flex items-center gap-2.5 min-w-[200px] flex-1 max-w-[300px]">
                      <label
                        htmlFor="explode-slider"
                        className="text-xs font-medium text-[#98BEB6] whitespace-nowrap"
                      >
                        Explode:
                      </label>
                      <input
                        id="explode-slider"
                        type="range"
                        min={0}
                        max={100}
                        value={explodePercent}
                        onChange={(e) => setExplodePercent(Number(e.target.value))}
                        className="w-full accent-[#14B8A6] cursor-pointer"
                      />
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#5EEAD4] w-9 text-right">
                        {explodePercent}%
                      </span>
                    </div>
                  )}

                  {/* Quick Stage Utilities */}
                  <div className="grid grid-cols-3 sm:flex items-center gap-1.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setShowLabels((v) => !v)}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        showLabels
                          ? 'bg-[#113A36] border-[#1F6B62] text-[#5EEAD4]'
                          : 'bg-[#0E2927] border-[#255A54] text-[#98BEB6]'
                      }`}
                    >
                      {showLabels ? (
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>Labels</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAutoRotate((v) => !v)}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        autoRotate
                          ? 'bg-[#0E2E47] border-[#38BDF8] text-[#7DD3FC]'
                          : 'bg-[#0E2927] border-[#255A54] text-[#98BEB6]'
                      }`}
                    >
                      <RotateCw className="w-3.5 h-3.5 shrink-0" />
                      <span>Orbit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => threeCtrlRef.current?.resetView(sceneMode)}
                      className="px-2.5 py-2 rounded-lg border border-[#255A54] bg-[#0E2927] hover:bg-[#153D39] text-xs font-medium text-[#E9F5F2] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT ZONE: CAMBRIDGE 0417 HARDWARE CATALOG & SYLLABUS INSPECTOR */}
        <aside className="xl:col-span-4 bg-[#0E2927] border border-[#1E4D48] rounded-2xl flex flex-col overflow-hidden xl:max-h-[820px]">
          {/* Catalog Search & Category Filter */}
          <div className="p-4 border-b border-[#1E4D48] space-y-3 bg-[#0B2220]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#5EEAD4]">
                <HardDrive className="w-4 h-4" />
                <span>IGCSE 0417 Hardware Encyclopedia</span>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-[#98BEB6]">
                {filteredCatalog.length} / {HARDWARE_CATALOG.length} items
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6FA096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search CPU, RAM, RFID, Plotter, Router..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#255A54] bg-[#071716] text-xs text-[#E9F5F2] placeholder-[#6FA096] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5">
              {HARDWARE_CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryClick(cat.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer text-center ${
                    categoryFilter === cat.id
                      ? 'bg-[#14B8A6] border-[#2DD4BF] text-[#041816] font-semibold'
                      : 'bg-[#091E1C] border-[#23544E] text-[#98BEB6] hover:text-[#E9F5F2] hover:border-[#38BDF8]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Compact Hardware Item Picker Strip */}
            <div className="max-h-36 overflow-y-auto pr-1 grid grid-cols-2 gap-1.5">
              {filteredCatalog.map((item) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectHardware(item)}
                    className={`px-2.5 py-1.5 rounded-lg border text-left text-xs transition-colors cursor-pointer flex items-center justify-between gap-1.5 ${
                      active
                        ? 'bg-[#0E2E47] border-[#38BDF8] text-[#E0F2FE] font-semibold'
                        : 'bg-[#091E1C] border-[#1B4540] text-[#B5D5CE] hover:bg-[#133633] hover:text-[#E9F5F2]'
                    }`}
                  >
                    <span className="truncate">{item.shortLabel}</span>
                    <span className="font-mono text-[10px] text-[#5EEAD4] shrink-0">
                      {item.syllabusCodes[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Syllabus Content for Selected Hardware Item */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#98BEB6]">
                <span className="font-mono font-semibold text-[#38BDF8]">
                  {selectedSpec.categoryLabel}
                </span>
                <span className="font-mono text-[#5EEAD4]">
                  Syllabus {selectedSpec.syllabusCodes.join(' · ')}
                </span>
              </div>
              <h2 className="font-display text-lg font-bold text-[#E9F5F2] mt-1">
                {selectedSpec.name}
              </h2>
              <p className="text-sm text-[#B5D5CE] leading-relaxed mt-2">
                {selectedSpec.summary}
              </p>
            </div>

            {/* Labeled 3D Anatomy / Sub-Parts */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#98BEB6] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#5EEAD4]" />
                  <span>Labeled 3D Anatomy ({selectedSpec.subParts.length} Parts)</span>
                </h3>
                {sceneMode !== 'solo' && (
                  <button
                    type="button"
                    onClick={() => setSceneMode('solo')}
                    className="text-[11px] font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
                  >
                    Show pins in 360° →
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {selectedSpec.subParts.map((sub, idx) => {
                  const isSubActive = activeSubPartId === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setActiveSubPartId(sub.id);
                        if (sceneMode !== 'solo') {
                          setSceneMode('solo');
                        } else {
                          threeCtrlRef.current?.flyToSubPart(sub.id);
                        }
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isSubActive
                          ? 'bg-[#0E2E47] border-[#38BDF8]'
                          : 'bg-[#091E1C] border-[#1E4D48] hover:border-[#2DD4BF]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#E9F5F2]">
                        <span className="font-mono text-[#5EEAD4]">0{idx + 1}</span>
                        <span>{sub.label}</span>
                      </div>
                      <p className="text-xs text-[#98BEB6] mt-0.5 leading-relaxed">
                        {sub.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* How It Works */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#98BEB6]">
                How It Works (Cambridge 0417)
              </h3>
              <ul className="space-y-1.5">
                {selectedSpec.howItWorks.map((step, i) => (
                  <li
                    key={i}
                    className="text-xs text-[#E9F5F2] leading-relaxed flex items-start gap-2"
                  >
                    <span className="font-mono text-[#5EEAD4] font-semibold shrink-0 mt-0.5">
                      0{i + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Real-World Uses */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-[#98BEB6] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Real-World Uses</span>
              </h3>
              <ul className="space-y-1 text-xs text-[#B5D5CE] leading-relaxed list-disc pl-4">
                {selectedSpec.uses.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            </div>

            {/* Advantages vs Disadvantages */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#092722] border border-[#175B4E] space-y-1.5">
                <div className="text-[11px] font-semibold text-[#5EEAD4]">
                  Advantages
                </div>
                <ul className="space-y-1 text-xs text-[#D3EFE8] leading-relaxed">
                  {selectedSpec.advantages.map((adv, i) => (
                    <li key={i}>+ {adv}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3 rounded-xl bg-[#2B141D] border border-[#74223B] space-y-1.5">
                <div className="text-[11px] font-semibold text-[#FDA4AF]">
                  Limitations
                </div>
                <ul className="space-y-1 text-xs text-[#FFE4E6] leading-relaxed">
                  {selectedSpec.disadvantages.map((dis, i) => (
                    <li key={i}>− {dis}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Cambridge Exam Tip */}
            <div className="p-3.5 rounded-xl bg-[#291E0B] border border-[#785314]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FCD34D] mb-1">
                <Lightbulb className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                <span>Cambridge 0417 Exam Tip</span>
              </div>
              <p className="text-xs text-[#FDE68A] leading-relaxed">
                {selectedSpec.examTip}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
