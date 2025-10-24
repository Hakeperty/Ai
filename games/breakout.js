// Breakout Game Implementation
class BreakoutGame {
    constructor(canvas, ctx, scoreCallback, gameOverCallback) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.scoreCallback = scoreCallback;
        this.gameOverCallback = gameOverCallback;
        
        // Canvas settings
        this.canvas.width = 600;
        this.canvas.height = 500;
        
        // Paddle
        this.paddle = {
            x: this.canvas.width / 2 - 50,
            y: this.canvas.height - 30,
            width: 100,
            height: 15,
            speed: 8
        };
        
        // Ball
        this.ball = {
            x: this.canvas.width / 2,
            y: this.canvas.height - 50,
            radius: 8,
            speedX: 4,
            speedY: -4,
            launched: false
        };
        
        // Bricks
        this.brickRowCount = 5;
        this.brickColumnCount = 8;
        this.brickWidth = 65;
        this.brickHeight = 20;
        this.brickPadding = 10;
        this.brickOffsetTop = 60;
        this.brickOffsetLeft = 35;
        this.bricks = [];
        
        this.initBricks();
        
        // Game state
        this.score = 0;
        this.lives = 3;
        this.isRunning = false;
        this.keys = {};
        this.gameLoopId = null;
        this.mouseX = this.canvas.width / 2;
        
        // Bind controls
        this.keydownHandler = (e) => {
            this.keys[e.key] = true;
            if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }
            // Launch ball with space
            if (e.key === ' ' && !this.ball.launched) {
                this.ball.launched = true;
            }
        };
        this.keyupHandler = (e) => {
            this.keys[e.key] = false;
        };
        this.mouseMoveHandler = (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
        };
        
        document.addEventListener('keydown', this.keydownHandler);
        document.addEventListener('keyup', this.keyupHandler);
        this.canvas.addEventListener('mousemove', this.mouseMoveHandler);
    }
    
    initBricks() {
        this.bricks = [];
        const colors = ['#ff0000', '#ff7700', '#ffff00', '#00ff00', '#0000ff'];
        for (let r = 0; r < this.brickRowCount; r++) {
            this.bricks[r] = [];
            for (let c = 0; c < this.brickColumnCount; c++) {
                this.bricks[r][c] = {
                    x: c * (this.brickWidth + this.brickPadding) + this.brickOffsetLeft,
                    y: r * (this.brickHeight + this.brickPadding) + this.brickOffsetTop,
                    status: 1,
                    color: colors[r]
                };
            }
        }
    }
    
    start() {
        this.isRunning = true;
        this.scoreCallback(this.score);
        this.gameLoop();
    }
    
    gameLoop() {
        if (!this.isRunning) return;
        
        this.update();
        this.draw();
        this.gameLoopId = requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        // Paddle movement with keyboard
        if (this.keys['ArrowLeft'] && this.paddle.x > 0) {
            this.paddle.x -= this.paddle.speed;
        }
        if (this.keys['ArrowRight'] && this.paddle.x < this.canvas.width - this.paddle.width) {
            this.paddle.x += this.paddle.speed;
        }
        
        // Paddle movement with mouse
        if (this.mouseX > 0 && this.mouseX < this.canvas.width) {
            this.paddle.x = this.mouseX - this.paddle.width / 2;
            if (this.paddle.x < 0) this.paddle.x = 0;
            if (this.paddle.x > this.canvas.width - this.paddle.width) {
                this.paddle.x = this.canvas.width - this.paddle.width;
            }
        }
        
        // Ball movement
        if (this.ball.launched) {
            this.ball.x += this.ball.speedX;
            this.ball.y += this.ball.speedY;
            
            // Wall collision
            if (this.ball.x - this.ball.radius < 0 || this.ball.x + this.ball.radius > this.canvas.width) {
                this.ball.speedX *= -1;
            }
            if (this.ball.y - this.ball.radius < 0) {
                this.ball.speedY *= -1;
            }
            
            // Paddle collision
            if (this.ball.y + this.ball.radius > this.paddle.y &&
                this.ball.y - this.ball.radius < this.paddle.y + this.paddle.height &&
                this.ball.x > this.paddle.x &&
                this.ball.x < this.paddle.x + this.paddle.width) {
                
                // Calculate hit position on paddle
                const hitPos = (this.ball.x - this.paddle.x) / this.paddle.width;
                this.ball.speedX = (hitPos - 0.5) * 10;
                this.ball.speedY = -Math.abs(this.ball.speedY);
            }
            
            // Brick collision
            for (let r = 0; r < this.brickRowCount; r++) {
                for (let c = 0; c < this.brickColumnCount; c++) {
                    const brick = this.bricks[r][c];
                    if (brick.status === 1) {
                        if (this.ball.x > brick.x &&
                            this.ball.x < brick.x + this.brickWidth &&
                            this.ball.y > brick.y &&
                            this.ball.y < brick.y + this.brickHeight) {
                            
                            this.ball.speedY *= -1;
                            brick.status = 0;
                            this.score += 10;
                            this.scoreCallback(this.score);
                            
                            // Check win condition
                            if (this.score === this.brickRowCount * this.brickColumnCount * 10) {
                                this.endGame();
                                return;
                            }
                        }
                    }
                }
            }
            
            // Ball falls below paddle
            if (this.ball.y + this.ball.radius > this.canvas.height) {
                this.lives--;
                if (this.lives <= 0) {
                    this.endGame();
                    return;
                } else {
                    this.resetBall();
                }
            }
        } else {
            // Ball follows paddle when not launched
            this.ball.x = this.paddle.x + this.paddle.width / 2;
        }
    }
    
    resetBall() {
        this.ball.x = this.paddle.x + this.paddle.width / 2;
        this.ball.y = this.canvas.height - 50;
        this.ball.speedX = 4;
        this.ball.speedY = -4;
        this.ball.launched = false;
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw bricks
        for (let r = 0; r < this.brickRowCount; r++) {
            for (let c = 0; c < this.brickColumnCount; c++) {
                const brick = this.bricks[r][c];
                if (brick.status === 1) {
                    this.ctx.fillStyle = brick.color;
                    this.ctx.fillRect(brick.x, brick.y, this.brickWidth, this.brickHeight);
                    this.ctx.strokeStyle = '#fff';
                    this.ctx.strokeRect(brick.x, brick.y, this.brickWidth, this.brickHeight);
                }
            }
        }
        
        // Draw paddle
        this.ctx.fillStyle = '#00ff00';
        this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height);
        
        // Draw ball
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = '#fff';
        this.ctx.fill();
        this.ctx.closePath();
        
        // Draw lives
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '20px Arial';
        this.ctx.fillText('Lives: ' + this.lives, 10, 25);
        
        // Draw launch hint
        if (!this.ball.launched) {
            this.ctx.fillStyle = '#ffff00';
            this.ctx.font = '16px Arial';
            this.ctx.fillText('Press SPACE to launch', this.canvas.width / 2 - 90, this.canvas.height / 2);
        }
    }
    
    endGame() {
        this.isRunning = false;
        if (this.gameLoopId) {
            cancelAnimationFrame(this.gameLoopId);
        }
        this.gameOverCallback(this.score);
    }
    
    cleanup() {
        this.isRunning = false;
        if (this.gameLoopId) {
            cancelAnimationFrame(this.gameLoopId);
        }
        document.removeEventListener('keydown', this.keydownHandler);
        document.removeEventListener('keyup', this.keyupHandler);
        this.canvas.removeEventListener('mousemove', this.mouseMoveHandler);
    }
}
