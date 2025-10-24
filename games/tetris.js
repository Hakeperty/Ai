// Tetris Game Implementation
class TetrisGame {
    constructor(canvas, ctx, scoreCallback, gameOverCallback) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.scoreCallback = scoreCallback;
        this.gameOverCallback = gameOverCallback;

        // Grid/canvas settings
        this.cols = 10;
        this.rows = 20;
        this.cellSize = 30; // 10x20 => 300x600 canvas
        this.canvas.width = this.cols * this.cellSize; // 300
        this.canvas.height = this.rows * this.cellSize; // 600

        // Game state
        this.board = this.createMatrix(this.cols, this.rows);
        this.piece = null;
        this.piecePos = { x: 0, y: 0 };
        this.dropIntervalBase = 800; // ms, decreases with level
        this.dropInterval = this.dropIntervalBase;
        this.lastDropTime = 0;
        this.accumulator = 0; // for soft drop holding
        this.isRunning = false;
        this.gameLoopId = null;

        // Scoring
        this.score = 0;
        this.linesCleared = 0;
        this.level = 0;

        // Input handling
        this.keysDown = new Set();
        this.keydownHandler = (e) => {
            if (!this.isRunning) return;
            if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " "].includes(e.key)) {
                e.preventDefault();
            }
            switch (e.key) {
                case 'ArrowLeft':
                    this.move(-1);
                    break;
                case 'ArrowRight':
                    this.move(1);
                    break;
                case 'ArrowDown':
                    this.softDrop();
                    break;
                case 'ArrowUp':
                    this.rotate(1);
                    break;
                case ' ': // Space hard drop
                    this.hardDrop();
                    break;
            }
        };
        this.keyupHandler = () => {};

        document.addEventListener('keydown', this.keydownHandler);
        document.addEventListener('keyup', this.keyupHandler);

        // Tetromino definitions (4x4 matrices)
        this.shapes = {
            I: {
                color: '#00f0f0',
                matrix: [
                    [0, 0, 0, 0],
                    [1, 1, 1, 1],
                    [0, 0, 0, 0],
                    [0, 0, 0, 0]
                ]
            },
            J: {
                color: '#0000f0',
                matrix: [
                    [1, 0, 0],
                    [1, 1, 1],
                    [0, 0, 0]
                ]
            },
            L: {
                color: '#f0a000',
                matrix: [
                    [0, 0, 1],
                    [1, 1, 1],
                    [0, 0, 0]
                ]
            },
            O: {
                color: '#f0f000',
                matrix: [
                    [1, 1],
                    [1, 1]
                ]
            },
            S: {
                color: '#00f000',
                matrix: [
                    [0, 1, 1],
                    [1, 1, 0],
                    [0, 0, 0]
                ]
            },
            T: {
                color: '#a000f0',
                matrix: [
                    [0, 1, 0],
                    [1, 1, 1],
                    [0, 0, 0]
                ]
            },
            Z: {
                color: '#f00000',
                matrix: [
                    [1, 1, 0],
                    [0, 1, 1],
                    [0, 0, 0]
                ]
            }
        };
    }

    createMatrix(w, h) {
        const m = [];
        for (let y = 0; y < h; y++) {
            const row = new Array(w).fill(null);
            m.push(row);
        }
        return m;
    }

    randomPiece() {
        const keys = Object.keys(this.shapes);
        const type = keys[(Math.random() * keys.length) | 0];
        const def = this.shapes[type];
        // Deep copy matrix
        const matrix = def.matrix.map(row => row.slice());
        return { type, color: def.color, matrix };
    }

    start() {
        // Reset state
        this.board = this.createMatrix(this.cols, this.rows);
        this.score = 0;
        this.linesCleared = 0;
        this.level = 0;
        this.dropInterval = this.dropIntervalBase;
        this.lastDropTime = 0;
        this.spawnPiece();

        this.isRunning = true;
        this.scoreCallback(this.score);
        this.gameLoopId = requestAnimationFrame((t) => this.loop(t));
    }

    loop(timestamp) {
        if (!this.isRunning) return;

        if (!this.lastDropTime) this.lastDropTime = timestamp;
        const delta = timestamp - this.lastDropTime;

        if (delta >= this.dropInterval) {
            this.drop();
            this.lastDropTime = timestamp;
        }

        this.draw();
        this.gameLoopId = requestAnimationFrame((t) => this.loop(t));
    }

    spawnPiece() {
        this.piece = this.randomPiece();
        this.piecePos.y = 0;
        // Center horizontally based on matrix width
        const w = this.piece.matrix[0].length;
        this.piecePos.x = ((this.cols / 2) | 0) - ((w / 2) | 0);

        // Game over if collision immediately
        if (this.collides(this.piece.matrix, this.piecePos)) {
            this.endGame();
        }
    }

    collides(matrix, pos) {
        for (let y = 0; y < matrix.length; y++) {
            for (let x = 0; x < matrix[y].length; x++) {
                if (matrix[y][x]) {
                    const bx = pos.x + x;
                    const by = pos.y + y;
                    if (bx < 0 || bx >= this.cols || by >= this.rows) return true;
                    if (by >= 0 && this.board[by][bx]) return true;
                }
            }
        }
        return false;
    }

    merge() {
        const { matrix, color } = this.piece;
        for (let y = 0; y < matrix.length; y++) {
            for (let x = 0; x < matrix[y].length; x++) {
                if (matrix[y][x]) {
                    const bx = this.piecePos.x + x;
                    const by = this.piecePos.y + y;
                    if (by >= 0 && by < this.rows && bx >= 0 && bx < this.cols) {
                        this.board[by][bx] = color;
                    }
                }
            }
        }
    }

    clearLines() {
        let lines = 0;
        outer: for (let y = this.rows - 1; y >= 0; y--) {
            for (let x = 0; x < this.cols; x++) {
                if (!this.board[y][x]) {
                    continue outer;
                }
            }
            // Row y is full
            const row = this.board.splice(y, 1)[0].fill(null);
            this.board.unshift(row);
            lines++;
            y++; // re-check same index after unshift
        }
        if (lines > 0) {
            const points = [0, 100, 300, 500, 800][lines] || 0;
            this.score += points * (this.level + 1);
            this.linesCleared += lines;
            this.level = Math.floor(this.linesCleared / 10);
            this.dropInterval = Math.max(120, this.dropIntervalBase - this.level * 60);
            this.scoreCallback(this.score);
        }
    }

    move(dir) {
        this.piecePos.x += dir;
        if (this.collides(this.piece.matrix, this.piecePos)) {
            this.piecePos.x -= dir;
        }
    }

    rotate(dir) {
        const m = this.piece.matrix;
        const rotated = this.rotateMatrix(m, dir);
        const pos = { x: this.piecePos.x, y: this.piecePos.y };

        // Wall kicks: try offsets left/right
        const offsets = [0, -1, 1, -2, 2];
        for (let i = 0; i < offsets.length; i++) {
            const newPos = { x: pos.x + offsets[i], y: pos.y };
            if (!this.collides(rotated, newPos)) {
                this.piece.matrix = rotated;
                this.piecePos = newPos;
                return;
            }
        }
        // if all fail, keep orientation
    }

    rotateMatrix(matrix, dir) {
        const N = matrix.length;
        const M = matrix[0].length;
        const res = Array.from({ length: M }, () => Array(N).fill(0));
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < M; x++) {
                if (dir > 0) {
                    res[x][N - 1 - y] = matrix[y][x]; // CW
                } else {
                    res[M - 1 - x][y] = matrix[y][x]; // CCW
                }
            }
        }
        return res;
    }

    drop() {
        this.piecePos.y++;
        if (this.collides(this.piece.matrix, this.piecePos)) {
            this.piecePos.y--;
            this.merge();
            this.clearLines();
            this.spawnPiece();
        }
    }

    softDrop() {
        // Move down once and add small score if successful
        this.piecePos.y++;
        if (this.collides(this.piece.matrix, this.piecePos)) {
            this.piecePos.y--;
        } else {
            this.score += 1;
            this.scoreCallback(this.score);
            // Reset timer so gravity feels consistent
            this.lastDropTime = performance.now();
        }
    }

    hardDrop() {
        let distance = 0;
        while (!this.collides(this.piece.matrix, { x: this.piecePos.x, y: this.piecePos.y + 1 })) {
            this.piecePos.y++;
            distance++;
        }
        this.score += distance * 2;
        this.scoreCallback(this.score);
        this.merge();
        this.clearLines();
        this.spawnPiece();
        this.lastDropTime = performance.now();
    }

    drawCell(x, y, color) {
        const px = x * this.cellSize;
        const py = y * this.cellSize;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(px, py, this.cellSize, this.cellSize);
        // Border
        this.ctx.strokeStyle = '#111';
        this.ctx.strokeRect(px + 0.5, py + 0.5, this.cellSize - 1, this.cellSize - 1);
    }

    draw() {
        // Clear background
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw board
        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                const cell = this.board[y][x];
                if (cell) this.drawCell(x, y, cell);
                else {
                    // faint grid
                    this.ctx.strokeStyle = '#111';
                    this.ctx.strokeRect(x * this.cellSize + 0.5, y * this.cellSize + 0.5, this.cellSize - 1, this.cellSize - 1);
                }
            }
        }

        // Draw active piece
        const { matrix, color } = this.piece;
        for (let y = 0; y < matrix.length; y++) {
            for (let x = 0; x < matrix[y].length; x++) {
                if (matrix[y][x]) {
                    const bx = this.piecePos.x + x;
                    const by = this.piecePos.y + y;
                    if (by >= 0) this.drawCell(bx, by, color);
                }
            }
        }

        // Overlay level in corner
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '16px Arial';
        this.ctx.fillText(`Level: ${this.level}`, 10, 20);
        this.ctx.fillText(`Lines: ${this.linesCleared}`, 10, 40);
    }

    endGame() {
        this.isRunning = false;
        if (this.gameLoopId) cancelAnimationFrame(this.gameLoopId);
        this.gameOverCallback(this.score);
    }

    cleanup() {
        this.isRunning = false;
        if (this.gameLoopId) cancelAnimationFrame(this.gameLoopId);
        document.removeEventListener('keydown', this.keydownHandler);
        document.removeEventListener('keyup', this.keyupHandler);
    }
}
