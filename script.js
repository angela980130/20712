/* script.js */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreDisplay = document.getElementById('score-display');
const gameOverMessage = document.getElementById('game-over-message');
const finalScoreSpan = document.getElementById('final-score');
const restartButton = document.getElementById('restart-button');

// Game variables
let playerCar;
let road;
let obstacles = [];
let score = 0;
let gameSpeed = 5; 
let gameOver = false;
let animationFrameId;
let lastSpeedIncreaseTime = 0;
let lastTime = 0;

// Layout properties - Ensure enough room for road while keeping decorations safe
const SIDE_WIDTH = 50; 
const ROAD_WIDTH = canvas.width - (SIDE_WIDTH * 2);

// Player Car properties
const PLAYER_WIDTH = 40;
const PLAYER_HEIGHT = 70;

// Road properties
const ROAD_COLOR = '#444';
const GRASS_COLOR = '#27ae60'; // Darker green for depth
const LANE_MARKER_WIDTH = 8;
const LANE_MARKER_HEIGHT = 50;
const LANE_MARKER_COLOR = 'rgba(255, 255, 255, 0.8)';
const NUM_LANES = 3;

// Obstacle properties
const OBSTACLE_WIDTH = 60;
const OBSTACLE_HEIGHT = 60;
const OBSTACLE_SPAWN_INTERVAL = 1000;
let lastObstacleSpawnTime = 0;

// Image Generation with 3D effects
function createCarImage(color) {
    const svg = `
    <svg width="40" height="70" viewBox="0 0 40 70" xmlns="http://www.w3.org/2000/svg">
        <!-- Main Body with Gradient-like effect -->
        <rect x="5" y="5" width="30" height="60" rx="8" fill="${color}" />
        <rect x="5" y="5" width="15" height="60" rx="8" fill="rgba(255,255,255,0.2)" /> <!-- Highlight -->
        
        <!-- Cockpit -->
        <rect x="10" y="20" width="20" height="15" rx="4" fill="#2c3e50" />
        <rect x="12" y="22" width="16" height="10" rx="2" fill="#34495e" />
        
        <!-- Details -->
        <rect x="8" y="7" width="6" height="4" rx="2" fill="#f1c40f" />
        <rect x="26" y="7" width="6" height="4" rx="2" fill="#f1c40f" />
        
        <!-- Wheels -->
        <rect x="2" y="12" width="4" height="12" rx="2" fill="#1a1a1a" />
        <rect x="34" y="12" width="4" height="12" rx="2" fill="#1a1a1a" />
        <rect x="2" y="46" width="4" height="12" rx="2" fill="#1a1a1a" />
        <rect x="34" y="46" width="4" height="12" rx="2" fill="#1a1a1a" />
    </svg>`;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return img;
}

function createAnimalImage(type) {
    let content = '';
    if (type === 'cat') {
        content = `<circle cx="20" cy="25" r="12" fill="#f39c12"/><circle cx="20" cy="25" r="12" fill="url(#grad1)"/><polygon points="10,18 15,5 20,18" fill="#d35400"/><polygon points="30,18 25,5 20,18" fill="#d35400"/><circle cx="16" cy="23" r="1.5" fill="black"/><circle cx="24" cy="23" r="1.5" fill="black"/>`;
    } else if (type === 'dog') {
        content = `<circle cx="20" cy="25" r="12" fill="#e67e22"/><rect x="8" y="15" width="6" height="14" rx="3" fill="#a04000"/><rect x="26" y="15" width="6" height="14" rx="3" fill="#a04000"/><circle cx="16" cy="23" r="1.5" fill="black"/><circle cx="24" cy="23" r="1.5" fill="black"/>`;
    } else if (type === 'rabbit') {
        content = `<circle cx="20" cy="28" r="10" fill="#ecf0f1"/><ellipse cx="16" cy="12" rx="3" ry="10" fill="#bdc3c7"/><ellipse cx="24" cy="12" rx="3" ry="10" fill="#bdc3c7"/><circle cx="17" cy="26" r="1.5" fill="black"/><circle cx="23" cy="26" r="1.5" fill="black"/>`;
    } else if (type === 'pig') {
        content = `<circle cx="20" cy="25" r="13" fill="#ff9ff3"/><ellipse cx="20" cy="28" rx="4" ry="3" fill="#f368e0"/><circle cx="16" cy="22" r="1.5" fill="black"/><circle cx="24" cy="22" r="1.5" fill="black"/>`;
    }
    const svg = `<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
        <defs><radialGradient id="grad1" cx="50%" cy="50%" r="50%" fx="50%" fy="50%"><stop offset="0%" style="stop-color:rgba(255,255,255,0.3);stop-opacity:1" /><stop offset="100%" style="stop-color:rgba(0,0,0,0);stop-opacity:1" /></radialGradient></defs>
        ${content}
    </svg>`;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return img;
}

function createDecorationImage(type) {
    let content = '';
    if (type === 'tree') {
        // 3D Pine Tree with shadow and layers
        content = `
            <ellipse cx="22" cy="35" rx="10" ry="4" fill="rgba(0,0,0,0.2)" /> <!-- Shadow -->
            <rect x="17" y="28" width="6" height="8" fill="#5d4037" /> <!-- Trunk -->
            <polygon points="5,30 20,5 35,30" fill="#1b5e20" /> <!-- Bottom Tier -->
            <polygon points="5,30 20,30 20,5" fill="#144316" /> <!-- Bottom Tier Shadow Side -->
            <polygon points="8,20 20,0 32,20" fill="#2e7d32" /> <!-- Top Tier -->
            <polygon points="8,20 20,20 20,0" fill="#245d26" /> <!-- Top Tier Shadow Side -->`;
    } else if (type === 'flower') {
        // 3D Flower with depth
        content = `
            <circle cx="22" cy="34" r="5" fill="rgba(0,0,0,0.2)" /> <!-- Shadow -->
            <rect x="19" y="30" width="2" height="6" fill="#2e7d32" /> <!-- Stem -->
            <circle cx="20" cy="25" r="8" fill="#c62828" /> <!-- Petals -->
            <circle cx="20" cy="25" r="3" fill="#fbc02d" /> <!-- Center -->
            <path d="M20,17 A8,8 0 0,1 28,25 L20,25 Z" fill="rgba(0,0,0,0.1)" /> <!-- Depth petal -->`;
    }
    const svg = `<svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return img;
}

const playerCarImg = createCarImage('#e74c3c');
const animalImgs = {
    'cat': createAnimalImage('cat'),
    'dog': createAnimalImage('dog'),
    'rabbit': createAnimalImage('rabbit'),
    'pig': createAnimalImage('pig')
};
const decorationImgs = {
    'tree': createDecorationImage('tree'),
    'flower': createDecorationImage('flower')
};
const ANIMAL_TYPES = ['cat', 'dog', 'rabbit', 'pig'];

// Lane logic
const LANE_WIDTH = ROAD_WIDTH / NUM_LANES;
const lanePositions = [];
for (let i = 0; i < NUM_LANES; i++) {
    lanePositions.push(SIDE_WIDTH + i * LANE_WIDTH + LANE_WIDTH / 2 - PLAYER_WIDTH / 2);
}
let currentLane = Math.floor(NUM_LANES / 2);

// Decorations logic (trees and flowers)
let roadDecorations = [];
function initDecorations() {
    roadDecorations = [];
    // Place them precisely on grass, not overlapping road
    for (let y = -40; y < canvas.height + 40; y += 150) {
        roadDecorations.push({ x: 5, y: y, type: 'tree' });
        roadDecorations.push({ x: canvas.width - 45, y: y + 75, type: 'tree' });
        roadDecorations.push({ x: 15, y: y + 80, type: 'flower' });
        roadDecorations.push({ x: canvas.width - 35, y: y + 20, type: 'flower' });
    }
}

// Game initialization
function initGame() {
    playerCar = {
        x: lanePositions[currentLane],
        y: canvas.height - PLAYER_HEIGHT - 20,
        width: PLAYER_WIDTH,
        height: PLAYER_HEIGHT
    };

    road = { yOffset: 0 };
    obstacles = [];
    score = 0;
    gameSpeed = 5;
    gameOver = false;
    scoreDisplay.textContent = `Score: ${score}`;
    gameOverMessage.classList.add('hidden');
    initDecorations();

    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    lastTime = performance.now();
    lastSpeedIncreaseTime = lastTime;
    gameLoop(lastTime);
}

// Draw Shadow function
function drawShadow(x, y, w, h, radius = 5) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(x + w/2, y + h, w/2, radius, 0, 0, Math.PI * 2);
    ctx.fill();
}

// Draw functions
function drawPlayerCar() {
    drawShadow(playerCar.x, playerCar.y, playerCar.width, playerCar.height, 8);
    ctx.drawImage(playerCarImg, playerCar.x, playerCar.y, playerCar.width, playerCar.height);
}

function drawRoad() {
    // Grass
    ctx.fillStyle = GRASS_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Road with subtle texture
    ctx.fillStyle = ROAD_COLOR;
    ctx.fillRect(SIDE_WIDTH, 0, ROAD_WIDTH, canvas.height);
    
    // Side curbs
    ctx.fillStyle = '#999';
    ctx.fillRect(SIDE_WIDTH - 2, 0, 2, canvas.height);
    ctx.fillRect(SIDE_WIDTH + ROAD_WIDTH, 0, 2, canvas.height);

    // Decorations (Trees & Flowers)
    roadDecorations.forEach(dec => {
        ctx.drawImage(decorationImgs[dec.type], dec.x, dec.y, 40, 40);
    });

    // Lane markers
    ctx.fillStyle = LANE_MARKER_COLOR;
    for (let i = 1; i < NUM_LANES; i++) {
        const markerX = SIDE_WIDTH + i * LANE_WIDTH - LANE_MARKER_WIDTH / 2;
        for (let j = 0; j < canvas.height / (LANE_MARKER_HEIGHT * 2) + 2; j++) {
            ctx.fillRect(markerX, (j * LANE_MARKER_HEIGHT * 2 + road.yOffset) % (canvas.height + LANE_MARKER_HEIGHT * 2) - LANE_MARKER_HEIGHT, LANE_MARKER_WIDTH, LANE_MARKER_HEIGHT);
        }
    }
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        drawShadow(obstacle.x, obstacle.y, obstacle.width, obstacle.height, 5);
        const img = animalImgs[obstacle.animalType];
        ctx.drawImage(img, obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    });
}

// Update functions
function updatePlayerCar() {
    const targetX = lanePositions[currentLane];
    const dx = targetX - playerCar.x;
    playerCar.x += dx * 0.2;
}

function updateRoad() {
    road.yOffset = (road.yOffset + gameSpeed) % (LANE_MARKER_HEIGHT * 2);
    roadDecorations.forEach(dec => {
        dec.y += gameSpeed;
        if (dec.y > canvas.height) dec.y = -40; 
    });
}

function updateObstacles(deltaTime) {
    if (Date.now() - lastObstacleSpawnTime > OBSTACLE_SPAWN_INTERVAL / (gameSpeed / 5)) {
        const randomLaneIndex = Math.floor(Math.random() * NUM_LANES);
        const obstacleX = lanePositions[randomLaneIndex] + (PLAYER_WIDTH - OBSTACLE_WIDTH) / 2;
        const animalType = ANIMAL_TYPES[Math.floor(Math.random() * ANIMAL_TYPES.length)];
        obstacles.push({ x: obstacleX, y: -OBSTACLE_HEIGHT, width: OBSTACLE_WIDTH, height: OBSTACLE_HEIGHT, animalType: animalType });
        lastObstacleSpawnTime = Date.now();
    }
    obstacles.forEach((obstacle, index) => {
        obstacle.y += gameSpeed;
        if (obstacle.y > canvas.height) {
            obstacles.splice(index, 1);
            score++;
            scoreDisplay.textContent = `Score: ${score}`;
        }
    });
}

function checkCollision() {
    obstacles.forEach(obstacle => {
        if (playerCar.x < obstacle.x + obstacle.width &&
            playerCar.x + playerCar.width > obstacle.x &&
            playerCar.y < obstacle.y + obstacle.height &&
            playerCar.y + playerCar.height > obstacle.y) {
            gameOver = true;
        }
    });
}

// Game Loop
function gameLoop(currentTime) {
    if (gameOver) {
        finalScoreSpan.textContent = score;
        gameOverMessage.classList.remove('hidden');
        return;
    }
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;
    if (currentTime - lastSpeedIncreaseTime >= 1000) {
        gameSpeed += 0.5;
        lastSpeedIncreaseTime = currentTime;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    updateRoad();
    updatePlayerCar();
    updateObstacles(deltaTime);
    checkCollision();
    drawRoad();
    drawPlayerCar();
    drawObstacles();
    animationFrameId = requestAnimationFrame(gameLoop);
}

// Event Listeners
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') currentLane = Math.max(0, currentLane - 1);
    else if (e.key === 'ArrowRight' || e.key === 'd') currentLane = Math.min(NUM_LANES - 1, currentLane + 1);
});
restartButton.addEventListener('click', initGame);
initGame();
