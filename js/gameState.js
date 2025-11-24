// Game State
export const gameState = {
    map: {},
    fences: new Set(),
    player1: { q: 0, r: 0, moves: 3, stance: 'move', hidden: false },
    player2: { q: 0, r: 0, moves: 3, stance: 'move', hidden: false },
    currentPlayer: 1, // 1 or 2
    dinos: [],
    snakes: [],
    buildings: { power: false, comms: false, gate: false },
    buildingLocations: { power: null, gate: null, comms: null },
    explored1: new Set(),
    explored2: new Set(),
    turn: 'player1', // 'player1', 'player2', 'dino'
    gameOver: false,
    gameWon: false,
    mapRevealed: false,
    camera: { scale: 1, offsetX: 0, offsetY: 0 },
    isDragging: false,
    dragStart: { x: 0, y: 0 }
};
