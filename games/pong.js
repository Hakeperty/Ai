// Pong Game Implementation
class PongGame {
    constructor(canvas, ctx, scoreCallback, gameOverCallback) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.scoreCallback = scoreCallback;
        this.gameOverCallback = gameOverCallback;
        
        // Canvas settings
        this.canvas.width = 600;
        this.canvas.height = 400;
        
        // Game objects
        this.paddle = {
            x: 10,
            y: this.canvas.height / 2 - 40,
            width: 10,
            height: 80,
            speed: 6
        };
        
        this.computerPaddle = {
            x: this.canvas.width - 20,
            y: this.canvas.height / 2 - 40,
            width: 10,
            height: 80,
            speed: 4
        };
        
        this.ball = {
            x: this.canvas.width / 2,
            y: this.canvas.height / 2,
            radius: 8,
            speedX: 5,
            speedY: 3
        };
        
        // Game state
        this.score = 0;
        this.computerScore = 0;
        this.isRunning = false;
        this.keys = {};
        this.gameLoopId = null;
        
        // Bind controls
        this.keydownHandler = (e) => {
            this.keys[e.key] = true;
            if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
                e.preventDefault();
            }
        };
        this.keyupHandler = (e) => {
            this.keys[e.key] = false;
        };
        
        document.addEventListener('keydown', this.keydownHandler);
        document.addEventListener('keyup', this.keyupHandler);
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
        // Player paddle movement
        if (this.keys['ArrowUp'] && this.paddle.y > 0) {
            this.paddle.y -= this.paddle.speed;
        }
        if (this.keys['ArrowDown'] && this.paddle.y < this.canvas.height - this.paddle.height) {
            this.paddle.y += this.paddle.speed;
        }
        
        // Computer AI - follows the ball
        const computerCenter = this.computerPaddle.y + this.computerPaddle.height / 2;
        if (computerCenter < this.ball.y - 35) {
            this.computerPaddle.y += this.computerPaddle.speed;
        } else if (computerCenter > this.ball.y + 35) {
            this.computerPaddle.y -= this.computerPaddle.speed;
        }
        
        // Keep computer paddle in bounds
        if (this.computerPaddle.y < 0) this.computerPaddle.y = 0;
        if (this.computerPaddle.y > this.canvas.height - this.computerPaddle.height) {
            this.computerPaddle.y = this.canvas.height - this.computerPaddle.height;
        }
        
        // Ball movement
        this.ball.x += this.ball.speedX;
        this.ball.y += this.ball.speedY;
        
        // Top and bottom wall collision
        if (this.ball.y - this.ball.radius < 0 || this.ball.y + this.ball.radius > this.canvas.height) {
            this.ball.speedY *= -1;
        }
        
        // Player paddle collision
        if (this.ball.x - this.ball.radius < this.paddle.x + this.paddle.width &&
            this.ball.y > this.paddle.y &&
            this.ball.y < this.paddle.y + this.paddle.height &&
            this.ball.speedX < 0) {
            this.ball.speedX *= -1.1;
            const hitPos = (this.ball.y - this.paddle.y) / this.paddle.height;
            this.ball.speedY = (hitPos - 0.5) * 10;
        }
        
        // Computer paddle collision
        if (this.ball.x + this.ball.radius > this.computerPaddle.x &&
            this.ball.y > this.computerPaddle.y &&
            this.ball.y < this.computerPaddle.y + this.computerPaddle.height &&
            this.ball.speedX > 0) {
            this.ball.speedX *= -1.1;
            const hitPos = (this.ball.y - this.computerPaddle.y) / this.computerPaddle.height;
            this.ball.speedY = (hitPos - 0.5) * 10;
        }
        
        // Score points
        if (this.ball.x + this.ball.radius < 0) {
            this.computerScore++;
            if (this.computerScore >= 5) {
                this.endGame();
                return;
            }
            this.resetBall();
        }
        
        if (this.ball.x - this.ball.radius > this.canvas.width) {
            this.score += 10;
            this.scoreCallback(this.score);
            this.resetBall();
        }
    }
    
    resetBall() {
        this.ball.x = this.canvas.width / 2;
        this.ball.y = this.canvas.height / 2;
        this.ball.speedX = (Math.random() > 0.5 ? 1 : -1) * 5;
        this.ball.speedY = (Math.random() - 0.5) * 6;
    }
    
    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw center line
        this.ctx.strokeStyle = '#444';
        this.ctx.setLineDash([5, 5]);
        this.ctx.beginPath();
        this.ctx.moveTo(this.canvas.width / 2, 0);
        this.ctx.lineTo(this.canvas.width / 2, this.canvas.height);
        this.ctx.stroke();
        this.ctx.setLineDash([]);
        
        // Draw paddles
        this.ctx.fillStyle = '#00ff00';
        this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height);
        this.ctx.fillRect(this.computerPaddle.x, this.computerPaddle.y, 
                         this.computerPaddle.width, this.computerPaddle.height);
        
        // Draw ball
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = '#fff';
        this.ctx.fill();
        this.ctx.closePath();
        
        // Draw scores
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '30px Arial';
        this.ctx.fillText(this.score / 10, this.canvas.width / 4, 50);
        this.ctx.fillText(this.computerScore, 3 * this.canvas.width / 4, 50);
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
    }
}
