// Breakout-style game (vanilla JS)
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// HUD
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const startBtn = document.getElementById('startBtn');

// Game state and dynamic size
let CANVAS_W = canvas.width;
let CANVAS_H = canvas.height;
let game;

function resetGame() {
  // ensure we use current canvas display size for physics
  CANVAS_W = canvas.width;
  CANVAS_H = canvas.height;

  game = {
    running: false,
    score: 0,
    lives: 3,
    paddle: {w: Math.min(140, CANVAS_W * 0.14), h:14, x:(CANVAS_W-110)/2, y: CANVAS_H - 40, speed: Math.max(5, Math.round(CANVAS_W/140))},
    ball: {x: CANVAS_W/2, y: CANVAS_H/2, r:Math.max(6, Math.round(CANVAS_W/120)), speed: Math.max(4, CANVAS_W/180), dx: 0, dy: 0},
    bricks: [],
    rows: 5,
    cols: 9,
    brickGap: Math.max(6, Math.round(CANVAS_W/120)),
    brickTop: Math.max(40, Math.round(CANVAS_H*0.08))
  };

  // Create bricks
  const brickWidth = Math.floor((CANVAS_W - (game.cols+1)*game.brickGap) / game.cols);
  const brickHeight = Math.max(14, Math.round(CANVAS_H*0.035));
  for (let r=0;r<game.rows;r++){
    for (let c=0;c<game.cols;c++){
      const bx = game.brickGap + c*(brickWidth+game.brickGap);
      const by = game.brickTop + r*(brickHeight+game.brickGap);
      game.bricks.push({x:bx,y:by,w:brickWidth,h:brickHeight,alive:true, hp: 1 + Math.floor(r/2)});
    }
  }

  // place ball above paddle
  game.ball.x = CANVAS_W/2;
  game.ball.y = game.paddle.y - 20;
  game.ball.dx = 0;
  game.ball.dy = 0;

  updateHUD();
}

// Make canvas responsive: fit to container width while preserving native aspect ratio
function resizeCanvas(){
  const containerWidth = Math.min(document.querySelector('.container').clientWidth, 960);
  // maintain original aspect ratio from markup (800x500)
  const aspect = 800/500;
  const targetW = Math.floor(containerWidth);
  const targetH = Math.floor(targetW / aspect);
  canvas.style.width = targetW + 'px';
  canvas.style.height = targetH + 'px';
  // set actual drawing buffer size to match displayed size for crisp rendering
  canvas.width = targetW;
  canvas.height = targetH;
  CANVAS_W = canvas.width;
  CANVAS_H = canvas.height;
}

window.addEventListener('resize', ()=>{
  resizeCanvas();
  // re-create layout based on new size
  resetGame();
});

// initial resize to ensure sizes match CSS/display
resizeCanvas();

function updateHUD(){
  scoreEl.textContent = game.score;
  livesEl.textContent = game.lives;
}

function start(){
  if (!game) resetGame();
  game.running = true;
  // give the ball an initial velocity if stationary
  if (game.ball.dx === 0 && game.ball.dy === 0){
    const angle = (Math.random()*Math.PI/3) - (Math.PI/6); // -30 to 30 degrees
    game.ball.dx = game.ball.speed * Math.sin(angle);
    game.ball.dy = -Math.abs(game.ball.speed * Math.cos(angle));
  }
}

function gameOver(win=false){
  game.running = false;
  const msg = win ? `You Win! Score: ${game.score}` : `Game Over - Score: ${game.score}`;
  setTimeout(()=>{
    alert(msg);
  }, 50);
}

// Input
const keys = {};
window.addEventListener('keydown', e=>{keys[e.key]=true});
window.addEventListener('keyup', e=>{keys[e.key]=false});

// Mouse control on canvas
canvas.addEventListener('mousemove', e=>{
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  // Use displayed canvas width for mouse mapping
  game.paddle.x = Math.max(0, Math.min(CANVAS_W - game.paddle.w, mx - game.paddle.w/2));
});
canvas.addEventListener('click', ()=>{
  if (!game.running) start();
});

startBtn.addEventListener('click', ()=>{
  resetGame();
  start();
});

function update(){
  if (!game) return;
  if (!game.running) return;

  // Paddle movement
  if (keys['ArrowLeft'] || keys['a'] || keys['A']){
    game.paddle.x -= game.paddle.speed;
  } else if (keys['ArrowRight'] || keys['d'] || keys['D']){
    game.paddle.x += game.paddle.speed;
  }
  // clamp
  game.paddle.x = Math.max(0, Math.min(CANVAS_W - game.paddle.w, game.paddle.x));

  // Ball physics
  game.ball.x += game.ball.dx;
  game.ball.y += game.ball.dy;

  // Wall collisions
  if (game.ball.x - game.ball.r <= 0){ game.ball.x = game.ball.r; game.ball.dx *= -1; }
  if (game.ball.x + game.ball.r >= CANVAS_W){ game.ball.x = CANVAS_W - game.ball.r; game.ball.dx *= -1; }
  if (game.ball.y - game.ball.r <= 0){ game.ball.y = game.ball.r; game.ball.dy *= -1; }

  // Paddle collision
  if (game.ball.y + game.ball.r >= game.paddle.y &&
      game.ball.y + game.ball.r <= game.paddle.y + game.paddle.h &&
      game.ball.x >= game.paddle.x &&
      game.ball.x <= game.paddle.x + game.paddle.w){
    // reflect based on hit point
    const rel = (game.ball.x - (game.paddle.x + game.paddle.w/2)) / (game.paddle.w/2);
    const maxBounce = Math.PI/3; // 60deg
    const angle = rel * maxBounce;
    const speed = Math.sqrt(game.ball.dx*game.ball.dx + game.ball.dy*game.ball.dy);
    game.ball.dx = speed * Math.sin(angle);
    game.ball.dy = -Math.abs(speed * Math.cos(angle));
    game.ball.y = game.paddle.y - game.ball.r - 1;
  }

  // Brick collisions
  for (let b of game.bricks){
    if (!b.alive) continue;
    if (game.ball.x + game.ball.r > b.x &&
        game.ball.x - game.ball.r < b.x + b.w &&
        game.ball.y + game.ball.r > b.y &&
        game.ball.y - game.ball.r < b.y + b.h){
      // simple collision response: reverse Y velocity
      game.ball.dy *= -1;
      b.hp -= 1;
      if (b.hp <= 0){ b.alive = false; game.score += 10; }
      else { game.score += 5; }
      updateHUD();
      break; // only handle one brick per frame
    }
  }

  // Bottom - lose life
  if (game.ball.y - game.ball.r > CANVAS_H){
    game.lives -= 1;
    updateHUD();
    if (game.lives <= 0){
      gameOver(false);
      return;
    }
    // reset ball and paddle (center)
    game.ball.x = CANVAS_W/2;
    game.ball.y = game.paddle.y - 20;
    game.ball.dx = 0;
    game.ball.dy = 0;
    game.paddle.x = (CANVAS_W - game.paddle.w)/2;
    game.running = false;
  }

  // Win check
  if (game.bricks.every(b=>!b.alive)){
    gameOver(true);
  }
}

function draw(){
  // clear
  ctx.clearRect(0,0,CANVAS_W,CANVAS_H);

  // bricks
  for (let b of game.bricks){
    if (!b.alive) continue;
    const hue = 200 - (b.hp*30);
    ctx.fillStyle = `hsl(${hue} 80% 50%)`;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    // inner
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(b.x+4, b.y+4, b.w-8, b.h-8);
  }

  // paddle
  ctx.fillStyle = '#10b981';
  roundRect(ctx, game.paddle.x, game.paddle.y, game.paddle.w, game.paddle.h, 6);
  ctx.fill();

  // ball
  ctx.beginPath();
  ctx.fillStyle = '#f8fafc';
  ctx.arc(game.ball.x, game.ball.y, game.ball.r, 0, Math.PI*2);
  ctx.fill();

  // debug: draw lives/score inside canvas if desired
}

function roundRect(ctx, x, y, w, h, r){
  const radius = Math.min(r, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
}

// Main loop
function loop(){
  update();
  draw();
  requestAnimationFrame(loop);
}

resetGame();
loop();
