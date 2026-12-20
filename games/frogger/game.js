/*
 * Frogger Game
 * Pure JavaScript implementation using HTML5 canvas. No external dependencies.
 * Provides keyboard and touch support with polished visual design and smooth animations.
 */

(function() {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // Game configuration
  const NUM_COLS = 12;
  const CELL_SIZE = canvas.width / NUM_COLS;
  const ROW_COUNT = Math.floor(canvas.height / CELL_SIZE);
  const waterRows = [1, 2, 3, 4];
  const roadRows  = [6, 7, 8, 9];
  const safeRows  = [5, 10];
  const finishRow = 0;
  const startRow  = ROW_COUNT - 1;

  // Game state variables
  let logs = [];
  let cars = [];
  let score = 0;
  let lives = 3;
  let playing = false;
  let lastTime = 0;
  let animFrameId = null;
  let level = 1;

  // Frog object (position in pixels and row/col indices)
  let frog = {
    row: startRow,
    col: Math.floor(NUM_COLS / 2),
    x: 0,
    y: 0,
    width: CELL_SIZE,
    height: CELL_SIZE
  };

  // DOM elements
  const startScreen   = document.getElementById('startScreen');
  const gameOverScreen = document.getElementById('gameOverScreen');
  const startButton   = document.getElementById('startButton');
  const restartButton = document.getElementById('restartButton');
  const scoreDisplay  = document.getElementById('scoreDisplay');
  const finalScore    = document.getElementById('finalScore');
  // Touch controls
  const upBtn    = document.getElementById('upButton');
  const downBtn  = document.getElementById('downButton');
  const leftBtn  = document.getElementById('leftButton');
  const rightBtn = document.getElementById('rightButton');

  /**
   * Initialize game by binding event listeners.
   */
  function init() {
    // Position frog at starting location
    resetFrog();
    updateScoreboard();

    // Start/restart buttons
    startButton.addEventListener('click', startGame);
    restartButton.addEventListener('click', startGame);

    // Keyboard controls
    window.addEventListener('keydown', handleKeyDown);

    // Touch controls
    upBtn.addEventListener('touchstart', function(e) { e.preventDefault(); moveFrog(0, -1); }, { passive: false });
    downBtn.addEventListener('touchstart', function(e) { e.preventDefault(); moveFrog(0, 1); }, { passive: false });
    leftBtn.addEventListener('touchstart', function(e) { e.preventDefault(); moveFrog(-1, 0); }, { passive: false });
    rightBtn.addEventListener('touchstart', function(e) { e.preventDefault(); moveFrog(1, 0); }, { passive: false });
    // Also handle mouse clicks on controls for desktop testing
    upBtn.addEventListener('mousedown', () => moveFrog(0, -1));
    downBtn.addEventListener('mousedown', () => moveFrog(0, 1));
    leftBtn.addEventListener('mousedown', () => moveFrog(-1, 0));
    rightBtn.addEventListener('mousedown', () => moveFrog(1, 0));

    // Draw initial board
    renderBackground();
    drawFrog();
  }

  /**
   * Start or restart the game. Initializes obstacles and resets state.
   */
  function startGame() {
    // Reset scores and lives only on new game (if starting from start screen or game over)
    score = 0;
    lives = 3;
    level = 1;
    updateScoreboard();
    resetFrog();
    createLogs();
    createCars();
    // Hide overlays
    startScreen.classList.remove('active');
    gameOverScreen.classList.remove('active');
    playing = true;
    lastTime = performance.now();
    if (animFrameId !== null) {
      cancelAnimationFrame(animFrameId);
    }
    animFrameId = requestAnimationFrame(gameLoop);
  }

  /**
   * Reset frog to starting position.
   */
  function resetFrog() {
    frog.row = startRow;
    frog.col = Math.floor(NUM_COLS / 2);
    frog.x   = frog.col * CELL_SIZE;
    frog.y   = frog.row * CELL_SIZE;
  }

  /**
   * Increase game difficulty by scaling obstacle speeds.
   */
  function increaseDifficulty() {
    level += 1;
    // Increase speeds by 5% each level
    logs.forEach(log => {
      log.speed *= 1.05;
    });
    cars.forEach(car => {
      car.speed *= 1.05;
    });
  }

  /**
   * Create log obstacles for water rows. Each log has a row, position, width and speed.
   */
  function createLogs() {
    logs = [];
    // Row-specific directions: 1 for right, -1 for left
    const directions = {
      1: 1,
      2: -1,
      3: 1,
      4: -1
    };
    // Row-specific speeds in pixels per second
    const speeds = {
      1: 60,
      2: 80,
      3: 70,
      4: 90
    };
    const widthCells = 3;
    waterRows.forEach(row => {
      const count = 3;
      for (let i = 0; i < count; i++) {
        // Starting positions spaced evenly but with random offset
        const base = (i / count) * canvas.width;
        const offset = Math.random() * (canvas.width / count);
        const xPos = (base + offset) % canvas.width;
        logs.push({
          row: row,
          x: xPos,
          width: widthCells * CELL_SIZE,
          speed: speeds[row] * directions[row],
          direction: directions[row]
        });
      }
    });
  }

  /**
   * Create car obstacles for road rows. Each car has a row, position, width and speed.
   */
  function createCars() {
    cars = [];
    const directions = {
      6: -1,
      7: 1,
      8: -1,
      9: 1
    };
    const speeds = {
      6: 50,
      7: 30,
      8: 20,
      9: 140
    };
    const widthCells = 2;
    roadRows.forEach(row => {
      const count = 3;
      for (let i = 0; i < count; i++) {
        const base = (i / count) * canvas.width;
        const offset = Math.random() * (canvas.width / count);
        const xPos = (base + offset) % canvas.width;
        cars.push({
          row: row,
          x: xPos,
          width: widthCells * CELL_SIZE,
          speed: speeds[row] * directions[row],
          direction: directions[row]
        });
      }
    });
  }

  /**
   * Main game loop. Updates and renders the game each frame.
   * @param {DOMHighResTimeStamp} timestamp
   */
  function gameLoop(timestamp) {
    if (!playing) return;
    const dt = (timestamp - lastTime) / 1000; // delta time in seconds
    lastTime = timestamp;
    update(dt);
    render();
    animFrameId = requestAnimationFrame(gameLoop);
  }

  /**
   * Update positions of obstacles and check for collisions.
   * @param {number} dt Delta time in seconds
   */
  function update(dt) {
    // Move logs
    logs.forEach(log => {
      log.x += log.speed * dt;
      const totalWidth = canvas.width + log.width;
      // Wrap around when off screen
      if (log.speed > 0) {
        if (log.x > canvas.width) {
          log.x -= totalWidth;
        }
      } else {
        if (log.x + log.width < 0) {
          log.x += totalWidth;
        }
      }
    });
    // Move cars
    cars.forEach(car => {
      car.x += car.speed * dt;
      const totalWidth = canvas.width + car.width;
      if (car.speed > 0) {
        if (car.x > canvas.width) {
          car.x -= totalWidth;
        }
      } else {
        if (car.x + car.width < 0) {
          car.x += totalWidth;
        }
      }
    });
    // Handle frog interactions
    // If frog is on water row, check if it is on a log
    if (waterRows.includes(frog.row)) {
      let onLog = false;
      for (const log of logs) {
        if (log.row === frog.row) {
          // Check horizontal overlap between frog and log
          if (frog.x + frog.width > log.x && frog.x < log.x + log.width) {
            onLog = true;
            // Move frog with the log
            frog.x += log.speed * dt;
            break;
          }
        }
      }
      if (!onLog) {
        loseLife();
        return;
      } else {
        // Snap frog back to grid column and clamp within bounds
        if (frog.x < 0 || frog.x + frog.width > canvas.width) {
          loseLife();
          return;
        }
        // Align frog to closest column after riding on log
        const newCol = Math.floor((frog.x + CELL_SIZE / 2) / CELL_SIZE);
        frog.col = Math.max(0, Math.min(NUM_COLS - 1, newCol));
        frog.x = frog.col * CELL_SIZE;
      }
    }
    // If frog is on road row, check for car collision
    if (roadRows.includes(frog.row)) {
      for (const car of cars) {
        if (car.row === frog.row) {
          if (frog.x + frog.width > car.x && frog.x < car.x + car.width) {
            loseLife();
            return;
          }
        }
      }
    }
    // Check if frog reached finish row
    if (frog.row === finishRow) {
      score += 1;
      updateScoreboard();
      resetFrog();
      increaseDifficulty();
    }
  }

  /**
   * Lose one life. If no lives remain, end the game.
   */
  function loseLife() {
    lives -= 1;
    if (lives <= 0) {
      lives = 0;
      updateScoreboard();
      endGame();
    } else {
      updateScoreboard();
      resetFrog();
    }
  }

  /**
   * End the current game and show the game-over overlay.
   */
  function endGame() {
    playing = false;
    cancelAnimationFrame(animFrameId);
    finalScore.textContent = `Score: ${score}`;
    gameOverScreen.classList.add('active');
  }

  /**
   * Handle keydown events for arrow keys.
   * @param {KeyboardEvent} e
   */
  function handleKeyDown(e) {
    // Prevent default scrolling behaviour for arrow keys
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
    }
    if (!playing) return;
    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        moveFrog(0, -1);
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        moveFrog(0, 1);
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        moveFrog(-1, 0);
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        moveFrog(1, 0);
        break;
    }
  }

  /**
   * Move the frog in grid units.
   * @param {number} dx Horizontal movement (-1, 0, 1)
   * @param {number} dy Vertical movement (-1, 0, 1)
   */
  function moveFrog(dx, dy) {
    const newRow = frog.row + dy;
    const newCol = frog.col + dx;
    // Stay within bounds
    if (newRow < 0 || newRow > startRow) return;
    if (newCol < 0 || newCol >= NUM_COLS) return;
    frog.row = newRow;
    frog.col = newCol;
    frog.x   = frog.col * CELL_SIZE;
    frog.y   = frog.row * CELL_SIZE;
  }

  /**
   * Update the score and lives display.
   */
  function updateScoreboard() {
    scoreDisplay.textContent = `Score: ${score}\u00A0\u00A0Lives: ${lives}`;
  }

  /**
   * Render the entire game: background, obstacles, frog, etc.
   */
  function render() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Draw background stripes (rows)
    renderBackground();
    // Draw logs
    logs.forEach(log => {
      drawLog(log);
    });
    // Draw cars
    cars.forEach(car => {
      drawCar(car);
    });
    // Draw frog on top
    drawFrog();
  }

  /**
   * Draw each row with different colours depending on its type.
   */
  function renderBackground(){
    for(let r=0;r<ROW_COUNT;r++){
      const y=r*CELL_SIZE,water=waterRows.includes(r),road=roadRows.includes(r);
      const g=ctx.createLinearGradient(0,y,0,y+CELL_SIZE);
      g.addColorStop(0,water?'#275c75':road?'#424c54':r===finishRow?'#8c7853':'#537e48');
      g.addColorStop(1,water?'#12384d':road?'#303943':r===finishRow?'#655336':'#345c38');
      ctx.fillStyle=g;ctx.fillRect(0,y,canvas.width,CELL_SIZE);
      if(road){
        ctx.strokeStyle='#b3a78b90';ctx.lineWidth=2;ctx.setLineDash([18,18]);ctx.beginPath();ctx.moveTo(0,y+CELL_SIZE-3);ctx.lineTo(canvas.width,y+CELL_SIZE-3);ctx.stroke();ctx.setLineDash([]);
        for(let x=8;x<canvas.width;x+=31){ctx.fillStyle='#ffffff08';ctx.fillRect(x,y+13,14,2);}
      }else if(water){
        ctx.strokeStyle='#a7d3d340';ctx.lineWidth=1;
        for(let x=0;x<canvas.width;x+=55){let xx=x+(r*17)%30;ctx.beginPath();ctx.moveTo(xx,y+12);ctx.quadraticCurveTo(xx+13,y+7,xx+30,y+12);ctx.stroke();}
      }else{
        for(let x=0;x<canvas.width;x+=19){let xx=x+(r*13)%14;ctx.strokeStyle='#8caf6855';ctx.beginPath();ctx.moveTo(xx,y+CELL_SIZE*.65);ctx.lineTo(xx+3,y+CELL_SIZE*.45);ctx.stroke();}
      }
    }
  }
  function drawLog(log){
    const y=log.row*CELL_SIZE+6,h=CELL_SIZE-12,x=log.x,w=log.width;
    ctx.save();ctx.shadowColor='#0008';ctx.shadowBlur=5;let gr=ctx.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'#ab8656');gr.addColorStop(.5,'#815a35');gr.addColorStop(1,'#4b3225');ctx.fillStyle=gr;ctx.beginPath();ctx.roundRect(x,y,w,h,8);ctx.fill();ctx.shadowBlur=0;
    for(let j=1;j<5;j++){ctx.strokeStyle=j%2?'#c79d6d70':'#3e2a2066';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+8,y+h*j/5);ctx.quadraticCurveTo(x+w*.6,y+h*j/5+3,x+w-8,y+h*j/5);ctx.stroke();}
    ctx.fillStyle='#caa06a';ctx.beginPath();ctx.ellipse(x+6,y+h/2,5,h*.43,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawCar(car){
    const x=car.x,y=car.row*CELL_SIZE+8,w=car.width,h=CELL_SIZE-16,colors=['#bd5d60','#7ab0c7','#dbbb76','#a68fb8'],col=colors[car.row%4];ctx.save();
    ctx.fillStyle='#111820';for(let p of [x+7,x+w-15])for(let q of [y-2,y+h-4]){ctx.beginPath();ctx.roundRect(p,q,10,7,3);ctx.fill();}
    ctx.shadowColor='#10182099';ctx.shadowBlur=5;let gr=ctx.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'#f0dcd4');gr.addColorStop(.25,col);gr.addColorStop(1,'#394455');ctx.fillStyle=gr;
    ctx.beginPath();ctx.roundRect(x,y,w,h,8);ctx.fill();ctx.shadowBlur=0;
    ctx.fillStyle='#243b4c';ctx.beginPath();ctx.roundRect(x+w*.28,y+4,w*.45,h-8,5);ctx.fill();ctx.fillStyle='#93bbcf';ctx.fillRect(x+w*.31,y+7,w*.07,h-14);ctx.fillRect(x+w*.62,y+7,w*.07,h-14);
    ctx.fillStyle='#ffe6a1';ctx.fillRect(x+w-5,y+5,3,6);ctx.fillRect(x+w-5,y+h-11,3,6);ctx.fillStyle='#9e3449';ctx.fillRect(x+2,y+4,3,7);ctx.fillRect(x+2,y+h-11,3,7);ctx.restore();
  }
  function drawFrog(){
    const x=frog.x+CELL_SIZE/2,y=frog.y+CELL_SIZE/2,r=CELL_SIZE*.39;ctx.save();ctx.translate(x,y);
    ctx.shadowColor='#16281c99';ctx.shadowBlur=5;
    ctx.strokeStyle='#6eab58';ctx.lineWidth=r*.42;ctx.lineCap='round';for(let side of [-1,1]){ctx.beginPath();ctx.moveTo(side*r*.5,r*.1);ctx.lineTo(side*r*.95,r*.65);ctx.lineTo(side*r*.55,r*.92);ctx.stroke();ctx.beginPath();ctx.moveTo(side*r*.5,-r*.1);ctx.lineTo(side*r*.94,-r*.5);ctx.stroke();}
    const gr=ctx.createRadialGradient(-r*.3,-r*.3,0,0,0,r);gr.addColorStop(0,'#c2e890');gr.addColorStop(.65,'#6ca850');gr.addColorStop(1,'#356b3c');ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(0,0,r*.75,r,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    for(let side of [-1,1]){ctx.fillStyle='#bbd98a';ctx.beginPath();ctx.arc(side*r*.45,-r*.68,r*.29,0,Math.PI*2);ctx.fill();ctx.fillStyle='#344b31';ctx.beginPath();ctx.ellipse(side*r*.45,-r*.70,r*.17,r*.1,0,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }
  // Polyfill for roundRect if not supported (added in Canvas 5.2). Use simple rect instead.
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, width, height, radius) {
      this.rect(x, y, width, height);
    };
  }

  // Initialize game when DOM is ready
  window.addEventListener('load', init);
})();
