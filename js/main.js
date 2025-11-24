import { gameState } from './gameState.js';
import { MOVES_PER_TURN, PLAYER_1_START, PLAYER_2_START } from './constants.js';
import { generateMap, spawnEntities } from './mapGenerator.js';
import { calculateCamera, draw } from './rendering.js';
import { updateExploredTiles, updateUI } from './gameUtils.js';
import { setupInputHandlers } from './input.js';

// Main Game Initialization
export function initGame() {
    generateMap();
    spawnEntities();
    calculateCamera();

    gameState.turn = 'player1';
    gameState.currentPlayer = 1;
    gameState.player1 = { ...PLAYER_1_START, moves: MOVES_PER_TURN, stance: 'move', hidden: false };
    gameState.player2 = { ...PLAYER_2_START, moves: MOVES_PER_TURN, stance: 'move', hidden: false };
    gameState.buildings = { power: false, comms: false, gate: false };
    gameState.explored1 = new Set();
    gameState.explored2 = new Set();
    gameState.gameOver = false;
    gameState.gameWon = false;
    gameState.mapRevealed = false;

    updateExploredTiles();
    updateUI();
    draw();
}

// Initialize game
console.log("Main module loaded. Initializing...");
setupInputHandlers(initGame);
initGame();
