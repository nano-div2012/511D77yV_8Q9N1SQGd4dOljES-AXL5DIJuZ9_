import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { GLTFLoader } from "https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

// This inventory is populated only from items the visitor actually owns in
// the Avatar Shop. Keep it empty until that ownership query resolves; static
// sample gear here used to show body parts that were not in this game.
const inventory = [];
async function addPurchasedCatalogItems() {
  try {
    const response = await fetch("/api/catalog", { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) return;
    const body = await response.json();
    const purchased = (Array.isArray(body.items) ? body.items : []).filter((item) => item.owned && !item.is_default);
    const mapped = purchased.map((item) => {
      const type = String(item.category || "").toLowerCase();
      const category = ["shirt", "pants", "t-shirt", "tshirt"].includes(type) ? "Clothing" : "Body";
      const subcategory = type === "shirt" ? "Shirts" : type === "pants" ? "Pants" : type === "hair" ? "Hair" : type === "hat" ? "Hats" : type === "face" ? "Faces" : "Body Parts";
      return {
        id: `catalog:${item.item_id}`,
        name: item.name || "Catalog item",
        category,
        subcategory,
        image: item.thumbnail_url || item.texture_url || "",
      };
    });
    const seen = new Set(inventory.map((item) => item.id || item.name));
    inventory.unshift(...mapped.filter((item) => !seen.has(item.id)));
    render();
  } catch (error) {
    console.warn("Could not load purchased Avatar Shop items", error);
  }
}
const subcategoryOptions = {
  Recent: ["All"], Clothing: ["All", "Shirts", "Pants", "T-Shirts"],
  Body: ["All", "Hair", "Hats", "Faces", "Body Parts"],
  Animations: ["All", "Emotes", "Idle", "Walk", "Run", "Jump", "Fall", "Swim", "Climb"],
  Outfits: ["All"], Costumes: ["All"],
};
const categories = [...document.querySelectorAll("[data-category]")];
const subnav = document.querySelector(".subcategories");
const grid = document.querySelector(".item-grid");
const empty = document.querySelector(".empty-state");
const title = document.querySelector(".category-title");
const count = document.querySelector(".item-count");
const breadcrumbCurrent = document.querySelector(".breadcrumb-current");
const equippedContainer = document.querySelector("#equipped-items");
let selectedCategory = "Recent";
let selectedSubcategory = "All";
let equipped = new Set(JSON.parse(localStorage.getItem("webblox-avatar-equipped") || "[]"));

function renderSubcategories() {
  subnav.replaceChildren();
  (subcategoryOptions[selectedCategory] || ["All"]).forEach((name) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.classList.toggle("active", name === selectedSubcategory);
    button.addEventListener("click", () => { selectedSubcategory = name; render(); });
    subnav.append(button);
  });
}
function visibleItems() {
  let list = selectedCategory === "Recent" ? inventory : inventory.filter((item) => item.category === selectedCategory);
  if (selectedSubcategory !== "All") list = list.filter((item) => item.subcategory === selectedSubcategory);
  return list;
}
function render() {
  title.textContent = selectedCategory;
  breadcrumbCurrent.textContent = selectedSubcategory;
  renderSubcategories();
  const items = visibleItems();
  count.textContent = `${items.length} items`;
  empty.hidden = items.length > 0;
  grid.replaceChildren(...items.map((item) => {
    const card = document.createElement("article");
    card.className = "item-card";
    const imageWrap = document.createElement("div"); imageWrap.className = "item-image";
    const image = document.createElement("img"); image.src = item.image; image.alt = item.name; image.loading = "lazy"; imageWrap.append(image);
    const info = document.createElement("div"); info.className = "item-info";
    const name = document.createElement("p"); name.className = "item-name"; name.textContent = item.name;
    const button = document.createElement("button"); button.type = "button"; button.className = "equip-button";
    const itemKey = item.id || item.name;
    button.setAttribute("aria-pressed", String(equipped.has(itemKey) || equipped.has(item.name)));
    button.textContent = equipped.has(itemKey) || equipped.has(item.name) ? "Equipped" : "Equip";
    button.addEventListener("click", () => {
      if (equipped.has(itemKey) || equipped.has(item.name)) { equipped.delete(itemKey); equipped.delete(item.name); }
      else equipped.add(itemKey);
      localStorage.setItem("webblox-avatar-equipped", JSON.stringify([...equipped]));
      render();
    });
    info.append(name, button); card.append(imageWrap, info); return card;
  }));
  const worn = inventory.filter((item) => equipped.has(item.id || item.name) || equipped.has(item.name));
  equippedContainer.replaceChildren(...worn.map((item) => {
    const tile = document.createElement("div"); tile.className = "equipped-item"; tile.title = item.name;
    const image = document.createElement("img"); image.src = item.image; image.alt = item.name; tile.append(image); return tile;
  }));
}
categories.forEach((button) => button.addEventListener("click", () => {
  selectedCategory = button.dataset.category; selectedSubcategory = "All";
  categories.forEach((tab) => tab.classList.toggle("active", tab === button)); render();
}));
render();
void addPurchasedCatalogItems();

// Lightweight orbitable R6 preview, matching the reference page's left preview
// column while using this project’s bundled avatar model.
const canvas = document.querySelector("#avatar-preview-canvas");
const resetView = document.querySelector("#avatar-reset-view");
let previewRenderer, previewCamera, previewModel, previewMixer;
let dragPointer = null;
let yaw = 0.35;
const setYaw = (next) => { yaw = next; if (previewModel) previewModel.rotation.y = yaw; };
try {
  previewRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  previewRenderer.setSize(canvas.clientWidth || 352, canvas.clientHeight || 352, false);
  previewRenderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#f2f4f5");
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7c8290, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 7, 5); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.7); fill.position.set(4, 3, -4); scene.add(fill);
  previewCamera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  // The source preview crops its 352px square into a 277px column. Frame the
  // rig close enough to fill that crop like the reference avatar editor.
  previewCamera.position.set(0, 2.5, 4.2); previewCamera.lookAt(0, 2.5, 0);
  new GLTFLoader().load("/uploads/r6_roblox_noob_animated.glb", (gltf) => {
    // Keep the same native rig scale used by the game. Scaling from a skinned
    // mesh's bind-pose bounds made the texture surface blow up to fill the view.
    previewModel = new THREE.Group();
    previewModel.rotation.order = "YXZ";
    previewModel.add(gltf.scene);
    scene.add(previewModel);
    previewMixer = new THREE.AnimationMixer(gltf.scene);
    const idle = gltf.animations.find((clip) => /\|Idle$/.test(clip.name) || /idle/i.test(clip.name));
    if (idle) previewMixer.clipAction(idle).play();
    setYaw(yaw);
    const loader = document.querySelector(".avatar-preview-loader"); if (loader) loader.hidden = true;
  }, undefined, (error) => {
    console.warn("Avatar preview model could not be loaded", error);
    const loader = document.querySelector(".avatar-preview-loader"); if (loader) { loader.hidden = false; loader.textContent = "Avatar preview unavailable"; }
  });
  const resize = () => {
    const width = canvas.clientWidth || 277, height = canvas.clientHeight || 352;
    previewRenderer.setSize(width, height, false); previewCamera.aspect = width / height; previewCamera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  const previewClock = new THREE.Clock();
  const renderPreview = () => {
    previewMixer?.update(Math.min(previewClock.getDelta(), 0.05));
    previewRenderer.render(scene, previewCamera);
    requestAnimationFrame(renderPreview);
  };
  renderPreview();
  canvas.addEventListener("pointerdown", (event) => { dragPointer = event.clientX; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener("pointermove", (event) => { if (dragPointer === null) return; setYaw(yaw + (event.clientX - dragPointer) * 0.012); dragPointer = event.clientX; });
  canvas.addEventListener("pointerup", () => { dragPointer = null; });
  canvas.addEventListener("pointercancel", () => { dragPointer = null; });
  resetView?.addEventListener("click", () => setYaw(0.35));
} catch (error) {
  console.warn("Avatar preview could not be initialized", error);
}
