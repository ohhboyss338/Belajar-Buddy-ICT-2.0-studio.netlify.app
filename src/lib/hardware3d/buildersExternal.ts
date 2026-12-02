import * as THREE from 'three';
import type { HardwareMaterialLibrary } from './materials.ts';
import {
  addSubAnchor,
  createRoundedPlateGeometry,
  tagHardwareGroup,
  type BuiltHardwareEntry,
  type HardwareAnimationHandles
} from './types.ts';

export interface ExternalAssemblyResult {
  root: THREE.Group;
  entries: BuiltHardwareEntry[];
}

function addContactShadow(
  parent: THREE.Group,
  mats: HardwareMaterialLibrary,
  rx: number,
  rz: number
) {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(rx, rz),
    mats.contactShadow
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  shadow.userData.noShadow = true;
  parent.add(shadow);
}

export function buildExternalHardwareAssembly(
  mats: HardwareMaterialLibrary,
  clickableMeshes: THREE.Object3D[],
  anim: HardwareAnimationHandles
): ExternalAssemblyResult {
  const root = new THREE.Group();
  const entries: BuiltHardwareEntry[] = [];

  const registerExternal = (
    id: string,
    group: THREE.Group,
    pos: [number, number, number],
    anchorPos: [number, number, number],
    subAnchors: { id: string; label: string; anchor: THREE.Object3D }[],
    shadowSize: [number, number] = [1.4, 1.1]
  ) => {
    addContactShadow(group, mats, shadowSize[0], shadowSize[1]);
    group.position.set(pos[0], pos[1], pos[2]);
    root.add(group);
    tagHardwareGroup(group, id, clickableMeshes);

    const anchor = new THREE.Object3D();
    anchor.position.set(anchorPos[0], anchorPos[1], anchorPos[2]);
    group.add(anchor);

    entries.push({
      id,
      group,
      anchor,
      assembledPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      explodedOffset: new THREE.Vector3(0, 0.32, 0),
      subAnchors
    });
  };

  // =========================================================================
  // 1. KEYBOARD (QWERTY + NUMPAD + WRIST REST)
  // =========================================================================
  const kbGroup = new THREE.Group();
  const kbBase = new THREE.Mesh(
    createRoundedPlateGeometry(1.48, 0.075, 0.54, 0.03),
    mats.brushedAluminum
  );
  kbBase.rotation.x = Math.PI / 2;
  kbBase.position.set(0, 0.04, 0);
  kbBase.rotation.x = Math.PI / 2 + 0.08;
  kbGroup.add(kbBase);

  const kbKeys = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.025, 0.46),
    mats.keyboardSurface
  );
  kbKeys.position.set(0, 0.082, -0.01);
  kbKeys.rotation.x = 0.08;
  kbGroup.add(kbKeys);

  const kbRest = new THREE.Mesh(
    createRoundedPlateGeometry(1.46, 0.045, 0.2, 0.03),
    mats.graphitePlastic
  );
  kbRest.rotation.x = Math.PI / 2;
  kbRest.position.set(0, 0.024, 0.39);
  kbGroup.add(kbRest);

  registerExternal(
    'keyboard',
    kbGroup,
    [-3.2, 0, 2.6],
    [0, 0.34, 0],
    [
      addSubAnchor(kbGroup, 'qwerty-bank', 'Alphanumeric Key Matrix', [-0.22, 0.14, 0]),
      addSubAnchor(kbGroup, 'numpad', 'Numeric Keypad', [0.54, 0.14, 0]),
      addSubAnchor(kbGroup, 'wrist-rest', 'Ergonomic Wrist Rest', [0, 0.06, 0.39])
    ],
    [1.75, 1.1]
  );

  // =========================================================================
  // 2. OPTICAL MOUSE & TRACKERBALL
  // =========================================================================
  const mouseGroup = new THREE.Group();
  // Optical Mouse
  const mouseBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 24, 16),
    mats.graphitePlastic
  );
  mouseBody.scale.set(0.85, 0.55, 1.38);
  mouseBody.position.set(-0.28, 0.075, 0.02);
  mouseGroup.add(mouseBody);

  const scrollWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.025, 16),
    mats.tealHeatsink
  );
  scrollWheel.rotation.z = Math.PI / 2;
  scrollWheel.position.set(-0.28, 0.145, -0.09);
  mouseGroup.add(scrollWheel);

  const opticalGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.01, 16),
    mats.ledRedLaser
  );
  opticalGlow.position.set(-0.28, 0.014, 0.04);
  opticalGlow.userData.noShadow = true;
  mouseGroup.add(opticalGlow);

  // Ergonomic Trackerball unit beside it
  const tbBase = new THREE.Mesh(
    createRoundedPlateGeometry(0.42, 0.09, 0.52, 0.06),
    mats.obsidianChassis
  );
  tbBase.rotation.x = Math.PI / 2;
  tbBase.position.set(0.28, 0.055, 0.02);
  mouseGroup.add(tbBase);

  const tbSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 24, 24),
    mats.cobaltAccent
  );
  tbSphere.position.set(0.28, 0.14, -0.04);
  mouseGroup.add(tbSphere);

  registerExternal(
    'mouse_trackerball',
    mouseGroup,
    [-1.2, 0, 2.6],
    [0, 0.36, 0],
    [
      addSubAnchor(mouseGroup, 'optical-mouse', 'Optical Mouse & Scroll Wheel', [-0.28, 0.17, 0]),
      addSubAnchor(mouseGroup, 'trackerball-unit', 'Ergonomic Trackerball Sphere', [0.28, 0.24, -0.04])
    ],
    [1.25, 0.9]
  );

  // =========================================================================
  // 3. TOUCHSCREEN TABLET (DUAL INPUT/OUTPUT)
  // =========================================================================
  const touchGroup = new THREE.Group();
  const tabStand = new THREE.Mesh(
    createRoundedPlateGeometry(0.32, 0.03, 0.28, 0.02),
    mats.brushedAluminum
  );
  tabStand.rotation.x = Math.PI / 2;
  tabStand.position.set(0, 0.02, -0.08);
  touchGroup.add(tabStand);

  const tabPivot = new THREE.Group();
  const tabFrame = new THREE.Mesh(
    createRoundedPlateGeometry(0.92, 0.62, 0.045, 0.04),
    mats.obsidianChassis
  );
  tabPivot.add(tabFrame);

  const tabScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.54, 0.015),
    mats.monitorScreen
  );
  tabScreen.position.z = 0.022;
  tabPivot.add(tabScreen);

  tabPivot.position.set(0, 0.28, 0);
  tabPivot.rotation.x = -0.58;
  touchGroup.add(tabPivot);

  registerExternal(
    'touchscreen',
    touchGroup,
    [0.8, 0, 2.6],
    [0, 0.64, 0],
    [
      addSubAnchor(touchGroup, 'touch-glass', 'Capacitive Touch Layer', [0, 0.38, 0.14]),
      addSubAnchor(touchGroup, 'display-panel', 'IPS Output Display', [0.16, 0.24, 0.05])
    ],
    [1.2, 0.9]
  );

  // =========================================================================
  // 4. USB FLASH DRIVE & SD MEMORY CARD
  // =========================================================================
  const usbGroup = new THREE.Group();
  // USB Flash Stick
  const usbBody = new THREE.Mesh(
    createRoundedPlateGeometry(0.24, 0.08, 0.54, 0.02),
    mats.tealHeatsink
  );
  usbBody.rotation.x = Math.PI / 2;
  usbBody.position.set(-0.24, 0.05, 0.08);
  usbGroup.add(usbBody);

  const usbPlug = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.055, 0.2),
    mats.brushedAluminum
  );
  usbPlug.position.set(-0.24, 0.05, -0.26);
  usbGroup.add(usbPlug);

  // SD Card
  const sdShell = new THREE.Mesh(
    createRoundedPlateGeometry(0.32, 0.032, 0.42, 0.015),
    mats.obsidianChassis
  );
  sdShell.rotation.x = Math.PI / 2;
  sdShell.position.set(0.24, 0.024, 0);
  usbGroup.add(sdShell);

  const sdLock = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.038, 0.08),
    mats.amberAccent
  );
  sdLock.position.set(0.075, 0.028, -0.08);
  usbGroup.add(sdLock);

  const sdPins = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.01, 0.09),
    mats.goldPins
  );
  sdPins.position.set(0.24, 0.044, -0.15);
  usbGroup.add(sdPins);

  registerExternal(
    'usb_sd_flash',
    usbGroup,
    [2.6, 0, 2.6],
    [0, 0.3, 0],
    [
      addSubAnchor(usbGroup, 'usb-drive', 'USB Flash Memory Stick', [-0.24, 0.09, 0]),
      addSubAnchor(usbGroup, 'sd-card', 'SD / microSD Memory Card', [0.24, 0.06, 0])
    ],
    [1.1, 0.85]
  );

  // =========================================================================
  // 5. OPTICAL MEDIA (CD / DVD / BLU-RAY DISC)
  // =========================================================================
  const discGroup = new THREE.Group();
  const jewelBase = new THREE.Mesh(
    createRoundedPlateGeometry(0.76, 0.04, 0.72, 0.02),
    mats.graphitePlastic
  );
  jewelBase.rotation.x = Math.PI / 2;
  jewelBase.position.y = 0.025;
  discGroup.add(jewelBase);

  const opticalPlatter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.31, 0.014, 40),
    mats.opticalDisc
  );
  opticalPlatter.position.y = 0.056;
  discGroup.add(opticalPlatter);

  const discCenter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.024, 24),
    mats.obsidianChassis
  );
  discCenter.position.y = 0.058;
  discGroup.add(discCenter);

  registerExternal(
    'optical_disc',
    discGroup,
    [4.1, 0, 2.6],
    [0, 0.32, 0],
    [
      addSubAnchor(discGroup, 'pits-lands', 'Iridescent Pits & Lands Track', [0.2, 0.08, 0.14]),
      addSubAnchor(discGroup, 'disc-hub', 'Central Spindle Ring', [0, 0.09, 0])
    ],
    [1.05, 1.0]
  );

  // =========================================================================
  // 6. MAGNETIC TAPE CARTRIDGE (LTO)
  // =========================================================================
  const tapeGroup = new THREE.Group();
  const tapeShell = new THREE.Mesh(
    createRoundedPlateGeometry(0.78, 0.18, 0.76, 0.03),
    mats.obsidianChassis
  );
  tapeShell.rotation.x = Math.PI / 2;
  tapeShell.position.y = 0.095;
  tapeGroup.add(tapeShell);

  const tapeWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.02, 0.42),
    mats.temperedGlass
  );
  tapeWindow.position.set(0, 0.186, -0.04);
  tapeWindow.userData.noShadow = true;
  tapeGroup.add(tapeWindow);

  [-0.17, 0.17].forEach((rx) => {
    const reel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.09, 24),
      mats.copper
    );
    reel.position.set(rx, 0.11, -0.04);
    tapeGroup.add(reel);
  });

  const tapeLock = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.05, 0.06),
    mats.amberAccent
  );
  tapeLock.position.set(0.28, 0.18, 0.28);
  tapeGroup.add(tapeLock);

  registerExternal(
    'magnetic_tape',
    tapeGroup,
    [5.6, 0, 2.6],
    [0, 0.36, 0],
    [
      addSubAnchor(tapeGroup, 'tape-reels', 'Dual Spooling Tape Reels', [0, 0.2, -0.04]),
      addSubAnchor(tapeGroup, 'write-protect', 'Archive Shell & Lock Tab', [0.28, 0.2, 0.28])
    ],
    [1.1, 1.05]
  );

  // =========================================================================
  // 7. LCD / LED MONITOR
  // =========================================================================
  const monGroup = new THREE.Group();
  const monBase = new THREE.Mesh(
    createRoundedPlateGeometry(0.72, 0.04, 0.48, 0.03),
    mats.brushedAluminum
  );
  monBase.rotation.x = Math.PI / 2;
  monBase.position.y = 0.025;
  monGroup.add(monBase);

  const monNeck = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.72, 0.09),
    mats.brushedAluminum
  );
  monNeck.position.set(0, 0.38, -0.14);
  monGroup.add(monNeck);

  const monFrame = new THREE.Mesh(
    createRoundedPlateGeometry(1.66, 0.98, 0.06, 0.03),
    mats.obsidianChassis
  );
  monFrame.position.set(0, 0.84, 0);
  monGroup.add(monFrame);

  const monDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.88, 0.018),
    mats.monitorScreen
  );
  monDisplay.position.set(0, 0.84, 0.03);
  monGroup.add(monDisplay);

  registerExternal(
    'monitor',
    monGroup,
    [-3.4, 0, 0.5],
    [0, 1.42, 0],
    [
      addSubAnchor(monGroup, 'ips-panel', 'Anti-Glare LCD/LED Panel', [0, 0.9, 0.08]),
      addSubAnchor(monGroup, 'ergo-stand', 'Adjustable Ergonomic Stand', [0, 0.32, -0.14])
    ],
    [1.4, 0.95]
  );

  // =========================================================================
  // 8. WEBCAM & MICROPHONE
  // =========================================================================
  const camGroup = new THREE.Group();
  const camStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.04, 24),
    mats.graphitePlastic
  );
  camStand.position.y = 0.025;
  camGroup.add(camStand);

  const camPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.42, 14),
    mats.brushedAluminum
  );
  camPole.position.y = 0.24;
  camGroup.add(camPole);

  const camBar = new THREE.Mesh(
    createRoundedPlateGeometry(0.68, 0.2, 0.22, 0.05),
    mats.obsidianChassis
  );
  camBar.position.set(0, 0.48, 0);
  camGroup.add(camBar);

  const lensRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.06, 24),
    mats.brushedAluminum
  );
  lensRing.rotation.x = Math.PI / 2;
  lensRing.position.set(0, 0.48, 0.11);
  camGroup.add(lensRing);

  const lensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.058, 18, 18),
    mats.cobaltAccent
  );
  lensGlass.position.set(0, 0.48, 0.13);
  camGroup.add(lensGlass);

  // Dual stereo mic grilles
  [-0.22, 0.22].forEach((mx) => {
    const grille = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14),
      mats.tealHeatsink
    );
    grille.rotation.x = Math.PI / 2;
    grille.position.set(mx, 0.48, 0.11);
    camGroup.add(grille);
  });

  registerExternal(
    'webcam_mic',
    camGroup,
    [-1.4, 0, 0.7],
    [0, 0.74, 0],
    [
      addSubAnchor(camGroup, 'optical-lens', 'Glass Lens & CMOS Sensor', [0, 0.48, 0.16]),
      addSubAnchor(camGroup, 'stereo-mics', 'Dual Noise-Cancelling Mics', [-0.22, 0.48, 0.13]),
      addSubAnchor(camGroup, 'monitor-mount', 'Articulated Desk/Monitor Clip', [0, 0.22, 0])
    ],
    [0.9, 0.85]
  );

  // =========================================================================
  // 9. FLATBED SCANNER
  // =========================================================================
  const scanGroup = new THREE.Group();
  const scanBase = new THREE.Mesh(
    createRoundedPlateGeometry(0.92, 0.16, 1.18, 0.03),
    mats.obsidianChassis
  );
  scanBase.rotation.x = Math.PI / 2;
  scanBase.position.y = 0.085;
  scanGroup.add(scanBase);

  const glassBed = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.02, 0.98),
    mats.temperedGlass
  );
  glassBed.position.set(0, 0.172, 0);
  glassBed.userData.noShadow = true;
  scanGroup.add(glassBed);

  // Animated CCD scanning bar
  const scanBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.028, 0.06),
    mats.ledTeal
  );
  scanBar.position.set(0, 0.15, 0);
  scanGroup.add(scanBar);
  anim.scannerBar = scanBar;

  // Hinged lid raised ~28 degrees
  const lidPivot = new THREE.Group();
  const lidPlate = new THREE.Mesh(
    createRoundedPlateGeometry(0.9, 0.045, 1.16, 0.03),
    mats.graphitePlastic
  );
  lidPlate.rotation.x = Math.PI / 2;
  lidPlate.position.set(0, 0, 0.56);
  lidPivot.add(lidPlate);
  lidPivot.position.set(0, 0.18, -0.56);
  lidPivot.rotation.x = -0.46;
  scanGroup.add(lidPivot);

  registerExternal(
    'scanner',
    scanGroup,
    [0.5, 0, 0.6],
    [0, 0.68, 0],
    [
      addSubAnchor(scanGroup, 'glass-platen', 'Glass Platen Bed', [0, 0.19, 0.1]),
      addSubAnchor(scanGroup, 'ccd-bar', 'CCD Light & Scan Carriage', [0, 0.18, -0.05]),
      addSubAnchor(scanGroup, 'hinged-lid', 'Hinged Document Lid', [0, 0.44, -0.25])
    ],
    [1.35, 1.45]
  );

  // =========================================================================
  // 10. BARCODE & QR CODE SCANNER
  // =========================================================================
  const bcGroup = new THREE.Group();
  const bcStandBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.26, 0.05, 20),
    mats.graphitePlastic
  );
  bcStandBase.position.set(-0.18, 0.03, -0.1);
  bcGroup.add(bcStandBase);

  const bcHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.44, 16),
    mats.obsidianChassis
  );
  bcHandle.position.set(-0.18, 0.26, -0.06);
  bcHandle.rotation.x = 0.25;
  bcGroup.add(bcHandle);

  const bcHead = new THREE.Mesh(
    createRoundedPlateGeometry(0.22, 0.16, 0.34, 0.04),
    mats.graphitePlastic
  );
  bcHead.position.set(-0.18, 0.48, 0.08);
  bcHead.rotation.x = 0.42;
  bcGroup.add(bcHead);

  // Red scan beam
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.48, 4, 1, true),
    mats.ledRedLaser
  );
  beam.position.set(-0.02, 0.28, 0.24);
  beam.rotation.z = -0.35;
  beam.rotation.x = 0.45;
  beam.userData.noShadow = true;
  bcGroup.add(beam);
  anim.barcodeBeam = beam;

  // Printed Barcode + QR Ticket target
  const bcTicket = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.02, 0.56),
    mats.barcodePaper
  );
  bcTicket.position.set(0.22, 0.015, 0.16);
  bcGroup.add(bcTicket);

  registerExternal(
    'barcode_qr_reader',
    bcGroup,
    [2.4, 0, 0.7],
    [0, 0.64, 0],
    [
      addSubAnchor(bcGroup, 'scan-window', 'Laser / Optical Scan Window', [-0.18, 0.48, 0.2]),
      addSubAnchor(bcGroup, 'qr-product', 'Barcode & QR Sample Target', [0.22, 0.06, 0.16])
    ],
    [1.2, 1.1]
  );

  // =========================================================================
  // 11. RFID READER & CONTACTLESS TAG
  // =========================================================================
  const rfidGroup = new THREE.Group();
  const rfPad = new THREE.Mesh(
    createRoundedPlateGeometry(0.68, 0.09, 0.68, 0.08),
    mats.obsidianChassis
  );
  rfPad.rotation.x = Math.PI / 2;
  rfPad.position.set(-0.08, 0.05, 0);
  rfidGroup.add(rfPad);

  const rfRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.02, 12, 32),
    mats.ledTeal
  );
  rfRing.rotation.x = Math.PI / 2;
  rfRing.position.set(-0.08, 0.1, 0);
  rfidGroup.add(rfRing);

  // Hovering contactless RFID card showing gold coil / chip
  const rfCard = new THREE.Mesh(
    createRoundedPlateGeometry(0.54, 0.022, 0.34, 0.02),
    mats.chipCardFace
  );
  rfCard.rotation.x = Math.PI / 2 - 0.24;
  rfCard.position.set(0.12, 0.24, 0.08);
  rfidGroup.add(rfCard);

  registerExternal(
    'rfid_reader',
    rfidGroup,
    [4.1, 0, 0.7],
    [0, 0.44, 0],
    [
      addSubAnchor(rfidGroup, 'rf-pad', 'RF Induction Reader Pad', [-0.08, 0.12, 0]),
      addSubAnchor(rfidGroup, 'rfid-tag', 'RFID Smartcard & Copper Coil', [0.14, 0.28, 0.08])
    ],
    [1.1, 1.05]
  );

  // =========================================================================
  // 12. CHIP & PIN + MAGNETIC STRIPE TERMINAL
  // =========================================================================
  const cpGroup = new THREE.Group();
  const cpBody = new THREE.Mesh(
    createRoundedPlateGeometry(0.56, 0.2, 0.78, 0.05),
    mats.graphitePlastic
  );
  cpBody.rotation.x = Math.PI / 2 - 0.28;
  cpBody.position.set(0, 0.18, 0);
  cpGroup.add(cpBody);

  const cpScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.02, 0.22),
    mats.monitorScreen
  );
  cpScreen.rotation.x = -0.28;
  cpScreen.position.set(0, 0.3, -0.14);
  cpGroup.add(cpScreen);

  // PIN keypad grid
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const btn = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.025, 0.065),
        r === 3 && c === 2 ? mats.ledTeal : mats.brushedAluminum
      );
      btn.rotation.x = -0.28;
      btn.position.set(-0.11 + c * 0.11, 0.2 - r * 0.022, 0.06 + r * 0.08);
      cpGroup.add(btn);
    }
  }

  // Magnetic stripe side swipe rail
  const magRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.2, 0.74),
    mats.obsidianChassis
  );
  magRail.rotation.x = -0.28;
  magRail.position.set(0.3, 0.22, 0);
  cpGroup.add(magRail);

  // Inserted EMV Smartcard
  const emvCard = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.018, 0.44),
    mats.chipCardFace
  );
  emvCard.rotation.x = -0.28;
  emvCard.position.set(0, 0.08, 0.42);
  cpGroup.add(emvCard);

  registerExternal(
    'chip_pin_magstripe',
    cpGroup,
    [5.7, 0, 0.7],
    [0, 0.48, 0],
    [
      addSubAnchor(cpGroup, 'emv-slot', 'EMV Smartcard Chip Slot', [0, 0.1, 0.44]),
      addSubAnchor(cpGroup, 'mag-track', 'Magnetic Stripe Swipe Slot', [0.3, 0.24, 0]),
      addSubAnchor(cpGroup, 'pin-pad', 'Shielded PIN Keypad & Screen', [0, 0.28, -0.04])
    ],
    [1.15, 1.25]
  );

  // =========================================================================
  // 13. MULTIMEDIA SPEAKERS
  // =========================================================================
  const spkGroup = new THREE.Group();
  [-0.36, 0.36].forEach((sx) => {
    const cab = new THREE.Mesh(
      createRoundedPlateGeometry(0.42, 0.74, 0.44, 0.04),
      mats.obsidianChassis
    );
    cab.position.set(sx, 0.38, 0);
    spkGroup.add(cab);

    // Woofer cone
    const wooferRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.022, 12, 24),
      mats.brushedAluminum
    );
    wooferRing.position.set(sx, 0.28, 0.225);
    spkGroup.add(wooferRing);

    const wooferCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.06, 20),
      mats.tealHeatsink
    );
    wooferCone.rotation.x = -Math.PI / 2;
    wooferCone.position.set(sx, 0.28, 0.2);
    spkGroup.add(wooferCone);

    // Tweeter dome
    const tweeter = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 16, 16),
      mats.copper
    );
    tweeter.position.set(sx, 0.56, 0.22);
    spkGroup.add(tweeter);
  });

  registerExternal(
    'speakers',
    spkGroup,
    [-4.4, 0, -1.4],
    [0, 0.92, 0],
    [
      addSubAnchor(spkGroup, 'woofer', 'Mid-Bass Woofer Cone', [-0.36, 0.28, 0.25]),
      addSubAnchor(spkGroup, 'tweeter', 'Dome Tweeter & Bass Port', [0.36, 0.56, 0.24])
    ],
    [1.55, 0.95]
  );

  // =========================================================================
  // 14. LASER PRINTER
  // =========================================================================
  const lpGroup = new THREE.Group();
  const lpChassis = new THREE.Mesh(
    createRoundedPlateGeometry(1.12, 0.64, 0.98, 0.05),
    mats.graphitePlastic
  );
  lpChassis.position.y = 0.36;
  lpGroup.add(lpChassis);

  // Paper input cassette bottom
  const lpTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.14, 0.35),
    mats.obsidianChassis
  );
  lpTray.position.set(0, 0.1, 0.44);
  lpGroup.add(lpTray);

  // Printed paper sticking out top output tray
  const printedSheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.015, 0.48),
    mats.barcodePaper
  );
  printedSheet.position.set(0, 0.69, 0.18);
  printedSheet.rotation.x = 0.08;
  lpGroup.add(printedSheet);

  // Front LCD display panel
  const lpLcd = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.12, 0.03),
    mats.ledTeal
  );
  lpLcd.position.set(0.32, 0.6, 0.49);
  lpGroup.add(lpLcd);

  registerExternal(
    'laser_printer',
    lpGroup,
    [-2.3, 0, -1.5],
    [0, 0.88, 0],
    [
      addSubAnchor(lpGroup, 'paper-tray', 'Input Paper Cassette', [0, 0.14, 0.55]),
      addSubAnchor(lpGroup, 'toner-drum', 'Laser Drum & Toner Bay', [0, 0.42, 0.2]),
      addSubAnchor(lpGroup, 'output-tray', 'Output Catch Tray & LCD', [0, 0.72, 0.28])
    ],
    [1.45, 1.35]
  );

  // =========================================================================
  // 15. 3D PRINTER (ADDITIVE MANUFACTURING)
  // =========================================================================
  const p3Group = new THREE.Group();
  const p3Base = new THREE.Mesh(
    createRoundedPlateGeometry(1.06, 0.12, 0.98, 0.04),
    mats.obsidianChassis
  );
  p3Base.rotation.x = Math.PI / 2;
  p3Base.position.y = 0.065;
  p3Group.add(p3Base);

  // Gantry uprights + top beam
  [-0.45, 0.45].forEach((gx) => {
    const col = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.08, 0.1),
      mats.brushedAluminum
    );
    col.position.set(gx, 0.64, -0.04);
    p3Group.add(col);
  });
  const topBeam = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.08, 0.1),
    mats.brushedAluminum
  );
  topBeam.position.set(0, 1.18, -0.04);
  p3Group.add(topBeam);

  // Heated print bed + prototype pyramid/gear being printed
  const printBed = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.04, 0.68),
    mats.graphitePlastic
  );
  printBed.position.set(0, 0.18, 0.06);
  p3Group.add(printBed);

  const printedProto = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.18, 0.24, 8),
    mats.tealHeatsink
  );
  printedProto.position.set(0, 0.32, 0.06);
  p3Group.add(printedProto);

  // Animated Extruder gantry + brass nozzle
  const p3Head = new THREE.Group();
  const xRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.055, 0.06),
    mats.brushedAluminum
  );
  p3Group.add(xRail);
  xRail.position.set(0, 0.72, -0.04);

  const hotEndBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.18, 0.16),
    mats.cobaltAccent
  );
  p3Head.add(hotEndBlock);

  const brassNozzle = new THREE.Mesh(
    new THREE.ConeGeometry(0.035, 0.1, 12),
    mats.goldPins
  );
  brassNozzle.rotation.x = Math.PI;
  brassNozzle.position.y = -0.14;
  p3Head.add(brassNozzle);

  p3Head.position.set(0, 0.66, 0.04);
  p3Group.add(p3Head);
  anim.printer3dHead = p3Head;

  // Filament spool on side
  const spool = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.065, 14, 28),
    mats.amberAccent
  );
  spool.rotation.y = Math.PI / 2;
  spool.position.set(0.58, 0.96, -0.04);
  p3Group.add(spool);

  registerExternal(
    'printer_3d',
    p3Group,
    [-0.2, 0, -1.5],
    [0, 1.38, 0],
    [
      addSubAnchor(p3Group, 'extruder-head', 'Heated Extruder & Nozzle', [0, 0.68, 0.12]),
      addSubAnchor(p3Group, 'print-bed', 'Heated Build Plate & Model', [0, 0.28, 0.16]),
      addSubAnchor(p3Group, 'filament-spool', 'PLA Filament Spool', [0.58, 0.96, 0])
    ],
    [1.35, 1.25]
  );

  // =========================================================================
  // 16. WIDE-FORMAT CAD PLOTTER
  // =========================================================================
  const pltGroup = new THREE.Group();
  // Dual legs
  [-0.58, 0.58].forEach((lx) => {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.92, 0.1),
      mats.brushedAluminum
    );
    leg.position.set(lx, 0.47, 0);
    pltGroup.add(leg);

    const foot = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.05, 0.62),
      mats.obsidianChassis
    );
    foot.position.set(lx, 0.025, 0);
    pltGroup.add(foot);
  });

  // Top wide plotting gantry
  const pltHeadBeam = new THREE.Mesh(
    createRoundedPlateGeometry(1.42, 0.24, 0.34, 0.04),
    mats.graphitePlastic
  );
  pltHeadBeam.position.set(0, 1.0, -0.02);
  pltGroup.add(pltHeadBeam);

  // Draped CAD blueprint paper sheet
  const blueprint = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.58, 0.02),
    mats.blueprintPaper
  );
  blueprint.position.set(0, 0.74, 0.22);
  blueprint.rotation.x = -0.35;
  pltGroup.add(blueprint);

  // Sliding pen carriage
  const carriage = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.14, 0.16),
    mats.tealHeatsink
  );
  carriage.position.set(0, 0.98, 0.18);
  pltGroup.add(carriage);
  anim.plotterCarriage = carriage;

  registerExternal(
    'plotter',
    pltGroup,
    [2.0, 0, -1.5],
    [0, 1.3, 0],
    [
      addSubAnchor(pltGroup, 'pen-carriage', 'Sliding Vector Pen Carriage', [0, 1.02, 0.2]),
      addSubAnchor(pltGroup, 'cad-roll', 'A0 Blueprint Paper Roll', [0, 0.72, 0.25])
    ],
    [1.65, 1.0]
  );

  // =========================================================================
  // 17. OMR & OCR OPTICAL SHEET READER
  // =========================================================================
  const omrGroup = new THREE.Group();
  const omrBody = new THREE.Mesh(
    createRoundedPlateGeometry(0.84, 0.38, 0.68, 0.04),
    mats.graphitePlastic
  );
  omrBody.position.y = 0.2;
  omrGroup.add(omrBody);

  const feedRamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.03, 0.42),
    mats.brushedAluminum
  );
  feedRamp.position.set(0, 0.48, -0.18);
  feedRamp.rotation.x = 0.52;
  omrGroup.add(feedRamp);

  // Shaded OMR MCQ answer form exiting front tray
  const omrSheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.015, 0.64),
    mats.omrPaper
  );
  omrSheet.position.set(0, 0.22, 0.44);
  omrSheet.rotation.x = 0.18;
  omrGroup.add(omrSheet);

  registerExternal(
    'omr_ocr_reader',
    omrGroup,
    [4.1, 0, -1.5],
    [0, 0.76, 0],
    [
      addSubAnchor(omrGroup, 'sheet-feeder', 'Automatic Sheet Feeder', [0, 0.48, -0.18]),
      addSubAnchor(omrGroup, 'omr-form', 'OMR Shaded Bubble Sheet', [0, 0.24, 0.46])
    ],
    [1.2, 1.25]
  );

  // =========================================================================
  // 18. ANALOGUE SENSORS & ADC MODULE
  // =========================================================================
  const senGroup = new THREE.Group();
  const adcPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.05, 0.58),
    mats.pcbMain
  );
  adcPcb.position.y = 0.04;
  senGroup.add(adcPcb);

  const adcChip = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.07, 0.24),
    mats.siliconIc
  );
  adcChip.position.set(0, 0.09, 0);
  senGroup.add(adcChip);

  const oledDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.04, 0.18),
    mats.ledTeal
  );
  oledDisplay.position.set(0, 0.1, -0.18);
  senGroup.add(oledDisplay);

  // Stainless temperature thermistor probe
  const probeRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.024, 0.52, 14),
    mats.chromePlatter
  );
  probeRod.rotation.z = 0.42;
  probeRod.position.set(-0.34, 0.22, 0.16);
  senGroup.add(probeRod);

  // Light LDR / Humidity glass dome
  const ldrDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 20, 16),
    mats.amberAccent
  );
  ldrDome.position.set(0.28, 0.13, 0.14);
  senGroup.add(ldrDome);

  registerExternal(
    'sensors_adc',
    senGroup,
    [5.8, 0, -1.5],
    [0, 0.56, 0],
    [
      addSubAnchor(senGroup, 'temp-probe', 'Temperature Thermistor Probe', [-0.36, 0.28, 0.16]),
      addSubAnchor(senGroup, 'ldr-dome', 'Light (LDR) & Humidity Dome', [0.28, 0.18, 0.14]),
      addSubAnchor(senGroup, 'adc-board', 'ADC Converter & Readout', [0, 0.14, -0.12])
    ],
    [1.15, 0.95]
  );

  // =========================================================================
  // 19. MULTIMEDIA DATA PROJECTOR
  // =========================================================================
  const projGroup = new THREE.Group();
  const projBody = new THREE.Mesh(
    createRoundedPlateGeometry(0.92, 0.28, 0.72, 0.06),
    mats.obsidianChassis
  );
  projBody.position.y = 0.18;
  projGroup.add(projBody);

  const projLensHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.15, 0.14, 24),
    mats.brushedAluminum
  );
  projLensHousing.rotation.x = Math.PI / 2;
  projLensHousing.position.set(-0.22, 0.18, 0.36);
  projGroup.add(projLensHousing);

  const projGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 20, 18),
    mats.cobaltAccent
  );
  projGlass.position.set(-0.22, 0.18, 0.42);
  projGroup.add(projGlass);

  // Cooling vent accent louvers
  const projAccent = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.14, 0.04),
    mats.tealHeatsink
  );
  projAccent.position.set(0.24, 0.18, 0.35);
  projGroup.add(projAccent);

  registerExternal(
    'projector',
    projGroup,
    [-2.6, 0, -3.4],
    [0, 0.56, 0],
    [
      addSubAnchor(projGroup, 'proj-lens', 'Optical Projection Lens', [-0.22, 0.18, 0.42]),
      addSubAnchor(projGroup, 'proj-vents', 'Cooling Exhaust & Controls', [0.24, 0.22, 0.25])
    ],
    [1.25, 1.05]
  );

  // =========================================================================
  // 20. CONTROL SYSTEM ACTUATOR (LINEAR SERVO)
  // =========================================================================
  const actGroup = new THREE.Group();
  const actMotor = new THREE.Mesh(
    createRoundedPlateGeometry(0.42, 0.32, 0.42, 0.04),
    mats.obsidianChassis
  );
  actMotor.position.set(-0.28, 0.18, 0);
  actGroup.add(actMotor);

  const actBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.56, 20),
    mats.tealHeatsink
  );
  actBarrel.rotation.z = Math.PI / 2;
  actBarrel.position.set(0.16, 0.18, 0);
  actGroup.add(actBarrel);

  // Moving piston rod
  const piston = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.52, 16),
    mats.chromePlatter
  );
  piston.rotation.z = Math.PI / 2;
  piston.position.set(0.46, 0.18, 0);
  actGroup.add(piston);
  anim.actuatorPiston = piston;

  registerExternal(
    'actuator',
    actGroup,
    [-0.6, 0, -3.4],
    [0, 0.56, 0],
    [
      addSubAnchor(actGroup, 'stepper-motor', 'Electric Drive Motor', [-0.28, 0.24, 0]),
      addSubAnchor(actGroup, 'piston-rod', 'Linear Steel Piston Rod', [0.46, 0.22, 0])
    ],
    [1.45, 0.85]
  );

  // =========================================================================
  // 21. WIRELESS ROUTER / GATEWAY
  // =========================================================================
  const rtrGroup = new THREE.Group();
  const rtrBody = new THREE.Mesh(
    createRoundedPlateGeometry(0.92, 0.14, 0.56, 0.05),
    mats.obsidianChassis
  );
  rtrBody.position.y = 0.09;
  rtrGroup.add(rtrBody);

  // 4x articulated Wi-Fi antennas
  [-0.36, -0.14, 0.14, 0.36].forEach((ax, idx) => {
    const ant = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.028, 0.62, 12),
      mats.graphitePlastic
    );
    ant.position.set(ax, 0.42, -0.22);
    ant.rotation.z = (idx - 1.5) * 0.12;
    rtrGroup.add(ant);
  });

  // Status LEDs front edge
  for (let i = 0; i < 4; i++) {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.02, 0.02),
      i === 1 ? mats.amberAccent : mats.ledTeal
    );
    led.position.set(-0.24 + i * 0.14, 0.1, 0.28);
    rtrGroup.add(led);
  }

  // Rear WAN + LAN RJ45 ports
  const rtrPorts = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.07, 0.04),
    mats.cobaltAccent
  );
  rtrPorts.position.set(0, 0.09, -0.28);
  rtrGroup.add(rtrPorts);

  registerExternal(
    'router',
    rtrGroup,
    [1.6, 0, -3.4],
    [0, 0.84, 0],
    [
      addSubAnchor(rtrGroup, 'wifi-antennas', 'Dual-Band Wi-Fi Antennas', [-0.36, 0.56, -0.22]),
      addSubAnchor(rtrGroup, 'wan-lan-ports', 'WAN & 4x LAN RJ45 Ports', [0, 0.1, -0.28]),
      addSubAnchor(rtrGroup, 'status-leds', 'Firewall & Link LEDs', [0, 0.12, 0.28])
    ],
    [1.25, 0.95]
  );

  // =========================================================================
  // 22. NETWORK SWITCH (16-PORT MANAGED LAN SWITCH)
  // =========================================================================
  const swGroup = new THREE.Group();
  const swChassis = new THREE.Mesh(
    createRoundedPlateGeometry(1.18, 0.2, 0.66, 0.03),
    mats.brushedAluminum
  );
  swChassis.position.y = 0.12;
  swGroup.add(swChassis);

  // 2x8 RJ45 port cages across front bezel
  for (let col = 0; col < 8; col++) {
    const port = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.065, 0.04),
      mats.obsidianChassis
    );
    port.position.set(-0.42 + col * 0.105, 0.12, 0.335);
    swGroup.add(port);

    const pLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.015, 0.015),
      col % 3 === 0 ? mats.ledAmber : mats.ledTeal
    );
    pLed.position.set(-0.42 + col * 0.105, 0.17, 0.34);
    swGroup.add(pLed);
  }

  registerExternal(
    'network_switch',
    swGroup,
    [3.6, 0, -3.4],
    [0, 0.52, 0],
    [
      addSubAnchor(swGroup, 'rj45-bank', '16-Port RJ45 Ethernet Bank', [-0.15, 0.14, 0.34]),
      addSubAnchor(swGroup, 'mac-engine', 'MAC Address Lookup ASIC', [0.28, 0.22, 0])
    ],
    [1.45, 0.95]
  );

  // =========================================================================
  // 23. NETWORK BRIDGE & LEGACY HUB PAIR
  // =========================================================================
  const bhGroup = new THREE.Group();
  // Bridge unit (left)
  const bridgeBox = new THREE.Mesh(
    createRoundedPlateGeometry(0.5, 0.15, 0.44, 0.03),
    mats.tealHeatsink
  );
  bridgeBox.position.set(-0.34, 0.09, 0);
  bhGroup.add(bridgeBox);

  [-0.44, -0.24].forEach((px) => {
    const bp = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.07, 0.04),
      mats.goldPins
    );
    bp.position.set(px, 0.09, 0.22);
    bhGroup.add(bp);
  });

  // Hub unit (right)
  const hubBox = new THREE.Mesh(
    createRoundedPlateGeometry(0.54, 0.14, 0.44, 0.03),
    mats.graphitePlastic
  );
  hubBox.position.set(0.34, 0.085, 0);
  bhGroup.add(hubBox);

  for (let i = 0; i < 4; i++) {
    const hp = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.06, 0.04),
      mats.amberAccent
    );
    hp.position.set(0.18 + i * 0.105, 0.085, 0.22);
    bhGroup.add(hp);
  }

  registerExternal(
    'network_bridge_hub',
    bhGroup,
    [5.6, 0, -3.4],
    [0, 0.48, 0],
    [
      addSubAnchor(bhGroup, 'bridge-unit', '2-Segment LAN Bridge', [-0.34, 0.17, 0]),
      addSubAnchor(bhGroup, 'hub-unit', 'Broadcast Repeater Hub', [0.34, 0.16, 0])
    ],
    [1.45, 0.85]
  );

  return {
    root,
    entries
  };
}
