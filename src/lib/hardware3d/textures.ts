import * as THREE from 'three';

export interface HardwareTextureBundle {
  pcbMain: THREE.CanvasTexture;
  pcbGpu: THREE.CanvasTexture;
  cpuIhs: THREE.CanvasTexture;
  biosChip: THREE.CanvasTexture;
  keyboardKeys: THREE.CanvasTexture;
  monitorScreen: THREE.CanvasTexture;
  blueprintSheet: THREE.CanvasTexture;
  barcodeSheet: THREE.CanvasTexture;
  omrForm: THREE.CanvasTexture;
  chipCard: THREE.CanvasTexture;
  studioGrid: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  brushedBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for procedural textures.');
  }
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeat?: [number, number]
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function createPcbCanvas(baseBg: string, traceColor: string, padColor: string): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseBg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven fiberglass grid
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Parallel bus copper traces
  ctx.strokeStyle = traceColor;
  ctx.lineWidth = 2;
  for (let lane = 0; lane < 22; lane++) {
    const startY = 24 + lane * 21;
    ctx.beginPath();
    ctx.moveTo(0, startY);
    ctx.lineTo(140 + (lane % 4) * 28, startY);
    ctx.lineTo(190 + (lane % 4) * 28, startY + 26);
    ctx.lineTo(512, startY + 26);
    ctx.stroke();
  }

  // Vertical traces & micro-vias
  for (let col = 0; col < 16; col++) {
    const x = 28 + col * 30;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 220);
    ctx.lineTo(x + 14, 236);
    ctx.lineTo(x + 14, 512);
    ctx.stroke();
  }

  // Gold solder vias & test pads
  ctx.fillStyle = padColor;
  for (let r = 0; r < 14; r++) {
    for (let c = 0; c < 14; c++) {
      if ((r + c) % 3 === 0) {
        const px = 22 + c * 35;
        const py = 20 + r * 35;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = baseBg;
        ctx.beginPath();
        ctx.arc(px, py, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = padColor;
      }
    }
  }

  // Silkscreen markings
  ctx.fillStyle = 'rgba(205, 240, 232, 0.45)';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('PCB REV 4.2 · IGCSE 0417 BUS', 24, 30);
  ctx.fillText('PCIe / SATA / DDR4 SIGNAL', 24, 492);
  return canvas;
}

function createCpuIhsCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#AEB9BC');
  grad.addColorStop(0.5, '#D4DFDF');
  grad.addColorStop(1, '#98A4A8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed metal lines
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  for (let y = 0; y < 512; y += 2) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Pin-1 alignment triangle
  ctx.fillStyle = '#D4AF37';
  ctx.beginPath();
  ctx.moveTo(42, 465);
  ctx.lineTo(84, 465);
  ctx.lineTo(42, 423);
  ctx.closePath();
  ctx.fill();

  // Laser etched markings
  ctx.fillStyle = '#253336';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('CORE x64 CPU', 256, 175);
  ctx.font = 'bold 22px monospace';
  ctx.fillText('ALU · CU · REGISTERS', 256, 230);
  ctx.font = '18px monospace';
  ctx.fillText('IGCSE 0417 · 4.20 GHz', 256, 275);
  ctx.fillText('FETCH-DECODE-EXECUTE', 256, 315);

  ctx.strokeStyle = '#33464A';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 416, 416);
  return canvas;
}

function createBiosChipCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#15191C';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#2D3A3E';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 232, 232);

  // Notch circle
  ctx.fillStyle = '#2A3337';
  ctx.beginPath();
  ctx.arc(38, 38, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#D0E8E2';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('BIOS ROM', 128, 108);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#5EEAD4';
  ctx.fillText('NON-VOLATILE', 128, 144);
  ctx.fillStyle = '#98BEB6';
  ctx.fillText('BOOT FIRMWARE', 128, 174);
  return canvas;
}

function createKeyboardCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(1024, 384);
  ctx.fillStyle = '#0D1E1D';
  ctx.fillRect(0, 0, 1024, 384);

  const rows = [
    ['ESC', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'DEL', 'NUM', '/', '*', '-'],
    ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'BKSP', '7', '8', '9', '+'],
    ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\', '4', '5', '6', '+'],
    ['CAPS', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'ENTER', '', '1', '2', '3', 'ENT'],
    ['SHIFT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'SHIFT', 'UP', '', '0', '0', '.', 'ENT'],
    ['CTRL', 'ALT', 'CMD', 'SPACE', 'SPACE', 'SPACE', 'SPACE', 'ALT', 'FN', 'LEFT', 'DN', 'RGHT', '', '', '', '', '', '']
  ];

  const cols = 18;
  const keyW = 50;
  const keyH = 50;
  const gap = 5;

  rows.forEach((row, r) => {
    row.forEach((label, c) => {
      if (!label) return;
      const x = 18 + c * (keyW + gap);
      const y = 24 + r * (keyH + gap);

      const isAccent = label === 'ENTER' || label === 'ESC' || label === 'SPACE';
      ctx.fillStyle = isAccent ? '#14554E' : '#182A2C';
      ctx.strokeStyle = isAccent ? '#2DD4BF' : '#2E4C4A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, keyW, keyH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isAccent ? '#99F6E4' : '#DCECE8';
      ctx.font = label.length > 3 ? 'bold 11px sans-serif' : 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + keyW / 2, y + 30);
    });
  });

  return canvas;
}

function createMonitorScreenCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(1024, 576);
  const bg = ctx.createLinearGradient(0, 0, 1024, 576);
  bg.addColorStop(0, '#071D1C');
  bg.addColorStop(1, '#0D2F3A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 576);

  // Subtle circuit grid
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.1)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 576);
    ctx.stroke();
  }
  for (let y = 0; y < 576; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Top bar
  ctx.fillStyle = '#092422';
  ctx.fillRect(0, 0, 1024, 44);
  ctx.fillStyle = '#5EEAD4';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('IGCSE ICT 0417 · WORKSTATION MONITOR (LED / IPS OUTPUT)', 28, 28);

  // Window card
  ctx.fillStyle = 'rgba(14, 41, 39, 0.92)';
  ctx.strokeStyle = '#1E5B54';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(48, 76, 560, 390, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Fetch-Decode-Execute Cycle', 76, 120);

  const boxes = [
    { label: 'INPUT (Keyboard / Sensor)', y: 155, col: '#14B8A6' },
    { label: 'CPU (CU + ALU + Registers)', y: 245, col: '#38BDF8' },
    { label: 'PRIMARY MEMORY (RAM / ROM)', y: 335, col: '#F59E0B' }
  ];
  boxes.forEach((b) => {
    ctx.fillStyle = '#0B2220';
    ctx.strokeStyle = b.col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(76, b.y, 496, 62, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E9F5F2';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(b.label, 100, b.y + 38);
  });

  // Telemetry panel
  ctx.fillStyle = 'rgba(11, 34, 32, 0.95)';
  ctx.strokeStyle = '#1E5B54';
  ctx.beginPath();
  ctx.roundRect(640, 76, 336, 390, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#5EEAD4';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Live Hardware Output', 668, 120);

  const bars = [0.85, 0.62, 0.92, 0.48, 0.76];
  bars.forEach((v, idx) => {
    const bx = 668 + idx * 58;
    const bh = 210 * v;
    ctx.fillStyle = idx % 2 === 0 ? '#14B8A6' : '#38BDF8';
    ctx.fillRect(bx, 380 - bh, 36, bh);
  });

  // Dock bar
  ctx.fillStyle = '#092422';
  ctx.beginPath();
  ctx.roundRect(312, 502, 400, 48, 14);
  ctx.fill();
  ctx.fillStyle = '#98BEB6';
  ctx.font = '15px monospace';
  ctx.fillText('DISPLAY: 1920x1080 · 60Hz · ANTI-GLARE', 345, 532);

  return canvas;
}

function createBlueprintCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#0B3452';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(186, 230, 253, 0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 512; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 56, 416, 340);
  ctx.strokeRect(48, 56, 208, 170);
  ctx.strokeRect(256, 56, 208, 220);
  ctx.beginPath();
  ctx.arc(360, 165, 54, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#E0F2FE';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('A0 CAD ARCHITECTURAL VECTOR PLAN', 62, 434);
  ctx.font = '14px monospace';
  ctx.fillText('SCALE 1:50 · PLOTTER OUTPUT', 62, 464);
  return canvas;
}

function createBarcodeSheetCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#D8E8E4';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#0D2120';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('DIRECT DATA ENTRY', 42, 60);

  // 1D Barcode bars
  let x = 42;
  const widths = [6, 3, 10, 4, 8, 3, 5, 11, 4, 7, 3, 9, 5, 4, 10, 3, 6, 8, 4, 7, 3, 9];
  widths.forEach((w, idx) => {
    if (idx % 2 === 0) {
      ctx.fillStyle = '#071716';
      ctx.fillRect(x, 96, w * 1.8, 120);
    }
    x += w * 1.8 + 4;
  });
  ctx.fillStyle = '#071716';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('5 012345 678900', 48, 248);

  // 2D QR Grid
  ctx.strokeStyle = '#071716';
  ctx.lineWidth = 8;
  ctx.strokeRect(290, 278, 170, 170);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r * 3 + c * 5) % 2 === 0) {
        ctx.fillRect(306 + c * 18, 294 + r * 18, 14, 14);
      }
    }
  }
  ctx.font = 'bold 18px monospace';
  ctx.fillText('QR URL / ID', 64, 340);
  ctx.fillText('POS LOOKUP CODE', 64, 376);
  return canvas;
}

function createOmrFormCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#DDEBE7';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#0A2523';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('IGCSE 0417 OMR ANSWER SHEET', 44, 52);

  // Timing marks down left margin
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(20, 80 + i * 34, 14, 14);
  }

  const labels = ['A', 'B', 'C', 'D'];
  for (let q = 0; q < 9; q++) {
    const y = 104 + q * 42;
    ctx.fillStyle = '#133C38';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`Q${q + 1}`, 54, y + 6);

    const shaded = (q * 3 + 1) % 4;
    for (let opt = 0; opt < 4; opt++) {
      const cx = 135 + opt * 82;
      ctx.strokeStyle = '#14B8A6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(cx - 22, y - 13, 44, 26, 8);
      ctx.stroke();

      if (opt === shaded) {
        ctx.fillStyle = '#0A1615';
        ctx.beginPath();
        ctx.roundRect(cx - 19, y - 10, 38, 20, 6);
        ctx.fill();
      } else {
        ctx.fillStyle = '#245852';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(labels[opt], cx - 5, y + 5);
      }
    }
  }
  return canvas;
}

function createChipCardCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 320);
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#0F3F3B');
  grad.addColorStop(1, '#082032');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Magnetic stripe back bar strip on top visual
  ctx.fillStyle = '#111517';
  ctx.fillRect(0, 26, 512, 42);

  // EMV Gold Chip
  ctx.fillStyle = '#D4AF37';
  ctx.beginPath();
  ctx.roundRect(62, 112, 84, 64, 10);
  ctx.fill();
  ctx.strokeStyle = '#7C6212';
  ctx.lineWidth = 3;
  ctx.strokeRect(76, 124, 56, 40);

  // Contactless RFID arcs
  ctx.strokeStyle = '#5EEAD4';
  ctx.lineWidth = 5;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(415, 144, i * 16, -0.7, 0.7);
    ctx.stroke();
  }

  ctx.fillStyle = '#DDF2ED';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('EMV CHIP + RFID', 62, 232);
  ctx.font = '18px monospace';
  ctx.fillStyle = '#98BEB6';
  ctx.fillText('4012  8810  0417  2026', 62, 272);
  return canvas;
}

function createStudioGridCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#0D2624';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(94, 234, 212, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(94, 234, 212, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 64; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  return canvas;
}

function createContactShadowCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 122);
  grad.addColorStop(0, 'rgba(2, 10, 9, 0.72)');
  grad.addColorStop(0.55, 'rgba(2, 10, 9, 0.34)');
  grad.addColorStop(1, 'rgba(2, 10, 9, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

function createBrushedBumpCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const shade = 112 + Math.floor((Math.sin(y * 1.9) * 0.5 + 0.5) * 32);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  return canvas;
}

export function createHardwareTextures(maxAnisotropy: number): HardwareTextureBundle {
  const pcbMain = finalizeColorTexture(
    createPcbCanvas('#156358', 'rgba(120, 244, 218, 0.56)', '#F4C950'),
    maxAnisotropy
  );
  const pcbGpu = finalizeColorTexture(
    createPcbCanvas('#184152', 'rgba(56, 189, 248, 0.45)', '#F4C950'),
    maxAnisotropy
  );
  const cpuIhs = finalizeColorTexture(createCpuIhsCanvas(), maxAnisotropy);
  const biosChip = finalizeColorTexture(createBiosChipCanvas(), maxAnisotropy);
  const keyboardKeys = finalizeColorTexture(createKeyboardCanvas(), maxAnisotropy);
  const monitorScreen = finalizeColorTexture(createMonitorScreenCanvas(), maxAnisotropy);
  const blueprintSheet = finalizeColorTexture(createBlueprintCanvas(), maxAnisotropy);
  const barcodeSheet = finalizeColorTexture(createBarcodeSheetCanvas(), maxAnisotropy);
  const omrForm = finalizeColorTexture(createOmrFormCanvas(), maxAnisotropy);
  const chipCard = finalizeColorTexture(createChipCardCanvas(), maxAnisotropy);
  const studioGrid = finalizeColorTexture(createStudioGridCanvas(), maxAnisotropy, [18, 18]);

  const contactShadow = new THREE.CanvasTexture(createContactShadowCanvas());
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;

  // Linear bump texture (do NOT set SRGBColorSpace on data maps)
  const brushedBump = new THREE.CanvasTexture(createBrushedBumpCanvas());
  brushedBump.wrapS = THREE.RepeatWrapping;
  brushedBump.wrapT = THREE.RepeatWrapping;
  brushedBump.repeat.set(4, 4);
  brushedBump.needsUpdate = true;

  const all = [
    pcbMain,
    pcbGpu,
    cpuIhs,
    biosChip,
    keyboardKeys,
    monitorScreen,
    blueprintSheet,
    barcodeSheet,
    omrForm,
    chipCard,
    studioGrid,
    contactShadow,
    brushedBump
  ];

  return {
    pcbMain,
    pcbGpu,
    cpuIhs,
    biosChip,
    keyboardKeys,
    monitorScreen,
    blueprintSheet,
    barcodeSheet,
    omrForm,
    chipCard,
    studioGrid,
    contactShadow,
    brushedBump,
    dispose: () => {
      all.forEach((t) => t.dispose());
    }
  };
}
