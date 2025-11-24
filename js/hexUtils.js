import { HEX_SIZE, GRID_RADIUS } from './constants.js?v=1';

// Hexagonal Grid Utilities

export function hexToPixel(q, r) {
    const x = HEX_SIZE * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r);
    const y = HEX_SIZE * (3 / 2 * r);
    return { x, y };
}

export function pixelToHex(x, y, camera) {
    // Apply camera transform inverse
    x = (x - camera.offsetX) / camera.scale;
    y = (y - camera.offsetY) / camera.scale;

    const q = (Math.sqrt(3) / 3 * x - 1 / 3 * y) / HEX_SIZE;
    const r = (2 / 3 * y) / HEX_SIZE;
    return hexRound(q, r);
}

export function hexRound(q, r) {
    let s = -q - r;
    let rq = Math.round(q);
    let rr = Math.round(r);
    let rs = Math.round(s);

    const q_diff = Math.abs(rq - q);
    const r_diff = Math.abs(rr - r);
    const s_diff = Math.abs(rs - s);

    if (q_diff > r_diff && q_diff > s_diff) {
        rq = -rr - rs;
    } else if (r_diff > s_diff) {
        rr = -rq - rs;
    }
    return { q: rq, r: rr };
}

export function getNeighbors(q, r) {
    return [
        { q: q + 1, r: r }, { q: q + 1, r: r - 1 }, { q: q, r: r - 1 },
        { q: q - 1, r: r }, { q: q - 1, r: r + 1 }, { q: q, r: r + 1 }
    ];
}

export function getDistance(a, b) {
    return (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
}

export function getFenceKey(a, b) {
    const k1 = `${a.q},${a.r}`;
    const k2 = `${b.q},${b.r}`;
    return k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
}

// Get the exact edge midpoint between two adjacent hexagons
export function getHexEdgeMidpoint(q1, r1, q2, r2) {
    // Calculate hex centers
    const p1 = hexToPixel(q1, r1);
    const p2 = hexToPixel(q2, r2);
    
    // Determine which edge by checking the direction
    const dq = q2 - q1;
    const dr = r2 - r1;
    
    // Calculate exact edge midpoint (not hex center midpoint)
    // This gives us the point on the shared edge
    return {
        x: (p1.x + p2.x) / 2,
        y: (p1.y + p2.y) / 2,
        angle: Math.atan2(p2.y - p1.y, p2.x - p1.x)
    };
}
