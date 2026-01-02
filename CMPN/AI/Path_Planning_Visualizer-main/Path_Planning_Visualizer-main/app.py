from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import json
import time
import heapq
from typing import List, Tuple, Optional, Set, Dict
from dataclasses import dataclass
import math

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend communication

@dataclass
class Node:
    x: int
    y: int
    parent: Optional['Node'] = None
    g: float = 0
    h: float = 0
    f: float = 0
    depth: int = 0

    def __lt__(self, other):
        return self.f < other.f

    def __eq__(self, other):
        return self.x == other.x and self.y == other.y

    def __hash__(self):
        return hash((self.x, self.y))

class Grid:
    def __init__(self, width: int, height: int, cells: List[List[str]]):
        self.width = width
        self.height = height
        self.cells = cells

    def is_valid(self, x: int, y: int) -> bool:
        return 0 <= x < self.width and 0 <= y < self.height

    def is_obstacle(self, x: int, y: int) -> bool:
        return not self.is_valid(x, y) or self.cells[y][x] == 'obstacle'

    def get_neighbors(self, x: int, y: int, diagonal: bool = False) -> List[Tuple[int, int]]:
        neighbors = []
        directions = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)] if diagonal else [(-1, 0), (1, 0), (0, -1), (0, 1)]
        
        for dx, dy in directions:
            nx, ny = x + dx, y + dy
            if not self.is_obstacle(nx, ny):
                neighbors.append((nx, ny))
        
        return neighbors

def manhattan_distance(x1: int, y1: int, x2: int, y2: int) -> float:
    return abs(x1 - x2) + abs(y1 - y2)

def euclidean_distance(x1: int, y1: int, x2: int, y2: int) -> float:
    return math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2)

class AdvancedPathfinding:
    def __init__(self, grid: Grid):
        self.grid = grid

    def bidirectional_bfs(self, start: Tuple[int, int], goal: Tuple[int, int]) -> Dict:
        """Bidirectional BFS for faster pathfinding"""
        start_node = Node(start[0], start[1])
        goal_node = Node(goal[0], goal[1])
        
        forward_queue = [start_node]
        backward_queue = [goal_node]
        
        forward_visited = {start: start_node}
        backward_visited = {goal: goal_node}
        
        nodes_explored = 2
        
        while forward_queue and backward_queue:
            # Forward search
            current = forward_queue.pop(0)
            if current in backward_visited:
                # Found intersection
                path = self._reconstruct_bidirectional_path(current, backward_visited[current])
                return {
                    'path': path,
                    'nodes_explored': nodes_explored,
                    'algorithm': 'Bidirectional BFS'
                }
            
            neighbors = self.grid.get_neighbors(current.x, current.y)
            for nx, ny in neighbors:
                if (nx, ny) not in forward_visited:
                    neighbor = Node(nx, ny, current)
                    forward_queue.append(neighbor)
                    forward_visited[(nx, ny)] = neighbor
                    nodes_explored += 1
            
            # Backward search
            current = backward_queue.pop(0)
            if current in forward_visited:
                # Found intersection
                path = self._reconstruct_bidirectional_path(forward_visited[current], current)
                return {
                    'path': path,
                    'nodes_explored': nodes_explored,
                    'algorithm': 'Bidirectional BFS'
                }
            
            neighbors = self.grid.get_neighbors(current.x, current.y)
            for nx, ny in neighbors:
                if (nx, ny) not in backward_visited:
                    neighbor = Node(nx, ny, current)
                    backward_queue.append(neighbor)
                    backward_visited[(nx, ny)] = neighbor
                    nodes_explored += 1
        
        return {'path': None, 'nodes_explored': nodes_explored, 'algorithm': 'Bidirectional BFS'}

    def weighted_astar(self, start: Tuple[int, int], goal: Tuple[int, int], weight: float = 1.0) -> Dict:
        """Weighted A* with adjustable heuristic weight"""
        open_set = [Node(start[0], start[1])]
        closed_set = set()
        came_from = {}
        
        open_set[0].g = 0
        open_set[0].h = manhattan_distance(start[0], start[1], goal[0], goal[1])
        open_set[0].f = open_set[0].g + weight * open_set[0].h
        
        nodes_explored = 1
        
        while open_set:
            heapq.heapify(open_set)
            current = heapq.heappop(open_set)
            closed_set.add((current.x, current.y))
            
            if current.x == goal[0] and current.y == goal[1]:
                path = self._reconstruct_path(came_from, current)
                return {
                    'path': path,
                    'nodes_explored': nodes_explored,
                    'algorithm': f'Weighted A* (w={weight})'
                }
            
            neighbors = self.grid.get_neighbors(current.x, current.y)
            for nx, ny in neighbors:
                if (nx, ny) in closed_set:
                    continue
                
                tentative_g = current.g + 1
                
                # Check if this path is better
                existing_node = next((n for n in open_set if n.x == nx and n.y == ny), None)
                
                if not existing_node:
                    neighbor = Node(nx, ny, current)
                    neighbor.g = tentative_g
                    neighbor.h = manhattan_distance(nx, ny, goal[0], goal[1])
                    neighbor.f = neighbor.g + weight * neighbor.h
                    heapq.heappush(open_set, neighbor)
                    came_from[(nx, ny)] = current
                    nodes_explored += 1
                elif tentative_g < existing_node.g:
                    existing_node.g = tentative_g
                    existing_node.f = existing_node.g + weight * existing_node.h
                    existing_node.parent = current
                    came_from[(nx, ny)] = current
        
        return {'path': None, 'nodes_explored': nodes_explored, 'algorithm': f'Weighted A* (w={weight})'}

    def jump_point_search(self, start: Tuple[int, int], goal: Tuple[int, int]) -> Dict:
        """Jump Point Search - optimized A* for uniform cost grids"""
        open_set = [Node(start[0], start[1])]
        closed_set = set()
        came_from = {}
        
        open_set[0].g = 0
        open_set[0].h = manhattan_distance(start[0], start[1], goal[0], goal[1])
        open_set[0].f = open_set[0].g + open_set[0].h
        
        nodes_explored = 1
        
        while open_set:
            heapq.heapify(open_set)
            current = heapq.heappop(open_set)
            closed_set.add((current.x, current.y))
            
            if current.x == goal[0] and current.y == goal[1]:
                path = self._reconstruct_path(came_from, current)
                return {
                    'path': path,
                    'nodes_explored': nodes_explored,
                    'algorithm': 'Jump Point Search'
                }
            
            # Find jump points
            jump_points = self._find_jump_points(current.x, current.y, goal)
            
            for jx, jy in jump_points:
                if (jx, jy) in closed_set:
                    continue
                
                tentative_g = current.g + manhattan_distance(current.x, current.y, jx, jy)
                
                existing_node = next((n for n in open_set if n.x == jx and n.y == jy), None)
                
                if not existing_node:
                    neighbor = Node(jx, jy, current)
                    neighbor.g = tentative_g
                    neighbor.h = manhattan_distance(jx, jy, goal[0], goal[1])
                    neighbor.f = neighbor.g + neighbor.h
                    heapq.heappush(open_set, neighbor)
                    came_from[(jx, jy)] = current
                    nodes_explored += 1
                elif tentative_g < existing_node.g:
                    existing_node.g = tentative_g
                    existing_node.f = existing_node.g + existing_node.h
                    existing_node.parent = current
                    came_from[(jx, jy)] = current
        
        return {'path': None, 'nodes_explored': nodes_explored, 'algorithm': 'Jump Point Search'}

    def _find_jump_points(self, x: int, y: int, goal: Tuple[int, int]) -> List[Tuple[int, int]]:
        jump_points = []
        
        # Check all 8 directions
        directions = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
        
        for dx, dy in directions:
            jx, jy = self._jump(x, y, dx, dy, goal)
            if jx is not None and jy is not None:
                jump_points.append((jx, jy))
        
        return jump_points

    def _jump(self, x: int, y: int, dx: int, dy: int, goal: Tuple[int, int]) -> Tuple[Optional[int], Optional[int]]:
        """Jump in a direction until we hit an obstacle or find a jump point"""
        nx, ny = x + dx, y + dy
        
        if self.grid.is_obstacle(nx, ny):
            return None, None
        
        if nx == goal[0] and ny == goal[1]:
            return nx, ny
        
        # Check for forced neighbors (jump points)
        if dx != 0 and dy != 0:  # Diagonal movement
            if (self.grid.is_obstacle(nx - dx, ny) and not self.grid.is_obstacle(nx - dx, ny + dy)) or \
               (self.grid.is_obstacle(nx, ny - dy) and not self.grid.is_obstacle(nx + dx, ny - dy)):
                return nx, ny
        else:  # Horizontal or vertical movement
            if dx != 0:  # Horizontal
                if (not self.grid.is_obstacle(nx, ny + 1) and self.grid.is_obstacle(nx - dx, ny + 1)) or \
                   (not self.grid.is_obstacle(nx, ny - 1) and self.grid.is_obstacle(nx - dx, ny - 1)):
                    return nx, ny
            else:  # Vertical
                if (not self.grid.is_obstacle(nx + 1, ny) and self.grid.is_obstacle(nx + 1, ny - dy)) or \
                   (not self.grid.is_obstacle(nx - 1, ny) and self.grid.is_obstacle(nx - 1, ny - dy)):
                    return nx, ny
        
        return self._jump(nx, ny, dx, dy, goal)

    def _reconstruct_path(self, came_from: Dict, current: Node) -> List[Dict]:
        """Reconstruct path from came_from dictionary"""
        path = []
        while current:
            path.append({'x': current.x, 'y': current.y})
            current = came_from.get((current.x, current.y))
        return path[::-1]

    def _reconstruct_bidirectional_path(self, forward_node: Node, backward_node: Node) -> List[Dict]:
        """Reconstruct path from bidirectional search"""
        path = []
        
        # Forward path
        current = forward_node
        while current:
            path.append({'x': current.x, 'y': current.y})
            current = current.parent
        
        # Backward path (excluding the meeting point)
        current = backward_node.parent
        while current:
            path.append({'x': current.x, 'y': current.y})
            current = current.parent
        
        return path

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/pathfind', methods=['POST'])
def pathfind():
    try:
        data = request.json
        grid_data = data['grid']
        algorithm = data['algorithm']
        start = tuple(data['start'])
        goal = tuple(data['goal'])
        
        # Create grid object
        grid = Grid(grid_data['width'], grid_data['height'], grid_data['cells'])
        pathfinder = AdvancedPathfinding(grid)
        
        start_time = time.time()
        
        # Run selected algorithm
        if algorithm == 'bidirectional_bfs':
            result = pathfinder.bidirectional_bfs(start, goal)
        elif algorithm == 'weighted_astar':
            weight = data.get('weight', 1.0)
            result = pathfinder.weighted_astar(start, goal, weight)
        elif algorithm == 'jump_point_search':
            result = pathfinder.jump_point_search(start, goal)
        else:
            return jsonify({'error': 'Unknown algorithm'}), 400
        
        execution_time = (time.time() - start_time) * 1000  # Convert to milliseconds
        
        result['execution_time'] = execution_time
        result['path_length'] = len(result['path']) if result['path'] else 0
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/algorithms', methods=['GET'])
def get_algorithms():
    """Get list of available advanced algorithms"""
    algorithms = [
        {
            'id': 'bidirectional_bfs',
            'name': 'Bidirectional BFS',
            'description': 'Faster BFS by searching from both start and goal simultaneously',
            'complexity': 'Time: O(b^(d/2)), Space: O(b^(d/2))'
        },
        {
            'id': 'weighted_astar',
            'name': 'Weighted A*',
            'description': 'A* with adjustable heuristic weight for speed vs optimality trade-off',
            'complexity': 'Time: O(b^d), Space: O(b^d)'
        },
        {
            'id': 'jump_point_search',
            'name': 'Jump Point Search',
            'description': 'Optimized A* for uniform cost grids using jump points',
            'complexity': 'Time: O(b^d), Space: O(b^d)'
        }
    ]
    return jsonify(algorithms)

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
