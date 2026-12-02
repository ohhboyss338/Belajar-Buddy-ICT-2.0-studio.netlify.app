import * as THREE from 'three';
import type { HardwareMaterialLibrary } from './materials.ts';
import {
  addSubAnchor,
  createAxialFan,
  createRoundedPlateGeometry,
  tagHardwareGroup,
  type BuiltHardwareEntry,
  type HardwareAnimationHandles
} from './types.ts';

export interface InternalAssemblyResult {
  root: THREE.Group;
  entries: BuiltHardwareEntry[];
  chassisGroup: THREE.Group;
}

export function buildInternalHardwareAssembly(
  mats: HardwareMaterialLibrary,
  clickableMeshes: THREE.Object3D[],
  anim: HardwareAnimationHandles
): InternalAssemblyResult {
  const root = new THREE.Group();
  const entries: BuiltHardwareEntry[] = [];

  // =========================================================================
  // 0. ATX DESKTOP TOWER CHASSIS SHELL & TEMPERED GLASS SIDE PANEL
  // =========================================================================
  const chassisGroup = new THREE.Group();

  // Rubber feet (4x)
  const footGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.09, 16);
  const footCoords: [number, number][] = [
    [-1.12, -0.58],
    [1.12, -0.58],
    [-1.12, 0.58],
    [1.12, 0.58]
  ];
  footCoords.forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, mats.graphitePlastic);
    foot.position.set(fx, 0.045, fz);
    foot.castShadow = true;
    foot.receiveShadow = true;
    chassisGroup.add(foot);
  });

  // Bottom floor plate
  const bottomPlate = new THREE.Mesh(
    createRoundedPlateGeometry(2.55, 0.08, 1.42, 0.04),
    mats.obsidianChassis
  );
  bottomPlate.rotation.x = Math.PI / 2;
  bottomPlate.position.set(0, 0.13, 0);
  bottomPlate.receiveShadow = true;
  chassisGroup.add(bottomPlate);

  // Top roof panel with fan mesh cutout accent
  const topPlate = new THREE.Mesh(
    createRoundedPlateGeometry(2.55, 0.08, 1.42, 0.04),
    mats.obsidianChassis
  );
  topPlate.rotation.x = Math.PI / 2;
  topPlate.position.set(0, 2.75, 0);
  topPlate.castShadow = true;
  chassisGroup.add(topPlate);

  const topAccentStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.025, 0.65),
    mats.tealHeatsink
  );
  topAccentStrip.position.set(-0.15, 2.79, 0);
  chassisGroup.add(topAccentStrip);

  // Rear vertical wall (x = -1.24)
  const rearWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.62, 1.42),
    mats.obsidianChassis
  );
  rearWall.position.set(-1.24, 1.44, 0);
  rearWall.castShadow = true;
  chassisGroup.add(rearWall);

  // Rear case exhaust fan
  const rearCaseFan = createAxialFan(
    0.26,
    {
      frameMat: mats.obsidianChassis,
      bladeMat: mats.graphitePlastic,
      hubMat: mats.tealHeatsink
    },
    9
  );
  rearCaseFan.root.rotation.z = -Math.PI / 2;
  rearCaseFan.root.position.set(-1.17, 2.1, -0.15);
  chassisGroup.add(rearCaseFan.root);
  anim.fans.push(rearCaseFan.rotor);

  // Front mesh bezel (x = +1.25)
  const frontFrame = new THREE.Mesh(
    createRoundedPlateGeometry(0.1, 2.64, 1.42, 0.04),
    mats.obsidianChassis
  );
  frontFrame.position.set(1.25, 1.44, 0);
  frontFrame.castShadow = true;
  chassisGroup.add(frontFrame);

  const frontTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 2.38, 0.05),
    mats.ledTeal
  );
  frontTrim.position.set(1.31, 1.44, 0.62);
  chassisGroup.add(frontTrim);

  // Motherboard rear tray wall (z = -0.68, darker recess for strong contrast with bright emerald PCB)
  const moboTray = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 2.6, 0.05),
    mats.siliconIc
  );
  moboTray.position.set(0, 1.44, -0.68);
  moboTray.receiveShadow = true;
  chassisGroup.add(moboTray);

  // Vertical drive support pillar inside right side
  const driveColumn = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 2.52, 1.26),
    mats.graphitePlastic
  );
  driveColumn.position.set(0.56, 1.44, -0.02);
  chassisGroup.add(driveColumn);

  // Tempered glass front side panel (slides forward/fade-out on explode)
  const glassGroup = new THREE.Group();
  const glassPane = new THREE.Mesh(
    new THREE.BoxGeometry(2.42, 2.54, 0.03),
    mats.temperedGlass
  );
  glassPane.userData.noShadow = true;
  glassPane.renderOrder = 4;
  glassGroup.add(glassPane);

  // Brushed corner thumb-screws
  const screwGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.06, 14);
  [
    [-1.12, 1.18],
    [1.12, 1.18],
    [-1.12, -1.18],
    [1.12, -1.18]
  ].forEach(([sx, sy]) => {
    const screw = new THREE.Mesh(screwGeo, mats.brushedAluminum);
    screw.rotation.x = Math.PI / 2;
    screw.position.set(sx, sy, 0.02);
    glassGroup.add(screw);
  });
  glassGroup.position.set(0, 1.44, 0.72);
  anim.temperedGlassPanel = glassGroup;
  chassisGroup.add(glassGroup);

  root.add(chassisGroup);

  // =========================================================================
  // 1. MOTHERBOARD
  // =========================================================================
  const moboGroup = new THREE.Group();
  const moboBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 1.82, 0.055),
    mats.pcbMain
  );
  moboGroup.add(moboBoard);

  // Gold perimeter bus accent frame & 6 brass mounting standoffs
  const standoffGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.05, 12);
  [
    [-0.68, 0.82],
    [0.0, 0.82],
    [0.68, 0.82],
    [-0.68, -0.82],
    [0.0, -0.82],
    [0.68, -0.82]
  ].forEach(([sx, sy]) => {
    const standoff = new THREE.Mesh(standoffGeo, mats.goldPins);
    standoff.rotation.x = Math.PI / 2;
    standoff.position.set(sx, sy, -0.045);
    moboGroup.add(standoff);

    const screwHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.015, 12),
      mats.brushedAluminum
    );
    screwHead.rotation.x = Math.PI / 2;
    screwHead.position.set(sx, sy, 0.032);
    moboGroup.add(screwHead);
  });

  // CPU LGA socket frame (mounted at local [-0.15, 0.36, 0.04])
  const socketBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.38, 0.04),
    mats.brushedAluminum
  );
  socketBase.position.set(-0.15, 0.36, 0.04);
  moboGroup.add(socketBase);

  const socketPins = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.3, 0.018),
    mats.goldPins
  );
  socketPins.position.set(-0.15, 0.36, 0.062);
  moboGroup.add(socketPins);

  // VRM anodized heatsinks + solid electrolytic capacitors around CPU
  const vrmLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.56, 0.14),
    mats.tealHeatsink
  );
  vrmLeft.position.set(-0.5, 0.36, 0.085);
  moboGroup.add(vrmLeft);

  const vrmTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.1, 0.14),
    mats.tealHeatsink
  );
  vrmTop.position.set(-0.15, 0.7, 0.085);
  moboGroup.add(vrmTop);

  for (let vc = 0; vc < 5; vc++) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.065, 12),
      mats.chromePlatter
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.set(-0.39, 0.14 + vc * 0.11, 0.055);
    moboGroup.add(cap);
  }

  // 8-pin EPS CPU power header (top-left)
  const epsHeader = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.08, 0.08),
    mats.cobaltAccent
  );
  epsHeader.position.set(-0.55, 0.78, 0.06);
  moboGroup.add(epsHeader);

  // 4x DDR DIMM slots
  for (let i = 0; i < 4; i++) {
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.62, 0.06),
      i % 2 === 0 ? mats.goldPins : mats.cobaltAccent
    );
    slot.position.set(0.26 + i * 0.075, 0.36, 0.05);
    moboGroup.add(slot);
  }

  // M.2 NVMe onboard slot above PCIe x16
  const m2Slot = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.085, 0.035),
    mats.obsidianChassis
  );
  m2Slot.position.set(-0.16, 0.03, 0.042);
  moboGroup.add(m2Slot);

  // 3x PCIe expansion slots (top x16 reinforced steel, two x1 slots)
  const pcieX16 = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.06, 0.065),
    mats.brushedAluminum
  );
  pcieX16.position.set(-0.22, -0.14, 0.05);
  moboGroup.add(pcieX16);

  const pcieX1a = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.045, 0.055),
    mats.cobaltAccent
  );
  pcieX1a.position.set(-0.42, -0.45, 0.048);
  moboGroup.add(pcieX1a);

  const pcieX1b = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.045, 0.055),
    mats.cobaltAccent
  );
  pcieX1b.position.set(-0.42, -0.7, 0.048);
  moboGroup.add(pcieX1b);

  // Chipset heatsink & CMOS CR2032 coin battery
  const chipsetSink = new THREE.Mesh(
    createRoundedPlateGeometry(0.32, 0.28, 0.065, 0.03),
    mats.tealHeatsink
  );
  chipsetSink.position.set(0.42, -0.5, 0.058);
  moboGroup.add(chipsetSink);

  const cmosBattery = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.088, 0.032, 24),
    mats.chromePlatter
  );
  cmosBattery.rotation.x = Math.PI / 2;
  cmosBattery.position.set(0.12, -0.62, 0.045);
  moboGroup.add(cmosBattery);

  // 24-pin ATX header, SATA III stack & Rear I/O block
  const atx24 = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.34, 0.085),
    mats.amberAccent
  );
  atx24.position.set(0.66, 0.28, 0.055);
  moboGroup.add(atx24);

  for (let sp = 0; sp < 2; sp++) {
    const sataHdr = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.14, 0.07),
      mats.cobaltAccent
    );
    sataHdr.position.set(0.66, -0.36 - sp * 0.18, 0.055);
    moboGroup.add(sataHdr);
  }

  const rearIoShield = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.72, 0.15),
    mats.brushedAluminum
  );
  rearIoShield.position.set(-0.68, 0.45, 0.095);
  moboGroup.add(rearIoShield);

  [0.64, 0.45, 0.26].forEach((py, idx) => {
    const portBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.11, 0.08),
      idx === 0 ? mats.cobaltAccent : idx === 1 ? mats.tealHeatsink : mats.amberAccent
    );
    portBlock.position.set(-0.74, py, 0.095);
    moboGroup.add(portBlock);
  });

  const moboAssembled = new THREE.Vector3(-0.34, 1.56, -0.56);
  moboGroup.position.copy(moboAssembled);
  root.add(moboGroup);
  tagHardwareGroup(moboGroup, 'motherboard', clickableMeshes);

  const moboAnchor = new THREE.Object3D();
  moboAnchor.position.set(0.05, 0.72, 0.16);
  moboGroup.add(moboAnchor);
  entries.push({
    id: 'motherboard',
    group: moboGroup,
    anchor: moboAnchor,
    assembledPos: moboAssembled.clone(),
    explodedOffset: new THREE.Vector3(0, 0.05, 0.48),
    subAnchors: [
      addSubAnchor(moboGroup, 'cpu-socket', 'CPU LGA Socket', [-0.15, 0.36, 0.14]),
      addSubAnchor(moboGroup, 'dimm-slots', 'DDR RAM Slots', [0.38, 0.36, 0.14]),
      addSubAnchor(moboGroup, 'pcie-slot', 'PCIe x16 Slot', [-0.22, -0.14, 0.14]),
      addSubAnchor(moboGroup, 'cmos-battery', 'CMOS Battery (CR2032)', [0.12, -0.62, 0.12]),
      addSubAnchor(moboGroup, 'rear-io', 'Rear I/O Port Stack', [-0.68, 0.45, 0.22])
    ]
  });

  // =========================================================================
  // 2. CPU (PROCESSOR + DETACHABLE COOLER TOWER)
  // =========================================================================
  const cpuGroup = new THREE.Group();

  // Green substrate PCB + gold pads
  const cpuSubstrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.32, 0.025),
    mats.pcbGreen
  );
  cpuGroup.add(cpuSubstrate);

  const cpuPads = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.28, 0.01),
    mats.goldPins
  );
  cpuPads.position.z = -0.015;
  cpuGroup.add(cpuPads);

  // Nickel-plated IHS with procedural engraved label
  const cpuIhs = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.25, 0.032),
    mats.cpuIhsTop
  );
  cpuIhs.position.z = 0.025;
  cpuGroup.add(cpuIhs);

  // Compact heatpipe cooler floating slightly in front on explosion
  const coolerGroup = new THREE.Group();
  const coldPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.05),
    mats.copper
  );
  coolerGroup.add(coldPlate);

  // 4x Copper U-heatpipes
  [-0.08, -0.03, 0.03, 0.08].forEach((hy) => {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.26, 12),
      mats.copper
    );
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(hy * 0.9, hy * 0.3, 0.14);
    coolerGroup.add(pipe);
  });

  // Stacked aluminum fin array
  for (let f = 0; f < 6; f++) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.34, 0.012),
      mats.brushedAluminum
    );
    fin.position.z = 0.09 + f * 0.035;
    coolerGroup.add(fin);
  }

  // Axial cooling fan mounted on cooler face
  const cpuFan = createAxialFan(
    0.16,
    {
      frameMat: mats.obsidianChassis,
      bladeMat: mats.tealHeatsink,
      hubMat: mats.brushedAluminum
    },
    9
  );
  cpuFan.root.rotation.x = Math.PI / 2;
  cpuFan.root.position.set(0, 0, 0.31);
  coolerGroup.add(cpuFan.root);
  anim.fans.push(cpuFan.rotor);

  coolerGroup.position.z = 0.09;
  cpuGroup.add(coolerGroup);

  const cpuAssembled = new THREE.Vector3(-0.49, 1.92, -0.49);
  cpuGroup.position.copy(cpuAssembled);
  root.add(cpuGroup);
  tagHardwareGroup(cpuGroup, 'cpu', clickableMeshes);

  const cpuAnchor = new THREE.Object3D();
  cpuAnchor.position.set(0, 0.24, 0.36);
  cpuGroup.add(cpuAnchor);
  entries.push({
    id: 'cpu',
    group: cpuGroup,
    anchor: cpuAnchor,
    assembledPos: cpuAssembled.clone(),
    explodedOffset: new THREE.Vector3(-0.74, 0.78, 1.25),
    subAnchors: [
      addSubAnchor(cpuGroup, 'ihs', 'Heat Spreader (IHS)', [0, 0.12, 0.06]),
      addSubAnchor(cpuGroup, 'substrate', 'Silicon Die & Substrate', [0.18, -0.14, 0]),
      addSubAnchor(cpuGroup, 'cooler-fan', 'Heatpipe Tower & Cooling Fan', [0, 0.16, 0.36])
    ]
  });

  // =========================================================================
  // 3. RAM MODULES (DUAL-CHANNEL DDR STICKS)
  // =========================================================================
  const ramGroup = new THREE.Group();
  for (let s = 0; s < 2; s++) {
    const stick = new THREE.Group();
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.58, 0.13),
      mats.pcbMain
    );
    stick.add(pcb);

    // Gold contact edge on back edge facing motherboard
    const edgePins = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.56, 0.025),
      mats.goldPins
    );
    edgePins.position.z = -0.065;
    stick.add(edgePins);

    // Anodized heatsink shell
    const shroud = new THREE.Mesh(
      createRoundedPlateGeometry(0.044, 0.57, 0.11, 0.015),
      mats.tealHeatsink
    );
    shroud.position.z = 0.01;
    stick.add(shroud);

    // Top teal lightbar accent
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.55, 0.022),
      mats.cobaltAccent
    );
    bar.position.z = 0.072;
    stick.add(bar);

    stick.position.x = s * 0.14 - 0.07;
    ramGroup.add(stick);
  }

  const ramAssembled = new THREE.Vector3(-0.04, 1.92, -0.43);
  ramGroup.position.copy(ramAssembled);
  root.add(ramGroup);
  tagHardwareGroup(ramGroup, 'ram', clickableMeshes);

  const ramAnchor = new THREE.Object3D();
  ramAnchor.position.set(0.04, 0.34, 0.1);
  ramGroup.add(ramAnchor);
  entries.push({
    id: 'ram',
    group: ramGroup,
    anchor: ramAnchor,
    assembledPos: ramAssembled.clone(),
    explodedOffset: new THREE.Vector3(0.42, 0.78, 1.25),
    subAnchors: [
      addSubAnchor(ramGroup, 'heatsink', 'Anodized Heatspreader', [0, 0.16, 0.06]),
      addSubAnchor(ramGroup, 'dram-ics', 'DRAM Memory ICs', [0.08, -0.1, 0.02]),
      addSubAnchor(ramGroup, 'gold-pins', 'Gold Edge Connector', [-0.08, -0.2, -0.07])
    ]
  });

  // =========================================================================
  // 4. ROM / BIOS CHIP
  // =========================================================================
  const romGroup = new THREE.Group();
  const romBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.025),
    mats.pcbGreen
  );
  romGroup.add(romBoard);

  const romPackage = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.16, 0.035),
    mats.biosChipTop
  );
  romPackage.position.z = 0.028;
  romGroup.add(romPackage);

  // Metallic gull-wing pins left & right
  for (let p = 0; p < 6; p++) {
    const py = -0.065 + p * 0.026;
    const pinL = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.01, 0.015),
      mats.brushedAluminum
    );
    pinL.position.set(-0.095, py, 0.02);
    romGroup.add(pinL);

    const pinR = pinL.clone();
    pinR.position.x = 0.095;
    romGroup.add(pinR);
  }

  const romAssembled = new THREE.Vector3(0.08, 1.38, -0.52);
  romGroup.position.copy(romAssembled);
  root.add(romGroup);
  tagHardwareGroup(romGroup, 'rom', clickableMeshes);

  const romAnchor = new THREE.Object3D();
  romAnchor.position.set(0, 0.16, 0.08);
  romGroup.add(romAnchor);
  entries.push({
    id: 'rom',
    group: romGroup,
    anchor: romAnchor,
    assembledPos: romAssembled.clone(),
    explodedOffset: new THREE.Vector3(0.52, -0.1, 1.45),
    subAnchors: [
      addSubAnchor(romGroup, 'eeprom-ic', 'BIOS / UEFI Firmware Die', [0, 0.04, 0.05]),
      addSubAnchor(romGroup, 'ic-pins', 'Gull-Wing Contact Leads', [0.1, -0.04, 0.02]),
      addSubAnchor(romGroup, 'cmos-cell', 'Non-Volatile SPI Substrate', [-0.08, -0.08, 0.02])
    ]
  });

  // =========================================================================
  // 5. GRAPHICS / VIDEO CARD (GPU)
  // =========================================================================
  const gpuGroup = new THREE.Group();

  // Backplate + main PCB (horizontal card projecting toward +Z)
  const gpuPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.032, 0.42),
    mats.pcbGpu
  );
  gpuGroup.add(gpuPcb);

  // PCIe x16 gold edge fingers facing -Z into motherboard
  const gpuFingers = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.028, 0.04),
    mats.goldPins
  );
  gpuFingers.position.set(-0.06, 0, -0.22);
  gpuGroup.add(gpuFingers);

  // Finned heatsink block + copper heatpipes
  const gpuSink = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.09, 0.36),
    mats.brushedAluminum
  );
  gpuSink.position.set(0.02, -0.055, 0.01);
  gpuGroup.add(gpuSink);

  for (let hp = 0; hp < 2; hp++) {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.86, 12),
      mats.copper
    );
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0.02, -0.07, -0.08 + hp * 0.18);
    gpuGroup.add(pipe);
  }

  // Stylized dark metallic shroud + dual cooling fans underneath
  const gpuShroud = new THREE.Mesh(
    createRoundedPlateGeometry(0.9, 0.05, 0.4, 0.03),
    mats.obsidianChassis
  );
  gpuShroud.rotation.x = Math.PI / 2;
  gpuShroud.position.set(0.01, -0.115, 0.01);
  gpuGroup.add(gpuShroud);

  [-0.2, 0.22].forEach((fx) => {
    const gFan = createAxialFan(
      0.16,
      {
        frameMat: mats.graphitePlastic,
        bladeMat: mats.cobaltAccent,
        hubMat: mats.brushedAluminum
      },
      9
    );
    gFan.root.rotation.x = Math.PI;
    gFan.root.position.set(fx, -0.135, 0.01);
    gpuGroup.add(gFan.root);
    anim.fans.push(gFan.rotor);
  });

  // Stainless steel rear I/O bracket + HDMI/DP ports
  const gpuBracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.24, 0.44),
    mats.brushedAluminum
  );
  gpuBracket.position.set(-0.46, -0.04, 0.01);
  gpuGroup.add(gpuBracket);

  // Subtle side status bar
  const gpuAccent = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.025, 0.02),
    mats.ledTeal
  );
  gpuAccent.position.set(0.08, -0.04, 0.215);
  gpuGroup.add(gpuAccent);

  const gpuAssembled = new THREE.Vector3(-0.56, 1.44, -0.31);
  gpuGroup.position.copy(gpuAssembled);
  root.add(gpuGroup);
  tagHardwareGroup(gpuGroup, 'gpu', clickableMeshes);

  const gpuAnchor = new THREE.Object3D();
  gpuAnchor.position.set(0.05, 0.09, 0.22);
  gpuGroup.add(gpuAnchor);
  entries.push({
    id: 'gpu',
    group: gpuGroup,
    anchor: gpuAnchor,
    assembledPos: gpuAssembled.clone(),
    explodedOffset: new THREE.Vector3(-0.88, -0.3, 1.42),
    subAnchors: [
      addSubAnchor(gpuGroup, 'dual-fans', 'Dual Axial Cooling Fans', [0.22, -0.15, 0.12]),
      addSubAnchor(gpuGroup, 'heatsink-pipes', 'Copper Heatpipes & Fin Array', [0.1, 0.04, 0.12]),
      addSubAnchor(gpuGroup, 'pcie-fingers', 'PCIe x16 Gold Connector', [-0.06, 0.02, -0.22]),
      addSubAnchor(gpuGroup, 'display-ports', 'HDMI & DisplayPort Bracket', [-0.46, 0.04, 0.05])
    ]
  });

  // =========================================================================
  // 6. SOUND CARD
  // =========================================================================
  const soundGroup = new THREE.Group();
  const soundPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.028, 0.28),
    mats.pcbMain
  );
  soundGroup.add(soundPcb);

  const soundPins = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.025, 0.035),
    mats.goldPins
  );
  soundPins.position.set(-0.08, 0, -0.15);
  soundGroup.add(soundPins);

  const emiCan = new THREE.Mesh(
    createRoundedPlateGeometry(0.24, 0.055, 0.18, 0.02),
    mats.brushedAluminum
  );
  emiCan.rotation.x = Math.PI / 2;
  emiCan.position.set(0.04, 0.035, 0.01);
  soundGroup.add(emiCan);

  // Gold electrolytic audio capacitors
  for (let c = 0; c < 4; c++) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.065, 14),
      mats.goldPins
    );
    cap.position.set(-0.16 + c * 0.055, 0.042, 0.08);
    soundGroup.add(cap);
  }

  // 3.5mm audio jacks on rear bracket
  const soundBracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.18, 0.3),
    mats.brushedAluminum
  );
  soundBracket.position.set(-0.28, 0.02, 0.01);
  soundGroup.add(soundBracket);

  [mats.ledTeal, mats.cobaltAccent, mats.amberAccent].forEach((jMat, idx) => {
    const jack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.05, 12),
      jMat
    );
    jack.rotation.z = Math.PI / 2;
    jack.position.set(-0.29, 0.02, -0.07 + idx * 0.07);
    soundGroup.add(jack);
  });

  const soundAssembled = new THREE.Vector3(-0.74, 1.11, -0.37);
  soundGroup.position.copy(soundAssembled);
  root.add(soundGroup);
  tagHardwareGroup(soundGroup, 'sound_card', clickableMeshes);

  const soundAnchor = new THREE.Object3D();
  soundAnchor.position.set(0.04, 0.1, 0.14);
  soundGroup.add(soundAnchor);
  entries.push({
    id: 'sound_card',
    group: soundGroup,
    anchor: soundAnchor,
    assembledPos: soundAssembled.clone(),
    explodedOffset: new THREE.Vector3(-0.95, -0.35, 1.25),
    subAnchors: [
      addSubAnchor(soundGroup, 'emi-shield', 'EMI-Shielded Audio DSP', [0.04, 0.07, 0.01]),
      addSubAnchor(soundGroup, 'audio-caps', 'Gold Audio Capacitors', [0.0, 0.08, 0.08]),
      addSubAnchor(soundGroup, 'trs-jacks', '3.5mm Audio & Mic Jacks', [-0.29, 0.03, 0.0])
    ]
  });

  // =========================================================================
  // 7. NETWORK INTERFACE CARD (NIC)
  // =========================================================================
  const nicGroup = new THREE.Group();
  const nicPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.026, 0.25),
    mats.pcbGpu
  );
  nicGroup.add(nicPcb);

  const nicPins = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.024, 0.032),
    mats.goldPins
  );
  nicPins.position.set(-0.06, 0, -0.14);
  nicGroup.add(nicPins);

  const nicHeatsink = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.05, 0.14),
    mats.tealHeatsink
  );
  nicHeatsink.position.set(0.06, 0.035, 0.0);
  nicGroup.add(nicHeatsink);

  const nicBracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.16, 0.27),
    mats.brushedAluminum
  );
  nicBracket.position.set(-0.25, 0.02, 0.01);
  nicGroup.add(nicBracket);

  // RJ45 port cage + status LEDs
  const rj45 = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.075, 0.09),
    mats.chromePlatter
  );
  rj45.position.set(-0.21, 0.05, 0.0);
  nicGroup.add(rj45);

  const nicLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.015, 0.018),
    mats.ledAmber
  );
  nicLed.position.set(-0.255, 0.075, 0.03);
  nicGroup.add(nicLed);

  const nicAssembled = new THREE.Vector3(-0.77, 0.86, -0.39);
  nicGroup.position.copy(nicAssembled);
  root.add(nicGroup);
  tagHardwareGroup(nicGroup, 'nic', clickableMeshes);

  const nicAnchor = new THREE.Object3D();
  nicAnchor.position.set(0.05, 0.09, 0.12);
  nicGroup.add(nicAnchor);
  entries.push({
    id: 'nic',
    group: nicGroup,
    anchor: nicAnchor,
    assembledPos: nicAssembled.clone(),
    explodedOffset: new THREE.Vector3(-0.98, -0.46, 0.96),
    subAnchors: [
      addSubAnchor(nicGroup, 'rj45-port', 'RJ45 Ethernet Port', [-0.24, 0.06, 0.0]),
      addSubAnchor(nicGroup, 'nic-chip', 'Ethernet Controller IC', [0.06, 0.07, 0.0]),
      addSubAnchor(nicGroup, 'mac-label', 'MAC Address EEPROM', [0.19, 0.04, 0.06])
    ]
  });

  // =========================================================================
  // 8. INTERNAL HARD DISK DRIVE (3.5" CUTAWAY HDD)
  // =========================================================================
  const hddGroup = new THREE.Group();
  const hddBody = new THREE.Mesh(
    createRoundedPlateGeometry(0.46, 0.11, 0.64, 0.03),
    mats.obsidianChassis
  );
  hddBody.rotation.x = Math.PI / 2;
  hddGroup.add(hddBody);

  // Recessed platter bay top ring
  const hddFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.03, 0.56),
    mats.brushedAluminum
  );
  hddFrame.position.y = 0.05;
  hddGroup.add(hddFrame);

  // Spinning magnetic platter
  const platterGroup = new THREE.Group();
  const platterDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.165, 0.016, 36),
    mats.chromePlatter
  );
  platterGroup.add(platterDisk);

  const platterHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.028, 20),
    mats.brushedAluminum
  );
  platterGroup.add(platterHub);

  // Concentric track indicator ring so rotation is visibly smooth
  const trackMark = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.018, 0.012),
    mats.tealHeatsink
  );
  trackMark.position.x = 0.095;
  platterGroup.add(trackMark);

  platterGroup.position.set(0, 0.072, -0.07);
  hddGroup.add(platterGroup);
  anim.hddPlatter = platterGroup;

  // Pivoted actuator arm + copper voice coil
  const armPivot = new THREE.Group();
  const armBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.014, 0.22),
    mats.brushedAluminum
  );
  armBar.position.set(0, 0, -0.09);
  armPivot.add(armBar);

  const rwHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.014, 0.04),
    mats.copper
  );
  rwHead.position.set(0, 0, -0.2);
  armPivot.add(rwHead);

  armPivot.position.set(0.13, 0.088, 0.17);
  armPivot.rotation.y = 0.42;
  hddGroup.add(armPivot);
  anim.hddArm = armPivot;

  // SATA data/power pins at front edge
  const sataPort = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.03, 0.04),
    mats.goldPins
  );
  sataPort.position.set(-0.08, -0.02, 0.32);
  hddGroup.add(sataPort);

  const hddAssembled = new THREE.Vector3(0.9, 0.72, 0.06);
  hddGroup.position.copy(hddAssembled);
  hddGroup.rotation.z = -0.15;
  root.add(hddGroup);
  tagHardwareGroup(hddGroup, 'hdd', clickableMeshes);

  const hddAnchor = new THREE.Object3D();
  hddAnchor.position.set(0, 0.14, 0);
  hddGroup.add(hddAnchor);
  entries.push({
    id: 'hdd',
    group: hddGroup,
    anchor: hddAnchor,
    assembledPos: hddAssembled.clone(),
    explodedOffset: new THREE.Vector3(0.85, -0.08, 0.88),
    subAnchors: [
      addSubAnchor(hddGroup, 'platters', 'Magnetic Platters', [-0.04, 0.1, -0.08]),
      addSubAnchor(hddGroup, 'actuator-arm', 'Actuator Arm & R/W Head', [0.09, 0.12, 0.08]),
      addSubAnchor(hddGroup, 'spindle', 'Spindle Hub Motor', [0.0, 0.1, -0.07]),
      addSubAnchor(hddGroup, 'sata-pcb', 'SATA Interface & PCB', [-0.08, 0.0, 0.32])
    ]
  });

  // =========================================================================
  // 9. INTERNAL SOLID-STATE DRIVE (M.2 NVMe + 2.5" SATA SSD BAY)
  // =========================================================================
  const ssdGroup = new THREE.Group();

  // 2.5" SATA Alloy Housing
  const ssdShell = new THREE.Mesh(
    createRoundedPlateGeometry(0.36, 0.055, 0.48, 0.025),
    mats.graphitePlastic
  );
  ssdShell.rotation.x = Math.PI / 2;
  ssdGroup.add(ssdShell);

  const ssdTopStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.015, 0.34),
    mats.tealHeatsink
  );
  ssdTopStripe.position.y = 0.032;
  ssdGroup.add(ssdTopStripe);

  // Mounted M.2 NVMe stick beside/on top of it for clear NAND flash inspection
  const nvmeStick = new THREE.Group();
  const nvmePcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.016, 0.42),
    mats.pcbMain
  );
  nvmeStick.add(nvmePcb);

  const ctrlIc = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.022, 0.085),
    mats.brushedAluminum
  );
  ctrlIc.position.set(0, 0.012, -0.09);
  nvmeStick.add(ctrlIc);

  [0.03, 0.14].forEach((nz) => {
    const nand = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.02, 0.09),
      mats.siliconIc
    );
    nand.position.set(0, 0.012, nz);
    nvmeStick.add(nand);
  });

  const m2Pins = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.014, 0.03),
    mats.goldPins
  );
  m2Pins.position.set(0, 0, -0.22);
  nvmeStick.add(m2Pins);

  nvmeStick.position.set(0.0, 0.055, 0.0);
  ssdGroup.add(nvmeStick);

  const ssdAssembled = new THREE.Vector3(0.9, 1.46, 0.05);
  ssdGroup.position.copy(ssdAssembled);
  ssdGroup.rotation.z = -0.15;
  root.add(ssdGroup);
  tagHardwareGroup(ssdGroup, 'ssd', clickableMeshes);

  const ssdAnchor = new THREE.Object3D();
  ssdAnchor.position.set(0, 0.14, 0);
  ssdGroup.add(ssdAnchor);
  entries.push({
    id: 'ssd',
    group: ssdGroup,
    anchor: ssdAnchor,
    assembledPos: ssdAssembled.clone(),
    explodedOffset: new THREE.Vector3(0.9, 0.12, 0.85),
    subAnchors: [
      addSubAnchor(ssdGroup, 'nand-chips', 'NAND Flash Packages', [0, 0.09, 0.09]),
      addSubAnchor(ssdGroup, 'controller-ic', 'NVMe Flash Controller', [0, 0.09, -0.09]),
      addSubAnchor(ssdGroup, 'm2-pins', 'M.2 Gold Keyed Pins', [0, 0.07, -0.22])
    ]
  });

  // =========================================================================
  // 10. POWER SUPPLY UNIT (PSU)
  // =========================================================================
  const psuGroup = new THREE.Group();
  const psuBox = new THREE.Mesh(
    createRoundedPlateGeometry(0.68, 0.42, 0.62, 0.03),
    mats.obsidianChassis
  );
  psuGroup.add(psuBox);

  // Top cooling fan & protective bezel
  const psuFan = createAxialFan(
    0.22,
    {
      frameMat: mats.graphitePlastic,
      bladeMat: mats.obsidianChassis,
      hubMat: mats.amberAccent
    },
    9
  );
  psuFan.root.position.set(0, 0.21, 0);
  psuGroup.add(psuFan.root);
  anim.fans.push(psuFan.rotor);

  // Side specification plate
  const psuBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.24, 0.02),
    mats.amberAccent
  );
  psuBadge.position.set(0, 0, 0.315);
  psuGroup.add(psuBadge);

  // AC mains socket + rocker switch on -X rear face
  const acSocket = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.11, 0.14),
    mats.siliconIc
  );
  acSocket.position.set(-0.345, -0.04, 0.12);
  psuGroup.add(acSocket);

  // Modular power cable bundle exiting +X face
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.02, -0.05),
    new THREE.Vector3(0.55, 0.08, -0.14),
    new THREE.Vector3(0.68, 0.24, -0.24)
  ]);
  const cableMesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 16, 0.032, 10, false),
    mats.graphitePlastic
  );
  psuGroup.add(cableMesh);

  const psuAssembled = new THREE.Vector3(-0.72, 0.39, -0.05);
  psuGroup.position.copy(psuAssembled);
  root.add(psuGroup);
  tagHardwareGroup(psuGroup, 'psu', clickableMeshes);

  const psuAnchor = new THREE.Object3D();
  psuAnchor.position.set(0, 0.28, 0.2);
  psuGroup.add(psuAnchor);
  entries.push({
    id: 'psu',
    group: psuGroup,
    anchor: psuAnchor,
    assembledPos: psuAssembled.clone(),
    explodedOffset: new THREE.Vector3(-0.76, -0.16, 0.95),
    subAnchors: [
      addSubAnchor(psuGroup, 'psu-fan', 'Intake Cooling Fan', [0, 0.26, 0]),
      addSubAnchor(psuGroup, 'ac-switch', 'AC Mains Inlet & Breaker', [-0.35, 0, 0.12]),
      addSubAnchor(psuGroup, 'atx-loom', '24-Pin ATX & PCIe Loom', [0.55, 0.14, -0.16])
    ]
  });

  // =========================================================================
  // 11. INTERNAL OPTICAL DRIVE (CD / DVD / BLU-RAY DRIVE)
  // =========================================================================
  const optGroup = new THREE.Group();
  const optChassis = new THREE.Mesh(
    createRoundedPlateGeometry(0.62, 0.18, 0.68, 0.02),
    mats.brushedAluminum
  );
  optGroup.add(optChassis);

  const optBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.19, 0.69),
    mats.obsidianChassis
  );
  optBezel.position.x = 0.31;
  optGroup.add(optBezel);

  // Ejectable tray + spinning optical disc inside
  const trayGroup = new THREE.Group();
  const trayPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.025, 0.56),
    mats.graphitePlastic
  );
  trayGroup.add(trayPlate);

  const discMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.008, 36),
    mats.opticalDisc
  );
  discMesh.position.y = 0.02;
  trayGroup.add(discMesh);
  anim.opticalDiscSpin = discMesh;

  const laserLens = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 12, 12),
    mats.cobaltAccent
  );
  laserLens.position.set(-0.08, 0.018, 0);
  trayGroup.add(laserLens);

  trayGroup.position.set(0.26, 0.01, 0);
  optGroup.add(trayGroup);
  anim.opticalTray = trayGroup;

  const optAssembled = new THREE.Vector3(0.88, 2.25, 0.04);
  optGroup.position.copy(optAssembled);
  root.add(optGroup);
  tagHardwareGroup(optGroup, 'optical_drive', clickableMeshes);

  const optAnchor = new THREE.Object3D();
  optAnchor.position.set(0.15, 0.16, 0);
  optGroup.add(optAnchor);
  entries.push({
    id: 'optical_drive',
    group: optGroup,
    anchor: optAnchor,
    assembledPos: optAssembled.clone(),
    explodedOffset: new THREE.Vector3(0.85, 0.25, 0.85),
    subAnchors: [
      addSubAnchor(optGroup, 'disc-tray', 'Motorised Loading Tray', [0.36, 0.04, 0]),
      addSubAnchor(optGroup, 'laser-pickup', 'Laser Diode Pickup Lens', [0.18, 0.04, 0.06]),
      addSubAnchor(optGroup, 'spindle-hub', 'Disc Clamping Spindle', [0.26, 0.05, 0])
    ]
  });

  return {
    root,
    entries,
    chassisGroup
  };
}
