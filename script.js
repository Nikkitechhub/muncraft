
"use strict";

// BLOCKCRAFT 3D GAME
// Three.js engine

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 20, 65);

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

const renderer = new THREE.WebGLRenderer({
    antialias: false
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

document.getElementById("game").appendChild(renderer.domElement);

// LIGHTS

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(20, 40, 20);
sunlight.castShadow = true;
scene.add(sunlight);

scene.add(new THREE.AmbientLight(0xffffff, 0.7));

// BLOCK TYPES

const blockTypes = {
    grass: { color: 0x55aa33, icon: "🟩" },
    dirt: { color: 0x966039, icon: "🟫" },
    stone: { color: 0x888888, icon: "🪨" },
    wood: { color: 0x996633, icon: "🪵" },
    leaves: { color: 0x268a35, icon: "🌿" },
    sand: { color: 0xe5d080, icon: "🟨" }
};

const hotbar = [
    "grass",
    "dirt",
    "stone",
    "wood",
    "leaves",
    "sand"
];

let inventory = {
    grass: 20,
    dirt: 30,
    stone: 20,
    wood: 15,
    leaves: 10,
    sand: 10
};

let selectedBlock = "grass";

// BLOCK SYSTEM

const geometry = new THREE.BoxGeometry(1, 1, 1);

const materials = {};

for (const type in blockTypes) {
    materials[type] = new THREE.MeshLambertMaterial({
        color: blockTypes[type].color
    });
}

let blocks = new Map();

function blockKey(x, y, z) {
    return `${x},${y},${z}`;
}

function addBlock(x, y, z, type) {
    if (!blockTypes[type]) return false;

    const key = blockKey(x, y, z);

    if (blocks.has(key)) return false;

    const cube = new THREE.Mesh(
        geometry,
        materials[type]
    );

    cube.position.set(x, y, z);
    cube.castShadow = true;
    cube.receiveShadow = true;

    cube.userData = {
        type: type,
        x: x,
        y: y,
        z: z
    };

    scene.add(cube);
    blocks.set(key, cube);

    return true;
}

function removeBlock(cube) {
    if (!cube || !cube.userData.type) return;

    const { x, y, z } = cube.userData;

    scene.remove(cube);
    blocks.delete(blockKey(x, y, z));

    inventory[cube.userData.type]++;
    updateHotbar();
}

// WORLD GENERATION

function generateWorld() {
    for (const cube of blocks.values()) {
        scene.remove(cube);
    }

    blocks.clear();

    const size = 30;

    for (let x = -size / 2; x < size / 2; x++) {
        for (let z = -size / 2; z < size / 2; z++) {

            const height =
                Math.floor(
                    2 +
                    Math.sin(x * 0.35) * 1.2 +
                    Math.cos(z * 0.3) * 1.2
                );

            for (let y = -2; y <= height; y++) {
                let type = "stone";

                if (y === height) {
                    type = "grass";
                } else if (y >= height - 2) {
                    type = "dirt";
                }

                addBlock(x, y, z, type);
            }

            // Random trees

            if (
                Math.random() < 0.035 &&
                height >= 1
            ) {
                for (let i = 1; i <= 3; i++) {
                    addBlock(x, height + i, z, "wood");
                }

                for (let dx = -1; dx <= 1; dx++) {
                    for (let dz = -1; dz <= 1; dz++) {
                        for (let dy = 2; dy <= 4; dy++) {

                            if (
                                Math.abs(dx) +
                                Math.abs(dz) +
                                Math.abs(dy - 3) <= 3
                            ) {
                                addBlock(
                                    x + dx,
                                    height + dy,
                                    z + dz,
                                    "leaves"
                                );
                            }
                        }
                    }
                }
            }
        }
    }

    inventory = {
        grass: 20,
        dirt: 30,
        stone: 20,
        wood: 15,
        leaves: 10,
        sand: 10
    };

    selectedBlock = "grass";

    player.position.set(0, 5, 0);
    player.velocityY = 0;

    updateHotbar();
    showStatus("New world generated!");
}

// PLAYER

const player = {
    position: new THREE.Vector3(0, 5, 0),
    velocityY: 0,
    speed: 5,
    height: 1.8,
    onGround: false
};

camera.position.set(0, 5, 0);

let yaw = 0;
let pitch = 0;

let keys = {};

const playerRadius = 0.3;

function isSolid(x, y, z) {
    return blocks.has(
        blockKey(
            Math.round(x),
            Math.round(y),
            Math.round(z)
        )
    );
}

function collidesAt(x, y, z) {
    const feet = y - player.height / 2;
    const head = y + player.height / 2;

    for (let bx = Math.floor(x - playerRadius);
         bx <= Math.floor(x + playerRadius); bx++) {

        for (let bz = Math.floor(z - playerRadius);
             bz <= Math.floor(z + playerRadius); bz++) {

            for (let by = Math.floor(feet);
                 by <= Math.floor(head); by++) {

                if (isSolid(bx, by, bz)) {
                    return true;
                }
            }
        }
    }

    return false;
}

function updatePlayer(dt) {

    const forward = new THREE.Vector3(
        -Math.sin(yaw),
        0,
        -Math.cos(yaw)
    );

    const right = new THREE.Vector3(
        Math.cos(yaw),
        0,
        -Math.sin(yaw)
    );

    let direction = new THREE.Vector3();

    if (keys.w) direction.add(forward);
    if (keys.s) direction.sub(forward);
    if (keys.d) direction.add(right);
    if (keys.a) direction.sub(right);

    if (direction.lengthSq() > 0) {
        direction.normalize();
    }

    const nextX =
        player.position.x +
        direction.x * player.speed * dt;

    const nextZ =
        player.position.z +
        direction.z * player.speed * dt;

    if (!collidesAt(nextX, player.position.y, player.position.z)) {
        player.position.x = nextX;
    }

    if (!collidesAt(player.position.x, player.position.y, nextZ)) {
        player.position.z = nextZ;
    }

    // Gravity

    player.velocityY -= 18 * dt;

    let nextY =
        player.position.y +
        player.velocityY * dt;

    if (!collidesAt(player.position.x, nextY, player.position.z)) {
        player.position.y = nextY;
        player.onGround = false;
    } else {
        if (player.velocityY < 0) {
            player.onGround = true;
        }

        player.velocityY = 0;
    }

    // Keep player inside the generated area

    player.position.x = THREE.MathUtils.clamp(
        player.position.x, -14.3, 14.3
    );

    player.position.z = THREE.MathUtils.clamp(
        player.position.z, -14.3, 14.3
    );

    if (player.position.y < -10) {
        player.position.set(0, 5, 0);
        player.velocityY = 0;
    }

    camera.position.copy(player.position);
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
}

// MOUSE CONTROLS

const gameElement = renderer.domElement;

document.getElementById("playBtn").addEventListener("click", () => {
    gameElement.requestPointerLock();
});

document.addEventListener("pointerlockchange", () => {
    const locked = document.pointerLockElement === gameElement;

    document.getElementById("startScreen").style.display =
        locked ? "none" : "grid";

    showStatus(
        locked ? "Game started!" : "Click PLAY to continue"
    );
});

document.addEventListener("mousemove", event => {

    if (document.pointerLockElement !== gameElement) return;

    yaw -= event.movementX * 0.002;
    pitch -= event.movementY * 0.002;

    pitch = THREE.MathUtils.clamp(
        pitch,
        -Math.PI / 2 + 0.05,
        Math.PI / 2 - 0.05
    );
});

// KEYBOARD

document.addEventListener("keydown", event => {

    const key = event.key.toLowerCase();

    keys[key] = true;

    if (
        key === " " &&
        player.onGround &&
        document.pointerLockElement === gameElement
    ) {
        player.velocityY = 8;
        player.onGround = false;
    }

    if (/^[1-6]$/.test(key)) {
        selectedBlock = hotbar[Number(key) - 1];
        updateHotbar();
    }
});

document.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    keys = {};
});

// RAYCASTING: MINE AND PLACE

const raycaster = new THREE.Raycaster();

raycaster.far = 6;

function getTarget() {

    raycaster.setFromCamera(
        new THREE.Vector2(0, 0),
        camera
    );

    const objects = Array.from(blocks.values());

    const hits = raycaster.intersectObjects(objects);

    return hits.length ? hits[0] : null;
}

gameElement.addEventListener("contextmenu", event => {
    event.preventDefault();
});

gameElement.addEventListener("mousedown", event => {

    if (document.pointerLockElement !== gameElement) return;

    const hit = getTarget();

    if (!hit) return;

    const cube = hit.object;

    // LEFT CLICK: MINE

    if (event.button === 0) {

        if (cube.userData.y <= -2) {
            showStatus("This block cannot be mined!");
            return;
        }

        removeBlock(cube);
        showStatus("Block mined!");
    }

    // RIGHT CLICK: PLACE

    if (event.button === 2) {

        if (inventory[selectedBlock] <= 0) {
            showStatus("No blocks available!");
            return;
        }

        const normal = hit.face.normal.clone();

        const position = cube.position.clone().add(normal);

        const x = Math.round(position.x);
        const y = Math.round(position.y);
        const z = Math.round(position.z);

        // Do not place a block inside the player

        const distance = new THREE.Vector3(
            x, y, z
        ).distanceTo(player.position);

        if (distance < 1.4) {
            showStatus("Cannot place block here!");
            return;
        }

        if (addBlock(x, y, z, selectedBlock)) {
            inventory[selectedBlock]--;
            updateHotbar();
            showStatus("Block placed!");
        }
    }
});

// HOTBAR

function updateHotbar() {

    const box = document.getElementById("hotbar");

    box.innerHTML = "";

    hotbar.forEach((type, index) => {

        const slot = document.createElement("div");

        slot.className =
            "slot" +
            (selectedBlock === type ? " selected" : "");

        slot.innerHTML =
            blockTypes[type].icon +
            `<small>${inventory[type]}</small>`;

        slot.addEventListener("click", () => {
            selectedBlock = type;
            updateHotbar();
        });

        box.appendChild(slot);
    });
}

// STATUS MESSAGE

function showStatus(text) {
    document.getElementById("status").textContent = text;
}

// SAVE WORLD

function saveWorld() {

    const savedBlocks = [];

    for (const cube of blocks.values()) {
        savedBlocks.push({
            x: cube.userData.x,
            y: cube.userData.y,
            z: cube.userData.z,
            type: cube.userData.type
        });
    }

    const saveData = {
        blocks: savedBlocks,
        inventory: inventory,
        player: {
            x: player.position.x,
            y: player.position.y,
            z: player.position.z
        },
        selected: selectedBlock
    };

    try {
        localStorage.setItem(
            "blockcraft3d-save",
            JSON.stringify(saveData)
        );

        showStatus("World saved successfully!");
    } catch (error) {
        showStatus("Could not save world!");
    }
}

// LOAD WORLD

function loadWorld() {

    try {
        const raw = localStorage.getItem("blockcraft3d-save");

        if (!raw) return false;

        const data = JSON.parse(raw);

        if (!Array.isArray(data.blocks)) return false;

        for (const cube of blocks.values()) {
            scene.remove(cube);
        }

        blocks.clear();

        data.blocks.forEach(block => {
            addBlock(
                block.x,
                block.y,
                block.z,
                block.type
            );
        });

        inventory = data.inventory || inventory;

        player.position.set(
            data.player.x,
            data.player.y,
            data.player.z
        );

        selectedBlock = hotbar.includes(data.selected)
            ? data.selected
            : "grass";

        player.velocityY = 0;

        updateHotbar();
        showStatus("Saved world loaded!");

        return true;

    } catch (error) {
        return false;
    }
}

document.getElementById("saveBtn").addEventListener(
    "click",
    saveWorld
);

// NEW WORLD

document.getElementById("newBtn")?.addEventListener(
    "click",
    () => {
        if (confirm("Create a new world?")) {
            generateWorld();
        }
    }
);

// WINDOW RESIZE

window.addEventListener("resize", () => {

    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});

// GAME LOOP

const clock = new THREE.Clock();

function animate() {

    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);

    updatePlayer(dt);

    renderer.render(scene, camera);
}

// START GAME

if (!loadWorld()) {
    generateWorld();
}

updateHotbar();
animate();
