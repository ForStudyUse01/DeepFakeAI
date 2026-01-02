// Utility functions for path planning visualizer

class Node {
    constructor(x, y, parent = null, g = 0, h = 0, f = 0) {
        this.x = x;
        this.y = y;
        this.parent = parent;
        this.g = g; // Cost from start
        this.h = h; // Heuristic cost to goal
        this.f = f; // Total cost (g + h)
        this.depth = parent ? parent.depth + 1 : 0;
    }

    equals(other) {
        return this.x === other.x && this.y === other.y;
    }

    toString() {
        return `(${this.x}, ${this.y})`;
    }
}

class Grid {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.cells = Array(height).fill().map(() => Array(width).fill('free'));
        this.start = null;
        this.goal = null;
    }

    setCell(x, y, type) {
        if (this.isValid(x, y)) {
            this.cells[y][x] = type;
            
            if (type === 'start') {
                this.start = { x, y };
            } else if (type === 'goal') {
                this.goal = { x, y };
            }
        }
    }

    getCell(x, y) {
        return this.isValid(x, y) ? this.cells[y][x] : 'obstacle';
    }

    isValid(x, y) {
        return x >= 0 && x < this.width && y >= 0 && y < this.height;
    }

    isObstacle(x, y) {
        return this.getCell(x, y) === 'obstacle';
    }

    isFree(x, y) {
        return this.getCell(x, y) === 'free';
    }

    getNeighbors(x, y, diagonal = false) {
        const neighbors = [];
        const directions = diagonal ? 
            [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]] :
            [[-1, 0], [1, 0], [0, -1], [0, 1]];

        for (const [dx, dy] of directions) {
            const nx = x + dx;
            const ny = y + dy;
            if (this.isValid(nx, ny) && !this.isObstacle(nx, ny)) {
                neighbors.push({ x: nx, y: ny });
            }
        }
        return neighbors;
    }

    clearPath() {
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (['visited', 'frontier', 'path'].includes(this.cells[y][x])) {
                    this.cells[y][x] = 'free';
                }
            }
        }
    }

    reset() {
        this.cells = Array(this.height).fill().map(() => Array(this.width).fill('free'));
        this.start = null;
        this.goal = null;
    }
}

// Heuristic functions
class Heuristics {
    static manhattan(x1, y1, x2, y2) {
        return Math.abs(x1 - x2) + Math.abs(y1 - y2);
    }

    static euclidean(x1, y1, x2, y2) {
        return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2);
    }

    static chebyshev(x1, y1, x2, y2) {
        return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2));
    }
}

// Animation and visualization utilities
class AnimationController {
    constructor(speed = 5) {
        this.speed = speed;
        this.isAnimating = false;
        this.animationQueue = [];
    }

    setSpeed(speed) {
        this.speed = Math.max(1, Math.min(10, speed));
    }

    async animateCell(x, y, type, delay = null) {
        if (delay === null) {
            delay = (11 - this.speed) * 50; // 50ms to 500ms based on speed
        }

        return new Promise(resolve => {
            setTimeout(() => {
                const cell = document.querySelector(`[data-x="${x}"][data-y="${y}"]`);
                if (cell) {
                    // Don't recolor obstacle cells - they should remain visible
                    if (!cell.classList.contains('obstacle')) {
                        cell.className = `cell ${type}`;
                    }
                }
                resolve();
            }, delay);
        });
    }

    async animatePath(path, grid = null) {
        this.isAnimating = true;
        
        for (let i = 0; i < path.length; i++) {
            const node = path[i];
            // Only animate path on non-obstacle cells
            if (grid && !grid.isObstacle(node.x, node.y)) {
                await this.animateCell(node.x, node.y, 'path', 100);
            } else if (!grid) {
                // Fallback if no grid provided
                await this.animateCell(node.x, node.y, 'path', 100);
            }
        }
        
        this.isAnimating = false;
    }

    async animateRobot(path) {
        if (!path || path.length === 0) return;

        const robot = document.getElementById('robot');
        if (!robot) return;

        robot.style.display = 'block';
        
        for (let i = 0; i < path.length; i++) {
            const node = path[i];
            
            // Check if the current cell is still valid (not an obstacle)
            const cell = document.querySelector(`[data-x="${node.x}"][data-y="${node.y}"]`);
            if (cell && !cell.classList.contains('obstacle')) {
                const rect = cell.getBoundingClientRect();
                const gridRect = document.getElementById('grid').getBoundingClientRect();
                
                robot.style.left = `${rect.left - gridRect.left + rect.width / 2 - 12}px`;
                robot.style.top = `${rect.top - gridRect.top + rect.height / 2 - 12}px`;
                
                await new Promise(resolve => setTimeout(resolve, 250));
            } else {
                // If we hit an obstacle, stop the robot and show warning
                console.warn(`Robot stopped: obstacle detected at (${node.x}, ${node.y})`);
                break;
            }
        }
        
        setTimeout(() => {
            robot.style.display = 'none';
        }, 1500);
    }
}

// Metrics tracking
class MetricsTracker {
    constructor() {
        this.reset();
    }

    reset() {
        this.startTime = null;
        this.endTime = null;
        this.nodesExplored = 0;
        this.pathLength = 0;
        this.memoryUsed = 0;
        this.algorithmName = '';
    }

    start(algorithmName) {
        this.reset();
        this.algorithmName = algorithmName;
        this.startTime = performance.now();
    }

    end(path) {
        this.endTime = performance.now();
        this.pathLength = path ? path.length : 0;
    }

    getExecutionTime() {
        if (this.startTime && this.endTime) {
            return (this.endTime - this.startTime).toFixed(2);
        }
        return '0.00';
    }

    updateMetrics() {
        document.getElementById('metric-algorithm').textContent = this.algorithmName;
        document.getElementById('metric-explored').textContent = this.nodesExplored;
        document.getElementById('metric-path-length').textContent = this.pathLength;
        document.getElementById('metric-time').textContent = `${this.getExecutionTime()}ms`;
        document.getElementById('metric-memory').textContent = this.memoryUsed;
    }
}

// Grid DOM utilities
class GridDOM {
    static createGrid(width, height) {
        const grid = document.getElementById('grid');
        grid.innerHTML = '';
        grid.style.gridTemplateColumns = `repeat(${width}, 1fr)`;
        grid.style.gridTemplateRows = `repeat(${height}, 1fr)`;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const cell = document.createElement('div');
                cell.className = 'cell free';
                cell.dataset.x = x;
                cell.dataset.y = y;
                grid.appendChild(cell);
            }
        }
    }

    static updateCell(x, y, type) {
        const cell = document.querySelector(`[data-x="${x}"][data-y="${y}"]`);
        if (cell) {
            cell.className = `cell ${type}`;
        }
    }

    static clearPath() {
        const cells = document.querySelectorAll('.cell');
        cells.forEach(cell => {
            if (['visited', 'frontier', 'path'].includes(cell.className.split(' ')[1])) {
                cell.className = 'cell free';
            }
        });
    }

    static resetGrid() {
        const cells = document.querySelectorAll('.cell');
        cells.forEach(cell => {
            cell.className = 'cell free';
        });
    }
}

// Algorithm information
const ALGORITHM_INFO = {
    bfs: {
        name: 'Breadth-First Search',
        description: 'Explores all nodes at the current depth level before moving to the next level. Guarantees shortest path in unweighted graphs.',
        complexity: 'Time: O(V + E), Space: O(V)',
        properties: ['Complete', 'Optimal for unweighted graphs', 'Guaranteed shortest path']
    },
    dfs: {
        name: 'Depth-First Search',
        description: 'Explores as far as possible along each branch before backtracking. Uses less memory but may not find optimal path.',
        complexity: 'Time: O(V + E), Space: O(V)',
        properties: ['Complete in finite spaces', 'Not optimal', 'Memory efficient']
    },
    dls: {
        name: 'Depth-Limited Search',
        description: 'DFS with a depth limit to prevent infinite exploration. Useful when you know the solution is within a certain depth.',
        complexity: 'Time: O(b^l), Space: O(bl)',
        properties: ['Complete if limit ≥ depth', 'Not optimal', 'Prevents infinite loops']
    },
    dfid: {
        name: 'Depth-First Iterative Deepening',
        description: 'Combines benefits of BFS and DFS by running DFS with increasing depth limits. Optimal and memory efficient.',
        complexity: 'Time: O(b^d), Space: O(bd)',
        properties: ['Complete', 'Optimal', 'Memory efficient', 'Best of both worlds']
    },
    greedy: {
        name: 'Greedy Best-First Search',
        description: 'Always expands the node that appears closest to the goal using heuristic function. Fast but not optimal.',
        complexity: 'Time: O(b^m), Space: O(b^m)',
        properties: ['Not complete', 'Not optimal', 'Fast', 'Heuristic-based']
    },
    astar: {
        name: 'A* Search',
        description: 'Combines cost from start (g) and heuristic to goal (h). Optimal when heuristic is admissible.',
        complexity: 'Time: O(b^d), Space: O(b^d)',
        properties: ['Complete', 'Optimal with admissible heuristic', 'Most popular', 'Balanced']
    },
    sma: {
        name: 'Simplified Memory-Bounded A*',
        description: 'Memory-bounded version of A* that limits the number of nodes stored. Good for memory-constrained environments.',
        complexity: 'Time: O(b^d), Space: O(m)',
        properties: ['Memory bounded', 'May not be optimal', 'Good for large problems']
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        Node,
        Grid,
        Heuristics,
        AnimationController,
        MetricsTracker,
        GridDOM,
        ALGORITHM_INFO
    };
}
