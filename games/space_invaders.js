// Space Invaders Game Implementation
class SpaceInvadersGame {
    constructor(canvas, ctx, scoreCallback, gameOverCallback) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.scoreCallback = scoreCallback;
        this.gameOverCallback = gameOverCallback;

        // Canvas settings
        this.canvas.width = 600;
        this.canvas.height = 500;

        // Game state
        this.isRunning = false;
        this.gameLoopId = null;
        this.score = 0;

        // Player
        this.player = {
            x: this.canvas.width / 2 - 20,
            y: this.canvas.height - 40,
            width: 40,
            height: 15,
            speed: 6,
            cooldown: 0
        };

        // Bullets
        this.bullets = []; // {x,y,dy}

        // Enemies
        this.enemyRows = 4;
        this.enemyCols = 10;
        this.enemyWidth = 30;
        this.enemyHeight = 20;
        this.enemyPadding = 16;
        this.enemyOffsetTop = 60;
        this.enemyOffsetLeft = 40;
        this.enemies = []; // array of {x,y,alive}
        this.enemyDir = 1; // 1 right, -1 left
        this.enemySpeed = 1.5;
        this.enemyStepDown = 16;
        this.enemyMoveDownPending = false;

        this.initEnemies();

        // Input
        this.keys = {};
        this.keydownHandler = (e) => {
            this.keys[e.key] = true;
            if (["ArrowLeft", "ArrowRight", " "].includes(e.key)) {
                e.preventDefault();
            }
            if (e.key === ' ') this.shoot();
        };
        this.keyupHandler = (e) => {
            this.keys[e.key] = false;
        };
        document.addEventListener('keydown', this.keydownHandler);
        document.addEventListener('keyup', this.keyupHandler);
    }

    initEnemies() {
        this.enemies = [];
        for (let r = 0; r < this.enemyRows; r++) {
            for (let c = 0; c < this.enemyCols; c++) {
                const x = this.enemyOffsetLeft + c * (this.enemyWidth + this.enemyPadding);
                const y = this.enemyOffsetTop + r * (this.enemyHeight + this.enemyPadding);
                this.enemies.push({ x, y, alive: true, row: r, col: c });
            }
        }
    }

    start() {
        this.isRunning = true;
        this.score = 0;
        this.scoreCallback(this.score);
        this.gameLoopId = requestAnimationFrame(() => this.loop());
    }

    loop() {
        if (!this.isRunning) return;
        this.update();
        this.draw();
        this.gameLoopId = requestAnimationFrame(() => this.loop());
    }

    update() {
        // Move player
        if (this.keys['ArrowLeft']) this.player.x -= this.player.speed;
        if (this.keys['ArrowRight']) this.player.x += this.player.speed;
        this.player.x = Math.max(0, Math.min(this.canvas.width - this.player.width, this.player.x));

        // Cooldown
        if (this.player.cooldown > 0) this.player.cooldown--;

        // Move enemies
        let hitEdge = false;
        for (const e of this.enemies) {
            if (!e.alive) continue;
            e.x += this.enemyDir * this.enemySpeed;
            if (e.x <= 0 || e.x + this.enemyWidth >= this.canvas.width) {
                hitEdge = true;
            }
        }
        if (hitEdge) {
            this.enemyDir *= -1;
            for (const e of this.enemies) {
                if (!e.alive) continue;
                e.y += this.enemyStepDown;
                // Check loss condition
                if (e.y + this.enemyHeight >= this.player.y) {
                    this.endGame();
                    return;
                }
            }
            // Slightly increase speed over time
            this.enemySpeed = Math.min(4, this.enemySpeed + 0.05);
        }

        // Move bullets
        for (const b of this.bullets) {
            b.y += b.dy;
        }
        // Remove off-screen bullets
        this.bullets = this.bullets.filter(b => b.y + b.height > 0 && b.y < this.canvas.height);

        // Bullet-enemy collisions
        for (const b of this.bullets) {
            if (b.dy < 0) { // player bullets only
                for (const e of this.enemies) {
                    if (!e.alive) continue;
                    if (this.rectsOverlap(b.x, b.y, b.width, b.height, e.x, e.y, this.enemyWidth, this.enemyHeight)) {
                        e.alive = false;
                        b.dead = true;
                        this.score += 10;
                        this.scoreCallback(this.score);
                        break;
                    }
                }
            }
        }
        this.bullets = this.bullets.filter(b => !b.dead);

        // Win condition
        if (this.enemies.every(e => !e.alive)) {
            this.endGame();
            return;
        }
    }

    rectsOverlap(x1, y1, w1, h1, x2, y2, w2, h2) {
        return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
    }

    shoot() {
        if (this.player.cooldown > 0) return;
        this.player.cooldown = 12; // frames
        this.bullets.push({
            x: this.player.x + this.player.width / 2 - 2,
            y: this.player.y - 8,
            width: 4,
            height: 8,
            dy: -8
        });
    }

    draw() {
        // Clear
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Player
        this.ctx.fillStyle = '#00ff00';
        this.ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
        // Player cannon tip
        this.ctx.fillRect(this.player.x + this.player.width / 2 - 2, this.player.y - 6, 4, 6);

        // Enemies
        for (const e of this.enemies) {
            if (!e.alive) continue;
            this.ctx.fillStyle = ['#ff5555', '#ffaa00', '#ffff55', '#55aaff'][e.row % 4];
            this.ctx.fillRect(e.x, e.y, this.enemyWidth, this.enemyHeight);
            this.ctx.strokeStyle = '#222';
            this.ctx.strokeRect(e.x + 0.5, e.y + 0.5, this.enemyWidth - 1, this.enemyHeight - 1);
        }

        // Bullets
        this.ctx.fillStyle = '#fff';
        for (const b of this.bullets) {
            this.ctx.fillRect(b.x, b.y, b.width, b.height);
        }

        // HUD
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '16px Arial';
        this.ctx.fillText('Enemies left: ' + this.enemies.filter(e => e.alive).length, 10, 20);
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
