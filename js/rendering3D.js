import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gameState } from './gameState.js?v=1';
import { HEX_SIZE, GRID_RADIUS, TILE_GRASS, TILE_WATER, TILE_MUD, TILE_MOUNTAIN, TILE_TREE, TILE_ROCK, TILE_POWER, TILE_GATE, TILE_COMMS, TILE_EXIT } from './constants.js?v=2';
import { getCurrentVision } from './gameUtils.js?v=1';
import { getHexEdgeMidpoint } from './hexUtils.js?v=1';

// 3D Scene Components
let scene, camera, renderer, controls;
let hexTiles = []; // Array of hex tile meshes
let decorationMeshes = []; // Array of decoration meshes (trees, grass, etc.)
let entityMeshes = new Map(); // Map entity ID to mesh
let raycaster, mouse;
let selectedHex = null;

// Camera view mode
let isFirstPersonView = false;

// Decoration persistence - store decoration data per tile to prevent regeneration
if (!window.tileDecorations) {
    window.tileDecorations = {};
}

// Model Loading
const gltfLoader = new GLTFLoader();
const loadedModels = new Map(); // Cache for loaded models
const animationMixers = []; // Store animation mixers
let clock = new THREE.Clock();

// Low Poly Colors
const COLORS = {
    grass: 0x5cb85c,
    grassDark: 0x4a9d4a,
    water: 0x3498db,
    waterDark: 0x2980b9,
    mud: 0xd35400,
    mudDark: 0xa04000,
    mountain: 0x95a5a6,
    mountainDark: 0x7f8c8d,
    tree: 0x27ae60,
    rock: 0xbdc3c7,
    fog: 0x1a1a1a,
    sky: 0x87ceeb,
    player1: 0x3498db,
    player2: 0xe74c3c,
    dino: 0xff6b6b,
    herbivore: 0x95e1d3,
    fence: 0xe74c3c,
    building: 0xf39c12,
    selection: 0xffff00
};

// Model paths - Update these to your actual model files
const MODEL_PATHS = {
    player: 'models/character.glb',      // Low poly character model
    trex: 'models/trex.glb',             // T-Rex model
    raptor: 'models/raptor.glb',         // Velociraptor model
    spino: 'models/spino.glb',           // Spinosaurus model (may not exist)
    trike: 'models/trike.glb',           // Triceratops model
    stego: 'models/stego.glb',           // Stegosaurus model
    bronto: 'models/bronto.glb',         // Brontosaurus model
    parasaur: 'models/Parasaurolophus.glb', // Parasaurolophus model
    tree: 'models/tree.glb',             // Tree model (optional)
    rock: 'models/rock.glb',             // Rock model (optional)
    building: 'models/building.glb'      // Building model (optional)
};

// Model loading queue and status
let modelsLoaded = false;
let modelsToLoad = 0;
let modelsLoadedCount = 0;

// Load a GLTF model
function loadModel(name, path) {
    return new Promise((resolve, reject) => {
        console.log(`🔄 Attempting to load: ${name} from ${path}`);
        gltfLoader.load(
            path,
            (gltf) => {
                console.log(`✅ Model loaded successfully: ${name}`);
                console.log(`   Path: ${path}`);
                console.log(`   Children: ${gltf.scene.children.length}`);
                console.log(`   Animations: ${gltf.animations?.length || 0}`);
                
                // Log model bounds for debugging scale issues
                const box = new THREE.Box3().setFromObject(gltf.scene);
                const size = new THREE.Vector3();
                box.getSize(size);
                console.log(`   Size: ${size.x.toFixed(1)} x ${size.y.toFixed(1)} x ${size.z.toFixed(1)}`);
                
                loadedModels.set(name, gltf);
                modelsLoadedCount++;
                updateLoadingProgress();
                resolve(gltf);
            },
            (progress) => {
                // Progress callback
                if (progress.lengthComputable) {
                    const percent = (progress.loaded / progress.total * 100).toFixed(0);
                    console.log(`   Loading ${name}: ${percent}%`);
                }
            },
            (error) => {
                console.warn(`⚠️ Failed to load model ${name} from ${path}`);
                console.warn(`   Error: ${error.message || error}`);
                console.log(`   Will use fallback geometry for ${name}`);
                // Use fallback geometry
                loadedModels.set(name, null);
                modelsLoadedCount++;
                updateLoadingProgress();
                resolve(null); // Don't reject, just resolve with null
            }
        );
    });
}

// Load all models
async function loadAllModels() {
    const loadingScreen = document.getElementById('loading-screen');
    const loadingText = document.getElementById('loading-text');
    
    if (loadingScreen) {
        loadingScreen.classList.remove('hidden');
    }
    if (loadingText) {
        loadingText.textContent = 'Loading 3D Models... 0% 🦖';
    }

    const modelPromises = [];
    modelsToLoad = Object.keys(MODEL_PATHS).length;
    
    for (const [name, path] of Object.entries(MODEL_PATHS)) {
        modelPromises.push(loadModel(name, path));
    }

    await Promise.all(modelPromises);
    modelsLoaded = true;

    // Count successful loads
    let successCount = 0;
    let failCount = 0;
    loadedModels.forEach((value, key) => {
        if (value) successCount++;
        else failCount++;
    });

    if (loadingText) {
        if (failCount > 0) {
            loadingText.textContent = `${successCount} models loaded, ${failCount} using fallback. Starting game... ✅`;
        } else {
            loadingText.textContent = 'All models loaded! Starting game... ✅';
        }
    }
    
    console.log(`Models loaded: ${successCount} successful, ${failCount} using fallback geometry`);
    
    // List which models are available
    console.log('📊 Model Status:');
    Object.keys(MODEL_PATHS).forEach(name => {
        const model = loadedModels.get(name);
        if (model) {
            console.log(`  ✅ ${name}: Loaded from file`);
        } else {
            console.log(`  🔲 ${name}: Using fallback geometry (file not found or invalid)`);
        }
    });
    
    setTimeout(() => {
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
    }, 1200);
}

function updateLoadingProgress() {
    const loadingText = document.getElementById('loading-text');
    if (loadingText && modelsToLoad > 0) {
        const percent = Math.round((modelsLoadedCount / modelsToLoad) * 100);
        const loaded = modelsLoadedCount;
        const total = modelsToLoad;
        loadingText.textContent = `Loading 3D Models... ${loaded}/${total} (${percent}%) 🦖`;
    }
}

// Clone a loaded model
function cloneModel(modelName) {
    const gltf = loadedModels.get(modelName);
    if (!gltf || !gltf.scene) {
        console.log(`⚠️ Model "${modelName}" not available, using fallback`);
        return null;
    }
    
    console.log(`✅ Cloning model "${modelName}"`, {
        scene: gltf.scene,
        animations: gltf.animations?.length || 0,
        children: gltf.scene.children.length
    });
    
    const clone = gltf.scene.clone(true);
    
    // Ensure materials are cloned properly
    clone.traverse((child) => {
        if (child.isMesh && child.material) {
            // Clone material to avoid sharing between instances
            if (Array.isArray(child.material)) {
                child.material = child.material.map(m => m.clone());
            } else {
                child.material = child.material.clone();
            }
        }
    });
    
    // Setup animations if available
    if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(clone);
        animationMixers.push(mixer);
        
        // Play first animation by default
        const action = mixer.clipAction(gltf.animations[0]);
        action.play();
        
        clone.userData.mixer = mixer;
        clone.userData.animations = gltf.animations;
    }
    
    return clone;
}

// Initialize 3D Scene
export async function init3DScene() {
    const container = document.getElementById('game-canvas-3d');
    
    // Scene with jungle atmosphere
    scene = new THREE.Scene();
    // Jungle sky - slightly greenish tint
    scene.background = new THREE.Color(0x87c5d6);
    scene.fog = new THREE.Fog(0x87c5d6, 400, 1800);

    // Camera
    const aspect = container.clientWidth / container.clientHeight;
    camera = new THREE.PerspectiveCamera(60, aspect, 1, 3000);
    camera.position.set(0, 600, 800);
    camera.lookAt(0, 0, 0);

    // Renderer
    renderer = new THREE.WebGLRenderer({ 
        canvas: container, 
        antialias: true,
        alpha: false
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Lights - Jungle atmosphere with dappled sunlight
    const ambientLight = new THREE.AmbientLight(0xb0d4a8, 0.5); // Greenish ambient
    scene.add(ambientLight);

    // Main sunlight (warm, like through canopy)
    const dirLight = new THREE.DirectionalLight(0xfff4e0, 0.9);
    dirLight.position.set(200, 500, 300);
    dirLight.castShadow = true;
    dirLight.shadow.camera.left = -500;
    dirLight.shadow.camera.right = 500;
    dirLight.shadow.camera.top = 500;
    dirLight.shadow.camera.bottom = -500;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 1500;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.bias = -0.001;
    scene.add(dirLight);

    // Hemisphere light for natural sky/ground variation
    const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x4a6b3a, 0.4);
    scene.add(hemiLight);
    
    // Additional fill light to reduce harsh shadows
    const fillLight = new THREE.DirectionalLight(0xa8d5ff, 0.3);
    fillLight.position.set(-200, 200, -300);
    scene.add(fillLight);

    // Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 200;
    controls.maxDistance = 1500;
    controls.maxPolarAngle = Math.PI / 2 - 0.1; // Prevent going below ground
    controls.target.set(0, 0, 0);

    // Raycaster for mouse picking
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    // Window resize handler
    window.addEventListener('resize', onWindowResize, false);

    // Load models before starting
    await loadAllModels();
    
    // Generate clouds
    generateClouds();

    console.log('3D Scene initialized');
}

// Generate random clouds above the map
function generateClouds() {
    const cloudCount = 15 + Math.floor(Math.random() * 10); // 15-24 clouds
    const mapRadius = GRID_RADIUS * HEX_SIZE * 2;
    
    for (let i = 0; i < cloudCount; i++) {
        // Random position across the map
        const x = (Math.random() - 0.5) * mapRadius * 1.5;
        const z = (Math.random() - 0.5) * mapRadius * 1.5;
        
        // More varied height: 100-300
        const y = 100 + Math.random() * 200;
        
        // 30% chance of rain cloud
        const isRainCloud = Math.random() < 0.3;
        
        // Create cloud from multiple spheres
        const cloudGroup = new THREE.Group();
        const puffCount = 3 + Math.floor(Math.random() * 4); // 3-6 puffs per cloud
        
        // Random cloud size
        const cloudScale = 0.6 + Math.random() * 0.8; // 60%-140%
        
        const cloudMaterial = new THREE.MeshLambertMaterial({
            color: isRainCloud ? 0x666666 : 0xffffff, // Gray for rain clouds
            transparent: true,
            opacity: isRainCloud ? 0.8 + Math.random() * 0.15 : 0.7 + Math.random() * 0.2,
            flatShading: true
        });
        
        for (let p = 0; p < puffCount; p++) {
            const puffSize = (15 + Math.random() * 15) * cloudScale;
            const puffGeometry = new THREE.SphereGeometry(puffSize, 6, 5);
            const puff = new THREE.Mesh(puffGeometry, cloudMaterial);
            
            // Position puffs to form cloud shape
            puff.position.x = (Math.random() - 0.5) * 40 * cloudScale;
            puff.position.y = (Math.random() - 0.5) * 15 * cloudScale;
            puff.position.z = (Math.random() - 0.5) * 40 * cloudScale;
            puff.scale.y = 0.6 + Math.random() * 0.3; // Slightly flattened
            
            cloudGroup.add(puff);
        }
        
        cloudGroup.position.set(x, y, z);
        scene.add(cloudGroup);
        
        // Add rain effect for rain clouds
        if (isRainCloud) {
            const rainCount = 20 + Math.floor(Math.random() * 30); // 20-50 raindrops
            
            for (let r = 0; r < rainCount; r++) {
                const dropGeometry = new THREE.CylinderGeometry(0.3, 0.3, 8, 4);
                const dropMaterial = new THREE.MeshBasicMaterial({
                    color: 0x88ccff,
                    transparent: true,
                    opacity: 0.4 + Math.random() * 0.3
                });
                const drop = new THREE.Mesh(dropGeometry, dropMaterial);
                
                // Position raindrops below cloud
                drop.position.x = x + (Math.random() - 0.5) * 50 * cloudScale;
                drop.position.y = y - 20 - Math.random() * 140; // Below cloud (20-160 units)
                drop.position.z = z + (Math.random() - 0.5) * 50 * cloudScale;
                
                scene.add(drop);
            }
        }
    }
    
    console.log(`Generated ${cloudCount} clouds (some with rain)`);
}

// Convert hex coordinates to 3D world position
export function hexToWorld3D(q, r) {
    const x = HEX_SIZE * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r);
    const z = HEX_SIZE * (3 / 2 * r);
    return new THREE.Vector3(x, 0, z);
}

// Helper function to add decoration meshes to scene and track them
function addDecoration(mesh) {
    scene.add(mesh);
    decorationMeshes.push(mesh);
}

// Create hexagon geometry
function createHexGeometry(size, height = 2) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 6;
        const x = size * Math.cos(angle);
        const y = size * Math.sin(angle);
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();

    const extrudeSettings = {
        depth: height,
        bevelEnabled: true,
        bevelThickness: 0.5,
        bevelSize: 0.5,
        bevelSegments: 1
    };

    return new THREE.ExtrudeGeometry(shape, extrudeSettings);
}

// Draw the hex map
export function drawMap3D() {
    // Clear existing hex tiles
    hexTiles.forEach(tile => scene.remove(tile));
    hexTiles = [];
    
    // Clear existing decorations
    decorationMeshes.forEach(mesh => scene.remove(mesh));
    decorationMeshes = [];

    const hexGeometry = createHexGeometry(HEX_SIZE * 0.95, 2);
    const currentVision = getCurrentVision();

    for (let key in gameState.map) {
        const [q, r] = key.split(',').map(Number);
        const tile = gameState.map[key];
        const pos = hexToWorld3D(q, r);
        const isVisible = gameState.mapRevealed || currentVision.has(key);

        // Choose color based on tile type
        let color, darkColor;
        let height = 2;
        
        switch (tile) {
            case TILE_GRASS:
                // 随机化草地颜色，创造丛林感
                const grassVariation = Math.random() * 0.15;
                color = new THREE.Color(COLORS.grass).offsetHSL(0, grassVariation - 0.075, grassVariation - 0.075);
                darkColor = COLORS.grassDark;
                height = 2 + Math.random() * 0.5; // 轻微高度变化
                break;
            case TILE_WATER:
                color = COLORS.water;
                darkColor = COLORS.waterDark;
                height = 0.5;
                break;
            case TILE_MUD:
                // Swamp colors - dark muddy brown with greenish tint
                const swampVariation = Math.random() * 0.1;
                color = new THREE.Color(0x3d2817).offsetHSL(swampVariation * 0.3, swampVariation, -swampVariation * 0.5);
                darkColor = new THREE.Color(0x2a1810);
                height = 0.3; // Very low, sunken swamp
                break;
            case TILE_MOUNTAIN:
                color = COLORS.mountain;
                darkColor = COLORS.mountainDark;
                height = 20;
                break;
            case TILE_TREE:
                color = COLORS.grass;
                darkColor = COLORS.grassDark;
                break;
            case TILE_ROCK:
                color = COLORS.rock;
                darkColor = COLORS.mountainDark;
                height = 5;
                break;
            case TILE_POWER:
            case TILE_GATE:
            case TILE_COMMS:
            case TILE_EXIT:
                color = COLORS.grass;
                darkColor = COLORS.grassDark;
                break;
            default:
                color = COLORS.grass;
                darkColor = COLORS.grassDark;
        }

        // Create material with flat shading for Low Poly look
        const material = new THREE.MeshLambertMaterial({
            color: isVisible ? color : COLORS.fog,
            flatShading: true,
            transparent: !isVisible,
            opacity: isVisible ? 1 : 0.3
        });

        // Use different geometry for different heights
        let geometry = hexGeometry;
        if (height !== 2) {
            geometry = createHexGeometry(HEX_SIZE * 0.95, height);
        }

        const hexMesh = new THREE.Mesh(geometry, material);
        hexMesh.position.set(pos.x, -height / 2, pos.z);
        hexMesh.rotation.x = -Math.PI / 2;
        hexMesh.receiveShadow = true;
        hexMesh.castShadow = height > 2;

        // Store hex coordinates for raycasting
        hexMesh.userData = { q, r, tile, key };

        scene.add(hexMesh);
        hexTiles.push(hexMesh);

        // Add decorations for special tiles
        if (isVisible) {
            // Generate decorations only once per tile - check if already exists
            if (!window.tileDecorations[key]) {
                window.tileDecorations[key] = {
                    grassDecorations: null,
                    trees: [],
                    specialDecoration: null
                };
                
                // Determine what decorations this tile should have
                if ((tile === TILE_GRASS || tile === TILE_TREE) && Math.random() > 0.3) {
                    // Generate and store grass decoration data
                    window.tileDecorations[key].grassDecorations = generateGrassDecorationsData(pos);
                }
                
                if (tile === TILE_TREE) {
                    // Add multiple trees per tile for dense jungle forest
                    const treeCount = 10 + Math.floor(Math.random() * 7); // 10-16 trees (doubled)
                    for (let t = 0; t < treeCount; t++) {
                        window.tileDecorations[key].trees.push('forest');
                    }
                } else if (tile === TILE_GRASS) {
                    // Add sparse trees to grass tiles for variety
                    const grassTreeCount = Math.floor(Math.random() * 9); // 0-8 trees (doubled)
                    for (let t = 0; t < grassTreeCount; t++) {
                        window.tileDecorations[key].trees.push('grass');
                    }
                } else if (tile === TILE_ROCK) {
                    window.tileDecorations[key].specialDecoration = 'rock';
                } else if (tile === TILE_MOUNTAIN) {
                    window.tileDecorations[key].specialDecoration = 'mountain';
                } else if (tile === TILE_MUD) {
                    window.tileDecorations[key].specialDecoration = 'swamp';
                } else if (tile === TILE_POWER) {
                    window.tileDecorations[key].specialDecoration = 'power';
                } else if (tile === TILE_GATE) {
                    window.tileDecorations[key].specialDecoration = 'gate';
                } else if (tile === TILE_COMMS) {
                    window.tileDecorations[key].specialDecoration = 'comms';
                } else if (tile === TILE_EXIT) {
                    window.tileDecorations[key].specialDecoration = 'exit';
                }
            }
            
            // Now render decorations from stored data
            const decorations = window.tileDecorations[key];
            
            if (decorations.grassDecorations) {
                renderGrassDecorations(pos, decorations.grassDecorations);
            }
            
            for (const treeType of decorations.trees) {
                addTree(pos, treeType);
            }
            
            if (decorations.specialDecoration === 'rock') {
                addRock(pos);
            } else if (decorations.specialDecoration === 'mountain') {
                addMountainDecoration(pos);
            } else if (decorations.specialDecoration === 'swamp') {
                addSwampDecoration(pos);
            } else if (decorations.specialDecoration === 'power') {
                addPowerStation(pos);
            } else if (decorations.specialDecoration === 'gate') {
                addBuilding(pos, 0xe74c3c, '🛑');
            } else if (decorations.specialDecoration === 'comms') {
                addCommsStation(pos);
            } else if (decorations.specialDecoration === 'exit') {
                addHelicopter(pos);
            }
        }
    }

    console.log('Map drawn in 3D:', hexTiles.length, 'tiles');
}

// Add Low Poly tree with jungle density - Multiple tree types
function addTree(pos, tileType = 'forest') {
    // Random tree type selection
    const treeType = Math.random();
    
    if (treeType < 0.3) {
        addPalmTree(pos, tileType);
    } else if (treeType < 0.6) {
        addPineTree(pos, tileType);
    } else {
        addBroadleafTree(pos, tileType);
    }
}

// Type 1: Broadleaf tree (original style, enhanced)
function addBroadleafTree(pos, tileType = 'forest') {
    // Random offset for natural placement - wider spread
    const offsetX = (Math.random() - 0.5) * (HEX_SIZE * 1.5);
    const offsetZ = (Math.random() - 0.5) * (HEX_SIZE * 1.5);
    const treeX = pos.x + offsetX;
    const treeZ = pos.z + offsetZ;
    
    // Random scale for natural variation
    // Grass trees are smaller (50%-90%) vs forest trees (70%-130%)
    const baseScale = tileType === 'grass' ? 0.5 + Math.random() * 0.4 : 0.7 + Math.random() * 0.6;
    const scaleVariation = baseScale;
    
    // Tree trunk with variation
    const trunkHeight = (18 + Math.random() * 10) * scaleVariation;
    const trunkGeometry = new THREE.CylinderGeometry(3 * scaleVariation, 6 * scaleVariation, trunkHeight, 6);
    const trunkMaterial = new THREE.MeshLambertMaterial({ 
        color: new THREE.Color(0x6b4423).offsetHSL(0, 0, Math.random() * 0.15 - 0.075),
        flatShading: true 
    });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.set(treeX, trunkHeight / 2, treeZ);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    addDecoration(trunk);

    // Multiple layers of leaves for jungle density
    const leafColor = new THREE.Color(0x228B22).offsetHSL(0, Math.random() * 0.15, Math.random() * 0.15 - 0.075);
    const leavesMaterial = new THREE.MeshLambertMaterial({ 
        color: leafColor, 
        flatShading: true 
    });
    
    // Bottom layer - wider
    const leaves1 = new THREE.Mesh(
        new THREE.ConeGeometry(18 * scaleVariation, 20 * scaleVariation, 8),
        leavesMaterial
    );
    leaves1.position.set(treeX, trunkHeight + 9 * scaleVariation, treeZ);
    leaves1.castShadow = true;
    leaves1.receiveShadow = true;
    addDecoration(leaves1);
    
    // Middle layer
    const leaves2 = new THREE.Mesh(
        new THREE.ConeGeometry(14 * scaleVariation, 16 * scaleVariation, 8),
        leavesMaterial
    );
    leaves2.position.set(treeX, trunkHeight + 18 * scaleVariation, treeZ);
    leaves2.castShadow = true;
    addDecoration(leaves2);
    
    // Top layer - smaller
    const leaves3 = new THREE.Mesh(
        new THREE.ConeGeometry(10 * scaleVariation, 14 * scaleVariation, 7),
        leavesMaterial
    );
    leaves3.position.set(treeX, trunkHeight + 28 * scaleVariation, treeZ);
    leaves3.castShadow = true;
    addDecoration(leaves3);
    
    // Add some undergrowth
    addUndergrowth(treeX, treeZ);
}

// Type 2: Palm tree (tropical)
function addPalmTree(pos, tileType = 'forest') {
    const offsetX = (Math.random() - 0.5) * (HEX_SIZE * 1.5);
    const offsetZ = (Math.random() - 0.5) * (HEX_SIZE * 1.5);
    const treeX = pos.x + offsetX;
    const treeZ = pos.z + offsetZ;
    
    // Random scale for natural variation
    // Grass trees are smaller (50%-90%) vs forest trees (70%-130%)
    const baseScale = tileType === 'grass' ? 0.5 + Math.random() * 0.4 : 0.7 + Math.random() * 0.6;
    const scaleVariation = baseScale;
    
    const trunkHeight = (20 + Math.random() * 12) * scaleVariation;
    
    // Curved trunk segments
    const segments = 6;
    const segmentHeight = trunkHeight / segments;
    const bendAmount = 3;
    
    for (let i = 0; i < segments; i++) {
        const segmentGeometry = new THREE.CylinderGeometry(
            (4 - i * 0.4) * scaleVariation, 
            (4.5 - i * 0.4) * scaleVariation, 
            segmentHeight, 
            6
        );
        const trunkMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x8B7355,
            flatShading: true 
        });
        const segment = new THREE.Mesh(segmentGeometry, trunkMaterial);
        const yPos = segmentHeight / 2 + i * segmentHeight;
        const bend = Math.sin(i / segments * Math.PI) * bendAmount;
        segment.position.set(treeX + bend, yPos, treeZ);
        segment.rotation.z = bend * 0.1;
        segment.castShadow = true;
        addDecoration(segment);
    }
    
    // Palm fronds (leaves)
    const frondCount = 8;
    const frondColor = new THREE.Color(0x2d5016).offsetHSL(0, 0, Math.random() * 0.1);
    
    for (let i = 0; i < frondCount; i++) {
        const angle = (i / frondCount) * Math.PI * 2;
        const frondGeometry = new THREE.ConeGeometry(2 * scaleVariation, 15 * scaleVariation, 4);
        const frondMaterial = new THREE.MeshLambertMaterial({ 
            color: frondColor,
            flatShading: true 
        });
        const frond = new THREE.Mesh(frondGeometry, frondMaterial);
        frond.position.set(
            treeX + Math.cos(angle) * 5,
            trunkHeight + 3,
            treeZ + Math.sin(angle) * 5
        );
        frond.rotation.z = Math.PI / 3;
        frond.rotation.y = angle;
        frond.castShadow = true;
        addDecoration(frond);
    }
}

// Type 3: Pine/Conifer tree
function addPineTree(pos, tileType = 'forest') {
    const offsetX = (Math.random() - 0.5) * (HEX_SIZE * 1.5);
    const offsetZ = (Math.random() - 0.5) * (HEX_SIZE * 1.5);
    const treeX = pos.x + offsetX;
    const treeZ = pos.z + offsetZ;
    
    // Random scale for natural variation
    // Grass trees are smaller (50%-90%) vs forest trees (70%-130%)
    const baseScale = tileType === 'grass' ? 0.5 + Math.random() * 0.4 : 0.7 + Math.random() * 0.6;
    const scaleVariation = baseScale;
    
    const trunkHeight = (25 + Math.random() * 10) * scaleVariation;
    
    // Straight trunk
    const trunkGeometry = new THREE.CylinderGeometry(2 * scaleVariation, 4 * scaleVariation, trunkHeight, 6);
    const trunkMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x4a2511,
        flatShading: true 
    });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.set(treeX, trunkHeight / 2, treeZ);
    trunk.castShadow = true;
    addDecoration(trunk);
    
    // Layered conical foliage
    const layerCount = 7;
    const needleColor = new THREE.Color(0x1a4d2e).offsetHSL(0, 0, Math.random() * 0.1);
    
    for (let i = 0; i < layerCount; i++) {
        const radius = (12 - i * 1.2) * scaleVariation;
        const height = 8 * scaleVariation;
        const yPos = trunkHeight * 0.3 + i * 4 * scaleVariation;
        
        const layerGeometry = new THREE.ConeGeometry(radius, height, 8);
        const layerMaterial = new THREE.MeshLambertMaterial({ 
            color: needleColor.clone().offsetHSL(0, 0, i * 0.01),
            flatShading: true 
        });
        const layer = new THREE.Mesh(layerGeometry, layerMaterial);
        layer.position.set(treeX, yPos, treeZ);
        layer.castShadow = true;
        addDecoration(layer);
    }
}

// Undergrowth for forest floor
function addUndergrowth(x, z) {
    if (Math.random() > 0.6) {
        const bushGeometry = new THREE.SphereGeometry((4 + Math.random() * 3) * 2, 6, 5); // 2x size
        const bushMaterial = new THREE.MeshLambertMaterial({
            color: new THREE.Color(0x2d5016).offsetHSL(0, 0, Math.random() * 0.15),
            flatShading: true
        });
        const bush = new THREE.Mesh(bushGeometry, bushMaterial);
        bush.position.set(
            x + (Math.random() - 0.5) * 30,
            6,
            z + (Math.random() - 0.5) * 30
        );
        bush.scale.y = 0.6;
        bush.castShadow = true;
        bush.receiveShadow = true;
        addDecoration(bush);
    }
}

// Generate grass decoration data (positions and types)
function generateGrassDecorationsData(pos) {
    const decorationCount = 8 + Math.floor(Math.random() * 12);
    const decorations = [];
    
    for (let i = 0; i < decorationCount; i++) {
        const offsetX = (Math.random() - 0.5) * (HEX_SIZE * 1.8);
        const offsetZ = (Math.random() - 0.5) * (HEX_SIZE * 1.8);
        const type = Math.random();
        
        decorations.push({
            offsetX,
            offsetZ,
            type: type < 0.5 ? 'grass' : (type < 0.75 ? 'flower' : 'fern')
        });
    }
    
    return decorations;
}

// Render grass decorations from stored data
function renderGrassDecorations(pos, decorationsData) {
    for (const deco of decorationsData) {
        const x = pos.x + deco.offsetX;
        const z = pos.z + deco.offsetZ;
        
        if (deco.type === 'grass') {
            // Grass tuft
            const tuftGeometry = new THREE.ConeGeometry(1.5, 5 + Math.random() * 3, 4);
            const tuftMaterial = new THREE.MeshLambertMaterial({
                color: new THREE.Color(0x3a6b2e).offsetHSL(0, 0, Math.random() * 0.2 - 0.1),
                flatShading: true
            });
            const tuft = new THREE.Mesh(tuftGeometry, tuftMaterial);
            tuft.position.set(x, 2.5, z);
            tuft.rotation.z = (Math.random() - 0.5) * 0.3;
            tuft.receiveShadow = true;
            addDecoration(tuft);
        } else if (deco.type === 'flower') {
            addFlower(x, z);
        } else {
            addFern(x, z);
        }
    }
}

// Add grass tufts, flowers, and ferns for jungle ground cover
function addGrassTufts(pos) {
    const decorationCount = 8 + Math.floor(Math.random() * 12); // Increased to 8-19 items
    
    for (let i = 0; i < decorationCount; i++) {
        // Much wider spread across the entire hex
        const offsetX = (Math.random() - 0.5) * (HEX_SIZE * 1.8);
        const offsetZ = (Math.random() - 0.5) * (HEX_SIZE * 1.8);
        const type = Math.random();
        
        if (type < 0.5) {
            // Grass tuft
            const tuftGeometry = new THREE.ConeGeometry(1.5, 5 + Math.random() * 3, 4);
            const tuftMaterial = new THREE.MeshLambertMaterial({
                color: new THREE.Color(0x3a6b2e).offsetHSL(0, 0, Math.random() * 0.2 - 0.1),
                flatShading: true
            });
            const tuft = new THREE.Mesh(tuftGeometry, tuftMaterial);
            tuft.position.set(pos.x + offsetX, 2.5, pos.z + offsetZ);
            tuft.rotation.z = (Math.random() - 0.5) * 0.3;
            tuft.receiveShadow = true;
            addDecoration(tuft);
        } else if (type < 0.75) {
            // Flower
            addFlower(pos.x + offsetX, pos.z + offsetZ);
        } else {
            // Fern plant
            addFern(pos.x + offsetX, pos.z + offsetZ);
        }
    }
}

// Add colorful flowers
function addFlower(x, z) {
    // Flower colors
    const flowerColors = [
        0xff6b9d, // Pink
        0xffd93d, // Yellow
        0xff6347, // Red-orange
        0x9d4edd, // Purple
        0xffffff, // White
        0xff8c42  // Orange
    ];
    
    const stemGeometry = new THREE.CylinderGeometry(0.3, 0.3, 4, 4);
    const stemMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x2d5016,
        flatShading: true 
    });
    const stem = new THREE.Mesh(stemGeometry, stemMaterial);
    stem.position.set(x, 2, z);
    stem.receiveShadow = true;
    addDecoration(stem);
    
    // Flower head - simple sphere
    const flowerGeometry = new THREE.SphereGeometry(1.2, 6, 6);
    const flowerColor = flowerColors[Math.floor(Math.random() * flowerColors.length)];
    const flowerMaterial = new THREE.MeshLambertMaterial({ 
        color: flowerColor,
        flatShading: true,
        emissive: flowerColor,
        emissiveIntensity: 0.1
    });
    const flower = new THREE.Mesh(flowerGeometry, flowerMaterial);
    flower.position.set(x, 4.5, z);
    flower.scale.set(1, 0.5, 1); // Flatten slightly
    flower.receiveShadow = true;
    addDecoration(flower);
    
    // Add small petals around
    const petalCount = 5;
    for (let i = 0; i < petalCount; i++) {
        const angle = (i / petalCount) * Math.PI * 2;
        const petalGeometry = new THREE.SphereGeometry(0.6, 4, 4);
        const petal = new THREE.Mesh(petalGeometry, flowerMaterial);
        petal.position.set(
            x + Math.cos(angle) * 1.5,
            4.5,
            z + Math.sin(angle) * 1.5
        );
        petal.scale.set(1.2, 0.3, 0.8);
        addDecoration(petal);
    }
}

// Add fern plants
function addFern(x, z) {
    const fernColor = new THREE.Color(0x228B22).offsetHSL(0, 0, Math.random() * 0.1 - 0.05);
    const fernMaterial = new THREE.MeshLambertMaterial({ 
        color: fernColor,
        flatShading: true 
    });
    
    // Main stem
    const stemGeometry = new THREE.CylinderGeometry(0.3, 0.5, 6, 4);
    const stem = new THREE.Mesh(stemGeometry, fernMaterial);
    stem.position.set(x, 3, z);
    stem.receiveShadow = true;
    addDecoration(stem);
    
    // Fronds (fern leaves)
    const frondCount = 6;
    for (let i = 0; i < frondCount; i++) {
        const height = 1 + i * 0.8;
        const angle = (i % 2) * Math.PI; // Alternate sides
        const size = 3 - i * 0.3;
        
        const frondGeometry = new THREE.ConeGeometry(size * 0.4, size, 4);
        const frond = new THREE.Mesh(frondGeometry, fernMaterial);
        frond.position.set(
            x + Math.cos(angle) * size * 0.3,
            height,
            z + Math.sin(angle) * size * 0.3
        );
        frond.rotation.z = Math.PI / 3 * (angle === 0 ? 1 : -1);
        frond.rotation.y = angle;
        frond.scale.set(2, 1, 0.5); // Flatten and elongate
        frond.receiveShadow = true;
        addDecoration(frond);
    }
}

// Add crystal formations
function addCrystalFormation(pos) {
    const crystalCount = 2 + Math.floor(Math.random() * 4);
    const crystalColors = [
        0x88ccff, // Light blue
        0xcc88ff, // Purple
        0xff88cc, // Pink
        0x88ffcc, // Cyan
        0xffcc88  // Orange
    ];
    const crystalColor = crystalColors[Math.floor(Math.random() * crystalColors.length)];
    
    for (let i = 0; i < crystalCount; i++) {
        const height = 8 + Math.random() * 8;
        const radius = 2 + Math.random() * 2;
        
        // Crystal geometry - elongated octahedron
        const crystalGeometry = new THREE.OctahedronGeometry(radius, 0);
        const crystalMaterial = new THREE.MeshLambertMaterial({ 
            color: crystalColor,
            flatShading: true,
            emissive: crystalColor,
            emissiveIntensity: 0.3,
            transparent: true,
            opacity: 0.8
        });
        const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial);
        
        const offsetX = (Math.random() - 0.5) * 15;
        const offsetZ = (Math.random() - 0.5) * 15;
        
        crystal.position.set(
            pos.x + offsetX,
            height * 0.6,
            pos.z + offsetZ
        );
        crystal.scale.set(1, height / radius, 1);
        crystal.rotation.y = Math.random() * Math.PI;
        crystal.rotation.z = (Math.random() - 0.5) * 0.3;
        crystal.castShadow = true;
        addDecoration(crystal);
    }
}

// Add Low Poly rock with multiple rock formations
function addRock(pos) {
    // Add 9-18 rocks of varying sizes (tripled)
    const rockCount = 9 + Math.floor(Math.random() * 10);
    
    for (let i = 0; i < rockCount; i++) {
        const rockSize = 6 + Math.random() * 8;
        const rockType = Math.random();
        
        let rockGeometry;
        if (rockType < 0.4) {
            // Dodecahedron rocks
            rockGeometry = new THREE.DodecahedronGeometry(rockSize, 0);
        } else if (rockType < 0.7) {
            // Icosahedron rocks (more angular)
            rockGeometry = new THREE.IcosahedronGeometry(rockSize, 0);
        } else {
            // Tetrahedron rocks (sharp peaks)
            rockGeometry = new THREE.TetrahedronGeometry(rockSize, 0);
        }
        
        const rockColor = new THREE.Color(COLORS.rock).offsetHSL(0, 0, Math.random() * 0.15 - 0.075);
        const rockMaterial = new THREE.MeshLambertMaterial({ 
            color: rockColor, 
            flatShading: true 
        });
        const rock = new THREE.Mesh(rockGeometry, rockMaterial);
        rock.position.set(
            pos.x + (Math.random() - 0.5) * 20,
            rockSize * 0.7,
            pos.z + (Math.random() - 0.5) * 20
        );
        rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        rock.castShadow = true;
        rock.receiveShadow = true;
        addDecoration(rock);
    }
    
    // Add some crystal formations (20% chance)
    if (Math.random() < 0.2) {
        addCrystalFormation(pos);
    }
    
    // Add cave entrance (30% chance)
    if (Math.random() < 0.3) {
        addCaveEntrance(pos);
    }
}

// Add mountain decorations (peaks, boulders, snow caps)
function addMountainDecoration(pos) {
    // Add rocky peaks on top
    const peakCount = 2 + Math.floor(Math.random() * 3);
    
    for (let i = 0; i < peakCount; i++) {
        const peakHeight = 8 + Math.random() * 12;
        const peakRadius = 4 + Math.random() * 4;
        
        // Sharp peak geometry
        const peakGeometry = new THREE.ConeGeometry(peakRadius, peakHeight, 6);
        const peakColor = new THREE.Color(COLORS.mountainDark).offsetHSL(0, 0, Math.random() * 0.1);
        const peakMaterial = new THREE.MeshLambertMaterial({ 
            color: peakColor,
            flatShading: true 
        });
        const peak = new THREE.Mesh(peakGeometry, peakMaterial);
        
        const offsetX = (Math.random() - 0.5) * 20;
        const offsetZ = (Math.random() - 0.5) * 20;
        
        peak.position.set(
            pos.x + offsetX,
            20 + peakHeight * 0.5,
            pos.z + offsetZ
        );
        peak.rotation.y = Math.random() * Math.PI;
        peak.castShadow = true;
        addDecoration(peak);
    }
    
    // Add snow cap on tallest peak (50% chance)
    if (Math.random() < 0.5) {
        const snowGeometry = new THREE.ConeGeometry(6, 6, 8);
        const snowMaterial = new THREE.MeshLambertMaterial({ 
            color: 0xffffff,
            flatShading: true,
            emissive: 0xffffff,
            emissiveIntensity: 0.1
        });
        const snow = new THREE.Mesh(snowGeometry, snowMaterial);
        snow.position.set(pos.x, 31, pos.z);
        addDecoration(snow);
    }
    
    // Add boulders on mountain sides (tripled)
    const boulderCount = 12 + Math.floor(Math.random() * 16);
    for (let i = 0; i < boulderCount; i++) {
        const boulderSize = 3 + Math.random() * 5;
        const boulderGeometry = new THREE.DodecahedronGeometry(boulderSize, 0);
        const boulderMaterial = new THREE.MeshLambertMaterial({ 
            color: new THREE.Color(COLORS.rock).offsetHSL(0, 0, Math.random() * 0.1 - 0.05),
            flatShading: true 
        });
        const boulder = new THREE.Mesh(boulderGeometry, boulderMaterial);
        
        const angle = Math.random() * Math.PI * 2;
        const distance = 15 + Math.random() * 15;
        const heightPos = 8 + Math.random() * 12;
        
        boulder.position.set(
            pos.x + Math.cos(angle) * distance,
            heightPos,
            pos.z + Math.sin(angle) * distance
        );
        boulder.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        boulder.castShadow = true;
        boulder.receiveShadow = true;
        addDecoration(boulder);
    }
    
    // Add cave entrance (40% chance)
    if (Math.random() < 0.4) {
        addCaveEntrance(pos);
    }
    
    // Add mountain stream (30% chance)
    if (Math.random() < 0.3) {
        addMountainStream(pos);
    }
}

// Add cave entrance decoration
function addCaveEntrance(pos) {
    const caveX = pos.x + (Math.random() - 0.5) * 20;
    const caveZ = pos.z + (Math.random() - 0.5) * 20;
    
    // Cave opening - semi-sphere carved into rock
    const caveWidth = 12 + Math.random() * 6;
    const caveHeight = 10 + Math.random() * 5;
    
    // Dark entrance
    const entranceGeometry = new THREE.SphereGeometry(caveWidth * 0.5, 8, 8, 0, Math.PI);
    const entranceMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x1a1a1a,
        flatShading: true,
        emissive: 0x0a0a0a,
        emissiveIntensity: 0.5
    });
    const entrance = new THREE.Mesh(entranceGeometry, entranceMaterial);
    entrance.position.set(caveX, caveHeight * 0.4, caveZ);
    entrance.rotation.z = Math.PI / 2;
    entrance.rotation.y = Math.random() * Math.PI * 2;
    entrance.receiveShadow = true;
    addDecoration(entrance);
    
    // Add rocks around cave entrance
    for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI + Math.random() * 0.5;
        const distance = caveWidth * 0.6 + Math.random() * 3;
        const rockSize = 4 + Math.random() * 4;
        
        const rockGeometry = new THREE.DodecahedronGeometry(rockSize, 0);
        const rockMaterial = new THREE.MeshLambertMaterial({ 
            color: new THREE.Color(COLORS.mountainDark).offsetHSL(0, 0, Math.random() * 0.1),
            flatShading: true 
        });
        const rock = new THREE.Mesh(rockGeometry, rockMaterial);
        rock.position.set(
            caveX + Math.cos(angle) * distance,
            rockSize * 0.5,
            caveZ + Math.sin(angle) * distance
        );
        rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        rock.castShadow = true;
        addDecoration(rock);
    }
    
    // Add some moss/vegetation near cave (greenish tint)
    if (Math.random() < 0.6) {
        const mossGeometry = new THREE.SphereGeometry(3, 6, 6);
        const mossMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x2d5016,
            flatShading: true 
        });
        const moss = new THREE.Mesh(mossGeometry, mossMaterial);
        moss.position.set(caveX + (Math.random() - 0.5) * 8, 2, caveZ + (Math.random() - 0.5) * 8);
        moss.scale.set(1.5, 0.5, 1.5);
        addDecoration(moss);
    }
}

// Add mountain stream decoration
function addMountainStream(pos) {
    // Create a winding stream path
    const segmentCount = 8 + Math.floor(Math.random() * 6);
    const startAngle = Math.random() * Math.PI * 2;
    
    let currentX = pos.x;
    let currentZ = pos.z;
    let currentHeight = 18; // Start high on mountain
    
    for (let i = 0; i < segmentCount; i++) {
        const segmentLength = 8 + Math.random() * 6;
        const angle = startAngle + (Math.random() - 0.5) * 0.8;
        
        // Water segment
        const waterGeometry = new THREE.BoxGeometry(4, 0.5, segmentLength);
        const waterMaterial = new THREE.MeshLambertMaterial({ 
            color: COLORS.water,
            flatShading: true,
            transparent: true,
            opacity: 0.7,
            emissive: COLORS.water,
            emissiveIntensity: 0.2
        });
        const water = new THREE.Mesh(waterGeometry, waterMaterial);
        
        const nextX = currentX + Math.cos(angle) * segmentLength * 0.5;
        const nextZ = currentZ + Math.sin(angle) * segmentLength * 0.5;
        
        water.position.set(
            (currentX + nextX) / 2,
            currentHeight - i * 1.5, // Flow downward
            (currentZ + nextZ) / 2
        );
        water.rotation.y = angle;
        addDecoration(water);
        
        // Add rocks along stream
        if (Math.random() < 0.6) {
            const rockSize = 2 + Math.random() * 2;
            const rockGeometry = new THREE.DodecahedronGeometry(rockSize, 0);
            const rockMaterial = new THREE.MeshLambertMaterial({ 
                color: new THREE.Color(COLORS.rock).offsetHSL(0, 0, Math.random() * 0.1),
                flatShading: true 
            });
            const rock = new THREE.Mesh(rockGeometry, rockMaterial);
            rock.position.set(
                nextX + (Math.random() - 0.5) * 5,
                currentHeight - i * 1.5 + rockSize * 0.5,
                nextZ + (Math.random() - 0.5) * 5
            );
            rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            addDecoration(rock);
        }
        
        currentX = nextX;
        currentZ = nextZ;
    }
    
    // Add small waterfall effect at the start
    const waterfallGeometry = new THREE.BoxGeometry(5, 8, 1);
    const waterfallMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xadd8e6,
        flatShading: true,
        transparent: true,
        opacity: 0.5,
        emissive: 0xadd8e6,
        emissiveIntensity: 0.3
    });
    const waterfall = new THREE.Mesh(waterfallGeometry, waterfallMaterial);
    waterfall.position.set(pos.x, 20, pos.z);
    addDecoration(waterfall);
}

// Add swamp decoration - muddy, murky, unwelcoming
function addSwampDecoration(pos) {
    // Add muddy water pools
    const poolCount = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < poolCount; i++) {
        const poolRadius = 8 + Math.random() * 8;
        const poolGeometry = new THREE.CylinderGeometry(poolRadius, poolRadius, 0.5, 8);
        const poolMaterial = new THREE.MeshLambertMaterial({ 
            color: new THREE.Color(0x4a3c2a).offsetHSL(0, 0.1, -0.2), // Dark muddy water
            flatShading: true,
            transparent: true,
            opacity: 0.8
        });
        const pool = new THREE.Mesh(poolGeometry, poolMaterial);
        pool.position.set(
            pos.x + (Math.random() - 0.5) * 25,
            0,
            pos.z + (Math.random() - 0.5) * 25
        );
        addDecoration(pool);
    }
    
    // Add dead/dying trees (sparse, leafless)
    const deadTreeCount = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < deadTreeCount; i++) {
        const treeX = pos.x + (Math.random() - 0.5) * 30;
        const treeZ = pos.z + (Math.random() - 0.5) * 30;
        const treeHeight = 15 + Math.random() * 10;
        
        // Dead trunk - darker, crooked
        const trunkGeometry = new THREE.CylinderGeometry(2, 3, treeHeight, 5);
        const trunkMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x3d3226,
            flatShading: true 
        });
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.set(treeX, treeHeight / 2, treeZ);
        trunk.rotation.z = (Math.random() - 0.5) * 0.3; // Slightly tilted
        trunk.castShadow = true;
        addDecoration(trunk);
        
        // Add a few bare branches
        const branchCount = 2 + Math.floor(Math.random() * 3);
        for (let b = 0; b < branchCount; b++) {
            const branchLength = 6 + Math.random() * 4;
            const branchGeometry = new THREE.CylinderGeometry(0.5, 1, branchLength, 4);
            const branch = new THREE.Mesh(branchGeometry, trunkMaterial);
            const angle = (b / branchCount) * Math.PI * 2;
            branch.position.set(
                treeX + Math.cos(angle) * branchLength * 0.3,
                treeHeight * 0.6 + Math.random() * treeHeight * 0.2,
                treeZ + Math.sin(angle) * branchLength * 0.3
            );
            branch.rotation.z = Math.PI / 3 + (Math.random() - 0.5) * 0.5;
            branch.rotation.y = angle;
            addDecoration(branch);
        }
    }
    
    // Add swamp gas bubbles (visual effect)
    const bubbleCount = 3 + Math.floor(Math.random() * 5);
    for (let i = 0; i < bubbleCount; i++) {
        const bubbleSize = 1 + Math.random() * 2;
        const bubbleGeometry = new THREE.SphereGeometry(bubbleSize, 6, 6);
        const bubbleMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x88aa55,
            flatShading: true,
            transparent: true,
            opacity: 0.3,
            emissive: 0x88aa55,
            emissiveIntensity: 0.2
        });
        const bubble = new THREE.Mesh(bubbleGeometry, bubbleMaterial);
        bubble.position.set(
            pos.x + (Math.random() - 0.5) * 35,
            bubbleSize,
            pos.z + (Math.random() - 0.5) * 35
        );
        addDecoration(bubble);
    }
    
    // Add rocks partially submerged in mud
    const rockCount = 4 + Math.floor(Math.random() * 6);
    for (let i = 0; i < rockCount; i++) {
        const rockSize = 3 + Math.random() * 4;
        const rockGeometry = new THREE.DodecahedronGeometry(rockSize, 0);
        const rockMaterial = new THREE.MeshLambertMaterial({ 
            color: new THREE.Color(0x5a4a3a).offsetHSL(0, 0, Math.random() * 0.1 - 0.05), // Muddy rocks
            flatShading: true 
        });
        const rock = new THREE.Mesh(rockGeometry, rockMaterial);
        rock.position.set(
            pos.x + (Math.random() - 0.5) * 30,
            rockSize * 0.3, // Partially submerged
            pos.z + (Math.random() - 0.5) * 30
        );
        rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        rock.receiveShadow = true;
        addDecoration(rock);
    }
    
    // Add swamp reeds/cattails
    const reedCount = 8 + Math.floor(Math.random() * 12);
    for (let i = 0; i < reedCount; i++) {
        const reedHeight = 6 + Math.random() * 6;
        const reedGeometry = new THREE.CylinderGeometry(0.3, 0.5, reedHeight, 4);
        const reedMaterial = new THREE.MeshLambertMaterial({ 
            color: new THREE.Color(0x4a6b3a).offsetHSL(0, 0, Math.random() * 0.1),
            flatShading: true 
        });
        const reed = new THREE.Mesh(reedGeometry, reedMaterial);
        reed.position.set(
            pos.x + (Math.random() - 0.5) * 40,
            reedHeight / 2,
            pos.z + (Math.random() - 0.5) * 40
        );
        reed.rotation.z = (Math.random() - 0.5) * 0.2; // Slight tilt
        addDecoration(reed);
        
        // Add cattail top
        const cattailGeometry = new THREE.CylinderGeometry(0.8, 0.8, 2, 6);
        const cattailMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x6b4423,
            flatShading: true 
        });
        const cattail = new THREE.Mesh(cattailGeometry, cattailMaterial);
        cattail.position.set(
            reed.position.x,
            reedHeight + 1,
            reed.position.z
        );
        addDecoration(cattail);
    }
    
    // Add algae/scum patches on water surface
    const algaeCount = 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < algaeCount; i++) {
        const algaeSize = 6 + Math.random() * 8;
        const algaeGeometry = new THREE.CircleGeometry(algaeSize, 8);
        const algaeMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x3d5a2a,
            flatShading: true,
            transparent: true,
            opacity: 0.7
        });
        const algae = new THREE.Mesh(algaeGeometry, algaeMaterial);
        algae.position.set(
            pos.x + (Math.random() - 0.5) * 30,
            0.5,
            pos.z + (Math.random() - 0.5) * 30
        );
        algae.rotation.x = -Math.PI / 2;
        addDecoration(algae);
    }
}

// Add communications station with satellite dish
function addCommsStation(pos) {
    const stationGroup = new THREE.Group();
    
    // Main building
    const buildingGeometry = new THREE.BoxGeometry(18, 25, 18);
    const buildingMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x3498db,
        flatShading: true 
    });
    const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
    building.position.set(0, 12.5, 0);
    building.castShadow = true;
    building.receiveShadow = true;
    stationGroup.add(building);
    
    // Roof
    const roofGeometry = new THREE.BoxGeometry(20, 2, 20);
    const roofMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x2c3e50,
        flatShading: true 
    });
    const roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.position.set(0, 26, 0);
    roof.castShadow = true;
    stationGroup.add(roof);
    
    // Satellite dish support tower
    const towerGeometry = new THREE.CylinderGeometry(1.5, 2, 20, 6);
    const towerMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x95a5a6,
        flatShading: true 
    });
    const tower = new THREE.Mesh(towerGeometry, towerMaterial);
    tower.position.set(8, 37, 0);
    tower.castShadow = true;
    stationGroup.add(tower);
    
    // Satellite dish base
    const dishBaseGeometry = new THREE.CylinderGeometry(2, 2, 3, 8);
    const dishBase = new THREE.Mesh(dishBaseGeometry, towerMaterial);
    dishBase.position.set(8, 48, 0);
    stationGroup.add(dishBase);
    
    // Satellite dish (parabolic)
    const dishGeometry = new THREE.SphereGeometry(8, 12, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const dishMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xecf0f1,
        flatShading: true,
        side: THREE.DoubleSide
    });
    const dish = new THREE.Mesh(dishGeometry, dishMaterial);
    dish.position.set(8, 50, 0);
    dish.rotation.x = Math.PI / 4; // Angled up
    dish.castShadow = true;
    stationGroup.add(dish);
    
    // Dish receiver (LNB - the small receiver at focal point)
    const receiverGeometry = new THREE.CylinderGeometry(0.8, 0.8, 4, 6);
    const receiverMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x34495e,
        flatShading: true 
    });
    const receiver = new THREE.Mesh(receiverGeometry, receiverMaterial);
    receiver.position.set(8, 54, -4);
    receiver.rotation.x = Math.PI / 4;
    stationGroup.add(receiver);
    
    // Support arms for receiver
    const armGeometry = new THREE.CylinderGeometry(0.3, 0.3, 6, 4);
    for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2;
        const arm = new THREE.Mesh(armGeometry, towerMaterial);
        arm.position.set(
            8 + Math.cos(angle) * 3,
            52,
            Math.sin(angle) * 3
        );
        const targetX = 8;
        const targetY = 54;
        const targetZ = -4;
        arm.lookAt(targetX, targetY, targetZ);
        stationGroup.add(arm);
    }
    
    // Communication antennas on roof
    for (let i = 0; i < 2; i++) {
        const antennaGeometry = new THREE.CylinderGeometry(0.4, 0.4, 8, 6);
        const antenna = new THREE.Mesh(antennaGeometry, towerMaterial);
        antenna.position.set(-6 + i * 12, 31, -6);
        antenna.castShadow = true;
        stationGroup.add(antenna);
        
        // Antenna tip
        const tipGeometry = new THREE.SphereGeometry(0.8, 6, 6);
        const tip = new THREE.Mesh(tipGeometry, new THREE.MeshLambertMaterial({ 
            color: 0xe74c3c,
            flatShading: true,
            emissive: 0xe74c3c,
            emissiveIntensity: 0.3
        }));
        tip.position.set(-6 + i * 12, 35, -6);
        stationGroup.add(tip);
    }
    
    // Windows
    const windowGeometry = new THREE.BoxGeometry(3, 3, 0.5);
    const windowMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xf1c40f,
        flatShading: true,
        emissive: 0xf1c40f,
        emissiveIntensity: 0.2
    });
    
    // Front windows
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 2; col++) {
            const window = new THREE.Mesh(windowGeometry, windowMaterial);
            window.position.set(-4 + col * 8, 10 + row * 6, 9.5);
            stationGroup.add(window);
        }
    }
    
    stationGroup.position.set(pos.x, 0, pos.z);
    scene.add(stationGroup);
    decorationMeshes.push(stationGroup);
}

// Add power station (thermal power plant with chimney)
function addPowerStation(pos) {
    const stationGroup = new THREE.Group();
    
    // Main power plant building
    const buildingGeometry = new THREE.BoxGeometry(25, 20, 30);
    const buildingMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xf39c12,
        flatShading: true 
    });
    const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
    building.position.set(0, 10, 0);
    building.castShadow = true;
    building.receiveShadow = true;
    stationGroup.add(building);
    
    // Roof
    const roofGeometry = new THREE.BoxGeometry(27, 3, 32);
    const roofMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xe67e22,
        flatShading: true 
    });
    const roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.position.set(0, 21.5, 0);
    stationGroup.add(roof);
    
    // Large chimney/smoke stack
    const chimneyGeometry = new THREE.CylinderGeometry(4, 5, 45, 8);
    const chimneyMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x7f8c8d,
        flatShading: true 
    });
    const chimney = new THREE.Mesh(chimneyGeometry, chimneyMaterial);
    chimney.position.set(-8, 42.5, -8);
    chimney.castShadow = true;
    stationGroup.add(chimney);
    
    // Chimney top rim
    const rimGeometry = new THREE.CylinderGeometry(4.5, 4, 3, 8);
    const rimMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xe74c3c,
        flatShading: true 
    });
    const rim = new THREE.Mesh(rimGeometry, rimMaterial);
    rim.position.set(-8, 66, -8);
    stationGroup.add(rim);
    
    // Smoke particles
    for (let i = 0; i < 8; i++) {
        const smokeGeometry = new THREE.SphereGeometry(2 + Math.random() * 2, 6, 6);
        const smokeMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x95a5a6,
            flatShading: true,
            transparent: true,
            opacity: 0.4 - i * 0.04
        });
        const smoke = new THREE.Mesh(smokeGeometry, smokeMaterial);
        smoke.position.set(
            -8 + (Math.random() - 0.5) * 4,
            68 + i * 4,
            -8 + (Math.random() - 0.5) * 4
        );
        stationGroup.add(smoke);
    }
    
    // Secondary smaller chimney
    const chimney2Geometry = new THREE.CylinderGeometry(3, 3.5, 35, 8);
    const chimney2 = new THREE.Mesh(chimney2Geometry, chimneyMaterial);
    chimney2.position.set(8, 37.5, -8);
    chimney2.castShadow = true;
    stationGroup.add(chimney2);
    
    const rim2 = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3, 2, 8), rimMaterial);
    rim2.position.set(8, 56, -8);
    stationGroup.add(rim2);
    
    // Smaller smoke
    for (let i = 0; i < 5; i++) {
        const smokeGeometry = new THREE.SphereGeometry(1.5 + Math.random() * 1.5, 6, 6);
        const smokeMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x95a5a6,
            flatShading: true,
            transparent: true,
            opacity: 0.3 - i * 0.05
        });
        const smoke = new THREE.Mesh(smokeGeometry, smokeMaterial);
        smoke.position.set(
            8 + (Math.random() - 0.5) * 3,
            58 + i * 3,
            -8 + (Math.random() - 0.5) * 3
        );
        stationGroup.add(smoke);
    }
    
    // Cooling tanks/silos
    const tankGeometry = new THREE.CylinderGeometry(5, 5, 15, 8);
    const tankMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xbdc3c7,
        flatShading: true 
    });
    
    const tank1 = new THREE.Mesh(tankGeometry, tankMaterial);
    tank1.position.set(-10, 7.5, 10);
    tank1.castShadow = true;
    stationGroup.add(tank1);
    
    const tank2 = new THREE.Mesh(tankGeometry, tankMaterial);
    tank2.position.set(10, 7.5, 10);
    tank2.castShadow = true;
    stationGroup.add(tank2);
    
    // Tank tops
    const topGeometry = new THREE.ConeGeometry(5.5, 4, 8);
    const topMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x95a5a6,
        flatShading: true 
    });
    
    const top1 = new THREE.Mesh(topGeometry, topMaterial);
    top1.position.set(-10, 17, 10);
    stationGroup.add(top1);
    
    const top2 = new THREE.Mesh(topGeometry, topMaterial);
    top2.position.set(10, 17, 10);
    stationGroup.add(top2);
    
    // Industrial pipes
    const pipeGeometry = new THREE.CylinderGeometry(1, 1, 20, 6);
    const pipeMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x34495e,
        flatShading: true 
    });
    
    const pipe1 = new THREE.Mesh(pipeGeometry, pipeMaterial);
    pipe1.position.set(-12, 10, 0);
    pipe1.rotation.z = Math.PI / 2;
    stationGroup.add(pipe1);
    
    // Electric symbols/warning signs
    const signGeometry = new THREE.BoxGeometry(4, 4, 0.5);
    const signMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xf1c40f,
        flatShading: true,
        emissive: 0xf1c40f,
        emissiveIntensity: 0.3
    });
    const sign = new THREE.Mesh(signGeometry, signMaterial);
    sign.position.set(0, 15, 15.5);
    stationGroup.add(sign);
    
    // Lightning bolt on sign (simple zigzag)
    const boltGeometry = new THREE.BoxGeometry(0.8, 4, 0.6);
    const boltMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xe74c3c,
        flatShading: true 
    });
    const bolt = new THREE.Mesh(boltGeometry, boltMaterial);
    bolt.position.set(0, 15, 16);
    stationGroup.add(bolt);
    
    stationGroup.position.set(pos.x, 0, pos.z);
    scene.add(stationGroup);
    decorationMeshes.push(stationGroup);
}

// Add Low Poly helicopter model
function addHelicopter(pos) {
    const heliGroup = new THREE.Group();
    
    // Main body (fuselage)
    const bodyGeometry = new THREE.BoxGeometry(12, 8, 20);
    const bodyMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xf39c12,
        flatShading: true 
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.set(0, 12, 0);
    body.castShadow = true;
    heliGroup.add(body);
    
    // Cockpit (front glass)
    const cockpitGeometry = new THREE.BoxGeometry(10, 6, 8);
    const cockpitMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x3498db,
        flatShading: true,
        transparent: true,
        opacity: 0.7
    });
    const cockpit = new THREE.Mesh(cockpitGeometry, cockpitMaterial);
    cockpit.position.set(0, 12, 10);
    heliGroup.add(cockpit);
    
    // Tail boom
    const tailGeometry = new THREE.CylinderGeometry(2, 2, 15, 6);
    const tailMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xf39c12,
        flatShading: true 
    });
    const tail = new THREE.Mesh(tailGeometry, tailMaterial);
    tail.position.set(0, 12, -15);
    tail.rotation.x = Math.PI / 2;
    tail.castShadow = true;
    heliGroup.add(tail);
    
    // Tail rotor
    const tailRotorGeometry = new THREE.BoxGeometry(6, 0.5, 1);
    const rotorMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x2c3e50,
        flatShading: true 
    });
    const tailRotor = new THREE.Mesh(tailRotorGeometry, rotorMaterial);
    tailRotor.position.set(3, 12, -22);
    heliGroup.add(tailRotor);
    
    // Skids (landing gear)
    const skidGeometry = new THREE.CylinderGeometry(0.8, 0.8, 16, 6);
    const skidMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x34495e,
        flatShading: true 
    });
    
    const skid1 = new THREE.Mesh(skidGeometry, skidMaterial);
    skid1.position.set(-6, 5, 0);
    skid1.rotation.z = Math.PI / 2;
    heliGroup.add(skid1);
    
    const skid2 = new THREE.Mesh(skidGeometry, skidMaterial);
    skid2.position.set(6, 5, 0);
    skid2.rotation.z = Math.PI / 2;
    heliGroup.add(skid2);
    
    // Skid supports
    for (let i = -1; i <= 1; i += 2) {
        const supportGeometry = new THREE.CylinderGeometry(0.5, 0.5, 7, 4);
        const support = new THREE.Mesh(supportGeometry, skidMaterial);
        support.position.set(i * 6, 8.5, 5);
        heliGroup.add(support);
        
        const support2 = new THREE.Mesh(supportGeometry, skidMaterial);
        support2.position.set(i * 6, 8.5, -5);
        heliGroup.add(support2);
    }
    
    // Main rotor mast
    const mastGeometry = new THREE.CylinderGeometry(1, 1, 6, 6);
    const mast = new THREE.Mesh(mastGeometry, skidMaterial);
    mast.position.set(0, 19, 0);
    heliGroup.add(mast);
    
    // Main rotor blades (2 blades in X pattern)
    const bladeGeometry = new THREE.BoxGeometry(30, 0.8, 3);
    
    const blade1 = new THREE.Mesh(bladeGeometry, rotorMaterial);
    blade1.position.set(0, 22, 0);
    heliGroup.add(blade1);
    
    const blade2 = new THREE.Mesh(bladeGeometry, rotorMaterial);
    blade2.position.set(0, 22, 0);
    blade2.rotation.y = Math.PI / 2;
    heliGroup.add(blade2);
    
    // Landing pad (optional - circle on ground)
    const padGeometry = new THREE.CylinderGeometry(18, 18, 0.5, 8);
    const padMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xf1c40f,
        flatShading: true 
    });
    const pad = new THREE.Mesh(padGeometry, padMaterial);
    pad.position.set(0, 0.25, 0);
    heliGroup.add(pad);
    
    // H marking on pad
    const hGeometry = new THREE.BoxGeometry(2, 0.6, 8);
    const hMaterial = new THREE.MeshLambertMaterial({ 
        color: 0xe74c3c,
        flatShading: true 
    });
    const hLeft = new THREE.Mesh(hGeometry, hMaterial);
    hLeft.position.set(-3, 0.6, 0);
    heliGroup.add(hLeft);
    
    const hRight = new THREE.Mesh(hGeometry, hMaterial);
    hRight.position.set(3, 0.6, 0);
    heliGroup.add(hRight);
    
    const hMiddle = new THREE.Mesh(new THREE.BoxGeometry(6, 0.6, 2), hMaterial);
    hMiddle.position.set(0, 0.6, 0);
    heliGroup.add(hMiddle);
    
    // Position the entire helicopter
    heliGroup.position.set(pos.x, 0, pos.z);
    heliGroup.rotation.y = Math.random() * Math.PI * 2; // Random facing direction
    
    scene.add(heliGroup);
    decorationMeshes.push(heliGroup);
}

// Add Low Poly building placeholder
function addBuilding(pos, color, icon) {
    const buildingGeometry = new THREE.BoxGeometry(20, 30, 20);
    const buildingMaterial = new THREE.MeshLambertMaterial({ 
        color: color, 
        flatShading: true 
    });
    const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
    building.position.set(pos.x, 15, pos.z);
    building.castShadow = true;
    building.receiveShadow = true;
    addDecoration(building);

    // Add roof
    const roofGeometry = new THREE.ConeGeometry(15, 10, 4);
    const roofMaterial = new THREE.MeshLambertMaterial({ 
        color: 0x34495e, 
        flatShading: true 
    });
    const roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.position.set(pos.x, 35, pos.z);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    addDecoration(roof);
}

// Draw entities (players, dinos)
export function drawEntities3D() {
    // Clear existing entities
    entityMeshes.forEach(mesh => scene.remove(mesh));
    entityMeshes.clear();

    const currentVision = getCurrentVision();

    // Draw Players
    drawPlayer(gameState.player1, 1, COLORS.player1);
    drawPlayer(gameState.player2, 2, COLORS.player2);

    // Draw Dinos
    gameState.dinos.forEach((dino, index) => {
        if (currentVision.has(`${dino.q},${dino.r}`)) {
            drawDino(dino, index);
        }
    });
}

function drawPlayer(player, playerNum, color) {
    const pos = hexToWorld3D(player.q, player.r);
    
    // Try to use glTF model first
    const model = cloneModel('player');
    
    if (model) {
        // Add random offset for natural placement (consistent per player)
        const offsetKey = `player${playerNum}_offset`;
        if (!window.entityOffsets) window.entityOffsets = {};
        if (!window.entityOffsets[offsetKey]) {
            window.entityOffsets[offsetKey] = {
                x: (Math.random() - 0.5) * (HEX_SIZE * 0.8),
                z: (Math.random() - 0.5) * (HEX_SIZE * 0.8)
            };
        }
        const offset = window.entityOffsets[offsetKey];
        
        // Position the model with offset
        model.position.set(pos.x + offset.x, 0, pos.z + offset.z);
        model.scale.set(8, 8, 8);  // Increased from 1 to 8
        
        // Apply color tint if needed
        model.traverse((child) => {
            if (child.isMesh) {
                if (player.hidden) {
                    child.material = child.material.clone();
                    child.material.color.multiplyScalar(0.3);
                } else {
                    // Tint with player color
                    const originalColor = child.material.color.clone();
                    child.material = child.material.clone();
                    child.material.color.lerp(new THREE.Color(color), 0.3);
                }
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        
        scene.add(model);
        entityMeshes.set(`player${playerNum}`, model);
        
        // Add indicator above player (especially for active player)
        const isActivePlayer = (gameState.currentPlayer === playerNum);
        if (isActivePlayer || !player.hidden) {
            addPlayerIndicator(pos.x + offset.x, pos.z + offset.z, color, isActivePlayer, playerNum);
        }
    } else {
        // Fallback to Low Poly character (simple capsule)
        // Add consistent offset
        const offsetKey = `player${playerNum}_offset`;
        if (!window.entityOffsets) window.entityOffsets = {};
        if (!window.entityOffsets[offsetKey]) {
            window.entityOffsets[offsetKey] = {
                x: (Math.random() - 0.5) * (HEX_SIZE * 0.8),
                z: (Math.random() - 0.5) * (HEX_SIZE * 0.8)
            };
        }
        const offset = window.entityOffsets[offsetKey];
        
        const bodyGeometry = new THREE.CapsuleGeometry(8, 20, 4, 8);  // Increased from 5,12
        const bodyMaterial = new THREE.MeshLambertMaterial({ 
            color: player.hidden ? 0x555555 : color, 
            flatShading: true 
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.set(pos.x + offset.x, 16, pos.z + offset.z);  // Increased from 10
        body.castShadow = true;
        scene.add(body);
        entityMeshes.set(`player${playerNum}`, body);

        // Head
        const headGeometry = new THREE.SphereGeometry(7, 8, 6);  // Increased from 4
        const head = new THREE.Mesh(headGeometry, bodyMaterial);
        head.position.set(pos.x + offset.x, 32, pos.z + offset.z);  // Increased from 20
        head.castShadow = true;
        scene.add(head);
        entityMeshes.set(`player${playerNum}_head`, head);
        
        // Add indicator above player
        const isActivePlayer = (gameState.currentPlayer === playerNum);
        if (isActivePlayer || !player.hidden) {
            addPlayerIndicator(pos.x + offset.x, pos.z + offset.z, color, isActivePlayer, playerNum);
        }
    }
}

// Add indicator above player's head
function addPlayerIndicator(x, z, color, isActive, playerNum) {
    const indicatorGroup = new THREE.Group();
    
    // Height above ground
    const height = 60;
    
    // Arrow/marker pointing down to player
    const arrowGeometry = new THREE.ConeGeometry(6, 15, 6);
    const arrowMaterial = new THREE.MeshBasicMaterial({ 
        color: color,
        transparent: true,
        opacity: 0.9
    });
    const arrow = new THREE.Mesh(arrowGeometry, arrowMaterial);
    arrow.position.y = height;
    arrow.rotation.x = Math.PI; // Point down
    indicatorGroup.add(arrow);
    
    // Glowing ring for active player
    if (isActive) {
        const ringGeometry = new THREE.TorusGeometry(8, 1.5, 6, 12);
        const ringMaterial = new THREE.MeshBasicMaterial({ 
            color: color,
            transparent: true,
            opacity: 0.8,
            emissive: color,
            emissiveIntensity: 0.5
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.position.y = height + 10;
        ring.rotation.x = Math.PI / 2;
        indicatorGroup.add(ring);
        
        // Pulsing outer ring
        const outerRingGeometry = new THREE.TorusGeometry(12, 1, 6, 12);
        const outerRingMaterial = new THREE.MeshBasicMaterial({ 
            color: color,
            transparent: true,
            opacity: 0.5,
            emissive: color,
            emissiveIntensity: 0.3
        });
        const outerRing = new THREE.Mesh(outerRingGeometry, outerRingMaterial);
        outerRing.position.y = height + 10;
        outerRing.rotation.x = Math.PI / 2;
        indicatorGroup.add(outerRing);
    }
    
    // Vertical line connecting arrow to player
    const lineGeometry = new THREE.CylinderGeometry(0.5, 0.5, height - 15, 4);
    const lineMaterial = new THREE.MeshBasicMaterial({ 
        color: color,
        transparent: true,
        opacity: 0.6
    });
    const line = new THREE.Mesh(lineGeometry, lineMaterial);
    line.position.y = (height - 15) / 2;
    indicatorGroup.add(line);
    
    indicatorGroup.position.set(x, 0, z);
    scene.add(indicatorGroup);
    entityMeshes.set(`player${playerNum}_indicator`, indicatorGroup);
}

function drawDino(dino, index) {
    const pos = hexToWorld3D(dino.q, dino.r);
    const isAggressive = ['trex', 'raptor', 'spino'].includes(dino.type);
    const color = isAggressive ? COLORS.dino : COLORS.herbivore;
    
    // Try to use glTF model matching dino type
    const model = cloneModel(dino.type);
    
    if (model) {
        console.log(`🦖 Using 3D model for ${dino.type}`);
        
        // Add random offset for more natural placement (consistent per dino)
        const offsetKey = `dino${index}_offset`;
        if (!window.entityOffsets) window.entityOffsets = {};
        if (!window.entityOffsets[offsetKey]) {
            window.entityOffsets[offsetKey] = {
                x: (Math.random() - 0.5) * (HEX_SIZE * 1.4),
                z: (Math.random() - 0.5) * (HEX_SIZE * 1.4)
            };
        }
        const offset = window.entityOffsets[offsetKey];
        
        // Position the model with consistent offset
        model.position.set(pos.x + offset.x, 0, pos.z + offset.z);
        
        // Scale based on dino type - significantly increased for better visibility
        let scale = 12; // Base scale doubled from 6 to 12
        if (dino.type === 'trex') scale = 16;  // doubled from 8
        else if (dino.type === 'raptor') scale = 10;  // doubled from 5
        else if (dino.type === 'spino') scale = 18;  // doubled from 9
        else if (dino.type === 'bronto') scale = 24;  // doubled from 12
        else if (dino.type === 'trike') scale = 14;  // doubled from 7
        else if (dino.type === 'stego') scale = 14;  // doubled from 7
        
        model.scale.set(scale, scale, scale);
        
        // Random rotation for variety
        model.rotation.y = Math.random() * Math.PI * 2;
        
        // Apply color tint to make different types distinguishable
        model.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
                
                // Add subtle color tint while preserving texture
                if (child.material) {
                    child.material = child.material.clone();
                    if (isAggressive) {
                        child.material.emissive = new THREE.Color(0x440000);
                        child.material.emissiveIntensity = 0.1;
                    }
                }
            }
        });
        
        scene.add(model);
        entityMeshes.set(`dino${index}`, model);
    } else {
        console.log(`🔲 Using fallback geometry for ${dino.type}`);
        // Improved Low Poly dino - more dinosaur-like
        const material = new THREE.MeshLambertMaterial({ 
            color: color, 
            flatShading: true 
        });
        
        // Scale factors based on dino type
        let bodyScale = 1;
        let neckLength = 8;
        let headSize = 5;
        let tailLength = 15;
        
        // Add consistent random offset for natural placement
        const offsetKey = `dino${index}_offset`;
        if (!window.entityOffsets) window.entityOffsets = {};
        if (!window.entityOffsets[offsetKey]) {
            window.entityOffsets[offsetKey] = {
                x: (Math.random() - 0.5) * (HEX_SIZE * 1.4),
                z: (Math.random() - 0.5) * (HEX_SIZE * 1.4)
            };
        }
        const offset = window.entityOffsets[offsetKey];
        const dinoX = pos.x + offset.x;
        const dinoZ = pos.z + offset.z;
        
        if (dino.type === 'trex') {
            bodyScale = 1.3;
            neckLength = 6;
            headSize = 7;
            tailLength = 18;
        } else if (dino.type === 'raptor') {
            bodyScale = 0.8;
            neckLength = 10;
            headSize = 4;
            tailLength = 12;
        } else if (dino.type === 'bronto') {
            bodyScale = 1.5;
            neckLength = 20;
            headSize = 4;
            tailLength = 20;
        }
        
        // Body - ellipsoid shape
        const bodyGeometry = new THREE.SphereGeometry(6 * bodyScale, 8, 6);
        const body = new THREE.Mesh(bodyGeometry, material);
        body.position.set(dinoX, 8 * bodyScale, dinoZ);
        body.scale.set(1.2, 1, 1.8); // Make it elongated
        body.castShadow = true;
        body.receiveShadow = true;
        scene.add(body);
        entityMeshes.set(`dino${index}`, body);

        // Neck
        const neckGeometry = new THREE.CylinderGeometry(2.5 * bodyScale, 4 * bodyScale, neckLength, 6);
        const neck = new THREE.Mesh(neckGeometry, material);
        neck.position.set(dinoX, (8 + neckLength / 2) * bodyScale, dinoZ + 8 * bodyScale);
        neck.rotation.x = Math.PI / 6; // Angle forward
        neck.castShadow = true;
        scene.add(neck);
        entityMeshes.set(`dino${index}_neck`, neck);

        // Head - more dinosaur-like skull shape
        const headGeometry = new THREE.ConeGeometry(headSize * bodyScale, headSize * 2 * bodyScale, 6);
        const head = new THREE.Mesh(headGeometry, material);
        head.position.set(
            dinoX, 
            (8 + neckLength) * bodyScale, 
            dinoZ + (8 + neckLength * 0.4) * bodyScale
        );
        head.rotation.x = Math.PI / 2;
        head.rotation.z = Math.PI;
        head.castShadow = true;
        scene.add(head);
        entityMeshes.set(`dino${index}_head`, head);
        
        // Jaw (lower part)
        const jawGeometry = new THREE.ConeGeometry(headSize * 0.8 * bodyScale, headSize * 1.5 * bodyScale, 6);
        const jaw = new THREE.Mesh(jawGeometry, material);
        jaw.position.set(
            dinoX,
            (8 + neckLength - 1) * bodyScale,
            dinoZ + (8 + neckLength * 0.4 + headSize * 0.5) * bodyScale
        );
        jaw.rotation.x = Math.PI / 2;
        jaw.rotation.z = Math.PI;
        jaw.castShadow = true;
        scene.add(jaw);
        entityMeshes.set(`dino${index}_jaw`, jaw);

        // Tail
        const tailGeometry = new THREE.CylinderGeometry(1 * bodyScale, 4 * bodyScale, tailLength * bodyScale, 6);
        const tail = new THREE.Mesh(tailGeometry, material);
        tail.position.set(dinoX, 6 * bodyScale, dinoZ - (8 + tailLength / 2) * bodyScale);
        tail.rotation.x = -Math.PI / 8; // Angle up slightly
        tail.castShadow = true;
        scene.add(tail);
        entityMeshes.set(`dino${index}_tail`, tail);

        // Legs (4 legs for stability)
        const legPositions = [
            { x: 4 * bodyScale, z: 3 * bodyScale },   // Front right
            { x: -4 * bodyScale, z: 3 * bodyScale },  // Front left
            { x: 4 * bodyScale, z: -3 * bodyScale },  // Back right
            { x: -4 * bodyScale, z: -3 * bodyScale }  // Back left
        ];
        
        const legs = [];
        const feet = [];
        
        legPositions.forEach((offset, i) => {
            const legHeight = 8 * bodyScale;
            const legGeometry = new THREE.CylinderGeometry(1.5 * bodyScale, 1 * bodyScale, legHeight, 5);
            const leg = new THREE.Mesh(legGeometry, material);
            leg.position.set(dinoX + offset.x, legHeight / 2, dinoZ + offset.z);
            leg.castShadow = true;
            scene.add(leg);
            legs.push(leg);
            entityMeshes.set(`dino${index}_leg${i}`, leg);
            
            // Feet
            const footGeometry = new THREE.BoxGeometry(2 * bodyScale, 1, 3 * bodyScale);
            const foot = new THREE.Mesh(footGeometry, material);
            foot.position.set(dinoX + offset.x, 0.5, dinoZ + offset.z + 1 * bodyScale);
            foot.castShadow = true;
            scene.add(foot);
            feet.push(foot);
            entityMeshes.set(`dino${index}_foot${i}`, foot);
        });
        
        // Random rotation for variety
        const randomRotation = Math.random() * Math.PI * 2;
        const allParts = [body, neck, head, jaw, tail, ...legs, ...feet];
        
        allParts.forEach(mesh => {
            if (mesh) {
                const offsetX = mesh.position.x - dinoX;
                const offsetZ = mesh.position.z - dinoZ;
                mesh.position.x = dinoX + offsetX * Math.cos(randomRotation) - offsetZ * Math.sin(randomRotation);
                mesh.position.z = dinoZ + offsetX * Math.sin(randomRotation) + offsetZ * Math.cos(randomRotation);
                mesh.rotation.y += randomRotation;
            }
        });
    }
}

// Draw fences - electric fence on shared hex vertices
export function drawFences3D() {
    const currentVision = getCurrentVision();
    const isPowerOn = !gameState.buildings.power; // Power station OFF = fence ON
    
    gameState.fences.forEach(fenceKey => {
        const [k1, k2] = fenceKey.split('|');
        if (currentVision.has(k1) || currentVision.has(k2)) {
            const [q1, r1] = k1.split(',').map(Number);
            const [q2, r2] = k2.split(',').map(Number);
            
            // Get 3D positions of both hex centers
            const p1 = hexToWorld3D(q1, r1);
            const p2 = hexToWorld3D(q2, r2);
            
            // Calculate the direction between hexes
            const dx = p2.x - p1.x;
            const dz = p2.z - p1.z;
            const centerAngle = Math.atan2(dz, dx);
            
            // Calculate the shared edge vertices
            // For pointy-top hexagons: vertices are at angles -30°, 30°, 90°, 150°, 210°, 270° from center
            // The shared edge is perpendicular to the line connecting centers
            const edgeAngle = centerAngle + Math.PI / 2;
            
            // Distance from hex center to vertex - reduced to 70% to bring posts much closer
            const vertexDistance = HEX_SIZE * Math.sqrt(3) / 2 * 0.7;
            
            // Calculate midpoint between the two hex centers (edge midpoint)
            const midX = (p1.x + p2.x) / 2;
            const midZ = (p1.z + p2.z) / 2;
            
            // The two shared vertices are perpendicular to the connection line
            // positioned at the actual hex edge endpoints
            const vertex1X = midX + Math.cos(edgeAngle) * vertexDistance;
            const vertex1Z = midZ + Math.sin(edgeAngle) * vertexDistance;
            
            const vertex2X = midX - Math.cos(edgeAngle) * vertexDistance;
            const vertex2Z = midZ - Math.sin(edgeAngle) * vertexDistance;

            // Post material
            const postMaterial = new THREE.MeshLambertMaterial({ 
                color: 0x3a3a3a,
                flatShading: true 
            });
            
            // Calculate exact wire position and length
            const wireLength = Math.sqrt(
                Math.pow(vertex2X - vertex1X, 2) + 
                Math.pow(vertex2Z - vertex1Z, 2)
            );
            const wireMidX = (vertex1X + vertex2X) / 2;
            const wireMidZ = (vertex1Z + vertex2Z) / 2;
            const wireAngle = Math.atan2(vertex2Z - vertex1Z, vertex2X - vertex1X);
            
            // Post 1 (at first vertex)
            const post1Geometry = new THREE.CylinderGeometry(1.2, 1.5, 16, 8);
            const post1 = new THREE.Mesh(post1Geometry, postMaterial);
            post1.position.set(vertex1X, 8, vertex1Z);
            post1.castShadow = true;
            post1.receiveShadow = true;
            scene.add(post1);
            
            // Post 2 (at second vertex)
            const post2 = new THREE.Mesh(post1Geometry, postMaterial);
            post2.position.set(vertex2X, 8, vertex2Z);
            post2.castShadow = true;
            post2.receiveShadow = true;
            scene.add(post2);

            // Electric wires - connecting the two posts
            const wireCount = 5;
            
            for (let i = 0; i < wireCount; i++) {
                const wireHeight = 3 + i * 2.5;
                
                // Use BoxGeometry for simpler alignment
                const wireGeometry = new THREE.BoxGeometry(wireLength, 0.5, 0.5);
                
                // Color and glow based on power state
                const wireMaterial = new THREE.MeshStandardMaterial({ 
                    color: isPowerOn ? 0xff1a1a : 0x444444,
                    emissive: isPowerOn ? 0xff0000 : 0x000000,
                    emissiveIntensity: isPowerOn ? 0.6 : 0,
                    metalness: 0.9,
                    roughness: 0.1
                });
                
                const wire = new THREE.Mesh(wireGeometry, wireMaterial);
                
                // Position at exact midpoint between the two posts
                wire.position.set(wireMidX, wireHeight, wireMidZ);
                
                // Calculate direction vector
                const direction = new THREE.Vector3(
                    vertex2X - vertex1X,
                    0,
                    vertex2Z - vertex1Z
                ).normalize();
                
                // Create quaternion to rotate from default X-axis to our direction
                const defaultDir = new THREE.Vector3(1, 0, 0);
                const quaternion = new THREE.Quaternion();
                quaternion.setFromUnitVectors(defaultDir, direction);
                wire.setRotationFromQuaternion(quaternion);
                
                scene.add(wire);
                
                // Add warning signs
                if (i === 2) { // Middle wire
                    const signGeometry = new THREE.BoxGeometry(4, 4, 0.2);
                    const signMaterial = new THREE.MeshLambertMaterial({
                        color: 0xffcc00,
                        emissive: 0xff0000,
                        emissiveIntensity: isPowerOn ? 0.3 : 0
                    });
                    const sign = new THREE.Mesh(signGeometry, signMaterial);
                    sign.position.set(wireMidX, wireHeight, wireMidZ);
                    sign.rotation.y = wireAngle + Math.PI / 2;
                    scene.add(sign);
                }
                
                // Electric spark effects when powered
                if (isPowerOn && Math.random() > 0.8) {
                    const sparkCount = 1 + Math.floor(Math.random() * 2);
                    for (let s = 0; s < sparkCount; s++) {
                        const sparkGeometry = new THREE.SphereGeometry(0.6, 6, 6);
                        const sparkMaterial = new THREE.MeshBasicMaterial({
                            color: 0xffff00,
                            transparent: true,
                            opacity: 0.5 + Math.random() * 0.5
                        });
                        const spark = new THREE.Mesh(sparkGeometry, sparkMaterial);
                        const sparkOffset = (Math.random() - 0.5) * wireLength * 0.6;
                        spark.position.set(
                            wireMidX + Math.cos(wireAngle) * sparkOffset,
                            wireHeight + (Math.random() - 0.5) * 1,
                            wireMidZ + Math.sin(wireAngle) * sparkOffset
                        );
                        scene.add(spark);
                    }
                }
            }
            
            // Add base platform for posts
            const baseGeometry = new THREE.CylinderGeometry(2, 2.5, 1, 8);
            const baseMaterial = new THREE.MeshLambertMaterial({ color: 0x2a2a2a });
            const base1 = new THREE.Mesh(baseGeometry, baseMaterial);
            base1.position.set(vertex1X, 0.5, vertex1Z);
            base1.receiveShadow = true;
            scene.add(base1);
            
            const base2 = new THREE.Mesh(baseGeometry, baseMaterial);
            base2.position.set(vertex2X, 0.5, vertex2Z);
            base2.receiveShadow = true;
            scene.add(base2);
        }
    });
}

// Main draw function
export function draw3D() {
    drawMap3D();
    drawEntities3D();
    drawFences3D();
}

// Animation loop
export function animate3D() {
    requestAnimationFrame(animate3D);
    
    // Update animation mixers
    const delta = clock.getDelta();
    animationMixers.forEach(mixer => {
        mixer.update(delta);
    });
    
    controls.update();
    renderer.render(scene, camera);
}

// Handle window resize
function onWindowResize() {
    const container = document.getElementById('game-canvas-3d');
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

// Handle mouse clicks for tile selection
export function setupRaycaster(onHexClick) {
    const canvas = renderer.domElement;

    canvas.addEventListener('click', (event) => {
        // Calculate mouse position in normalized device coordinates
        const rect = canvas.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        // Update raycaster
        raycaster.setFromCamera(mouse, camera);

        // Check intersections
        const intersects = raycaster.intersectObjects(hexTiles);

        if (intersects.length > 0) {
            const hex = intersects[0].object.userData;
            console.log('Clicked hex:', hex.q, hex.r);
            
            // Highlight selected hex
            if (selectedHex) {
                selectedHex.material.emissive.setHex(0x000000);
            }
            selectedHex = intersects[0].object;
            selectedHex.material.emissive = new THREE.Color(COLORS.selection);
            selectedHex.material.emissiveIntensity = 0.3;

            // Call the callback
            if (onHexClick) {
                onHexClick(hex.q, hex.r);
            }
        }
    });
}

// Camera helper - focus on specific hex
export function focusCamera(q, r, smooth = true) {
    const pos = hexToWorld3D(q, r);
    
    if (isFirstPersonView) {
        // First person view - camera at player position with eye height
        const eyeHeight = 25; // Eye height above ground
        camera.position.set(pos.x, eyeHeight, pos.z);
        
        // Look forward based on player's perspective
        const lookDistance = 100;
        camera.lookAt(pos.x, eyeHeight, pos.z - lookDistance);
        
        // Disable orbit controls in first person
        controls.enabled = false;
    } else {
        // Third person view - orbit around player
        if (smooth) {
            controls.target.set(pos.x, 0, pos.z);
        } else {
            controls.target.set(pos.x, 0, pos.z);
        }
        controls.enabled = true;
        controls.update();
    }
}

// Toggle between first-person and third-person view
export function toggleFirstPersonView() {
    isFirstPersonView = !isFirstPersonView;
    
    // Update camera for current player
    const currentPlayer = gameState.currentPlayer === 1 ? gameState.player1 : gameState.player2;
    focusCamera(currentPlayer.q, currentPlayer.r, false);
    
    return isFirstPersonView;
}
