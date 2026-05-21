/* =========================
   AUDIO
========================= */
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSound(freq, duration){
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.frequency.value = freq;
    osc.type = 'triangle';
    gain.gain.value =.05;
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.stop(audioCtx.currentTime + duration);
}

/* =========================
   PARTICLES
========================= */
const canvas = document.getElementById("particles");
const ctx = canvas.getContext("2d");
canvas.width = innerWidth;
canvas.height = innerHeight;
let particles = [];

for(let i = 0; i < 120; i++){
    particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 2,
        dx: (Math.random() -.5) *.25,
        dy: (Math.random() -.5) *.25
    });
}

function animateParticles(){
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
        p.x += p.dx;
        p.y += p.dy;
        if(p.x < 0 || p.x > canvas.width) p.dx *= -1;
        if(p.y < 0 || p.y > canvas.height) p.dy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,255,255,.18)';
        ctx.fill();
    });
    requestAnimationFrame(animateParticles);
}
animateParticles();

/* =========================
   VARIABLES
========================= */
let deck = [];
let player = [];
let cpus = [[], [], []];
let board = [];
let leftValue = null;
let rightValue = null;
let currentTurn = 0;
let passes = 0;

/* =========================
   GAME LOGIC
========================= */
function createDeck(){
    deck = [];
    for(let i = 0; i <= 6; i++){
        for(let j = i; j <= 6; j++){
            deck.push({a: i, b: j});
        }
    }
}

function shuffle(array){
    for(let i = array.length - 1; i > 0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function deal(){
    shuffle(deck);
    player = deck.splice(0, 7);
    for(let i = 0; i < 3; i++){
        cpus[i] = deck.splice(0, 7);
    }
}

function createDots(number){
    const positions = {
        1: ['center'],
        2: ['topLeft','bottomRight'],
        3: ['topLeft','center','bottomRight'],
        4: ['topLeft','topRight','bottomLeft','bottomRight'],
        5: ['topLeft','topRight','center','bottomLeft','bottomRight'],
        6: ['topLeft','topRight','midLeft','midRight','bottomLeft','bottomRight']
    };
    let html = '<div class="dots">';
    if(number!== 0){
        positions[number].forEach(pos => {
            html += `<div class="dot ${pos}"></div>`;
        });
    }
    html += '</div>';
    return html;
}

function renderHand(){
    const hand = document.getElementById("playerHand");
    hand.innerHTML = '';
    player.forEach((tile, index) => {
        const div = document.createElement("div");
        div.className = 'tile';
        if(tile.a === tile.b) div.classList.add('vertical');
        div.innerHTML = createDots(tile.a) + createDots(tile.b);
        div.onclick = () => playTile(index);
        hand.appendChild(div);
    });
}

function renderCPU(){
    document.getElementById("cpuTop").innerHTML = cpus[0].map(() => `<div class="cpuTile"></div>`).join('');
    document.getElementById("cpuLeft").innerHTML = cpus[1].map(() => `<div class="cpuTile"></div>`).join('');
    document.getElementById("cpuRight").innerHTML = cpus[2].map(() => `<div class="cpuTile"></div>`).join('');
}

function startGame(){
    playSound(240,.35);
    document.getElementById("menu").style.display = 'none';
    document.getElementById("game").style.display = 'block';
    restartGame();
}

function findStartingPlayer(){
    let started = false;
    let idxPlayer = player.findIndex(t => t.a === 6 && t.b === 6);
    if(idxPlayer!== -1){
        currentTurn = 0;
        setTimeout(() => playTile(idxPlayer, true), 600);
        started = true;
    }
    if(!started){
        cpus.forEach((cpu, index) => {
            if(started) return;
            let idx = cpu.findIndex(t => t.a === 6 && t.b === 6);
            if(idx!== -1){
                currentTurn = index + 1;
                setTimeout(() => cpuPlay(index, true), 600);
                started = true;
            }
        });
    }
}

function canPlay(tile){
    if(board.length === 0) return true;
    return tile.a === leftValue || tile.b === leftValue || tile.a === rightValue || tile.b === rightValue;
}

function flipTile(tile){
    return {a: tile.b, b: tile.a};
}

function addBoardTile(tile){
    if(board.length === 0){
        board.push(tile);
        leftValue = tile.a;
        rightValue = tile.b;
    } else {
        if(tile.a === rightValue){
            rightValue = tile.b;
            board.push(tile);
        } else if(tile.b === rightValue){
            tile = flipTile(tile);
            rightValue = tile.b;
            board.push(tile);
        } else if(tile.b === leftValue){
            leftValue = tile.a;
            board.unshift(tile);
        } else if(tile.a === leftValue){
            tile = flipTile(tile);
            leftValue = tile.a;
            board.unshift(tile);
        }
    }
    drawBoard();
}

function drawBoard(){
    document.querySelectorAll(".boardTile").forEach(e => e.remove());
    const boardDiv = document.getElementById("board");
    const rect = boardDiv.getBoundingClientRect();
    const tileW = 84, tileH = 42, gapX = 6, gapY = 10;
    const stepX = tileW + gapX, stepY = tileH + gapY;
    const maxCols = Math.floor((rect.width - 80) / stepX);
    let col = 0, row = 0;
    const totalRows = Math.ceil(board.length / maxCols);
    const startY = rect.height / 2 - (totalRows * stepY) / 2;
    const startX = rect.width / 2 - (maxCols * stepX) / 2;

    board.forEach((tile) => {
        const div = document.createElement("div");
        div.className = "tile boardTile";
        if(tile.a === tile.b) div.classList.add("vertical");
        div.innerHTML = createDots(tile.a) + createDots(tile.b);
        const x = startX + col * stepX;
        const y = startY + row * stepY;
        div.style.left = x + "px";
        div.style.top = y + "px";
        boardDiv.appendChild(div);
        col++;
        if(col >= maxCols){
            col = 0;
            row++;
        }
    });
}

function playTile(index, forced = false){
    if(currentTurn!== 0 &&!forced) return;
    let tile = player[index];
    if(!canPlay(tile) &&!forced){
        showMessage("NO PUEDES JUGAR");
        return;
    }
    playSound(520,.12);
    passes = 0;
    player.splice(index, 1);
    addBoardTile(tile);
    renderHand();
    if(player.length === 0){
        victory("¡GANASTE!");
        return;
    }
    nextTurn();
}

function cpuPlay(cpuIndex, forced = false){
    let cpu = cpus[cpuIndex];
    let playable = cpu.filter(t => canPlay(t));
    if(playable.length === 0 &&!forced){
        passes++;
        showMessage("CPU " +