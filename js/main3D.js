import { gameState } from './gameState.js?v=1';
import { MOVES_PER_TURN, PLAYER_1_START, PLAYER_2_START } from './constants.js?v=2';
import { generateMap, spawnEntities } from './mapGenerator.js?v=1';
import { init3DScene, draw3D, animate3D, setupRaycaster, focusCamera, toggleFirstPersonView } from './rendering3D.js?v=1';
import { updateExploredTiles, updateUI } from './gameUtils.js?v=1';
import { movePlayer, setStance, toggleHide } from './gameLogic.js?v=1';
import { endHumanTurn } from './enemies.js?v=2';

// Main Game Initialization for 3D version
export async function initGame() {
    console.log('Initializing 3D game...');
    
    // Initialize 3D scene first (async to load models)
    await init3DScene();
    
    // Generate game data
    generateMap();
    spawnEntities();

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
    
    // Draw 3D scene
    draw3D();
    
    // Focus camera on Player 1 at start
    focusCamera(gameState.player1.q, gameState.player1.r);
    
    // Start animation loop
    animate3D();
    
    // Setup input handlers
    setupInputHandlers3D();
    
    // Setup raycaster for hex clicking
    setupRaycaster((q, r) => {
        if (!gameState.gameOver && gameState.turn.startsWith('player')) {
            movePlayer(q, r);
        }
    });
    
    // Hide loading screen
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
        loadingScreen.classList.add('hidden');
    }
    
    console.log('3D Game initialized!');
}

function setupInputHandlers3D() {
    const moveBtn = document.getElementById('move-btn');
    const runBtn = document.getElementById('run-btn');
    const crawlBtn = document.getElementById('crawl-btn');
    const hideBtn = document.getElementById('hide-btn');
    const fpsViewBtn = document.getElementById('fps-view-btn');
    const endTurnBtn = document.getElementById('end-turn-btn');
    const restartBtn = document.getElementById('restart-btn');

    // Stance buttons
    if (moveBtn) moveBtn.addEventListener('click', () => setStance('move'));
    if (runBtn) runBtn.addEventListener('click', () => setStance('run'));
    if (crawlBtn) crawlBtn.addEventListener('click', () => setStance('crawl'));
    if (hideBtn) {
        hideBtn.addEventListener('click', () => {
            console.log('Hide button clicked');
            toggleHide();
        });
    }

    // First Person View toggle
    if (fpsViewBtn) {
        fpsViewBtn.addEventListener('click', () => {
            const isFPS = toggleFirstPersonView();
            fpsViewBtn.textContent = isFPS ? '🎥 Third Person View' : '👁️ First Person View';
            fpsViewBtn.classList.toggle('active', isFPS);
        });
    }

    // Turn/Restart buttons
    if (endTurnBtn) {
        endTurnBtn.addEventListener('click', () => {
            if (gameState.turn.startsWith('player') && !gameState.gameOver) {
                endHumanTurn();
            }
        });
    }
    if (restartBtn) {
        restartBtn.addEventListener('click', () => {
            location.reload(); // Simple restart for now
        });
    }

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.key === ' ' || e.code === 'Enter') {
            e.preventDefault();
            if (gameState.turn.startsWith('player') && !gameState.gameOver) {
                endHumanTurn();
            }
        }
        // Toggle FPS view with 'F' key
        if (e.key === 'f' || e.key === 'F') {
            e.preventDefault();
            if (fpsViewBtn) {
                fpsViewBtn.click();
            }
        }
    });
}

// Override draw function to use 3D rendering
window.requestDraw = function() {
    draw3D();
};

// Initialize game on load
console.log("Main 3D module loaded. Initializing...");
initGame();
