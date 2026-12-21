// Surface appearance icons shared by the Studio editor and playable experiences.
const MECHANICAL_SURFACES = new Set(["Hinge", "Motor", "SteppingMotor"]);

export function makeLegacySurfaceIcon(THREE, surface, width, height) {
  if (!MECHANICAL_SURFACES.has(surface)) return null;

  const icon = new THREE.Group();
  const hingeMaterial = new THREE.MeshStandardMaterial({
    color: "#f5d21f",
    roughness: 0.48,
    metalness: 0.08,
  });
  const motorMaterial = new THREE.MeshStandardMaterial({
    color: "#899297",
    roughness: 0.42,
    metalness: 0.38,
  });
  const add = (geometry, material, position, rotation = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    icon.add(mesh);
  };

  // Yellow hinge leaves and pin, modeled as Roblox's legacy surface adornment.
  add(new THREE.BoxGeometry(0.42, 0.7, 0.09), hingeMaterial, [-0.23, 0, 0]);
  add(new THREE.BoxGeometry(0.42, 0.7, 0.09), hingeMaterial, [0.23, 0, 0]);
  add(new THREE.CylinderGeometry(0.105, 0.105, 0.94, 16), hingeMaterial, [0, 0, 0.06], [0, 0, Math.PI / 2]);
  add(new THREE.CylinderGeometry(0.145, 0.145, 0.09, 16), hingeMaterial, [0, 0.31, 0.06]);
  add(new THREE.CylinderGeometry(0.145, 0.145, 0.09, 16), hingeMaterial, [0, -0.31, 0.06]);

  if (surface !== "Hinge") {
    add(new THREE.TorusGeometry(0.43, 0.085, 10, 28), motorMaterial, [0, 0, 0.16]);
    add(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 16), motorMaterial, [0, 0, 0.18], [Math.PI / 2, 0, 0]);
  }

  const fit = Math.min(1, Math.max(0.12, width / 1.2), Math.max(0.12, height / 1.2));
  icon.scale.setScalar(fit);
  icon.userData.surfaceOverlay = true;
  icon.userData.surfaceMechanism = true;
  return icon;
}
