
import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";

// ======================================
// 1. GAME SETUP
// ======================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x100d12);
scene.fog = new THREE.Fog(0x100d12, 8, 24);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

camera.position.set(0, 1.65, 5.5);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

document.getElementById("game").prepend(renderer.domElement);

const controls = new PointerLockControls(camera, renderer.domElement);

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();

const keys = {};
const interactables = [];
const collected = new Set();

let currentTarget = null;
let gameStarted = false;
let gameCompleted = false;
let modalOpen = false;
let toastTimer;

// ======================================
// 2. LIGHTING
// ======================================

scene.add(new THREE.HemisphereLight(0x9aabc4, 0x241713, 1.1));

const ambient = new THREE.AmbientLight(0x8c7b69, 0.35);
scene.add(ambient);

const moonLight = new THREE.DirectionalLight(0x9bb5d6, 1.5);
moonLight.position.set(-5, 8, -3);
moonLight.castShadow = true;
scene.add(moonLight);

const lamp = new THREE.PointLight(0xffb45c, 35, 9, 2);
lamp.position.set(0, 2.7, -2.8);
scene.add(lamp);

// ======================================
// 3. MATERIALS
// ======================================

const materials = {
  wall: new THREE.MeshStandardMaterial({
    color: 0x30252a,
    roughness: 0.9
  }),

  darkWall: new THREE.MeshStandardMaterial({
    color: 0x19171b,
    roughness: 0.95
  }),

  floor: new THREE.MeshStandardMaterial({
    color: 0x30221d,
    roughness: 0.75
  }),

  wood: new THREE.MeshStandardMaterial({
    color: 0x523629,
    roughness: 0.65
  }),

  gold: new THREE.MeshStandardMaterial({
    color: 0xb48a4f,
    metalness: 0.7,
    roughness: 0.35
  }),

  cream: new THREE.MeshStandardMaterial({
    color: 0xe4d3ad,
    roughness: 0.9
  })
};

// ======================================
// 4. HELPER FUNCTIONS
// ======================================

function addBox(name, position, size, material, cast = true) {
  const geometry = new THREE.BoxGeometry(...size);
  const mesh = new THREE.Mesh(geometry, material);

  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;

  scene.add(mesh);
  return mesh;
}

function addInteractive(mesh, id, title, description, clue) {
  mesh.userData.interactable = true;
  mesh.userData.id = id;
  mesh.userData.title = title;
  mesh.userData.description = description;
  mesh.userData.clue = clue;

  interactables.push(mesh);
  return mesh;
}

// ======================================
// 5. BUILD THE MANSION
// ======================================

// Floor
addBox(
  "Wooden floor",
  [0, -0.15, 0],
  [14, 0.3, 14],
  materials.floor
);

// Walls
addBox("Back wall", [0, 2, -7], [14, 4, 0.3], materials.wall);
addBox("Left wall", [-7, 2, 0], [0.3, 4, 14], materials.wall);
addBox("Right wall", [7, 2, 0], [0.3, 4, 14], materials.wall);
addBox("Front wall", [0, 2, 7], [14, 4, 0.3], materials.darkWall);

// Ceiling
addBox(
  "Ceiling",
  [0, 4.1, 0],
  [14, 0.2, 14],
  materials.darkWall
);

// Decorative wall panels
for (let x = -5; x <= 5; x += 2.5) {
  addBox(
    "Wall decoration",
    [x, 1.9, -6.79],
    [1.5, 2.6, 0.06],
    materials.wood
  );
}

// ======================================
// 6. WINDOWS
// ======================================

const windowMaterial = new THREE.MeshStandardMaterial({
  color: 0x263c54,
  emissive: 0x172a42,
  emissiveIntensity: 0.6,
  roughness: 0.3
});

addBox("Window glass", [-5, 2.3, -6.78], [2, 2.4, 0.08], windowMaterial);

addBox("Window frame vertical", [-5, 2.3, -6.7], [0.1, 2.5, 0.15], materials.gold);
addBox("Window frame horizontal", [-5, 2.3, -6.7], [2.1, 0.1, 0.15], materials.gold);

// ======================================
// 7. BOOKSHELF
// ======================================

addBox(
  "Bookshelf body",
  [-5.1, 1.5, -5.8],
  [2.5, 3, 1.2],
  materials.wood
);

for (let y of [0.65, 1.55, 2.45]) {
  addBox(
    "Bookshelf shelf",
    [-5.1, y, -5.12],
    [2.45, 0.1, 0.1],
    materials.gold
  );

  for (let i = 0; i < 7; i++) {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.55 + (i % 3) * 0.1, 0.45),
      new THREE.MeshStandardMaterial({
        color: [0x754039, 0x46544a, 0x806344, 0x393e56][i % 4],
        roughness: 0.85
      })
    );

    book.position.set(
      -6.1 + i * 0.32,
      y + 0.34,
      -5.35
    );

    book.rotation.z = (i % 2 ? 0.04 : -0.04);
    book.castShadow = true;
    scene.add(book);
  }
}

// ======================================
// 8. WRITING DESK
// ======================================

addBox("Desk top", [0, 1.05, -3.2], [3.4, 0.18, 1.5], materials.wood);

for (let x of [-1.45, 1.45]) {
  for (let z of [-3.75, -2.65]) {
    addBox(
      "Desk leg",
      [x, 0.48, z],
      [0.18, 1, 0.18],
      materials.wood
    );
  }
}

// Drawer
const drawer = addBox(
  "Locked drawer",
  [1.65, 0.85, -3.2],
  [0.75, 0.42, 0.08],
  materials.gold
);

addInteractive(
  drawer,
  "drawer",
  "THE LOCKED DRAWER",
  "An old combination lock protects the contents. Three numbers are required to open it.",
  "A locked drawer requires a three-digit code."
);

// ======================================
// 9. LETTER ON THE DESK
// ======================================

const letter = new THREE.Mesh(
  new THREE.BoxGeometry(0.8, 0.025, 0.55),
  materials.cream
);

letter.position.set(-0.65, 1.16, -3.2);
letter.rotation.x = -0.08;
letter.castShadow = true;
scene.add(letter);

addInteractive(
  letter,
  "letter",
  "THE FORGOTTEN LETTER",
  "You unfold a dusty letter. It reads: 'Three numbers guard what I left behind. The first is the hour, the second is the first digit of the minutes, and the last is the number of portraits in this room.'",
  "The letter describes a three-digit combination."
);

// ======================================
// 10. ANTIQUE CLOCK
// ======================================

const clockFace = new THREE.Mesh(
  new THREE.CylinderGeometry(0.48, 0.48, 0.12, 48),
  materials.gold
);

clockFace.rotation.x = Math.PI / 2;
clockFace.position.set(-3, 2.1, -6.72);
clockFace.castShadow = true;
scene.add(clockFace);

const clockCenter = new THREE.Mesh(
  new THREE.CylinderGeometry(0.4, 0.4, 0.035, 48),
  new THREE.MeshStandardMaterial({ color: 0x33241b })
);

clockCenter.rotation.x = Math.PI / 2;
clockCenter.position.set(-3, 2.1, -6.63);
scene.add(clockCenter);

// Clock hands
const handMaterial = new THREE.MeshStandardMaterial({ color: 0xe7d5b4 });

const hourHand = new THREE.Mesh(
  new THREE.BoxGeometry(0.045, 0.22, 0.025),
  handMaterial
);

hourHand.position.set(-3, 2.16, -6.59);
hourHand.rotation.z = -0.6;
scene.add(hourHand);

const minuteHand = new THREE.Mesh(
  new THREE.BoxGeometry(0.025, 0.32, 0.025),
  handMaterial
);

minuteHand.position.set(-3.08, 2.12, -6.57);
minuteHand.rotation.z = 0.15;
scene.add(minuteHand);

addInteractive(
  clockFace,
  "clock",
  "THE ANTIQUE CLOCK",
  "The clock has stopped at exactly 8:20. A tiny engraving beneath it reads: 'The beginning is always written in time.'",
  "The clock stopped at 8:20."
);

// ======================================
// 11. PORTRAIT
// ======================================

const portraitFrame = addBox(
  "Portrait frame",
  [3.3, 2.1, -6.72],
  [1.3, 1.8, 0.15],
  materials.gold
);

const portraitCanvas = addBox(
  "Portrait",
  [3.3, 2.1, -6.61],
  [1.05, 1.55, 0.05],
  new THREE.MeshStandardMaterial({
    color: 0x43332f,
    roughness: 0.9
  })
);

const portraitHead = new THREE.Mesh(
  new THREE.SphereGeometry(0.23, 24, 24),
  new THREE.MeshStandardMaterial({ color: 0xb68e70 })
);

portraitHead.position.set(3.3, 2.45, -6.55);
scene.add(portraitHead);

const portraitBody = new THREE.Mesh(
  new THREE.ConeGeometry(0.42, 0.7, 4),
  new THREE.MeshStandardMaterial({ color: 0x292a36 })
);

portraitBody.position.set(3.3, 1.88, -6.55);
scene.add(portraitBody);

addInteractive(
  portraitCanvas,
  "portrait",
  "THE OLD PORTRAIT",
  "The portrait depicts the former owner of the mansion. On its frame, you notice a message: 'Look beyond what the eyes can see.'",
  "The portrait carries a mysterious message."
);

// ======================================
// 12. DECORATIVE LAMP
// ======================================

const lampBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.22, 0.28, 0.12, 24),
  materials.gold
);

lampBase.position.set(0.7, 1.22, -3.2);
scene.add(lampBase);

const lampStem = new THREE.Mesh(
  new THREE.CylinderGeometry(0.035, 0.05, 0.5, 16),
  materials.gold
);

lampStem.position.set(0.7, 1.52, -3.2);
scene.add(lampStem);

const lampShade = new THREE.Mesh(
  new THREE.CylinderGeometry(0.15, 0.32, 0.3, 24, 1, true),
  new THREE.MeshStandardMaterial({
    color: 0xc08c4f,
    side: THREE.DoubleSide,
    emissive: 0x8d4c20,
    emissiveIntensity: 0.3
  })
);

lampShade.position.set(0.7, 1.88, -3.2);
scene.add(lampShade);

// ======================================
// 13. PLAYER MOVEMENT
// ======================================

const moveSpeed = 4;
const velocity = new THREE.Vector3();

document.addEventListener("keydown", event => {
  keys[event.code] = true;

  if (event.code === "KeyE" && controls.isLocked && !modalOpen) {
    investigate();
  }

  if (event.code === "KeyJ" && controls.isLocked) {
    openNotebook();
  }
});

document.addEventListener("keyup", event => {
  keys[event.code] = false;
});

function movePlayer(delta) {
  if (!controls.isLocked || modalOpen || gameCompleted) return;

  velocity.set(0, 0, 0);

  if (keys["KeyW"] || keys["ArrowUp"]) velocity.z -= 1;
  if (keys["KeyS"] || keys["ArrowDown"]) velocity.z += 1;
  if (keys["KeyA"] || keys["ArrowLeft"]) velocity.x -= 1;
  if (keys["KeyD"] || keys["ArrowRight"]) velocity.x += 1;

  if (velocity.lengthSq() > 0) {
    velocity.normalize();

    controls.moveForward(-velocity.z * moveSpeed * delta);
    controls.moveRight(velocity.x * moveSpeed * delta);
  }

  // Keep the player inside the room.
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, -5.9, 5.9);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, -5.9, 5.9);
  camera.position.y = 1.65;
}

// ======================================
// 14. OBJECT DETECTION
// ======================================

function findInteractable(object) {
  let current = object;

  while (current) {
    if (current.userData.interactable) return current;
    current = current.parent;
  }

  return null;
}

function detectObject() {
  if (!controls.isLocked || modalOpen || gameCompleted) {
    currentTarget = null;
    document.getElementById("interaction-prompt").style.opacity = 0;
    return;
  }

  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

  const hits = raycaster.intersectObjects(interactables, false);

  const target = hits.length && hits[0].distance < 4.5
    ? findInteractable(hits[0].object)
    : null;

  currentTarget = target;

  document.getElementById("interaction-prompt").style.opacity =
    target ? 1 : 0;
}

// ======================================
// 15. CLUE NOTEBOOK
// ======================================

const clueData = {
  clock: {
    title: "THE ANTIQUE CLOCK",
    text: "The clock stopped at 8:20. Remember the time."
  },
  portrait: {
    title: "THE OLD PORTRAIT",
    text: "The frame says: Look beyond what the eyes can see."
  },
  letter: {
    title: "THE FORGOTTEN LETTER",
    text: "The code uses the hour, first minute digit and portrait count."
  },
  drawer: {
    title: "THE LOCKED DRAWER",
    text: "A three-digit combination protects the missing manuscript."
  }
};

function addClue(id) {
  if (collected.has(id)) return;

  collected.add(id);

  const clue = clueData[id];
  const list = document.getElementById("clue-list");

  if (collected.size === 1) list.innerHTML = "";

  const card = document.createElement("div");
  card.className = "clue-card";

  const title = document.createElement("strong");
  title.textContent = clue.title;

  const description = document.createElement("p");
  description.textContent = clue.text;

  card.append(title, description);
  list.appendChild(card);

  document.getElementById("clue-count").textContent = collected.size;

  showToast("✦ NEW EVIDENCE ADDED TO YOUR NOTEBOOK");
}

// ======================================
// 16. MESSAGE PANEL
// ======================================

const messagePanel = document.getElementById("message-panel");
const messageTitle = document.getElementById("message-title");
const messageText = document.getElementById("message-text");
const messageExtra = document.getElementById("message-extra");
const messageAction = document.getElementById("message-action");

function openMessage(title, description, extra = "", actionText = "CONTINUE", callback = closeMessage) {
  modalOpen = true;
  controls.unlock();

  messageTitle.textContent = title;
  messageText.textContent = description;
  messageExtra.innerHTML = extra;
  messageAction.textContent = actionText;
  messageAction.onclick = callback;

  messagePanel.classList.remove("hidden");
}

function closeMessage() {
  messagePanel.classList.add("hidden");
  modalOpen = false;

  if (gameStarted && !gameCompleted) {
    controls.lock();
  }
}

document.getElementById("close-message").addEventListener("click", closeMessage);

// ======================================
// 17. INVESTIGATION
// ======================================

function investigate() {
  if (!currentTarget) return;

  const id = currentTarget.userData.id;

  if (id === "drawer") {
    addClue("drawer");

    openMessage(
      "THE LOCKED DRAWER",
      "A three-digit combination protects the manuscript. The clues you've collected might reveal the answer.",
      '<input id="code-input" type="text" maxlength="3" inputmode="numeric" placeholder="000" autocomplete="off">',
      "UNLOCK DRAWER",
      checkCode
    );

    setTimeout(() => document.getElementById("code-input")?.focus(), 100);
    return;
  }

  const data = currentTarget.userData;
  addClue(id);

  openMessage(
    data.title,
    data.description,
    "",
    "BACK TO INVESTIGATION",
    closeMessage
  );

  updateObjective();
}

function checkCode() {
  const input = document.getElementById("code-input");
  const answer = input.value.trim();

  if (answer === "821") {
    finishGame();
  } else {
    messageText.textContent =
      "Incorrect combination. Revisit your notebook and connect the clues.";

    input.value = "";
    input.focus();
  }
}

// ======================================
// 18. NOTEBOOK
// ======================================

const notebookPanel = document.getElementById("notebook-panel");

function openNotebook() {
  if (modalOpen || !gameStarted) return;

  modalOpen = true;
  controls.unlock();
  notebookPanel.classList.remove("hidden");
}

function closeNotebook() {
  notebookPanel.classList.add("hidden");
  modalOpen = false;

  if (gameStarted && !gameCompleted) controls.lock();
}

document.getElementById("notebook-button").addEventListener("click", () => {
  if (controls.isLocked) openNotebook();
});

document.getElementById("close-notebook").addEventListener("click", closeNotebook);

// ======================================
// 19. OBJECTIVES AND ENDING
// ======================================

function updateObjective() {
  const objective = document.querySelector("#objective p");

  if (collected.size >= 3) {
    objective.textContent = "You've found the main evidence. Investigate the locked drawer.";
  } else {
    objective.textContent = "Explore the study and uncover the hidden clues.";
  }
}

function finishGame() {
  gameCompleted = true;
  modalOpen = true;

  messagePanel.classList.add("hidden");

  document.getElementById("ending-screen").classList.remove("hidden");
}

// ======================================
// 20. TOAST NOTIFICATIONS
// ======================================

function showToast(text) {
  const toast = document.getElementById("toast");

  toast.textContent = text;
  toast.style.opacity = 1;

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.style.opacity = 0;
  }, 2300);
}

// ======================================
// 21. START, PAUSE AND RESTART
// ======================================

const startScreen = document.getElementById("start-screen");
const pauseScreen = document.getElementById("pause-screen");

document.getElementById("start-button").addEventListener("click", () => {
  gameStarted = true;
  controls.lock();
});

document.getElementById("resume-button").addEventListener("click", () => {
  controls.lock();
});

controls.addEventListener("lock", () => {
  startScreen.classList.add("hidden");
  pauseScreen.classList.add("hidden");
});

controls.addEventListener("unlock", () => {
  if (gameStarted && !modalOpen && !gameCompleted) {
    pauseScreen.classList.remove("hidden");
  }
});

function restartGame() {
  window.location.reload();
}

document.getElementById("restart-button").addEventListener("click", restartGame);

// ======================================
// 22. RESIZE AND MAIN GAME LOOP
// ======================================

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
});

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  movePlayer(delta);
  detectObject();

  renderer.render(scene, camera);
}

animate();
