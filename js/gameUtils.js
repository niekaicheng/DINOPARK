import { gameState } from './gameState.js?v=1';
import { GRID_RADIUS, VISION_RADIUS } from './constants.js?v=2';
import { getDistance } from './hexUtils.js?v=1';

// Fog of War Management
export function updateExploredTiles() {
    if (gameState.buildings.comms) {
        // Communications hacked - reveal entire map for both
        for (let key in gameState.map) {
            gameState.explored1.add(key);
            gameState.explored2.add(key);
        }
    } else {
        // Update Player 1 Vision
        for (let q = gameState.player1.q - VISION_RADIUS; q <= gameState.player1.q + VISION_RADIUS; q++) {
            for (let r = gameState.player1.r - VISION_RADIUS; r <= gameState.player1.r + VISION_RADIUS; r++) {
                if (Math.abs(q + r) <= GRID_RADIUS && getDistance({ q, r }, gameState.player1) <= VISION_RADIUS) {
                    const key = `${q},${r}`;
                    if (gameState.map[key] !== undefined) {
                        gameState.explored1.add(key);
                    }
                }
            }
        }
        // Update Player 2 Vision
        for (let q = gameState.player2.q - VISION_RADIUS; q <= gameState.player2.q + VISION_RADIUS; q++) {
            for (let r = gameState.player2.r - VISION_RADIUS; r <= gameState.player2.r + VISION_RADIUS; r++) {
                if (Math.abs(q + r) <= GRID_RADIUS && getDistance({ q, r }, gameState.player2) <= VISION_RADIUS) {
                    const key = `${q},${r}`;
                    if (gameState.map[key] !== undefined) {
                        gameState.explored2.add(key);
                    }
                }
            }
        }
    }
}

export function getCurrentVision() {
    // Return combined vision for rendering
    const vision = new Set();
    // Add Player 1 current vision
    for (let q = gameState.player1.q - VISION_RADIUS; q <= gameState.player1.q + VISION_RADIUS; q++) {
        for (let r = gameState.player1.r - VISION_RADIUS; r <= gameState.player1.r + VISION_RADIUS; r++) {
            if (Math.abs(q + r) <= GRID_RADIUS && getDistance({ q, r }, gameState.player1) <= VISION_RADIUS) {
                vision.add(`${q},${r}`);
            }
        }
    }
    // Add Player 2 current vision
    for (let q = gameState.player2.q - VISION_RADIUS; q <= gameState.player2.q + VISION_RADIUS; q++) {
        for (let r = gameState.player2.r - VISION_RADIUS; r <= gameState.player2.r + VISION_RADIUS; r++) {
            if (Math.abs(q + r) <= GRID_RADIUS && getDistance({ q, r }, gameState.player2) <= VISION_RADIUS) {
                vision.add(`${q},${r}`);
            }
        }
    }
    return vision;
}

export function updateUI() {
    const turnIndicator = document.getElementById('turn-indicator');
    const playerIcon = document.getElementById('player-icon');
    const playerLabel = document.getElementById('player-label');
    const playerMoves = document.getElementById('player-moves');
    const activePanel = document.getElementById('active-player-panel');

    let turnText = '';
    let currentPlayer = gameState.currentPlayer;
    // Ensure we have a valid player ID (1 or 2)
    if (gameState.turn === 'dino') {
        // During dino turn, maybe keep showing the last player or a neutral state
        // For now, let's show the player who is about to play or just played
        // But simpler: just show "Enemies" and keep the panel as is or greyed out
    }

    if (gameState.turn === 'player1') {
        turnText = 'Player 1 (Human)';
        if (playerIcon) playerIcon.textContent = '🧑';
        if (playerLabel) playerLabel.textContent = 'Player 1';
        if (activePanel) {
            activePanel.classList.remove('p2-active');
            activePanel.classList.add('p1-active');
        }
        if (playerMoves) playerMoves.textContent = gameState.player1.moves;
    } else if (gameState.turn === 'player2') {
        turnText = 'Player 2 (Human)';
        if (playerIcon) playerIcon.textContent = '👩';
        if (playerLabel) playerLabel.textContent = 'Player 2';
        if (activePanel) {
            activePanel.classList.remove('p1-active');
            activePanel.classList.add('p2-active');
        }
        if (playerMoves) playerMoves.textContent = gameState.player2.moves;
    } else {
        turnText = 'Enemies Moving...';
    }

    if (turnIndicator) turnIndicator.textContent = `Turn: ${turnText}`;
}

export function showMessage(msg) {
    const messageLog = document.getElementById('message-log');
    messageLog.textContent = msg;
}
