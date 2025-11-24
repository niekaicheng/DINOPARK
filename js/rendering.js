import { gameState } from './gameState.js';
import { HEX_SIZE, GRID_RADIUS, TILE_GRASS, TILE_WATER, TILE_MUD, TILE_MOUNTAIN, TILE_TREE, TILE_ROCK, TILE_POWER, TILE_GATE, TILE_COMMS, TILE_EXIT, SPRITES } from './constants.js';
import { hexToPixel } from './hexUtils.js';
import { getCurrentVision } from './gameUtils.js';

// Rendering Functions
export function draw() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
        console.error('Canvas not found!');
        return;
    }
    
    const ctx = canvas.getContext('2d');
    
    // HiDPI support for crisp rendering
    const dpr = window.devicePixelRatio || 1;
    const displayWidth = 1100;
    const displayHeight = 950;
    
    // Set actual canvas buffer size (higher resolution)
    if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
        canvas.width = displayWidth * dpr;
        canvas.height = displayHeight * dpr;
        // Keep display size the same
        canvas.style.width = displayWidth + 'px';
        canvas.style.height = displayHeight + 'px';
    }
    
    // Scale all drawing operations by dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear canvas with dark background
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, displayWidth, displayHeight);

    ctx.save();
    ctx.translate(gameState.camera.offsetX, gameState.camera.offsetY);
    ctx.scale(gameState.camera.scale, gameState.camera.scale);

    const currentVision = getCurrentVision();

    // Draw Map
    for (let key in gameState.map) {
        const [q, r] = key.split(',').map(Number);
        const tile = gameState.map[key];
        const pos = hexToPixel(q, r);
        const isVisible = gameState.mapRevealed || currentVision.has(key);
        drawHexagon(ctx, pos.x, pos.y, tile, isVisible);
    }

    // Draw Fences
    ctx.lineWidth = 3;
    gameState.fences.forEach(fenceKey => {
        const [k1, k2] = fenceKey.split('|');
        // Draw if EITHER tile is visible
        if (currentVision.has(k1) || currentVision.has(k2)) {
            const [q1, r1] = k1.split(',').map(Number);
            const [q2, r2] = k2.split(',').map(Number);
            const p1 = hexToPixel(q1, r1);
            const p2 = hexToPixel(q2, r2);

            ctx.beginPath();
            ctx.moveTo(p1.x + (p2.x - p1.x) * 0.3, p1.y + (p2.y - p1.y) * 0.3);
            ctx.lineTo(p1.x + (p2.x - p1.x) * 0.7, p1.y + (p2.y - p1.y) * 0.7);
            ctx.strokeStyle = gameState.buildings.power ? '#555' : '#e74c3c';
            ctx.stroke();
        }
    });

    // Draw Player 1
    const p1Pos = hexToPixel(gameState.player1.q, gameState.player1.r);
    ctx.font = '28px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const p1Sprite = gameState.player1.hidden ? '🥷' : SPRITES.player1;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(p1Sprite, p1Pos.x, p1Pos.y);
    if (gameState.player1.hidden) {
        console.log('Player 1 is hidden, showing 🥷');
    }

    // Draw Player 2
    const p2Pos = hexToPixel(gameState.player2.q, gameState.player2.r);
    const p2Sprite = gameState.player2.hidden ? '🫥' : SPRITES.player2;
    ctx.fillText(p2Sprite, p2Pos.x, p2Pos.y);

    // Draw Dinos and Snakes
    gameState.dinos.forEach(d => {
        if (currentVision.has(`${d.q},${d.r}`)) {
            const pos = hexToPixel(d.q, d.r);
            const sprite = SPRITES[d.type] || SPRITES.trex;
            ctx.fillText(sprite, pos.x, pos.y);
        }
    });

    // Snakes removed from game

    ctx.restore();

    if (gameState.gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, 1100, 950);
        ctx.fillStyle = '#e74c3c';
        ctx.font = 'bold 50px Arial';
        ctx.textAlign = 'center';
        ctx.fillText("GAME OVER", 550, 475);
    }
}

function drawHexagon(ctx, x, y, tile, isExplored) {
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

    let grad = ctx.createRadialGradient(x, y, 0, x, y, HEX_SIZE);
    let color1 = '#bdc3c7', color2 = '#95a5a6';

    if (tile === TILE_GRASS) { color1 = '#2ecc71'; color2 = '#27ae60'; }
    if (tile === TILE_WATER) { color1 = '#3498db'; color2 = '#2980b9'; }
    if (tile === TILE_MUD) { color1 = '#d35400'; color2 = '#a04000'; }
    if (tile === TILE_MOUNTAIN) { color1 = '#95a5a6'; color2 = '#7f8c8d'; }
    if (tile === TILE_TREE) { color1 = '#27ae60'; color2 = '#1e8449'; }
    if (tile === TILE_ROCK) { color1 = '#bdc3c7'; color2 = '#7f8c8d'; }

    grad.addColorStop(0, color1);
    grad.addColorStop(1, color2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (!isExplored) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fill();
        return;
    }

    let icon = '';
    if (tile === TILE_TREE) icon = SPRITES.tree;
    if (tile === TILE_ROCK) icon = SPRITES.rock;
    if (tile === TILE_POWER) icon = SPRITES.power;
    if (tile === TILE_GATE) icon = SPRITES.gate;
    if (tile === TILE_COMMS) icon = SPRITES.comms;
    if (tile === TILE_EXIT) icon = SPRITES.exit;

    if (icon) {
        ctx.fillStyle = '#fff';
        ctx.font = '24px Arial';
        ctx.fillText(icon, x, y);
    }
}

export function calculateCamera() {
    const canvasWidth = 1100;
    const canvasHeight = 950;
    const gridW = HEX_SIZE * Math.sqrt(3) * (GRID_RADIUS * 2 + 1);
    const gridH = HEX_SIZE * 1.5 * (GRID_RADIUS * 2 + 1);

    const scaleX = (canvasWidth - 40) / gridW;
    const scaleY = (canvasHeight - 40) / gridH;
    const calculatedScale = Math.min(scaleX, scaleY);
    
    // Ensure minimum scale for large maps
    gameState.camera.scale = Math.max(calculatedScale, 0.1);

    gameState.camera.offsetX = canvasWidth / 2;
    gameState.camera.offsetY = canvasHeight / 2;
}
