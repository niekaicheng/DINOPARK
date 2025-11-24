import { gameState } from './gameState.js';
import { pixelToHex } from './hexUtils.js';
import { movePlayer, setStance, toggleHide } from './gameLogic.js';
import { draw } from './rendering.js';
import { endHumanTurn } from './enemies.js';

// Input Event Handlers
export function setupInputHandlers(restartCallback) {
    const canvas = document.getElementById('game-canvas');
    const moveBtn = document.getElementById('move-btn');
    const runBtn = document.getElementById('run-btn');
    const crawlBtn = document.getElementById('crawl-btn');
    const endTurnBtn = document.getElementById('end-turn-btn');
    const restartBtn = document.getElementById('restart-btn');

    // Click to move
    canvas.addEventListener('click', (e) => {
        if (gameState.gameOver || gameState.turn.startsWith('player') === false || gameState.isDragging) return;

        const rect = canvas.getBoundingClientRect();
        const hex = pixelToHex(e.clientX - rect.left, e.clientY - rect.top, gameState.camera);
        movePlayer(hex.q, hex.r);
    });

    // Drag to pan
    canvas.addEventListener('mousedown', (e) => {
        gameState.isDragging = false;
        gameState.dragStart = { x: e.clientX, y: e.clientY };
    });

    canvas.addEventListener('mousemove', (e) => {
        if (e.buttons === 1) {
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

    const hideBtn = document.getElementById('hide-btn');

    // Stance buttons
    moveBtn.addEventListener('click', () => setStance('move'));
    runBtn.addEventListener('click', () => setStance('run'));
    crawlBtn.addEventListener('click', () => setStance('crawl'));
    if (hideBtn) {
        hideBtn.addEventListener('click', () => {
            console.log('Hide button clicked');
            toggleHide();
        });
    }

    // Turn/Restart buttons
    endTurnBtn.addEventListener('click', () => {
        if (gameState.turn.startsWith('player') && !gameState.gameOver) endHumanTurn();
    });
    restartBtn.addEventListener('click', restartCallback);

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' || e.key === ' ' || e.code === 'Enter') {
            e.preventDefault(); // Prevent scrolling
            console.log("Shortcut pressed:", e.code); // Debug log
            if (gameState.turn.startsWith('player') && !gameState.gameOver) {
                console.log("Ending turn via shortcut");
                endHumanTurn();
            } else {
                console.log("Cannot end turn. Turn:", gameState.turn, "GameOver:", gameState.gameOver);
            }
        }
    });
}
