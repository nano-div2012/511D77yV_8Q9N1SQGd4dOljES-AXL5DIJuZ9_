// Shared surface-material helpers used by both the Studio editor and playable experiences.
const surfaceNames = Object.freeze({
  Studs: "studs",
  Inlet: "inlet",
  Universal: "universal",
  Glue: "weld",
  Weld: "weld",
});

export function surfaceAssetName(surface) {
  return surfaceNames[surface] || null;
}

export function applySurfacePbrSettings(material, settings = {}) {
  if (!material?.isMeshStandardMaterial) return;
  const clamp = (value, min, max, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  };
  if (!material.userData.surfacePbrBaseColor) material.userData.surfacePbrBaseColor = material.color.clone();
  const envMapIntensity = clamp(settings.envMapIntensity, 0, 5, 0);
  const normalStrength = clamp(settings.normalStrength, 0, 3, 1);
  const diffuseBrightness = clamp(settings.diffuseBrightness, 0, 5, 1);
  material.envMapIntensity = envMapIntensity;
  material.normalScale.set(normalStrength, normalStrength);
  material.color.copy(material.userData.surfacePbrBaseColor).multiplyScalar(diffuseBrightness);
}

export function setSurfacePbrColor(material, color, settings = {}) {
  if (!material?.isMeshStandardMaterial) return;
  if (!material.userData.surfacePbrBaseColor) material.userData.surfacePbrBaseColor = material.color.clone();
  material.userData.surfacePbrBaseColor.set(color);
  applySurfacePbrSettings(material, settings);
}

export function makeSurfacePbrMaterial(THREE, asset, color = "#a3a2a5", repeat = [1, 1], settings = {}) {
  const load = (suffix, colorSpace = THREE.NoColorSpace) => {
    const texture = new THREE.TextureLoader().load(
      (window.__ASSET_PACK?.[`assets/materials/surfaces/${asset}${suffix}.png`] || new URL(`./assets/materials/surfaces/${asset}${suffix}.png`, import.meta.url).href),
    );
    texture.colorSpace = colorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
    texture.anisotropy = 8;
    return texture;
  };

  const material = new THREE.MeshStandardMaterial({
    color,
    map: load("", THREE.SRGBColorSpace),
    normalMap: load("-normal"),
    normalScale: new THREE.Vector2(1, 1),
    roughnessMap: load("-roughness"),
    roughness: 0.58,
    metalness: 0,
    envMapIntensity: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  applySurfacePbrSettings(material, settings);
  return material;
}
