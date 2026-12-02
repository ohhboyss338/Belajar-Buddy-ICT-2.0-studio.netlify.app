import * as THREE from 'three';

export interface BuiltHardwareEntry {
  id: string;
  group: THREE.Group;
  anchor: THREE.Object3D;
  assembledPos: THREE.Vector3;
  explodedOffset: THREE.Vector3;
  soloPos?: THREE.Vector3;
  subAnchors: {
    id: string;
    label: string;
    anchor: THREE.Object3D;
  }[];
}

export interface HardwareAnimationHandles {
  fans: THREE.Object3D[];
  hddPlatter: THREE.Object3D | null;
  hddArm: THREE.Object3D | null;
  opticalDiscSpin: THREE.Object3D | null;
  opticalTray: THREE.Object3D | null;
  scannerBar: THREE.Object3D | null;
  printer3dHead: THREE.Object3D | null;
  plotterCarriage: THREE.Object3D | null;
  actuatorPiston: THREE.Object3D | null;
  barcodeBeam: THREE.Object3D | null;
  temperedGlassPanel: THREE.Object3D | null;
}

export function createRoundedPlateGeometry(
  width: number,
  height: number,
  depth: number,
  radius = 0.06
): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.4, hh * 0.4);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: Math.min(0.015, depth * 0.25),
    bevelSize: Math.min(0.015, depth * 0.25),
    bevelSegments: 2
  });
  geo.center();
  return geo;
}

export function tagHardwareGroup(
  group: THREE.Object3D,
  hardwareId: string,
  clickableMeshes: THREE.Object3D[],
  castShadow = true
) {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.userData.hardwareId = hardwareId;
      if (castShadow && !mesh.userData.noShadow) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
      clickableMeshes.push(mesh);
    }
  });
}

export function addSubAnchor(
  parent: THREE.Object3D,
  id: string,
  label: string,
  pos: [number, number, number]
): { id: string; label: string; anchor: THREE.Object3D } {
  const anchor = new THREE.Object3D();
  anchor.position.set(pos[0], pos[1], pos[2]);
  parent.add(anchor);
  return { id, label, anchor };
}

export function createAxialFan(
  radius: number,
  mats: {
    frameMat: THREE.Material;
    bladeMat: THREE.Material;
    hubMat: THREE.Material;
  },
  bladeCount = 9
): { root: THREE.Group; rotor: THREE.Group } {
  const root = new THREE.Group();

  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, radius * 0.28, 28, 1, true),
    mats.frameMat
  );
  shroud.material = mats.frameMat;
  root.add(shroud);

  const ringTop = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.98, radius * 0.06, 8, 28),
    mats.frameMat
  );
  ringTop.rotation.x = Math.PI / 2;
  ringTop.position.y = radius * 0.14;
  root.add(ringTop);

  const rotor = new THREE.Group();
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, radius * 0.2, 20),
    mats.hubMat
  );
  rotor.add(hub);

  const bladeGeo = new THREE.BoxGeometry(radius * 0.62, radius * 0.03, radius * 0.18);
  for (let i = 0; i < bladeCount; i++) {
    const angle = (i / bladeCount) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, mats.bladeMat);
    blade.position.set(
      Math.cos(angle) * radius * 0.56,
      0,
      Math.sin(angle) * radius * 0.56
    );
    blade.rotation.y = -angle;
    blade.rotation.x = 0.42;
    rotor.add(blade);
  }
  root.add(rotor);

  return { root, rotor };
}
