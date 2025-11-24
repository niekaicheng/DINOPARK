import { gameState } from './gameState.js?v=1';
import { MOVES_PER_TURN, DINO_STATS, TILE_WATER } from './constants.js?v=2';
import { getDistance, getNeighbors, getFenceKey } from './hexUtils.js?v=1';
import { showMessage, updateUI } from './gameUtils.js?v=1';
import { gameOver, setStance } from './gameLogic.js?v=1';
import { draw } from './rendering.js?v=1';
import { focusCamera } from './rendering3D.js?v=1';

// Enemy AI - simplified for modular version
export function endHumanTurn() {
    if (gameState.turn === 'player1') {
        // Switch to Player 2
        gameState.turn = 'player2';
        gameState.currentPlayer = 2;
        gameState.player2.moves = MOVES_PER_TURN; // Reset moves for P2
        // Don't reset hidden here - let it persist
        updateUI();
        showMessage("Player 2's Turn");
        // Update stance buttons for P2
        setStance(gameState.player2.stance);
        // Focus camera on Player 2
        if (typeof focusCamera === 'function') {
            focusCamera(gameState.player2.q, gameState.player2.r);
        }
    } else if (gameState.turn === 'player2') {
        // Switch to Enemies
        gameState.turn = 'dino';
        updateUI();
        showMessage("Dino Turn...");
        setTimeout(dinoTurn, 1000);
    }
}



function dinoTurn() {
    const players = [gameState.player1, gameState.player2];

    // Reset hidden status for players at start of dino turn? 
    // No, hidden status lasts UNTIL the player's NEXT turn start.
    // So we just check it here.

    gameState.dinos.forEach(dino => {
        const stats = DINO_STATS[dino.type] || DINO_STATS.raptor;
        let target = null;
        let minDist = Infinity;

        // Only aggressive dinos chase
        if (stats.aggressive) {
            // Check for players in vision
            players.forEach(player => {
                if (player.hidden) return; // Ignore hidden players

                const d = getDistance(dino, player);
                if (d <= stats.vision && d < minDist) {
                    minDist = d;
                    target = player;
                }
            });
        }

        if (target) {
            // Chase behavior
            showMessage(`${stats.name} spotted you! Chasing!`);
            const neighbors = getNeighbors(dino.q, dino.r);
            // Find neighbor closest to target
            let bestMove = null;
            let bestDist = minDist;

            neighbors.forEach(n => {
                const key = `${n.q},${n.r}`;
                if (gameState.map[key] !== undefined && gameState.map[key] !== TILE_WATER) {
                    const d = getDistance(n, target);
                    if (d < bestDist) {
                        bestDist = d;
                        bestMove = n;
                    }
                }
            });

            if (bestMove) {
                dino.q = bestMove.q;
                dino.r = bestMove.r;
            }
        } else {
            // Random movement if no target (or if herbivore)
            // Herbivores also wander
            const neighbors = getNeighbors(dino.q, dino.r);
            const validMoves = neighbors.filter(n => {
                const key = `${n.q},${n.r}`;
                return gameState.map[key] !== undefined && gameState.map[key] !== TILE_WATER;
            });

            if (validMoves.length > 0) {
                const move = validMoves[Math.floor(Math.random() * validMoves.length)];
                dino.q = move.q;
                dino.r = move.r;
            }
        }

        // Check collision with any player - only carnivores are dangerous
        players.forEach(player => {
            if (player.hidden) return;

            if (dino.q === player.q && dino.r === player.r) {
                if (stats.aggressive) {
                    showMessage(`Caught by ${stats.name}! Game Over!`);
                    gameOver();
                }
                // Herbivores can share same tile - no message needed
            }
        });
    });

    // Snakes removed from game

    if (!gameState.gameOver) {
        // Start new round - Player 1's turn
        gameState.turn = 'player1';
        gameState.currentPlayer = 1;
        gameState.player1.moves = MOVES_PER_TURN;
        // Don't reset hidden here - let it persist

        updateUI();
        showMessage("Player 1's Turn!");
        setStance(gameState.player1.stance);
        // Focus camera on Player 1
        if (typeof focusCamera === 'function') {
            focusCamera(gameState.player1.q, gameState.player1.r);
        }
        if (window.requestDraw) {
            window.requestDraw();
        } else {
            draw();
        }
    }
}
