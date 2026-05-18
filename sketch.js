let cols = 101; 
let rows = 101; 
let tileSize = 7; 
let grid = [];
let player, goal;
let enemies = []; 
let bullets = []; 
let gameState = "PLAYING";
let viewDistance = 10; 
let lastDir = { dx: 0, dy: 1 }; 

function setup() {
  createCanvas(cols * tileSize, rows * tileSize);
  generateNewMaze();
}

function draw() {
  background(5); 

  // 1. 只繪製玩家周圍的區域 (效能優化)
  let startCol = max(0, floor(player.x - viewDistance));
  let endCol = min(cols, ceil(player.x + viewDistance));
  let startRow = max(0, floor(player.y - viewDistance));
  let endRow = min(rows, ceil(player.y + viewDistance));

  for (let i = startRow; i < endRow; i++) {
    for (let j = startCol; j < endCol; j++) {
      let d = dist(player.x, player.y, j, i);
      if (d < viewDistance) {
        let brightness = map(d, 0, viewDistance, 255, 0);
        if (grid[i][j] === 1) fill(35, 35, 45, brightness);
        else if (i === goal.y && j === goal.x) fill(0, 255, 0, brightness);
        else fill(230, brightness);
        noStroke();
        rect(j * tileSize, i * tileSize, tileSize, tileSize);
      }
    }
  }

  // 終點提示微光
  let distToGoal = dist(player.x, player.y, goal.x, goal.y);
  if (distToGoal >= viewDistance) {
    fill(0, 255, 0, 30);
    rect(goal.x * tileSize, goal.y * tileSize, tileSize, tileSize);
  }

  if (gameState === "PLAYING") {
    updateBullets();
    updateEnemies();
  }

  drawBullets();
  drawEnemies();
  drawPlayer();

  if (gameState === "WIN") showOverlay("👑 傳奇獵手！按 R 重啟");
  if (gameState === "LOSE") showOverlay("💀 被小怪吞噬了... 按 R 重試");
}

// --- 嚴格的移動檢查函式 ---
function canPass(nx, ny) {
  // 檢查是否超出地圖邊界
  if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) return false;
  // 檢查該座標是否為牆壁 (1 為牆)
  return grid[ny][nx] === 0 || grid[ny][nx] === 2;
}

// --- 小怪 AI：嚴格防穿牆 ---
function updateEnemies() {
  if (frameCount % 8 === 0) { 
    for (let en of enemies) {
      let nextX = en.x + en.dx;
      let nextY = en.y + en.dy;

      // 如果前方是牆，或隨機機率決定換向
      if (!canPass(nextX, nextY) || random(1) < 0.15) {
        let dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
        let possibleDirs = dirs.filter(d => canPass(en.x + d[0], en.y + d[1]));
        
        if (possibleDirs.length > 0) {
          let newDir = random(possibleDirs);
          en.dx = newDir[0];
          en.dy = newDir[1];
        }
      }

      // 再次確認下一步是否合法才進行座標更新
      if (canPass(en.x + en.dx, en.y + en.dy)) {
        en.x += en.dx;
        en.y += en.dy;
      }

      // 碰撞偵測
      if (en.x === player.x && en.y === player.y) {
        gameState = "LOSE";
      }
    }
  }
}

function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    let b = bullets[i];
    b.x += b.vx * 0.4;
    b.y += b.vy * 0.4;
    let gx = floor(b.x), gy = floor(b.y);
    
    if (gy < 0 || gy >= rows || gx < 0 || gx >= cols || grid[gy][gx] === 1) {
      bullets.splice(i, 1); continue;
    }
    
    for (let j = enemies.length - 1; j >= 0; j--) {
      let en = enemies[j];
      if (dist(b.x, b.y, en.x, en.y) < 1.0) {
        enemies.splice(j, 1); bullets.splice(i, 1); break;
      }
    }
  }
}

// --- 其餘繪製與生成邏輯 ---

function drawBullets() {
  fill(255, 255, 0);
  for (let b of bullets) {
    if (dist(player.x, player.y, b.x, b.y) < viewDistance) {
      ellipse(b.x * tileSize + tileSize/2, b.y * tileSize + tileSize/2, 4);
    }
  }
}

function drawEnemies() {
  for (let en of enemies) {
    let d = dist(player.x, player.y, en.x, en.y);
    if (d < viewDistance) {
      fill(255, 0, 0, map(d, 0, viewDistance, 255, 0));
      rect(en.x * tileSize, en.y * tileSize, tileSize, tileSize);
    }
  }
}

function generateNewMaze() {
  grid = Array.from({ length: rows }, () => Array(cols).fill(1));
  carvePassage(1, 1);
  player = { x: 1, y: 1 };
  bullets = [];
  
  let potentialGoal;
  do {
    potentialGoal = { x: floor(random(1, cols-1)), y: floor(random(1, rows-1)) };
  } while (grid[potentialGoal.y][potentialGoal.x] !== 0 || dist(potentialGoal.x, potentialGoal.y, player.x, player.y) < 60);
  goal = potentialGoal;

  enemies = [];
  while (enemies.length < 20) {
    let ex = floor(random(cols)), ey = floor(random(rows));
    if (grid[ey][ex] === 0 && dist(ex, ey, player.x, player.y) > 30) {
      enemies.push({ x: ex, y: ey, dx: 1, dy: 0 });
    }
  }
  gameState = "PLAYING";
}

function carvePassage(cx, cy) {
  grid[cy][cx] = 0;
  let dirs = [[0, -2], [0, 2], [-2, 0], [2, 0]].sort(() => Math.random() - 0.5);
  for (let [dx, dy] of dirs) {
    let nx = cx + dx, ny = cy + dy;
    if (nx > 0 && nx < cols - 1 && ny > 0 && ny < rows - 1 && grid[ny][nx] === 1) {
      grid[cy + dy / 2][cx + dx / 2] = 0;
      carvePassage(nx, ny);
    }
  }
}

function drawPlayer() {
  fill(0, 255, 255);
  rect(player.x * tileSize, player.y * tileSize, tileSize, tileSize);
}

function keyPressed() {
  if (key === 'r' || key === 'R') generateNewMaze();
  if (gameState !== "PLAYING") return;

  let nx = player.x, ny = player.y;
  if (keyCode === UP_ARROW || key === 'w') { ny--; lastDir = {dx: 0, dy: -1}; }
  else if (keyCode === DOWN_ARROW || key === 's') { ny++; lastDir = {dx: 0, dy: 1}; }
  else if (keyCode === LEFT_ARROW || key === 'a') { nx--; lastDir = {dx: -1, dy: 0}; }
  else if (keyCode === RIGHT_ARROW || key === 'd') { nx++; lastDir = {dx: 1, dy: 0}; }
  
  if (key === '1') {
    bullets.push({ x: player.x, y: player.y, vx: lastDir.dx, vy: lastDir.dy });
  }

  if (canPass(nx, ny)) {
    player.x = nx; player.y = ny;
    if (player.x === goal.x && player.y === goal.y) gameState = "WIN";
  }
  return false; 
}

function showOverlay(txt) {
  fill(0, 230); rect(0, 0, width, height);
  fill(255); textAlign(CENTER, CENTER); textSize(30);
  text(txt, width / 2, height / 2);
}