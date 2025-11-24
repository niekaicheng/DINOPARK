# Dino Island Escape - Game Analysis & Implementation Plan

## Game Overview
**Title:** Dino Island Escape
**Genre:** Turn-Based Survival / Strategy / Puzzle
**Objective:** Players control a group of humans trying to escape a dinosaur-infested island. The goal is to reach the extraction point (Helipad/Boat) safely.

## Core Game Loop
The game is played in rounds, alternating between Human and Dinosaur turns.

1.  **Human Phase**
    *   **Movement**: Humans can move a certain number of tiles/spaces per turn.
    *   **Actions**:
        *   **Hide**: Reduce visibility to dinosaurs.
        *   **Distract**: Throw a rock or flare to lure dinos away.
        *   **Sprint**: Move extra tiles but make more noise (attracting dinos).
        *   **Use Item**: Medkits, keys, or tools found on the map.

2.  **Dinosaur Phase** (AI Controlled)
    *   **Patrol**: Dinos move along predefined paths or wander randomly.
    *   **Hunt**: If a human is within "Sight" or "Smell" range, the dino moves towards them.
    *   **Attack**: If adjacent to a human, the dino attacks (causing damage or game over).

3.  **Environment Phase** (Optional)
    *   Events like rain (reduces visibility), volcano tremors, or gate malfunctions.

## Key Mechanics
*   **Stealth vs. Speed**: Moving fast covers more ground but attracts attention. Moving slow is safer but risks running out of time (if there's a timer).
*   **Line of Sight**: Trees, rocks, and buildings block vision.
*   **Health/Stamina**: Humans can take limited damage. Stamina limits sprinting.

## Digital Implementation Advice

### 1. Technology Stack
*   **Frontend**: HTML5/Canvas or a lightweight game engine.
    *   *Recommendation*: **Vanilla JS with HTML5 Canvas** for the grid map and smooth movement animations.
*   **Backend**: None required for single-player. LocalStorage for saving progress.

### 2. Data Structures
*   `Map`: A 2D Grid (Array of Arrays) representing the island. Tiles have types (Grass, Forest, Water, Wall, Exit).
*   `Human`: Position (x, y), Health, Stamina, Inventory.
*   `Dinosaur`: Position (x, y), Type (T-Rex, Raptor), State (Idle, Chasing).
*   `GameLoop`: Manages turns, checks win/loss conditions.

### 3. UI/UX Design
*   **Main View**: Top-down view of the island grid.
*   **HUD**:
    *   Current Player/Character info (Health, Actions remaining).
    *   Minimap (optional).
    *   "End Turn" button.
*   **Feedback**: Visual indicators for noise made, dino vision cones, and movement paths.

### 4. Development Steps
1.  **Grid System**: Create a renderable grid map with different terrain types.
2.  **Player Movement**: Implement click-to-move logic with pathfinding (A* or simple distance).
3.  **Dino AI**: Implement basic "chase if close" logic.
4.  **Win/Loss Logic**: Reach the exit to win; get caught to lose.
5.  **Level Design**: Create a specific map layout based on the PDF (or a generated one).

## Clarifications Needed
*   **Movement**: Is it grid-based (squares/hexes) or free movement?
*   **Combat**: Can humans fight back (weapons) or only run/hide?
*   **Map**: Is there one fixed map or multiple levels?
