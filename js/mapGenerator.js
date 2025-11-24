import { gameState } from './gameState.js?v=1';
import { GRID_RADIUS, TILE_GRASS, TILE_TREE, TILE_WATER, TILE_ROCK, TILE_MUD, TILE_MOUNTAIN, TILE_POWER, TILE_GATE, TILE_COMMS, TILE_EXIT } from './constants.js?v=1';
import { getDistance } from './hexUtils.js?v=1';

// Map Generation Logic
export function generateMap() {
    gameState.map = {};
    gameState.fences = new Set();

    // Generate simple hexagonal grid
    for (let q = -GRID_RADIUS; q <= GRID_RADIUS; q++) {
        for (let r = -GRID_RADIUS; r <= GRID_RADIUS; r++) {
            const s = -q - r;
            if (Math.abs(s) <= GRID_RADIUS) {
                const key = `${q},${r}`;
                const rand = Math.random();

                // Assign tile types
                if (Math.abs(q) + Math.abs(r) > GRID_RADIUS * 0.9) {
                    gameState.map[key] = TILE_WATER; // Water edge
                } else if (rand < 0.10) {
                    gameState.map[key] = TILE_TREE;
                } else if (rand < 0.15) {
                    gameState.map[key] = TILE_ROCK;
                } else if (rand < 0.20) {
                    gameState.map[key] = TILE_MUD;
                } else if (rand < 0.25) {
                    gameState.map[key] = TILE_MOUNTAIN;
                } else {
                    gameState.map[key] = TILE_GRASS;
                }
            }
        }
    }
    gameState.map['0,0'] = TILE_GRASS; // Ensure player starts on grass
}

export function spawnEntities() {
    const landKeys = Object.keys(gameState.map).filter(k => {
        const tile = gameState.map[k];
        return tile === TILE_GRASS || tile === TILE_MUD;
    });

    if (landKeys.length > 4) {
        // Power Station
        const powerIdx = Math.floor(Math.random() * landKeys.length);
        const [pq, pr] = landKeys[powerIdx].split(',').map(Number);
        gameState.map[landKeys[powerIdx]] = TILE_POWER;
        gameState.buildingLocations.power = { q: pq, r: pr };

        // Gate Control
        const gateIdx = Math.floor(Math.random() * landKeys.length);
        const [gq, gr] = landKeys[gateIdx].split(',').map(Number);
        gameState.map[landKeys[gateIdx]] = TILE_GATE;
        gameState.buildingLocations.gate = { q: gq, r: gr };

        // Communications
        const commsIdx = Math.floor(Math.random() * landKeys.length);
        const [cq, cr] = landKeys[commsIdx].split(',').map(Number);
        gameState.map[landKeys[commsIdx]] = TILE_COMMS;
        gameState.buildingLocations.comms = { q: cq, r: cr };

        // Exit (far from start)
        const farTiles = landKeys.filter(k => {
            const [q, r] = k.split(',').map(Number);
            return getDistance({ q, r }, { q: 0, r: 0 }) > GRID_RADIUS / 2;
        });
        if (farTiles.length > 0) {
            const exitIdx = Math.floor(Math.random() * farTiles.length);
            gameState.map[farTiles[exitIdx]] = TILE_EXIT;
        }
    }

    // Spawn Dinos
    gameState.dinos = [];
    const dinoCount = 100; // More dinos for larger map
    const carnivores = ['trex', 'raptor', 'spino'];
    const herbivores = ['trike', 'stego', 'brachio', 'ankylo'];
    const occupiedTiles = new Set(); // Track occupied tiles

    let attempts = 0;
    while (gameState.dinos.length < dinoCount && attempts < dinoCount * 10) {
        attempts++;
        const key = landKeys[Math.floor(Math.random() * landKeys.length)];
        
        // Skip if tile already occupied by another dino
        if (occupiedTiles.has(key)) continue;
        
        const [q, r] = key.split(',').map(Number);

        // 20% chance for Carnivore, 80% Herbivore (increased herbivores)
        const isCarnivore = Math.random() < 0.2;
        const typeList = isCarnivore ? carnivores : herbivores;
        const type = typeList[Math.floor(Math.random() * typeList.length)];

        gameState.dinos.push({ q, r, type: type });
        occupiedTiles.add(key);
    }

    // Snakes removed - no longer in game
    gameState.snakes = [];

    // Add fences
    // Generate random fences between LAND tiles only
    const fenceCount = 300; // More fences for larger map
    let fencesCreated = 0;
    const keys = Object.keys(gameState.map);

    // Reuse attempts counter for fences
    attempts = 0;
    while (fencesCreated < fenceCount && attempts < 5000) {
        attempts++;
        const k1 = keys[Math.floor(Math.random() * keys.length)];

        // Ensure k1 is NOT water
        if (gameState.map[k1] === TILE_WATER) continue;

        const [q1, r1] = k1.split(',').map(Number);

        // Pick a random neighbor
        const neighbors = [
            { q: q1 + 1, r: r1 }, { q: q1 - 1, r: r1 },
            { q: q1, r: r1 + 1 }, { q: q1, r: r1 - 1 },
            { q: q1 + 1, r: r1 - 1 }, { q: q1 - 1, r: r1 + 1 }
        ];
        const n = neighbors[Math.floor(Math.random() * neighbors.length)];
        const k2 = `${n.q},${n.r}`;

        // Ensure k2 exists and is NOT water
        if (gameState.map[k2] !== undefined && gameState.map[k2] !== TILE_WATER) {
            // Create fence key (sorted to be unique)
            const fenceKey = [k1, k2].sort().join('|');
            if (!gameState.fences.has(fenceKey)) {
                gameState.fences.add(fenceKey);
                fencesCreated++;
            }
        }
    }
}
