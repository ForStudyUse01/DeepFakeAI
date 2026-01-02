// Main application logic for Path Planning Visualizer

class PathPlanningApp {
    constructor() {
        this.gridSize = 20;
        this.grid = new Grid(this.gridSize, this.gridSize);
        this.animationController = new AnimationController(5);
        this.metricsTracker = new MetricsTracker();
        this.algorithms = new PathfindingAlgorithms(this.grid, this.animationController, this.metricsTracker);
        
        this.currentMode = 'start'; // 'start', 'goal', 'obstacle'
        this.isRunning = false;
        this.isDragging = false;
        this.dragMode = null;
        
        this.initializeApp();
    }

    initializeApp() {
        this.createGrid();
        this.setupEventListeners();
        this.updateAlgorithmInfo();
    }

    createGrid() {
        GridDOM.createGrid(this.gridSize, this.gridSize);
        this.setupGridEventListeners();
    }

    setupEventListeners() {
        // Algorithm selection
        document.getElementById('algorithm-select').addEventListener('change', (e) => {
            this.updateAlgorithmInfo();
        });

        // Algorithm info button
        document.getElementById('algorithm-info-btn').addEventListener('click', () => {
            this.showAlgorithmInfo();
        });

        // Control buttons
        document.getElementById('start-btn').addEventListener('click', () => {
            this.startVisualization();
        });

        document.getElementById('reset-btn').addEventListener('click', () => {
            this.resetGrid();
        });

        document.getElementById('clear-path-btn').addEventListener('click', () => {
            this.clearPath();
        });

        // Grid size change
        document.getElementById('grid-size').addEventListener('change', (e) => {
            this.gridSize = parseInt(e.target.value);
            this.grid = new Grid(this.gridSize, this.gridSize);
            // Update the grid reference in algorithms
            this.algorithms.grid = this.grid;
            this.createGrid();
        });

        // Speed control
        const speedSlider = document.getElementById('speed-slider');
        const speedValue = document.getElementById('speed-value');
        
        speedSlider.addEventListener('input', (e) => {
            const speed = parseInt(e.target.value);
            speedValue.textContent = speed;
            this.animationController.setSpeed(speed);
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 's' || e.key === 'S') {
                // Toggle start mode
                this.currentMode = this.currentMode === 'start' ? 'free' : 'start';
                this.updateModeIndicator();
            }
            if (e.key === 'g' || e.key === 'G') {
                // Toggle goal mode
                this.currentMode = this.currentMode === 'goal' ? 'free' : 'goal';
                this.updateModeIndicator();
            }
            if (e.key === 'o' || e.key === 'O') {
                this.currentMode = 'obstacle';
                this.updateModeIndicator();
            }
            if (e.key === ' ') {
                e.preventDefault();
                this.startVisualization();
            }
            if (e.key === 'r' || e.key === 'R') this.resetGrid();
            if (e.key === 'c' || e.key === 'C') this.clearPath();
        });

        // Modal controls
        const modal = document.getElementById('algorithm-modal');
        const closeBtn = document.querySelector('.close');
        
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }

    setupGridEventListeners() {
        const cells = document.querySelectorAll('.cell');
        
        cells.forEach(cell => {
            // Click events
            cell.addEventListener('click', (e) => {
                if (this.isRunning) return;
                
                const x = parseInt(cell.dataset.x);
                const y = parseInt(cell.dataset.y);
                this.handleCellClick(x, y);
            });

            // Mouse events for dragging
            cell.addEventListener('mousedown', (e) => {
                if (this.isRunning) return;
                
                e.preventDefault();
                this.isDragging = true;
                const x = parseInt(cell.dataset.x);
                const y = parseInt(cell.dataset.y);
                this.dragMode = this.getCellType(x, y);
                this.handleCellClick(x, y);
            });

            cell.addEventListener('mouseenter', (e) => {
                if (this.isDragging && !this.isRunning) {
                    const x = parseInt(cell.dataset.x);
                    const y = parseInt(cell.dataset.y);
                    this.handleCellClick(x, y);
                }
            });

            cell.addEventListener('mouseup', () => {
                this.isDragging = false;
                this.dragMode = null;
            });
        });

        // Prevent context menu
        document.getElementById('grid').addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
    }

    handleCellClick(x, y) {
        if (this.isRunning) return;

        const currentType = this.grid.getCell(x, y);
        
        // Determine what to place based on current mode or existing cell
        let newType;
        
        if (this.isDragging && this.dragMode) {
            newType = this.dragMode;
        } else {
            switch (this.currentMode) {
                case 'start':
                    // Remove existing start
                    if (this.grid.start) {
                        this.grid.setCell(this.grid.start.x, this.grid.start.y, 'free');
                        GridDOM.updateCell(this.grid.start.x, this.grid.start.y, 'free');
                    }
                    newType = 'start';
                    break;
                case 'goal':
                    // Remove existing goal
                    if (this.grid.goal) {
                        this.grid.setCell(this.grid.goal.x, this.grid.goal.y, 'free');
                        GridDOM.updateCell(this.grid.goal.x, this.grid.goal.y, 'free');
                    }
                    newType = 'goal';
                    break;
                case 'obstacle':
                    newType = currentType === 'obstacle' ? 'free' : 'obstacle';
                    break;
                default:
                    // Cycle through types
                    if (currentType === 'free') newType = 'start';
                    else if (currentType === 'start') newType = 'goal';
                    else if (currentType === 'goal') newType = 'obstacle';
                    else newType = 'free';
            }
        }

        this.grid.setCell(x, y, newType);
        GridDOM.updateCell(x, y, newType);
        
        // Update current mode based on what was placed
        if (newType === 'start') this.currentMode = 'goal';
        else if (newType === 'goal') this.currentMode = 'obstacle';
    }

    getCellType(x, y) {
        return this.grid.getCell(x, y);
    }

    updateModeIndicator() {
        // Update visual indicator for current mode
        const modeIndicator = document.getElementById('mode-indicator');
        if (modeIndicator) {
            const modeText = {
                'start': '🎯 Start Mode',
                'goal': '🏁 Goal Mode', 
                'obstacle': '🚧 Obstacle Mode',
                'free': '🆓 Free Mode'
            };
            modeIndicator.textContent = modeText[this.currentMode] || '🆓 Free Mode';
        }
    }

    showNoPathMessage() {
        // Create a more elegant no path message
        const message = document.createElement('div');
        message.className = 'no-path-message';
        message.innerHTML = `
            <div class="no-path-content">
                <h3>🚫 No Valid Path Found!</h3>
                <p>The goal is unreachable due to obstacles blocking all possible routes.</p>
                <p>Try:</p>
                <ul>
                    <li>Removing some obstacles</li>
                    <li>Using a different algorithm</li>
                    <li>Repositioning start or goal</li>
                </ul>
                <button onclick="this.parentElement.parentElement.remove()" class="btn btn-primary">Got it!</button>
            </div>
        `;
        
        // Add styles
        message.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        `;
        
        const content = message.querySelector('.no-path-content');
        content.style.cssText = `
            background: linear-gradient(135deg, #1a1a2e, #16213e);
            padding: 2rem;
            border-radius: 15px;
            border: 2px solid #ff6b6b;
            box-shadow: 0 10px 30px rgba(255, 107, 107, 0.3);
            text-align: center;
            max-width: 400px;
            color: white;
        `;
        
        document.body.appendChild(message);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (message.parentElement) {
                message.remove();
            }
        }, 5000);
    }

    async startVisualization() {
        if (this.isRunning) return;
        
        if (!this.grid.start || !this.grid.goal) {
            alert('Please place both start and goal nodes before running the algorithm.');
            return;
        }

        this.isRunning = true;
        this.clearPath();
        
        const algorithm = document.getElementById('algorithm-select').value;
        const startBtn = document.getElementById('start-btn');
        
        startBtn.disabled = true;
        startBtn.innerHTML = '<span class="loading"></span> Running...';

        try {
            const path = await this.algorithms.runAlgorithm(algorithm, this.grid.start, this.grid.goal);
            
            if (path && path.length > 0) {
                console.log(`Path found with ${path.length} steps using ${ALGORITHM_INFO[algorithm].name}`);
            } else {
                console.log('No path found');
                this.showNoPathMessage();
            }
        } catch (error) {
            console.error('Error running algorithm:', error);
            alert('Error running algorithm: ' + error.message);
        } finally {
            this.isRunning = false;
            startBtn.disabled = false;
            startBtn.innerHTML = '🚀 Start Visualization';
        }
    }

    clearPath() {
        this.grid.clearPath();
        GridDOM.clearPath();
        this.metricsTracker.reset();
        this.metricsTracker.updateMetrics();
        
        // Hide robot
        const robot = document.getElementById('robot');
        robot.style.display = 'none';
    }

    resetGrid() {
        if (this.isRunning) return;
        
        this.grid.reset();
        GridDOM.resetGrid();
        this.metricsTracker.reset();
        this.metricsTracker.updateMetrics();
        this.currentMode = 'start';
        
        // Hide robot
        const robot = document.getElementById('robot');
        robot.style.display = 'none';
    }

    updateAlgorithmInfo() {
        const algorithm = document.getElementById('algorithm-select').value;
        const info = ALGORITHM_INFO[algorithm];
        
        // Highlight the selected algorithm in the modal
        const algorithmCards = document.querySelectorAll('.algorithm-card');
        algorithmCards.forEach(card => {
            card.classList.remove('selected');
            if (card.dataset.algorithm === algorithm) {
                card.classList.add('selected');
            }
        });
    }

    showAlgorithmInfo() {
        const modal = document.getElementById('algorithm-modal');
        modal.style.display = 'block';
        
        // Highlight current algorithm
        this.updateAlgorithmInfo();
        
        // Smooth scroll to selected algorithm
        const selectedCard = document.querySelector('.algorithm-card.selected');
        if (selectedCard) {
            selectedCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    // Utility methods
    getRandomGrid() {
        this.resetGrid();
        
        // Place random obstacles (20% of cells)
        const obstacleCount = Math.floor(this.gridSize * this.gridSize * 0.2);
        for (let i = 0; i < obstacleCount; i++) {
            const x = Math.floor(Math.random() * this.gridSize);
            const y = Math.floor(Math.random() * this.gridSize);
            this.grid.setCell(x, y, 'obstacle');
            GridDOM.updateCell(x, y, 'obstacle');
        }
        
        // Place start and goal
        const startX = Math.floor(Math.random() * this.gridSize);
        const startY = Math.floor(Math.random() * this.gridSize);
        const goalX = Math.floor(Math.random() * this.gridSize);
        const goalY = Math.floor(Math.random() * this.gridSize);
        
        this.grid.setCell(startX, startY, 'start');
        this.grid.setCell(goalX, goalY, 'goal');
        GridDOM.updateCell(startX, startY, 'start');
        GridDOM.updateCell(goalX, goalY, 'goal');
    }

    exportGrid() {
        const gridData = {
            size: this.gridSize,
            cells: this.grid.cells,
            start: this.grid.start,
            goal: this.grid.goal
        };
        
        const dataStr = JSON.stringify(gridData, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = 'grid-config.json';
        link.click();
        
        URL.revokeObjectURL(url);
    }

    importGrid(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const gridData = JSON.parse(e.target.result);
                this.gridSize = gridData.size;
                this.grid = new Grid(this.gridSize, this.gridSize);
                this.grid.cells = gridData.cells;
                this.grid.start = gridData.start;
                this.grid.goal = gridData.goal;
                
                this.createGrid();
                
                // Update cells
                for (let y = 0; y < this.gridSize; y++) {
                    for (let x = 0; x < this.gridSize; x++) {
                        GridDOM.updateCell(x, y, this.grid.cells[y][x]);
                    }
                }
            } catch (error) {
                alert('Error importing grid: ' + error.message);
            }
        };
        reader.readAsText(file);
    }
}

// Initialize the application when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.pathPlanningApp = new PathPlanningApp();
    
    // Add some helpful console commands
    console.log('Path Planning Visualizer loaded!');
    console.log('Available commands:');
    console.log('- app.getRandomGrid() - Generate random obstacles');
    console.log('- app.exportGrid() - Export current grid');
    console.log('- app.importGrid(file) - Import grid from file');
    console.log('- Keyboard shortcuts: S (start), G (goal), O (obstacle), Space (run), R (reset), C (clear)');
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { PathPlanningApp };
}
