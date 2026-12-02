import * as THREE from 'three';
import type { HardwareTextureBundle } from './textures.ts';

export interface HardwareMaterialLibrary {
  pcbMain: THREE.MeshStandardMaterial;
  pcbGpu: THREE.MeshStandardMaterial;
  pcbGreen: THREE.MeshStandardMaterial;
  goldPins: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  brushedAluminum: THREE.MeshPhysicalMaterial;
  chromePlatter: THREE.MeshPhysicalMaterial;
  obsidianChassis: THREE.MeshStandardMaterial;
  graphitePlastic: THREE.MeshStandardMaterial;
  siliconIc: THREE.MeshStandardMaterial;
  tealHeatsink: THREE.MeshStandardMaterial;
  cobaltAccent: THREE.MeshStandardMaterial;
  amberAccent: THREE.MeshStandardMaterial;
  temperedGlass: THREE.MeshPhysicalMaterial;
  opticalDisc: THREE.MeshPhysicalMaterial;
  cpuIhsTop: THREE.MeshPhysicalMaterial;
  biosChipTop: THREE.MeshStandardMaterial;
  keyboardSurface: THREE.MeshStandardMaterial;
  monitorScreen: THREE.MeshStandardMaterial;
  blueprintPaper: THREE.MeshStandardMaterial;
  barcodePaper: THREE.MeshStandardMaterial;
  omrPaper: THREE.MeshStandardMaterial;
  chipCardFace: THREE.MeshStandardMaterial;
  studioBench: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  ledTeal: THREE.MeshStandardMaterial;
  ledAmber: THREE.MeshStandardMaterial;
  ledRedLaser: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createHardwareMaterials(
  textures: HardwareTextureBundle,
  isSoftwareGl: boolean
): HardwareMaterialLibrary {
  const pcbMain = new THREE.MeshStandardMaterial({
    map: textures.pcbMain,
    roughness: 0.62,
    metalness: 0.16
  });

  const pcbGpu = new THREE.MeshStandardMaterial({
    map: textures.pcbGpu,
    roughness: 0.58,
    metalness: 0.18
  });

  const pcbGreen = new THREE.MeshStandardMaterial({
    color: 0x0e4738,
    roughness: 0.65,
    metalness: 0.14
  });

  const goldPins = new THREE.MeshStandardMaterial({
    color: 0xd9b343,
    metalness: 0.94,
    roughness: 0.18
  });

  const copper = new THREE.MeshStandardMaterial({
    color: 0xc97442,
    metalness: 0.92,
    roughness: 0.22
  });

  const brushedAluminum = new THREE.MeshPhysicalMaterial({
    color: 0xb7c6ca,
    metalness: 0.9,
    roughness: 0.24,
    anisotropy: 0.75,
    bumpMap: textures.brushedBump,
    bumpScale: 0.008
  });

  const chromePlatter = new THREE.MeshPhysicalMaterial({
    color: 0xdce6ea,
    metalness: 0.97,
    roughness: 0.09,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08
  });

  const obsidianChassis = new THREE.MeshStandardMaterial({
    color: 0x263840,
    roughness: 0.54,
    metalness: 0.22
  });

  const graphitePlastic = new THREE.MeshStandardMaterial({
    color: 0x374e57,
    roughness: 0.42,
    metalness: 0.12
  });

  const siliconIc = new THREE.MeshStandardMaterial({
    color: 0x1e282e,
    roughness: 0.44,
    metalness: 0.18
  });

  const tealHeatsink = new THREE.MeshStandardMaterial({
    color: 0x12786e,
    metalness: 0.78,
    roughness: 0.28
  });

  const cobaltAccent = new THREE.MeshStandardMaterial({
    color: 0x1a759f,
    metalness: 0.45,
    roughness: 0.36
  });

  const amberAccent = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.4,
    roughness: 0.38
  });

  const temperedGlass = new THREE.MeshPhysicalMaterial({
    color: 0x99f6e4,
    metalness: 0.12,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.14 : 0.12,
    depthWrite: false
  });

  const opticalDisc = new THREE.MeshPhysicalMaterial({
    color: 0xb2d8df,
    metalness: 0.88,
    roughness: 0.12,
    iridescence: 1.0,
    iridescenceIOR: 1.48,
    iridescenceThicknessRange: [180, 520],
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });

  const cpuIhsTop = new THREE.MeshPhysicalMaterial({
    map: textures.cpuIhs,
    metalness: 0.88,
    roughness: 0.22,
    anisotropy: 0.7
  });

  const biosChipTop = new THREE.MeshStandardMaterial({
    map: textures.biosChip,
    roughness: 0.48,
    metalness: 0.14
  });

  const keyboardSurface = new THREE.MeshStandardMaterial({
    map: textures.keyboardKeys,
    roughness: 0.56,
    metalness: 0.08
  });

  const monitorScreen = new THREE.MeshStandardMaterial({
    map: textures.monitorScreen,
    emissiveMap: textures.monitorScreen,
    emissive: new THREE.Color(0x78b8b0),
    emissiveIntensity: 0.55,
    roughness: 0.34,
    metalness: 0.08
  });

  const blueprintPaper = new THREE.MeshStandardMaterial({
    map: textures.blueprintSheet,
    roughness: 0.82,
    metalness: 0.02
  });

  const barcodePaper = new THREE.MeshStandardMaterial({
    map: textures.barcodeSheet,
    roughness: 0.78,
    metalness: 0.02
  });

  const omrPaper = new THREE.MeshStandardMaterial({
    map: textures.omrForm,
    roughness: 0.8,
    metalness: 0.02
  });

  const chipCardFace = new THREE.MeshStandardMaterial({
    map: textures.chipCard,
    roughness: 0.36,
    metalness: 0.18
  });

  const studioBench = new THREE.MeshStandardMaterial({
    map: textures.studioGrid,
    roughness: 0.84,
    metalness: 0.12
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.52,
    depthWrite: false
  });

  const ledTeal = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    emissive: 0x14b8a6,
    emissiveIntensity: 1.6,
    roughness: 0.2
  });

  const ledAmber = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.2
  });

  const ledRedLaser = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.72
  });

  const all: THREE.Material[] = [
    pcbMain,
    pcbGpu,
    pcbGreen,
    goldPins,
    copper,
    brushedAluminum,
    chromePlatter,
    obsidianChassis,
    graphitePlastic,
    siliconIc,
    tealHeatsink,
    cobaltAccent,
    amberAccent,
    temperedGlass,
    opticalDisc,
    cpuIhsTop,
    biosChipTop,
    keyboardSurface,
    monitorScreen,
    blueprintPaper,
    barcodePaper,
    omrPaper,
    chipCardFace,
    studioBench,
    contactShadow,
    ledTeal,
    ledAmber,
    ledRedLaser
  ];

  return {
    pcbMain,
    pcbGpu,
    pcbGreen,
    goldPins,
    copper,
    brushedAluminum,
    chromePlatter,
    obsidianChassis,
    graphitePlastic,
    siliconIc,
    tealHeatsink,
    cobaltAccent,
    amberAccent,
    temperedGlass,
    opticalDisc,
    cpuIhsTop,
    biosChipTop,
    keyboardSurface,
    monitorScreen,
    blueprintPaper,
    barcodePaper,
    omrPaper,
    chipCardFace,
    studioBench,
    contactShadow,
    ledTeal,
    ledAmber,
    ledRedLaser,
    dispose: () => {
      all.forEach((m) => m.dispose());
    }
  };
}
