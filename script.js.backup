const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const turnIndicator = document.getElementById('turn-indicator');
const movesLeftSpan = document.getElementById('moves-left');
const messageLog = document.getElementById('message-log');
const endTurnBtn = document.getElementById('end-turn-btn');
const restartBtn = document.getElementById('restart-btn');
const moveBtn = document.getElementById('move-btn');
const runBtn = document.getElementById('run-btn');
const crawlBtn = document.getElementById('crawl-btn');

// Game Constants
const HEX_SIZE = 45; // Base size, will be scaled
const GRID_RADIUS = 6; // Radius of the hex map
const MOVES_PER_TURN = 3;
const VISION_RADIUS = 3; // Fog of war vision range

// Tile Types
const TILE_GRASS = 0;
const TILE_TREE = 1;
const TILE_WATER = 2;
const TILE_ROCK = 3;
const TILE_MUD = 4;
const TILE_MOUNTAIN = 5;
const TILE_POWER = 6;    // Power Station - toggle fences
const TILE_GATE = 7;     // Gate Control - get helicopter key
const TILE_COMMS = 8;    // Communications - reveal map
const TILE_EXIT = 9;

// Game State
let gameState = {
    map: {}, // "q,r" -> tile
    fences: new Set(), // "q1,r1|q2,r2" (sorted)
    player: { q: 0, r: 0, moves: MOVES_PER_TURN, stance: 'move' },
    dinos: [],
    snakes: [],
    buildings: { power: false, comms: false, gate: false },
    buildingLocations: { power: null, gate: null, comms: null }, // Store building positions
    explored: new Set(), // Explored tiles for fog of war
    turn: 'human',
    gameOver: false,
    gameWon: false,
    camera: { scale: 1, offsetX: 0, offsetY: 0 },
    isDragging: false,
    dragStart: { x: 0, y: 0 }
};

// Assets
const SPRITES = {
    player: '🏃',
    dino: '🦖',
    snake: '🐍',
    tree: '🌲',
    water: '🌊',
    rock: '🪨',
    mud: '💩',
    mountain: '⛰️',
    power: '🔌',
    gate: '🎯',
    comms: '📡',
    exit: '🚁',
    grass: ''
};

// Hex Helpers
function hexToPixel(q, r) {
    const x = HEX_SIZE * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r);
    const y = HEX_SIZE * (3. / 2 * r);
    return { x: x, y: y };
}

function pixelToHex(x, y) {
    // Apply camera transform inverse
    x = (x - gameState.camera.offsetX) / gameState.camera.scale;
    y = (y - gameState.camera.offsetY) / gameState.camera.scale;

    const q = (Math.sqrt(3) / 3 * x - 1. / 3 * y) / HEX_SIZE;
    const r = (2. / 3 * y) / HEX_SIZE;
    return hexRound(q, r);
}

function hexRound(q, r) {
    let s = -q - r;
    let rq = Math.round(q);
    let rr = Math.round(r);
    let rs = Math.round(s);

    const q_diff = Math.abs(rq - q);
    const r_diff = Math.abs(rr - r);
    const s_diff = Math.abs(rs - s);

    if (q_diff > r_diff && q_diff > s_diff) {
        rq = -rr - rs;
    } else if (r_diff > s_diff) {
        rr = -rq - rs;
    }
    return { q: rq, r: rr };
}

function getNeighbors(q, r) {
    return [
        { q: q + 1, r: r }, { q: q + 1, r: r - 1 }, { q: q, r: r - 1 },
        { q: q - 1, r: r }, { q: q - 1, r: r + 1 }, { q: q, r: r + 1 }
    ];
}

function getDistance(a, b) {
    return (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
}

function getFenceKey(a, b) {
    // Sort coordinates to ensure unique key for the edge
    const k1 = `${a.q},${a.r}`;
    const k2 = `${b.q},${b.r}`;
    return k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
}

// Initialization
function initGame() {
    generateMap();
    spawnEntities();
    calculateCamera();
    gameState.turn = 'human';
    gameState.player.moves = MOVES_PER_TURN;
    gameState.player.stance = 'move';
    gameState.buildings = { power: false, comms: false, gate: false };
    gameState.explored = new Set();
    gameState.gameOver = false;
    gameState.gameWon = false;
    updateExploredTiles(); // Initial exploration around player
    updateUI();
    draw();
    { q: 5, r: -5, type: 'rex' },
    { q: -5, r: 5, type: 'raptor' },
    { q: 5, r: 1, type: 'raptor' }
    ];
    gameState.snakes = [
        { q: 3, r: -3 },
        { q: -3, r: 3 }
    ];
}

function calculateCamera() {
    // Fit grid to canvas
    // Width of hex grid ~= sqrt(3) * size * (width + 0.5)
    // Height ~= 3/2 * size * height
    const gridW = HEX_SIZE * Math.sqrt(3) * (GRID_RADIUS * 2 + 1);
    const gridH = HEX_SIZE * 1.5 * (GRID_RADIUS * 2 + 1);

    const scaleX = (canvas.width - 40) / gridW;
    const scaleY = (canvas.height - 40) / gridH;
    gameState.camera.scale = Math.min(scaleX, scaleY);

    gameState.camera.offsetX = canvas.width / 2;
    gameState.camera.offsetY = canvas.height / 2;
}

// Fog of War
function updateExploredTiles() {
    if (gameState.buildings.comms) {
        // Communications hacked - reveal entire map
        for (let key in gameState.map) {
            gameState.explored.add(key);
        }
    } else {
        // Explore tiles within vision radius
        for (let q = gameState.player.q - VISION_RADIUS; q <= gameState.player.q + VISION_RADIUS; q++) {
            for (let r = gameState.player.r - VISION_RADIUS; r <= gameState.player.r + VISION_RADIUS; r++) {
                if (Math.abs(q + r) <= GRID_RADIUS && getDistance({ q, r }, gameState.player) <= VISION_RADIUS) {
                    const key = `${q},${r}`;
                    if (gameState.map[key] !== undefined) {
                        gameState.explored.add(key);
                    }
                }
            }
        }
    }
}

// Input Handling
canvas.addEventListener('click', (e) => {
    if (gameState.gameOver || gameState.turn !== 'human' || gameState.isDragging) return;

    const rect = canvas.getBoundingClientRect();
    const hex = pixelToHex(e.clientX - rect.left, e.clientY - rect.top);
    movePlayer(hex.q, hex.r);
});

// Drag to pan
canvas.addEventListener('mousedown', (e) => {
    gameState.isDragging = false;
    gameState.dragStart = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('mousemove', (e) => {
    if (e.buttons === 1) { // Left mouse button held
        const dx = e.clientX - gameState.dragStart.x;
        const dy = e.clientY - gameState.dragStart.y;

        if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
            gameState.isDragging = true;
            gameState.camera.offsetX += dx;
            gameState.camera.offsetY += dy;
            gameState.dragStart = { x: e.clientX, y: e.clientY };
            draw();
        }
    }
});

canvas.addEventListener('mouseup', () => {
    setTimeout(() => { gameState.isDragging = false; }, 100);
});

moveBtn.addEventListener('click', () => setStance('move'));
runBtn.addEventListener('click', () => setStance('run'));
crawlBtn.addEventListener('click', () => setStance('crawl'));

function setStance(stance) {
    gameState.player.stance = stance;
    moveBtn.classList.toggle('active', stance === 'move');
    runBtn.classList.toggle('active', stance === 'run');
    crawlBtn.classList.toggle('active', stance === 'crawl');
}

endTurnBtn.addEventListener('click', () => {
    if (gameState.turn === 'human' && !gameState.gameOver) endHumanTurn();
});
restartBtn.addEventListener('click', initGame);


// Game Logic
function movePlayer(targetQ, targetR) {
    if (gameState.player.moves <= 0) {
        showMessage("No moves left!");
        return;
    }

    const dist = getDistance(gameState.player, { q: targetQ, r: targetR });
    if (dist !== 1) return;

    const tile = gameState.map[`${targetQ},${targetR}`];
    if (tile === undefined) return;

    // Check Fence
    const fenceKey = getFenceKey(gameState.player, { q: targetQ, r: targetR });
    if (gameState.fences.has(fenceKey) && !gameState.buildings.power) {
        showMessage("ZAP! Electric Fence! Game Over.");
        gameOver();
        return;
    }

    if (tile === TILE_MOUNTAIN || tile === TILE_WATER || tile === TILE_TREE || tile === TILE_ROCK) {
        showMessage("Blocked!");
        return;
    }

    let cost = 1;
    if (tile === TILE_MUD) cost = 2;
    if (gameState.player.stance === 'crawl') cost = 2;
    if (gameState.player.stance === 'run') cost = 1;

    if (gameState.player.moves < cost) {
        showMessage("Not enough moves!");
        return;
    }

    gameState.player.q = targetQ;
    gameState.player.r = targetR;
    gameState.player.moves -= cost;

    // Handle building interactions
    if (tile === TILE_POWER) {
        if (!gameState.buildings.power) {
            gameState.buildings.power = true;
            showMessage("🔌 Power Station Hacked! Fences Disabled.");
        } else {
            gameState.buildings.power = false;
            showMessage("🔌 Power Station: Fences Re-enabled!");
        }
    }

    if (tile === TILE_GATE) {
        if (!gameState.buildings.gate) {
            gameState.buildings.gate = true;
            showMessage("🎯 Gate Control Hacked! Got Helicopter Key!");
        }
    }

    if (tile === TILE_COMMS) {
        if (!gameState.buildings.comms) {
            gameState.buildings.comms = true;
            showMessage("📡 Communications Hacked! Map Revealed!");
            updateExploredTiles(); // Reveal entire map
        }
    }

    if (tile === TILE_EXIT) {
        if (gameState.buildings.gate) {
            gameWin();
        } else {
            showMessage("🚁 Exit Locked! Need key from Gate Control.");
        }
    }

    updateExploredTiles(); // Update fog of war
    updateUI();
    draw();
}


function endHumanTurn() {
    gameState.turn = 'dino';
    updateUI();
    showMessage("Dino Turn...");
    setTimeout(dinoTurn, 1000);
}

function dinoTurn() {
    // Check if ANY raptor sees the player (simple line of sight)
    let raptorsAlerted = false;
    gameState.dinos.forEach(dino => {
        if (dino.type === 'raptor' && getDistance(dino, gameState.player) <= 4) {
            raptorsAlerted = true;
        }
    });

    gameState.dinos.forEach(dino => {
        if (dino.type === 'rex') {
            // T-Rex: Patrol (random) or Charge (if close)
            const distToPlayer = getDistance(dino, gameState.player);

            if (distToPlayer <= 5) {
                // CHARGE MODE: Move 2 tiles towards player
                for (let i = 0; i < 2; i++) {
                    const neighbors = getNeighbors(dino.q, dino.r);
                    let bestMove = null;
                    let minDist = getDistance(dino, gameState.player);

                    neighbors.forEach(n => {
                        const key = `${n.q},${n.r}`;
                        const fenceKey = getFenceKey(dino, n);
                        if (gameState.map[key] !== undefined &&
                            gameState.map[key] !== TILE_MOUNTAIN &&
                            (!gameState.fences.has(fenceKey) || gameState.buildings.power)) {
                            const d = getDistance(n, gameState.player);
                            if (d < minDist) {
                                minDist = d;
                                bestMove = n;
                            }
                        }
                    });

                    if (bestMove) {
                        dino.q = bestMove.q;
                        dino.r = bestMove.r;
                    }
                }
            } else {
                // PATROL MODE: Random walk
                const neighbors = getNeighbors(dino.q, dino.r);
                const validMoves = neighbors.filter(n => {
                    const key = `${n.q},${n.r}`;
                    const fenceKey = getFenceKey(dino, n);
                    return gameState.map[key] !== undefined &&
                        gameState.map[key] !== TILE_MOUNTAIN &&
                        (!gameState.fences.has(fenceKey) || gameState.buildings.power);
                });
                if (validMoves.length > 0) {
                    const move = validMoves[Math.floor(Math.random() * validMoves.length)];
                    dino.q = move.q;
                    dino.r = move.r;
                }
            }
        } else if (dino.type === 'raptor') {
            // RAPTOR: Pack behavior (surround player if alerted)
            if (raptorsAlerted) {
                // Try to move to a tile ADJACENT to player that minimizes overlap with other raptors
                const playerNeighbors = getNeighbors(gameState.player.q, gameState.player.r);
                let bestTarget = null;
                let bestScore = -999;

                playerNeighbors.forEach(target => {
                    const key = `${target.q},${target.r}`;
                    const fenceKey = getFenceKey(dino, target);
                    if (gameState.map[key] !== undefined &&
                        gameState.map[key] !== TILE_MOUNTAIN &&
                        (!gameState.fences.has(fenceKey) || gameState.buildings.power)) {
                        // Score: closer is better, but avoid tiles other raptors are targeting
                        let score = -getDistance(dino, target);
                        gameState.dinos.forEach(other => {
                            if (other !== dino && other.type === 'raptor' && other.q === target.q && other.r === target.r) {
                                score -= 10; // Penalty for overlap
                            }
                        });
                        if (score > bestScore) {
                            bestScore = score;
                            bestTarget = target;
                        }
                    }
                });

                // Move toward best target
                if (bestTarget) {
                    const neighbors = getNeighbors(dino.q, dino.r);
                    let bestMove = null;
                    let minDist = getDistance(dino, bestTarget);

                    neighbors.forEach(n => {
                        const key = `${n.q},${n.r}`;
                        const fenceKey = getFenceKey(dino, n);
                        if (gameState.map[key] !== undefined &&
                            gameState.map[key] !== TILE_MOUNTAIN &&
                            (!gameState.fences.has(fenceKey) || gameState.buildings.power)) {
                            const d = getDistance(n, bestTarget);
                            if (d < minDist) {
                                minDist = d;
                                bestMove = n;
                            }
                        }
                    });

                    if (bestMove) {
                        dino.q = bestMove.q;
                        dino.r = bestMove.r;
                    }
                }
            } else {
                // Not alerted: Wander randomly
                const neighbors = getNeighbors(dino.q, dino.r);
                const validMoves = neighbors.filter(n => {
                    const key = `${n.q},${n.r}`;
                    const fenceKey = getFenceKey(dino, n);
                    return gameState.map[key] !== undefined &&
                        gameState.map[key] !== TILE_MOUNTAIN &&
                        (!gameState.fences.has(fenceKey) || gameState.buildings.power);
                });
                if (validMoves.length > 0 && Math.random() > 0.5) { // 50% chance to move
                    const move = validMoves[Math.floor(Math.random() * validMoves.length)];
                    dino.q = move.q;
                    dino.r = move.r;
                }
            }
        }

        // Check if caught player
        if (dino.q === gameState.player.q && dino.r === gameState.player.r) {
            if (gameState.player.stance === 'crawl' && Math.random() > 0.5) {
                showMessage("Crawled past Dino! Phew!");
                return;
            }
            gameOver();
        }
    });

    // SNAKES: Ambush (stay hidden, bite if player adjacent)
    gameState.snakes.forEach(snake => {
        const tile = gameState.map[`${snake.q},${snake.r}`];

        // Snakes on special tiles stay put (ambush)
        if (tile === TILE_TREE || tile === TILE_ROCK || tile === TILE_MUD) {
            // Stay hidden (don't move)
        } else {
            // Random movement if not hidden
            const neighbors = getNeighbors(snake.q, snake.r);
            const move = neighbors[Math.floor(Math.random() * neighbors.length)];
            const key = `${move.q},${move.r}`;
            if (gameState.map[key] !== undefined) {
                snake.q = move.q;
                snake.r = move.r;
            }
        }

        // Bite if player is adjacent
        if (getDistance(snake, gameState.player) === 1) {
            showMessage("Snake Bite! Losing moves!");
            gameState.player.moves = Math.max(0, gameState.player.moves - 1);
        }

        // Kill player if on same tile
        if (snake.q === gameState.player.q && snake.r === gameState.player.r) {
            showMessage("Stepped on Snake! Game Over!");
            gameOver();
        }
    });

    if (!gameState.gameOver) {
        gameState.turn = 'human';
        gameState.player.moves = MOVES_PER_TURN;
        updateUI();
        showMessage("Your Turn!");
        draw();
    }
}

function gameWin() {
    gameState.gameOver = true;
    showMessage("ESCAPED! WIN! 🎉");
    draw();
}

function gameOver() {
    gameState.gameOver = true;
    showMessage("GAME OVER 💀");
    draw();
}

function showMessage(msg) {
    messageLog.textContent = msg;
}

function updateUI() {
    turnIndicator.textContent = `Turn: ${gameState.turn === 'human' ? 'Human' : 'Enemy'}`;
    movesLeftSpan.textContent = `Moves: ${gameState.player.moves}`;
}

// Rendering
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(gameState.camera.offsetX, gameState.camera.offsetY);
    ctx.scale(gameState.camera.scale, gameState.camera.scale);

    // Draw Map
    for (let key in gameState.map) {
        const [q, r] = key.split(',').map(Number);
        const tile = gameState.map[key];
        const pos = hexToPixel(q, r);
        const isExplored = gameState.explored.has(key);
        drawHexagon(pos.x, pos.y, tile, isExplored);
    }

    // Draw Fences (Edges) - only if both tiles explored
    ctx.lineWidth = 3;
    gameState.fences.forEach(fenceKey => {
        const [k1, k2] = fenceKey.split('|');
        const [q1, r1] = k1.split(',').map(Number);
        const [q2, r2] = k2.split(',').map(Number);

        // Only draw fence if at least one tile is explored
        if (gameState.explored.has(k1) || gameState.explored.has(k2)) {
            const p1 = hexToPixel(q1, r1);
            const p2 = hexToPixel(q2, r2);

            // Draw electric line
            ctx.beginPath();
            ctx.moveTo(p1.x + (p2.x - p1.x) * 0.3, p1.y + (p2.y - p1.y) * 0.3);
            ctx.lineTo(p1.x + (p2.x - p1.x) * 0.7, p1.y + (p2.y - p1.y) * 0.7);

            ctx.strokeStyle = gameState.buildings.power ? '#555' : '#e74c3c';
            if (!gameState.buildings.power) {
                ctx.shadowColor = '#f1c40f';
                ctx.shadowBlur = 10;
            } else {
                ctx.shadowBlur = 0;
            }
            ctx.stroke();
            ctx.shadowBlur = 0;
        }
    });

    // Draw Entities
    const pPos = hexToPixel(gameState.player.q, gameState.player.r);
    ctx.font = '28px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(SPRITES.player, pPos.x, pPos.y);

    // Draw dinos and snakes only on explored tiles
    gameState.dinos.forEach(d => {
        const key = `${d.q},${d.r}`;
        if (gameState.explored.has(key)) {
            const pos = hexToPixel(d.q, d.r);
            ctx.fillText(SPRITES.dino, pos.x, pos.y);
        }
    });

    gameState.snakes.forEach(s => {
        const key = `${s.q},${s.r}`;
        if (gameState.explored.has(key)) {
            const pos = hexToPixel(s.q, s.r);
            ctx.fillText(SPRITES.snake, pos.x, pos.y);
        }
    });

    ctx.restore();

    if (gameState.gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#e74c3c';
        ctx.font = 'bold 50px Arial';
        ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);
    }
}

function drawHexagon(x, y, tile, isExplored) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const angle_deg = 60 * i - 30;
        const angle_rad = Math.PI / 180 * angle_deg;
        const px = x + HEX_SIZE * Math.cos(angle_rad);
        const py = y + HEX_SIZE * Math.sin(angle_rad);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();

    // Board Game Style Fill
    // Gradient
    let grad = ctx.createRadialGradient(x, y, 0, x, y, HEX_SIZE);
    let color1 = '#bdc3c7';
    let color2 = '#95a5a6';

    if (tile === TILE_GRASS) { color1 = '#2ecc71'; color2 = '#27ae60'; }
    if (tile === TILE_WATER) { color1 = '#3498db'; color2 = '#2980b9'; }
    if (tile === TILE_MUD) { color1 = '#d35400'; color2 = '#a04000'; }
    if (tile === TILE_MOUNTAIN) { color1 = '#95a5a6'; color2 = '#7f8c8d'; }
    if (tile === TILE_TREE) { color1 = '#27ae60'; color2 = '#1e8449'; }
    if (tile === TILE_ROCK) { color1 = '#bdc3c7'; color2 = '#7f8c8d'; }

    grad.addColorStop(0, color1);
    grad.addColorStop(1, color2);
    ctx.fillStyle = grad;

    // Shadow/Bevel
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;

    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Fog of War overlay
    if (!isExplored) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fill();
        return; // Don't draw icons on unexplored tiles
    }

    // Icon
    let icon = '';
    if (tile === TILE_TREE) icon = SPRITES.tree;
    if (tile === TILE_ROCK) icon = SPRITES.rock;
    if (tile === TILE_POWER) icon = SPRITES.power;
    if (tile === TILE_GATE) icon = SPRITES.gate;
    if (tile === TILE_COMMS) icon = SPRITES.comms;
    if (tile === TILE_EXIT) icon = SPRITES.exit;
    if (tile === TILE_MOUNTAIN) icon = SPRITES.mountain;

    if (icon) {
        ctx.fillStyle = '#fff';
        ctx.shadowColor = 'black';
        ctx.shadowBlur = 2;
        ctx.font = '24px Arial';
        ctx.fillText(icon, x, y);
        ctx.shadowBlur = 0;
    }
}

// Start
initGame();
