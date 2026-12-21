// Legacy material compatibility used by the Studio editor and playable experiences.
const imageCache = new Map();
const availableMaps = {
  Brick: ["color", "normal", "roughness"], Cobblestone: ["color", "normal", "roughness"],
  Concrete: ["color", "normal", "roughness"], CorrodedMetal: ["color", "normal", "roughness", "metalness"],
  DiamondPlate: ["color", "normal", "roughness", "metalness"], Fabric: ["color", "normal", "roughness"],
  Foil: ["color", "normal", "roughness", "metalness"], Glass: ["color", "normal", "roughness"],
  Granite: ["color", "normal", "roughness"], Grass: ["color", "normal", "roughness"],
  Ice: ["color", "normal", "roughness"], Marble: ["color", "normal", "roughness"],
  Metal: ["color", "normal", "roughness", "metalness"], Pebble: ["color", "normal", "roughness"],
  Sand: ["color", "normal", "roughness"], Slate: ["color", "normal", "roughness"],
  Wood: ["color", "normal", "roughness", "metalness"], WoodPlanks: ["color", "normal", "roughness", "metalness"],
};

const getImage = (material, map) => {
  const key = `${material.toLowerCase()}-${map}`;
  if (imageCache.has(key)) return imageCache.get(key);
  const pending = new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = window.__ASSET_PACK?.[`assets/materials/legacy/${key}.webp`] || new URL(`assets/materials/legacy/${key}.webp`, import.meta.url).href;
  });
  imageCache.set(key, pending);
  return pending;
};

export function legacyTexture(THREE, material, map, repeat, surface = "Smooth", studsPerTile = 8) {
  if (!availableMaps[material]?.includes(map)) return null;
  const texture = new THREE.Texture();
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(Math.max(.25, repeat[0]), Math.max(.25, repeat[1]));
  texture.userData.studsPerTile = studsPerTile;
  texture.colorSpace = map === "color" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  getImage(material, map).then((image) => {
    texture.image = image;
    texture.needsUpdate = true;
  }).catch(() => texture.dispose());
  return texture;
}
