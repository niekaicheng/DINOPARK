import { gameState } from './gameState.js?v=1';
import { MOVES_PER_TURN, TILE_POWER, TILE_GATE, TILE_COMMS, TILE_EXIT, TILE_MUD, TILE_TREE, TILE_ROCK, TILE_WATER, TILE_MOUNTAIN } from './constants.js?v=2';
import { getDistance, getFenceKey } from './hexUtils.js?v=1';
import { updateExploredTiles, updateUI, showMessage } from './gameUtils.js?v=1';
import { draw } from './rendering.js?v=1';

// Player Movement and Game Logic
export function movePlayer(targetQ, targetR) {
    const playerKey = `player${gameState.currentPlayer}`;
    const player = gameState[playerKey];

    if (player.moves <= 0) {
        showMessage("No moves left!");
        return;
    }

    // Reset hidden status when player moves
    if (player.hidden) {
        player.hidden = false;
        showMessage("No longer hidden!");
    }

    const dist = getDistance(player, { q: targetQ, r: targetR });
    if (dist !== 1) return;

    const tile = gameState.map[`${targetQ},${targetR}`];
    if (tile === undefined) return;

    // Check Fence
    const fenceKey = getFenceKey(player, { q: targetQ, r: targetR });
    if (gameState.fences.has(fenceKey) && !gameState.buildings.power) {
        showMessage("ZAP! Electric Fence! Game Over.");
        gameOver();
        return;
    }

    // Crawl mode can pass through rocks and mud
    if (player.stance !== 'crawl') {
        if (tile === TILE_MOUNTAIN || tile === TILE_WATER || tile === TILE_TREE || tile === TILE_ROCK) {
            showMessage("Blocked!");
            return;
        }
    } else {
        // In crawl mode, only water, mountain, and tree are blocked
        if (tile === TILE_MOUNTAIN || tile === TILE_WATER || tile === TILE_TREE) {
            showMessage("Blocked!");
            return;
        }
    }

    // Calculate movement cost
    let cost = 1;
    if (tile === TILE_MUD) cost = 2;
    if (tile === TILE_ROCK && player.stance === 'crawl') cost = 2;
    
    // Adjust cost based on stance
    if (player.stance === 'crawl' && tile !== TILE_ROCK && tile !== TILE_MUD) {
        cost = 2; // Crawl is slower on normal terrain
    }
    if (player.stance === 'run') {
        cost = Math.max(1, Math.floor(cost / 2)); // Run is faster
    }

    if (player.moves < cost) {
        showMessage("Not enough moves!");
        return;
    }

    player.q = targetQ;
    player.r = targetR;
    player.moves -= cost;

    // Handle building interactions
    if (tile === TILE_POWER) {
        gameState.buildings.power = !gameState.buildings.power;
        showMessage(gameState.buildings.power ? "🔌 Power Hacked! Fences Disabled." : "🔌 Power: Fences Re-enabled!");
    }

    if (tile === TILE_GATE && !gameState.buildings.gate) {
        gameState.buildings.gate = true;
        showMessage("🎯 Gate Hacked! Got Key!");
    }

    if (tile === TILE_COMMS && !gameState.buildings.comms) {
        gameState.buildings.comms = true;
        showMessage("📡 Comms Hacked! Map Revealed!");
        gameState.mapRevealed = true; // Global flag for map reveal
        updateExploredTiles();
    }

    if (tile === TILE_EXIT) {
        if (gameState.buildings.gate) {
            gameWin();
        } else {
            showMessage("🚁 Exit Locked! Need Gate Key.");
        }
    }

    updateExploredTiles();
    updateUI();
    
    // Call draw function (works for both 2D and 3D)
    if (window.requestDraw) {
        window.requestDraw();
    } else {
        draw();
    }
}

export function setStance(stance) {
    const playerKey = `player${gameState.currentPlayer}`;
    gameState[playerKey].stance = stance;

    const moveBtn = document.getElementById('move-btn');
    const runBtn = document.getElementById('run-btn');
    const crawlBtn = document.getElementById('crawl-btn');
    if (moveBtn) moveBtn.classList.toggle('active', stance === 'move');
    if (runBtn) runBtn.classList.toggle('active', stance === 'run');
    if (crawlBtn) crawlBtn.classList.toggle('active', stance === 'crawl');
}

export function toggleHide() {
    const playerKey = `player${gameState.currentPlayer}`;
    const player = gameState[playerKey];

    if (player.moves <= 0) {
        showMessage("No moves left!");
        return;
    }

    player.hidden = true;
    player.moves -= 1; // Consume 1 move to hide
    showMessage(`Player ${gameState.currentPlayer} is hidden! 🥷 (${player.moves} moves left)`);
    console.log(`${playerKey} hidden status:`, player.hidden);
    
    // Update UI to show remaining moves
    updateUI();
    // Redraw immediately to show icon change
    if (window.requestDraw) {
        window.requestDraw();
    } else {
        draw();
    }
}

export function gameWin() {
    gameState.gameOver = true;
    showMessage("ESCAPED! WIN! 🎉");
    if (window.requestDraw) {
        window.requestDraw();
    } else {
        draw();
    }
}

export function gameOver() {
    gameState.gameOver = true;
    showMessage("GAME OVER 💀");
    if (window.requestDraw) {
        window.requestDraw();
    } else {
        draw();
    }
}
