// Pathfinding algorithms implementation

class PathfindingAlgorithms {
    constructor(grid, animationController, metricsTracker) {
        this.grid = grid;
        this.animationController = animationController;
        this.metricsTracker = metricsTracker;
    }

    // Breadth-First Search
    async bfs(start, goal) {
        const queue = [new Node(start.x, start.y)];
        const visited = new Set();
        const cameFrom = new Map();
        
        visited.add(`${start.x},${start.y}`);
        this.metricsTracker.nodesExplored = 1;

        while (queue.length > 0) {
            const current = queue.shift();
            
            if (current.x === goal.x && current.y === goal.y) {
                return this.reconstructPath(cameFrom, current);
            }

            const neighbors = this.grid.getNeighbors(current.x, current.y);
            
            for (const neighbor of neighbors) {
                const key = `${neighbor.x},${neighbor.y}`;
                
                // Double-check: ensure neighbor is not an obstacle and not visited
                if (!visited.has(key) && !this.grid.isObstacle(neighbor.x, neighbor.y)) {
                    visited.add(key);
                    const node = new Node(neighbor.x, neighbor.y, current);
                    queue.push(node);
                    cameFrom.set(key, current);
                    
                    await this.animationController.animateCell(neighbor.x, neighbor.y, 'visited');
                    this.metricsTracker.nodesExplored++;
                }
            }
        }
        
        return null; // No path found
    }

    // Depth-First Search
    async dfs(start, goal) {
        const stack = [new Node(start.x, start.y)];
        const visited = new Set();
        const cameFrom = new Map();
        
        visited.add(`${start.x},${start.y}`);
        this.metricsTracker.nodesExplored = 1;

        while (stack.length > 0) {
            const current = stack.pop();
            
            if (current.x === goal.x && current.y === goal.y) {
                return this.reconstructPath(cameFrom, current);
            }

            const neighbors = this.grid.getNeighbors(current.x, current.y);
            
            for (const neighbor of neighbors) {
                const key = `${neighbor.x},${neighbor.y}`;
                
                // Double-check: ensure neighbor is not an obstacle and not visited
                if (!visited.has(key) && !this.grid.isObstacle(neighbor.x, neighbor.y)) {
                    visited.add(key);
                    const node = new Node(neighbor.x, neighbor.y, current);
                    stack.push(node);
                    cameFrom.set(key, current);
                    
                    await this.animationController.animateCell(neighbor.x, neighbor.y, 'visited');
                    this.metricsTracker.nodesExplored++;
                }
            }
        }
        
        return null; // No path found
    }

    // Depth-Limited Search
    async dls(start, goal, limit = 50) {
        const stack = [new Node(start.x, start.y)];
        const visited = new Set();
        const cameFrom = new Map();
        
        visited.add(`${start.x},${start.y}`);
        this.metricsTracker.nodesExplored = 1;

        while (stack.length > 0) {
            const current = stack.pop();
            
            if (current.x === goal.x && current.y === goal.y) {
                return this.reconstructPath(cameFrom, current);
            }

            if (current.depth >= limit) {
                continue;
            }

            const neighbors = this.grid.getNeighbors(current.x, current.y);
            
            for (const neighbor of neighbors) {
                const key = `${neighbor.x},${neighbor.y}`;
                
                // Double-check: ensure neighbor is not an obstacle and not visited
                if (!visited.has(key) && !this.grid.isObstacle(neighbor.x, neighbor.y)) {
                    visited.add(key);
                    const node = new Node(neighbor.x, neighbor.y, current);
                    node.depth = current.depth + 1;
                    stack.push(node);
                    cameFrom.set(key, current);
                    
                    await this.animationController.animateCell(neighbor.x, neighbor.y, 'visited');
                    this.metricsTracker.nodesExplored++;
                }
            }
        }
        
        return null; // No path found
    }

    // Depth-First Iterative Deepening
    async dfid(start, goal) {
        let depth = 0;
        const maxDepth = 100; // Prevent infinite loop
        
        while (depth <= maxDepth) {
            const result = await this.dls(start, goal, depth);
            if (result) {
                return result;
            }
            depth++;
            
            // Reset grid for next iteration
            this.grid.clearPath();
            GridDOM.clearPath();
        }
        
        return null; // No path found
    }

    // Greedy Best-First Search
    async greedy(start, goal) {
        const openSet = [new Node(start.x, start.y)];
        const visited = new Set();
        const cameFrom = new Map();
        
        visited.add(`${start.x},${start.y}`);
        this.metricsTracker.nodesExplored = 1;

        while (openSet.length > 0) {
            // Sort by heuristic (closest to goal)
            openSet.sort((a, b) => {
                const hA = Heuristics.manhattan(a.x, a.y, goal.x, goal.y);
                const hB = Heuristics.manhattan(b.x, b.y, goal.x, goal.y);
                return hA - hB;
            });
            
            const current = openSet.shift();
            
            if (current.x === goal.x && current.y === goal.y) {
                return this.reconstructPath(cameFrom, current);
            }

            const neighbors = this.grid.getNeighbors(current.x, current.y);
            
            for (const neighbor of neighbors) {
                const key = `${neighbor.x},${neighbor.y}`;
                
                // Double-check: ensure neighbor is not an obstacle and not visited
                if (!visited.has(key) && !this.grid.isObstacle(neighbor.x, neighbor.y)) {
                    visited.add(key);
                    const node = new Node(neighbor.x, neighbor.y, current);
                    node.h = Heuristics.manhattan(neighbor.x, neighbor.y, goal.x, goal.y);
                    openSet.push(node);
                    cameFrom.set(key, current);
                    
                    await this.animationController.animateCell(neighbor.x, neighbor.y, 'visited');
                    this.metricsTracker.nodesExplored++;
                }
            }
        }
        
        return null; // No path found
    }

    // A* Search
    async astar(start, goal) {
        const openSet = [new Node(start.x, start.y)];
        const closedSet = new Set();
        const cameFrom = new Map();
        
        // Initialize start node
        openSet[0].g = 0;
        openSet[0].h = Heuristics.manhattan(start.x, start.y, goal.x, goal.y);
        openSet[0].f = openSet[0].g + openSet[0].h;
        
        this.metricsTracker.nodesExplored = 1;

        while (openSet.length > 0) {
            // Sort by f-cost
            openSet.sort((a, b) => a.f - b.f);
            
            const current = openSet.shift();
            closedSet.add(`${current.x},${current.y}`);
            
            if (current.x === goal.x && current.y === goal.y) {
                return this.reconstructPath(cameFrom, current);
            }

            const neighbors = this.grid.getNeighbors(current.x, current.y);
            
            for (const neighbor of neighbors) {
                const key = `${neighbor.x},${neighbor.y}`;
                
                if (closedSet.has(key)) {
                    continue;
                }
                
                // Double-check: ensure neighbor is not an obstacle
                if (this.grid.isObstacle(neighbor.x, neighbor.y)) {
                    continue;
                }
                
                const tentativeG = current.g + 1; // Assuming uniform cost
                
                // Check if this path to neighbor is better
                const existingNode = openSet.find(n => n.x === neighbor.x && n.y === neighbor.y);
                
                if (!existingNode) {
                    const node = new Node(neighbor.x, neighbor.y, current);
                    node.g = tentativeG;
                    node.h = Heuristics.manhattan(neighbor.x, neighbor.y, goal.x, goal.y);
                    node.f = node.g + node.h;
                    openSet.push(node);
                    cameFrom.set(key, current);
                    
                    await this.animationController.animateCell(neighbor.x, neighbor.y, 'visited');
                    this.metricsTracker.nodesExplored++;
                } else if (tentativeG < existingNode.g) {
                    existingNode.g = tentativeG;
                    existingNode.f = existingNode.g + existingNode.h;
                    existingNode.parent = current;
                    cameFrom.set(key, current);
                }
            }
        }
        
        return null; // No path found
    }

    // Simplified Memory-Bounded A* (SMA*)
    async sma(start, goal, memoryLimit = 100) {
        const openSet = [new Node(start.x, start.y)];
        const closedSet = new Set();
        const cameFrom = new Map();
        
        // Initialize start node
        openSet[0].g = 0;
        openSet[0].h = Heuristics.manhattan(start.x, start.y, goal.x, goal.y);
        openSet[0].f = openSet[0].g + openSet[0].h;
        
        this.metricsTracker.nodesExplored = 1;

        while (openSet.length > 0) {
            // Sort by f-cost
            openSet.sort((a, b) => a.f - b.f);
            
            // Memory management: remove worst nodes if over limit
            while (openSet.length > memoryLimit) {
                const worstNode = openSet.pop();
                closedSet.add(`${worstNode.x},${worstNode.y}`);
            }
            
            const current = openSet.shift();
            closedSet.add(`${current.x},${current.y}`);
            
            if (current.x === goal.x && current.y === goal.y) {
                return this.reconstructPath(cameFrom, current);
            }

            const neighbors = this.grid.getNeighbors(current.x, current.y);
            
            for (const neighbor of neighbors) {
                const key = `${neighbor.x},${neighbor.y}`;
                
                if (closedSet.has(key)) {
                    continue;
                }
                
                // Double-check: ensure neighbor is not an obstacle
                if (this.grid.isObstacle(neighbor.x, neighbor.y)) {
                    continue;
                }
                
                const tentativeG = current.g + 1;
                
                const existingNode = openSet.find(n => n.x === neighbor.x && n.y === neighbor.y);
                
                if (!existingNode) {
                    const node = new Node(neighbor.x, neighbor.y, current);
                    node.g = tentativeG;
                    node.h = Heuristics.manhattan(neighbor.x, neighbor.y, goal.x, goal.y);
                    node.f = node.g + node.h;
                    openSet.push(node);
                    cameFrom.set(key, current);
                    
                    await this.animationController.animateCell(neighbor.x, neighbor.y, 'visited');
                    this.metricsTracker.nodesExplored++;
                } else if (tentativeG < existingNode.g) {
                    existingNode.g = tentativeG;
                    existingNode.f = existingNode.g + existingNode.h;
                    existingNode.parent = current;
                    cameFrom.set(key, current);
                }
            }
            
            this.metricsTracker.memoryUsed = openSet.length + closedSet.size;
        }
        
        return null; // No path found
    }

    // Helper method to reconstruct path
    reconstructPath(cameFrom, current) {
        const path = [];
        let node = current;
        
        while (node) {
            path.unshift(node);
            const key = `${node.x},${node.y}`;
            node = cameFrom.get(key);
        }
        
        // Validate path - ensure no obstacles
        return this.validatePath(path);
    }

    // Validate that path doesn't go through obstacles
    validatePath(path) {
        if (!path || path.length === 0) return path;
        
        const validPath = [];
        for (const node of path) {
            // Check if cell is valid and not an obstacle
            if (this.grid.isValid(node.x, node.y) && !this.grid.isObstacle(node.x, node.y)) {
                validPath.push(node);
            } else {
                console.warn(`Path validation failed: invalid cell or obstacle detected at (${node.x}, ${node.y})`);
                // Return empty path if we hit an obstacle
                return [];
            }
        }
        
        return validPath;
    }

    // Find alternative path around obstacles
    findAlternativePath(currentPath, blockedNode, originalPath) {
        if (currentPath.length === 0) return null;
        
        const lastValidNode = currentPath[currentPath.length - 1];
        const goal = originalPath[originalPath.length - 1];
        
        // Try to find a path from last valid node to goal, avoiding the blocked area
        const alternativePath = this.findPathAroundObstacle(lastValidNode, goal, blockedNode);
        
        if (alternativePath && alternativePath.length > 0) {
            return [...currentPath, ...alternativePath.slice(1)]; // Skip first node to avoid duplication
        }
        
        return null;
    }

    // Find path around a specific obstacle
    findPathAroundObstacle(start, goal, obstacle) {
        // Simple BFS to find path around obstacle
        const queue = [new Node(start.x, start.y)];
        const visited = new Set();
        const cameFrom = new Map();
        
        visited.add(`${start.x},${start.y}`);
        
        while (queue.length > 0) {
            const current = queue.shift();
            
            if (current.x === goal.x && current.y === goal.y) {
                return this.reconstructPath(cameFrom, current);
            }

            const neighbors = this.grid.getNeighbors(current.x, current.y);
            
            for (const neighbor of neighbors) {
                const key = `${neighbor.x},${neighbor.y}`;
                
                // Skip if it's the obstacle we're trying to avoid
                if (neighbor.x === obstacle.x && neighbor.y === obstacle.y) {
                    continue;
                }
                
                if (!visited.has(key) && !this.grid.isObstacle(neighbor.x, neighbor.y)) {
                    visited.add(key);
                    const node = new Node(neighbor.x, neighbor.y, current);
                    queue.push(node);
                    cameFrom.set(key, current);
                }
            }
        }
        
        return null;
    }

    // Main method to run selected algorithm
    async runAlgorithm(algorithm, start, goal) {
        // Safety check for grid
        if (!this.grid) {
            throw new Error('Grid is not initialized');
        }
        
        this.metricsTracker.start(ALGORITHM_INFO[algorithm].name);
        
        let path = null;
        
        switch (algorithm) {
            case 'bfs':
                path = await this.bfs(start, goal);
                break;
            case 'dfs':
                path = await this.dfs(start, goal);
                break;
            case 'dls':
                path = await this.dls(start, goal, 50);
                break;
            case 'dfid':
                path = await this.dfid(start, goal);
                break;
            case 'greedy':
                path = await this.greedy(start, goal);
                break;
            case 'astar':
                path = await this.astar(start, goal);
                break;
            case 'sma':
                path = await this.sma(start, goal, 100);
                break;
            default:
                throw new Error(`Unknown algorithm: ${algorithm}`);
        }
        
        this.metricsTracker.end(path);
        
        if (path) {
            await this.animationController.animatePath(path, this.grid);
            await this.animationController.animateRobot(path);
        }
        
        this.metricsTracker.updateMetrics();
        return path;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PathfindingAlgorithms };
}
