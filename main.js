// Main controller for the game arcade
let currentGame = null;
let gameLoop = null;

// DOM elements
const menu = document.getElementById('menu');
const gameContainer = document.getElementById('game-container');
const gameTitle = document.getElementById('game-title');
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score-display');
const gameOverScreen = document.getElementById('game-over');
const finalScoreDisplay = document.getElementById('final-score');
const backBtn = document.getElementById('back-btn');
const restartBtn = document.getElementById('restart-btn');
const menuBtn = document.getElementById('menu-btn');
const gameControls = document.getElementById('game-controls');

// Game instances
const games = {
    snake: null,
    pong: null,
    breakout: null,
    tetris: null,
    invaders: null
};

// Initialize event listeners
function init() {
    // Game card click handlers
    document.querySelectorAll('.game-card').forEach(card => {
        card.addEventListener('click', () => {
            const gameName = card.dataset.game;
            startGame(gameName);
        });
    });

    // Back to menu button
    backBtn.addEventListener('click', showMenu);

    // Restart button
    restartBtn.addEventListener('click', () => {
        gameOverScreen.classList.add('hidden');
        if (currentGame) {
            startGame(currentGame);
        }
    });

    // Menu button from game over screen
    menuBtn.addEventListener('click', () => {
        gameOverScreen.classList.add('hidden');
        showMenu();
    });
}

// Start a specific game
function startGame(gameName) {
    currentGame = gameName;
    menu.classList.add('hidden');
    gameContainer.classList.remove('hidden');
    gameOverScreen.classList.add('hidden');

    // Set game title
    gameTitle.textContent = gameName.charAt(0).toUpperCase() + gameName.slice(1);

    // Stop any existing game loop
    if (gameLoop) {
        cancelAnimationFrame(gameLoop);
    }

    // Clean up existing instance of this game (e.g., when restarting)
    if (games[gameName] && typeof games[gameName].cleanup === 'function') {
        games[gameName].cleanup();
        games[gameName] = null;
    }

    // Initialize and start the selected game
    switch(gameName) {
        case 'snake':
            games.snake = new SnakeGame(canvas, ctx, updateScore, handleGameOver);
            games.snake.start();
            gameControls.innerHTML = '<p>Use Arrow Keys to move the snake</p>';
            break;
        case 'pong':
            games.pong = new PongGame(canvas, ctx, updateScore, handleGameOver);
            games.pong.start();
            gameControls.innerHTML = '<p>Use Arrow Keys (Up/Down) to move the paddle</p>';
            break;
        case 'breakout':
            games.breakout = new BreakoutGame(canvas, ctx, updateScore, handleGameOver);
            games.breakout.start();
            gameControls.innerHTML = '<p>Use Arrow Keys (Left/Right) or Mouse to move the paddle</p>';
            break;
        case 'tetris':
            games.tetris = new TetrisGame(canvas, ctx, updateScore, handleGameOver);
            games.tetris.start();
            gameControls.innerHTML = '<p>Controls: Left/Right to move, Up to rotate, Down to soft drop, Space for hard drop</p>';
            break;
        case 'invaders':
            games.invaders = new SpaceInvadersGame(canvas, ctx, updateScore, handleGameOver);
            games.invaders.start();
            gameControls.innerHTML = '<p>Controls: Left/Right to move, Space to shoot</p>';
            break;
    }
}

// Show main menu
function showMenu() {
    currentGame = null;
    menu.classList.remove('hidden');
    gameContainer.classList.add('hidden');
    
    // Stop any running game
    if (gameLoop) {
        cancelAnimationFrame(gameLoop);
    }
    
    // Clean up game instances
    Object.keys(games).forEach(key => {
        if (games[key] && games[key].cleanup) {
            games[key].cleanup();
        }
        games[key] = null;
    });
}

// Update score display
function updateScore(score) {
    scoreDisplay.textContent = `Score: ${score}`;
}

// Handle game over
function handleGameOver(score) {
    gameOverScreen.classList.remove('hidden');
    finalScoreDisplay.textContent = `Final Score: ${score}`;
}

// Initialize the application
init();
