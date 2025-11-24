// Game Constants
export const HEX_SIZE = 50; // Increased from 35 to fit more plants
export const GRID_RADIUS = 24; // Expanded map - 2x larger
export const MOVES_PER_TURN = 3;
export const VISION_RADIUS = 2; // Player vision range (2 hexes)

export const PLAYER_1_START = { q: 0, r: 0 };
export const PLAYER_2_START = { q: 2, r: -2 };

// Dino Stats
export const DINO_STATS = {
    // Carnivores (Aggressive)
    trex: { name: 'T-Rex', vision: 6, aggressive: true },
    raptor: { name: 'Raptor', vision: 4, aggressive: true },
    spino: { name: 'Spinosaurus', vision: 5, aggressive: true },
    // Herbivores (Passive)
    trike: { name: 'Triceratops', vision: 3, aggressive: false },
    stego: { name: 'Stegosaurus', vision: 3, aggressive: false },
    brachio: { name: 'Brachiosaurus', vision: 5, aggressive: false },
    ankylo: { name: 'Ankylosaurus', vision: 2, aggressive: false }
};

// Tile Types
export const TILE_GRASS = 0;
export const TILE_TREE = 1;
export const TILE_WATER = 2;
export const TILE_ROCK = 3;
export const TILE_MUD = 4;
export const TILE_MOUNTAIN = 5;
export const TILE_POWER = 6;
export const TILE_GATE = 7;
export const TILE_COMMS = 8;
export const TILE_EXIT = 9;

// Sprites
export const SPRITES = {
    player1: '👮',
    player2: '🕵️',
    // Carnivores
    trex: '🦖',
    raptor: '🦎',
    spino: '🐊',
    // Herbivores
    trike: '🦏',
    stego: '🐢',
    brachio: '🦕',
    ankylo: '🦔', // Using hedgehog for spiky/armored look as approximation

    snake: '🐍',
    tree: '🌲',
    rock: '🪨',
    power: '⚡',
    gate: '🛑',
    comms: '📡',
    exit: '🚁'
};
