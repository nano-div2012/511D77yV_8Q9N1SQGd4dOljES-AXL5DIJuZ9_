import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const requestedId = query.get("place") || "";
let user = null;
try { user = await window.websim?.getUser?.(); } catch {}
const storeKey = `webblox.creator.experiences.v2.${user?.id || "anonymous"}`;
const status = $("editor-status");
const readLocal = () => { try { const data = JSON.parse(localStorage.getItem(storeKey) || "[]"); return Array.isArray(data) ? data : []; } catch { return []; } };
const writeLocal = (projects) => { try { localStorage.setItem(storeKey, JSON.stringify(projects)); } catch {} };
const makeId = () => `wb-${crypto.randomUUID().replaceAll("-", "").slice(0, 18)}`;
const baseplate = () => ({ id: "baseplate", name: "Baseplate", type: "Block", size: [512, 10, 512], position: [0, -5, 0], rotation: [0, 0, 0], scale: [1, 1, 1], color: "#849b74", material: "Grass", anchored: true, canCollide: true });
let project = { id: makeId(), name: "Untitled experience", description: "", visibility: "private", scene: [baseplate()], scripts: [], instances: [] };
let projectList = readLocal();
if (user?.id) {
  try {
    const response = await fetch("/api/studio-places", { cache: "no-store" });
    if (response.ok) {
      const result = await response.json();
      const remote = Array.isArray(result.places) ? result.places : [];
      const ids = new Set(remote.map((item) => String(item.id)));
      projectList = [...remote, ...projectList.filter((item) => !ids.has(String(item.id)))];
      writeLocal(projectList);
    }
  } catch {}
}
if (requestedId) {
  const saved = projectList.find((item) => String(item.id) === requestedId);
  if (saved) {
    project = structuredClone(saved);
    project.scene = (project.scene || []).map((part) => ({ ...part, id: part.id || makeId() }));
  }
  else status.textContent = "Experience not found in this Webblox account. You can create a new local experience.";
}

$("project-name").value = project.name || "Untitled experience";
$("project-description").value = project.description || "";
$("project-visibility").value = project.visibility || "private";

const host = $("editor-canvas");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(host.clientWidth, host.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
host.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color("#b9d5e5");
scene.add(new THREE.HemisphereLight(0xffffff, 0x687b88, 2.1));
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-25, 45, 18); scene.add(sun);
const camera = new THREE.PerspectiveCamera(55, host.clientWidth / Math.max(1, host.clientHeight), .1, 1500);
camera.position.set(22, 20, 25);
const controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0, 2, 0); controls.update();
const ground = new THREE.Mesh(new THREE.PlaneGeometry(512, 512), new THREE.MeshStandardMaterial({ color: "#849b74", roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -.08; scene.add(ground);
const grid = new THREE.GridHelper(512, 64, "#65747e", "#91a1a9"); grid.position.y = -.05; scene.add(grid);
const objects = new Map();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let selectedId = "";

function updateProperties() {
  const part = project.scene.find((item) => item.id === selectedId);
  $("part-properties").hidden = !part;
  $("delete-part").disabled = !part;
  if (!part) return;
  $("part-name").value = part.name || "Part";
  $("part-x").value = part.position[0]; $("part-y").value = part.position[1]; $("part-z").value = part.position[2];
  $("part-color").value = part.color || "#4fa8ff";
  for (const [id, input] of objects) input.material.emissive.setHex(id === selectedId ? 0x224466 : 0x000000);
}

function renderParts() {
  for (const mesh of objects.values()) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); }
  objects.clear();
  for (const part of project.scene || []) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...(part.size || [4, 1, 4])), new THREE.MeshStandardMaterial({ color: part.color || "#4fa8ff", roughness: .72 }));
    mesh.position.fromArray(part.position || [0, .5, 0]); mesh.rotation.set(...(part.rotation || [0, 0, 0])); mesh.userData.partId = part.id;
    scene.add(mesh); objects.set(part.id, mesh);
  }
  updateProperties();
}
renderParts();

$("add-part").addEventListener("click", () => {
  const count = project.scene.length;
  const part = { id: makeId(), name: `Part ${count + 1}`, type: "Block", size: [4, 1, 4], position: [count * 5, .5, 0], rotation: [0, 0, 0], scale: [1, 1, 1], color: "#4fa8ff", material: "Plastic", anchored: true, canCollide: true };
  project.scene.push(part); selectedId = part.id; renderParts();
});
$("delete-part").addEventListener("click", () => { project.scene = project.scene.filter((part) => part.id !== selectedId); selectedId = ""; renderParts(); });
renderer.domElement.addEventListener("pointerdown", (event) => {
  const rect = renderer.domElement.getBoundingClientRect(); pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera); const hit = raycaster.intersectObjects([...objects.values()])[0]; selectedId = hit?.object?.userData?.partId || ""; updateProperties();
});
function updateSelected() {
  const part = project.scene.find((item) => item.id === selectedId); const mesh = objects.get(selectedId); if (!part || !mesh) return;
  part.name = $("part-name").value || "Part";
  part.position = [Number($("part-x").value) || 0, Number($("part-y").value) || 0, Number($("part-z").value) || 0];
  part.color = $("part-color").value;
  mesh.position.fromArray(part.position); mesh.material.color.set(part.color);
}
["part-name", "part-x", "part-y", "part-z", "part-color"].forEach((id) => $(id).addEventListener("input", updateSelected));

async function saveProject() {
  project.name = $("project-name").value.trim() || "Untitled experience";
  project.description = $("project-description").value.trim();
  project.visibility = $("project-visibility").value;
  project.updatedAt = new Date().toISOString();
  const idx = projectList.findIndex((item) => String(item.id) === String(project.id));
  if (idx < 0) projectList.unshift(project); else projectList[idx] = project;
  writeLocal(projectList);
  if (user?.id) {
    status.textContent = "Saving…";
    try {
      const response = await fetch("/api/studio-places", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: project.id, visibility: project.visibility, world: { name: project.name, description: project.description, scene: project.scene, scripts: project.scripts || [], instances: project.instances || [] } }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Save failed (${response.status})`);
      status.textContent = "Saved to Webblox.";
    } catch (error) { status.textContent = `Saved on this device. ${error.message}`; }
  } else status.textContent = "Saved on this device. Sign in to sync across devices.";
}

$("save-project").addEventListener("click", saveProject);

$("play-project").addEventListener("click", async () => {
  await saveProject();
  location.href = `/game.html?studioPlace=${encodeURIComponent(project.id)}`;
});
const resize = new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); });
resize.observe(host);
function frame() { requestAnimationFrame(frame); renderer.render(scene, camera); }
frame();
