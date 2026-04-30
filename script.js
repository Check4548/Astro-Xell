const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// --- SISTEM SUARA ---
let audioCtx = null, bgmStarted = false;
let bgmEnabled = localStorage.getItem("trollCat_bgm") !== "false";
let sfxEnabled = localStorage.getItem("trollCat_sfx") !== "false";

function initAudio() { if (!audioCtx) { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); startBGM(); } }
function playJumpSound() { if (!audioCtx || !sfxEnabled) return; const osc = audioCtx.createOscillator(), gain = audioCtx.createGain(); osc.type = 'square'; osc.frequency.setValueAtTime(150, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(600, audioCtx.currentTime + 0.1); gain.gain.setValueAtTime(0.1, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1); osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.1); }
function playClickSound() { if (!audioCtx || !sfxEnabled) return; const osc = audioCtx.createOscillator(), gain = audioCtx.createGain(); osc.type = 'triangle'; osc.frequency.setValueAtTime(800, audioCtx.currentTime); gain.gain.setValueAtTime(0.15, audioCtx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05); osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.05); }
function playTeleportSound() { if (!audioCtx || !sfxEnabled) return; const osc = audioCtx.createOscillator(), gain = audioCtx.createGain(); osc.type = 'sine'; osc.frequency.setValueAtTime(400, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.2); gain.gain.setValueAtTime(0.1, audioCtx.currentTime); gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2); osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.2); }
function uiClick() { initAudio(); playClickSound(); }

function startBGM() {
    if (bgmStarted) return; bgmStarted = true;
    const tempo = 130, secondPerBeat = 60 / tempo;
    const melody = [329.63, 329.63, 0, 329.63, 0, 261.63, 329.63, 0, 392.00, 0, 0, 0, 196.00, 0, 0, 0];
    let step = 0;
    function playLoop() {
        if (bgmEnabled && (gameActive || document.getElementById("level-select-screen").style.display === "block")) {
            const note = melody[step];
            if (note !== 0) {
                const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
                osc.type = 'triangle'; osc.frequency.setValueAtTime(note, audioCtx.currentTime);
                gain.gain.setValueAtTime(0.06, audioCtx.currentTime); 
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
                osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.15);
            }
        }
        step = (step + 1) % melody.length; setTimeout(playLoop, secondPerBeat * 250);
    }
    playLoop();
}

function toggleBGM() { bgmEnabled = !bgmEnabled; localStorage.setItem("trollCat_bgm", bgmEnabled); updateSettingsUI(); uiClick(); }
function toggleSFX() { sfxEnabled = !sfxEnabled; localStorage.setItem("trollCat_sfx", sfxEnabled); updateSettingsUI(); uiClick(); }
function updateSettingsUI() {
    document.getElementById("bgm-text").innerText = `Musik: ${bgmEnabled ? "ON" : "OFF"}`;
    document.getElementById("bgm-icon").innerText = bgmEnabled ? "🎵" : "🔇";
    document.getElementById("sfx-text").innerText = `Suara: ${sfxEnabled ? "ON" : "OFF"}`;
    document.getElementById("sfx-icon").innerText = sfxEnabled ? "🔊" : "🔇";
}
function toggleSettings() { const modal = document.getElementById("settings-modal"); const isVisible = modal.style.display === "flex"; modal.style.display = isVisible ? "none" : "flex"; if (!isVisible) updateSettingsUI(); }

let noteShown = localStorage.getItem("astronaut_note_shown") === "true";
let pendingLevelIndex = null;
function closeNoteAndStart() { document.getElementById("note-modal").style.display = "none"; noteShown = true; localStorage.setItem("astronaut_note_shown", "true"); if (pendingLevelIndex !== null) executeStartLevel(pendingLevelIndex); }

// ==========================================
// DATA MAP PIXEL (ASTRONOT & ALIEN)
// ==========================================
const astroMap = [ [".",".",".","W","W","W","W","W",".",".","."],[".",".","W","W","W","W","W","W","W",".","."],[".","W","W","B","B","B","B","B","W","W","."],[".","W","B","B","B","B","B","B","B","W","."],[".","W","B","B","B","B","S","S","B","W","."],[".","W","B","B","B","B","B","B","B","W","."],[".","W","W","B","B","B","B","B","W","W","."],[".",".","W","W","W","W","W","W","W",".","."],[".","G","W","W","O","O","O","W","W","G","."],[".","G","W","W","O","B","O","W","W","G","."],[".","G","W","W","O","O","O","W","W","G","."],[".",".","W","W","W","W","W","W","W",".","."],[".",".","W","W","W",".","W","W","W",".","."],[".",".","W","O","W",".","W","O","W",".","."],[".",".","G","G","G",".","G","G","G",".","."],[".",".","G","G","G",".","G","G","G",".","."] ];
const aliMap = [ [".",".","G","G","G","G","G",".",".","."],[".","G","G","G","G","G","G","G",".","."],["G","G","G","G","G","G","G","G","G","."],["G","B","B","G","G","G","B","B","G","."],["G","B","B","B","G","B","B","B","G","."],["G","B","B","B","G","B","B","B","G","."],[".",".","G","G","G","G","G",".",".","."],[".",".","G","G","G","G","G",".",".","."],[".","G","G","G","G","G","G","G",".","."],[".","G",".","G","G","G",".","G",".","."] ];

const stars = [];
for (let i = 0; i < 100; i++) { stars.push({ x: Math.random() * 800, y: Math.random() * 400, size: Math.random() * 2 + 1, opacity: Math.random() }); }

const screens = { main: document.getElementById("main-menu"), select: document.getElementById("level-select-screen"), game: document.getElementById("game-container"), status: document.getElementById("status-screen") };
let unlockedLevel = parseInt(localStorage.getItem("trollCat_unlocked")) || 1;
let currentLevel = 0, deaths = 0, lives = 10, gameActive = false, isLevelWon = false;
let lvl20TrollTriggered = false, lvl25TrollTriggered = false, lvl27TrollTriggered = false, lvl28TrollStep = 0, lvl29TrollTriggered = false, lvl30TrollCount = 0; 

const player = { x: 50, y: 300, width: 32, height: 40, dx: 0, dy: 0, speed: 3, jumpPower: -12, gravity: 0.6, grounded: false, direction: "right" };
const keys = {};
let particles = [];

// --- DATABASE LEVEL ---
const levels = [
    { platforms: [{x:0, y:350, w:500, h:50, type:'ground'}, {x:550, y:350, w:250, h:50, type:'ground'}, {x:740, y:350, w:60, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [] },
    { platforms: [{x:0, y:350, w:300, h:50, type:'ground'}, {x:350, y:280, w:100, h:20, type:'invisible'}, {x:500, y:350, w:300, h:50, type:'ground'}, {x:740, y:350, w:60, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [] },
    { platforms: [{x:0, y:350, w:150, h:50, type:'ground'}, {x:180, y:280, w:60, h:20, type:'invisible'}, {x:280, y:350, w:200, h:50, type:'ground'}, {x:520, y:280, w:60, h:20, type:'invisible'}, {x:620, y:350, w:180, h:50, type:'ground'}, {x:740, y:200, w:20, h:150, type:'goal'}], enemies: [] },
    { platforms: [{x:0, y:350, w:800, h:50, type:'ground'}, {x:250, y:335, w:30, h:15, type:'hidden-spike'}, {x:550, y:335, w:30, h:15, type:'hidden-spike'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [{x:400, y:320, speed:1.2, range: 150, startX: 400}] },
    { platforms: [{x:0, y:350, w:800, h:50, type:'ground'}, {x:400, y:335, w:30, h:15, type:'hidden-spike'}, {x:740, y:350, w:60, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [{x:400, y:320, speed:0.8, range: 150, startX: 400}] },
    { platforms: [{x:0, y:350, w:350, h:50, type:'ground'}, {x:400, y:240, w:100, h:20, type:'invisible'}, {x:550, y:350, w:250, h:50, type:'ground'}, {x:740, y:350, w:60, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [] },
    { platforms: [ {x:0, y:350, w:150, h:50, type:'ground'}, {x:170, y:320, w:40, h:20, type:'ground'}, {x:230, y:240, w:50, h:20, type:'invisible'}, {x:300, y:350, w:250, h:50, type:'ground'}, {x:400, y:335, w:30, h:15, type:'hidden-spike'}, {x:570, y:350, w:230, h:50, type:'ground'}, {x:740, y:200, w:20, h:150, type:'goal'} ], enemies: [] },
    { platforms: [{x:0, y:350, w:800, h:50, type:'ground'}, {x:300, y:335, w:30, h:15, type:'hidden-spike'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [{x:500, y:320, speed:1.0, range: 100, startX: 500}] },
    { platforms: [{x:0, y:350, w:200, h:50, type:'ground'}, {x:120, y:335, w:30, h:15, type:'hidden-spike'}, {x:250, y:280, w:60, h:20, type:'invisible'}, {x:350, y:220, w:60, h:20, type:'invisible'}, {x:450, y:280, w:60, h:20, type:'invisible'}, {x:550, y:350, w:250, h:50, type:'ground'}, {x:650, y:335, w:30, h:15, type:'hidden-spike'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [{x:580, y:320, speed:0.4, range: 120, startX: 580}] },
    { platforms: [{x:0, y:350, w:800, h:50, type:'ground'}, {x:200, y:335, w:30, h:15, type:'hidden-spike'}, {x:600, y:335, w:30, h:15, type:'hidden-spike'}, {x:740, y:350, w:60, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [] },
    { platforms: [{x:0, y:350, w:100, h:50, type:'ground'}, {x:120, y:300, w:60, h:20, type:'ground'}, {x:200, y:250, w:60, h:20, type:'invisible'}, {x:200, y:250, w:60, h:20, type:'invisible'}, {x:280, y:200, w:60, h:20, type:'invisible'}, {x:360, y:150, w:440, h:250, type:'ground'}, {x:750, y:50, w:20, h:100, type:'goal'}], enemies: [] },
    { platforms: [{x:0, y:350, w:80, h:50, type:'ground'}, {x:100, y:310, w:60, h:20, type:'ground'}, {x:180, y:270, w:60, h:20, type:'ground'}, {x:260, y:230, w:60, h:20, type:'ground'}, {x:340, y:190, w:60, h:20, type:'ground'}, {x:450, y:150, w:350, h:300, type:'ground'}, {x:700, y:135, w:30, h:15, type:'hidden-spike'}, {x:750, y:50, w:20, h:100, type:'goal'}], enemies: [] },
    { platforms: [{x:0, y:350, w:80, h:50, type:'ground'}, {x:120, y:300, w:40, h:20, type:'invisible'}, {x:200, y:250, w:180, h:20, type:'invisible'}, {x:280, y:235, w:30, h:15, type:'hidden-spike'}, {x:420, y:200, w:40, h:20, type:'invisible'}, {x:520, y:150, w:280, h:250, type:'ground'}, {x:680, y:135, w:30, h:15, type:'hidden-spike'}, {x:750, y:50, w:20, h:100, type:'goal'}], enemies: [] },
    { platforms: [{x:0, y:350, w:80, h:50, type:'ground'}, {x:120, y:330, w:50, h:20, type:'invisible'}, {x:210, y:310, w:40, h:20, type:'invisible'}, {x:270, y:270, w:120, h:20, type:'invisible'}, {x:410, y:230, w:40, h:20, type:'invisible'}, {x:470, y:190, w:40, h:20, type:'invisible'}, {x:560, y:150, w:240, h:250, type:'ground'}, {x:680, y:135, w:30, h:15, type:'hidden-spike'}, {x:750, y:50, w:20, h:100, type:'goal'}], enemies: [] },
    { platforms: [{x:0, y:350, w:120, h:50, type:'ground'}, {x:150, y:300, w:50, h:20, type:'invisible'}, {x:230, y:260, w:50, h:20, type:'ground'}, {x:310, y:220, w:50, h:20, type:'invisible'}, {x:390, y:180, w:50, h:20, type:'ground'}, {x:520, y:150, w:280, h:250, type:'ground'}, {x:700, y:135, w:30, h:15, type:'hidden-spike'}, {x:750, y:50, w:20, h:100, type:'goal'}], enemies: [{x:530, y:120, speed:1.5, range: 120, startX: 530}] },
    { platforms: [{x:0, y:350, w:150, h:50, type:'ground'}, {x:550, y:350, w:250, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], portals: [{x:160, y:290, w:40, h:60, targetX:560, targetY:290}, {x:560, y:290, w:40, h:60}], enemies: [] },
    { platforms: [{x:0, y:350, w:80, h:50, type:'ground'}, {x:150, y:280, w:50, h:20, type:'invisible'}, {x:500, y:350, w:300, h:50, type:'ground'}, {x:600, y:335, w:30, h:15, type:'hidden-spike'}, {x:750, y:200, w:20, h:150, type:'goal'}], portals: [{x:250, y:220, w:40, h:60, targetX:510, targetY:290}, {x:510, y:290, w:40, h:60}], enemies: [] },
    { platforms: [{x:0, y:350, w:100, h:50, type:'ground'}, {x:220, y:250, w:250, h:20, type:'ground'}, {x:600, y:350, w:200, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], portals: [{x:120, y:290, w:40, h:60, targetX:230, targetY:190}, {x:230, y:190, w:40, h:60}, {x:420, y:190, w:40, h:60, targetX:620, targetY:290}, {x:620, y:290, w:40, h:60}], enemies: [{x:300, y:220, speed:1.2, range: 90, startX: 300}] },
    { platforms: [{x:0, y:350, w:100, h:50, type:'ground'}, {x:250, y:280, w:200, h:20, type:'ground'}, {x:320, y:265, w:30, h:15, type:'hidden-spike'}, {x:480, y:220, w:40, h:20, type:'invisible'}, {x:550, y:180, w:40, h:20, type:'invisible'}, {x:650, y:350, w:150, h:50, type:'ground'}, {x:680, y:335, w:30, h:15, type:'hidden-spike'}, {x:750, y:200, w:20, h:150, type:'goal'}], portals: [{x:120, y:290, w:40, h:60, targetX:260, targetY:220}, {x:260, y:220, w:40, h:60}], enemies: [] },
    { platforms: [{x:0, y:350, w:150, h:50, type:'ground'}, {x:60, y:335, w:30, h:15, type:'hidden-spike', trollSpike: true}, {x:250, y:280, w:100, h:20, type:'ground'}, {x:400, y:210, w:100, h:20, type:'ground'}, {x:550, y:280, w:100, h:20, type:'ground'}, {x:650, y:350, w:150, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [] },
    { platforms: [{x:0, y:350, w:100, h:50, type:'ground'}, {x:150, y:300, w:80, h:20, type:'moving-h', range: 150, startX: 150, speed: 2}, {x:450, y:300, w:80, h:20, type:'moving-v', range: 150, startY: 150, speed: 2}, {x:600, y:150, w:200, h:250, type:'ground'}, {x:750, y:50, w:20, h:100, type:'goal'}], portals: [{x:470, y:80, w:40, h:60, targetX:620, targetY:90}, {x:620, y:90, w:40, h:60}], enemies: [] },
    { platforms: [{x:0, y:350, w:100, h:50, type:'ground'}, {x:120, y:300, w:80, h:20, type:'moving-h', range: 120, startX: 120, speed: 2}, {x:320, y:350, w:180, h:50, type:'ground'}, {x:400, y:335, w:30, h:15, type:'hidden-spike'}, {x:550, y:250, w:100, h:20, type:'ground'}, {x:680, y:350, w:120, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [{x:550, y:220, speed:1.5, range: 80, startX: 550}], portals: [] },
    { platforms: [{x:0, y:350, w:100, h:50, type:'ground'}, {x:120, y:300, w:50, h:20, type:'ground'}, {x:250, y:350, w:150, h:50, type:'ground'}, {x:450, y:180, w:150, h:20, type:'ground'}, {x:550, y:280, w:40, h:20, type:'invisible'}, {x:610, y:320, w:40, h:20, type:'invisible'}, {x:680, y:350, w:120, h:50, type:'ground'}, {x:700, y:335, w:30, h:15, type:'hidden-spike'}, {x:750, y:200, w:20, h:150, type:'goal'}], portals: [{x:125, y:240, w:40, h:60, targetX:470, targetY:120}, {x:470, y:120, w:40, h:60}], enemies: [{x:250, y:320, speed:1.0, range: 100, startX: 250}] },
    { platforms: [ {x:0, y:350, w:80, h:50, type:'ground'}, {x:120, y:300, w:80, h:20, type:'moving-h', range: 100, startX: 120, speed: 2}, {x:280, y:250, w:50, h:20, type:'invisible'}, {x:360, y:200, w:50, h:20, type:'invisible'}, {x:450, y:300, w:80, h:20, type:'moving-v', range: 150, startY: 150, speed: 2}, {x:580, y:150, w:100, h:20, type:'ground'}, {x:700, y:350, w:100, h:50, type:'ground'}, {x:730, y:335, w:30, h:15, type:'hidden-spike'}, {x:750, y:200, w:20, h:150, type:'goal'} ], enemies: [{x:580, y:120, speed:1.5, range: 70, startX: 580}], portals: [] },
    { platforms: [ {x:0, y:300, w:120, h:20, type:'ground'}, {x:150, y:260, w:50, h:20, type:'ground'}, {x:220, y:220, w:50, h:20, type:'invisible'}, {x:290, y:180, w:50, h:20, type:'ground'}, {x:400, y:250, w:80, h:20, type:'moving-v', range: 100, startY: 150, speed: 2}, {x:550, y:250, w:250, h:150, type:'ground'}, {x:750, y:100, w:20, h:150, type:'goal'} ], enemies: [{x:560, y:220, speed:1.5, range: 120, startX: 560}] },
    { platforms: [ {x:0, y:350, w:80, h:50, type:'ground'}, {x:110, y:310, w:50, h:20, type:'invisible'}, {x:180, y:270, w:50, h:20, type:'invisible'}, {x:250, y:230, w:50, h:20, type:'invisible'}, {x:320, y:190, w:50, h:20, type:'invisible'}, {x:420, y:150, w:220, h:20, type:'ground'}, {x:450, y:135, w:30, h:15, type:'hidden-spike'}, {x:550, y:135, w:30, h:15, type:'hidden-spike'}, {x:650, y:350, w:150, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'} ], enemies: [{x:650, y:320, speed:1.2, range: 100, startX: 650}] },
    { platforms: [{x:0, y:350, w:100, h:50, type:'ground'}, {x:120, y:300, w:90, h:20, type:'invisible'}, {x:150, y:285, w:30, h:15, type:'hidden-spike'}, {x:240, y:250, w:90, h:20, type:'invisible'}, {x:270, y:235, w:30, h:15, type:'hidden-spike'}, {x:360, y:280, w:80, h:20, type:'moving-v', range: 120, startY: 160, speed: 2}, {x:480, y:180, w:160, h:20, type:'ground'}, {x:650, y:350, w:150, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [{x:480, y:150, speed:1.5, range: 120, startX: 480}] },
    { platforms: [{x:0, y:350, w:80, h:50, type:'ground'}, {x:110, y:310, w:50, h:20, type:'invisible'}, {x:180, y:270, w:50, h:20, type:'invisible'}, {x:240, y:230, w:60, h:20, type:'moving-h', range: 50, startX: 240, speed: 2}, {x:350, y:190, w:40, h:20, type:'invisible'}, {x:450, y:250, w:80, h:20, type:'moving-v', range: 100, startY: 150, speed: 2}, {x:580, y:280, w:40, h:20, type:'invisible'}, {x:630, y:240, w:40, h:20, type:'invisible'}, {x:680, y:350, w:120, h:100, type:'ground'}, {x:710, y:335, w:30, h:15, type:'hidden-spike', trollSpike28: true}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [] },
    { platforms: [{x:0, y:350, w:110, h:50, type:'ground'}, {x:180, y:250, w:90, h:20, type:'ground'}, {x:380, y:210, w:90, h:20, type:'falling'}, {x:650, y:350, w:150, h:50, type:'ground'}, {x:650, y:100, w:150, h:20, type:'ground'}, {x:670, y:335, w:30, h:15, type:'hidden-spike'}, {x:750, y:200, w:20, h:150, type:'goal'}], portals: [{x:205, y:190, w:40, h:60, targetX:405, targetY:150}, {x:405, y:150, w:40, h:60}], enemies: [] },
    { platforms: [{x:0, y:350, w:80, h:50, type:'ground'}, {x:120, y:300, w:60, h:20, type:'invisible'}, {x:220, y:250, w:60, h:20, type:'invisible'}, {x:320, y:200, w:60, h:20, type:'invisible'}, {x:450, y:250, w:150, h:20, type:'ground'}, {x:470, y:235, w:30, h:15, type:'hidden-spike'}, {x:550, y:235, w:30, h:15, type:'hidden-spike'}, {x:680, y:350, w:120, h:50, type:'ground'}, {x:750, y:200, w:20, h:150, type:'goal'}], enemies: [{x:450, y:220, speed:1.5, range: 120, startX: 450}] }
];

let currentPlatforms = [], currentEnemies = [], currentPortals = [];

// --- LOGIKA GAMEPLAY ---
function showMainMenu() { hideAll(); screens.main.style.display = "block"; }
function showLevelSelect() { 
    hideAll(); screens.select.style.display = "block"; const grid = document.getElementById("level-grid"); grid.innerHTML = ""; 
    for (let i = 1; i <= 30; i++) { 
        const btn = document.createElement("button"); btn.className = `level-btn ${i > unlockedLevel ? 'locked' : ''}`; btn.innerHTML = i > unlockedLevel ? "🔒" : i; 
        btn.onclick = () => { if (i <= unlockedLevel) { uiClick(); startLevelWithNote(i - 1); } }; grid.appendChild(btn); 
    } 
}
function startLevelWithNote(idx) { if (!noteShown) { pendingLevelIndex = idx; document.getElementById("note-modal").style.display = "flex"; } else { executeStartLevel(idx); } }
function executeStartLevel(idx) { initAudio(); hideAll(); screens.game.style.display = "block"; currentLevel = idx; lives = 10; deaths = 0; isLevelWon = false; lvl20TrollTriggered = false; lvl25TrollTriggered = false; lvl27TrollTriggered = false; lvl28TrollStep = 0; lvl29TrollTriggered = false; lvl30TrollCount = 0; updateStats(); loadLevel(idx); gameActive = true; update(); }
function hideAll() { Object.values(screens).forEach(s => s.style.display = "none"); gameActive = false; }
function restartCurrentLevel() { executeStartLevel(currentLevel); }
function nextLevel() { if (currentLevel < 29) executeStartLevel(currentLevel + 1); else backToLevels(); }
function backToLevels() { showLevelSelect(); }

function resetAllProgress() { 
    if (confirm("Apakah Anda yakin ingin menghapus semua progress misi? (Level akan kembali ke 1)")) { 
        localStorage.removeItem("trollCat_unlocked");
        localStorage.removeItem("astronaut_note_shown");
        unlockedLevel = 1; noteShown = false; uiClick(); showLevelSelect(); alert("Progress telah berhasil direset.");
    } 
}

function updateStats() { document.getElementById("life-count").innerText = lives; document.getElementById("death-count").innerText = deaths; document.getElementById("level-display").innerText = currentLevel + 1;}

function loadLevel(idx) {
    const lvl = levels[idx];
    currentPlatforms = lvl.platforms.map((p, i) => ({ ...p, id: i, activated: p.revealed || false, dy: 0, currX: p.x, currY: p.y, speedDir: 1 }));
    currentEnemies = lvl.enemies.map(e => ({...e, w:30, h:30}));
    currentPortals = lvl.portals ? lvl.portals.map(p => ({...p})) : [];
    player.x = 50; player.y = 250; player.dy = 0; player.dx = 0; player.direction = "right";
}

function handleDeath() {
    deaths++; lives--; updateStats();
    createParticles(player.x + 15, player.y + 20, "#e74c3c", 15, 2, 0.02); 
    document.getElementById("heart-icon").classList.add("animate-heart");
    setTimeout(() => document.getElementById("heart-icon").classList.remove("animate-heart"), 400);
    if (currentLevel === 19) lvl20TrollTriggered = false;
    if (currentLevel === 24) lvl25TrollTriggered = false;
    if (currentLevel === 26) lvl27TrollTriggered = false;
    if (currentLevel === 27) lvl28TrollStep = 0;
    if (currentLevel === 28) lvl29TrollTriggered = false;
    if (currentLevel === 29) lvl30TrollCount = 0;
    
    if (lives <= 0) endGame("MISI GAGAL", "Oksigen Habis!", false);
    else loadLevel(currentLevel);
}

function winLevel() { isLevelWon = true; if (currentLevel + 1 === unlockedLevel && unlockedLevel < 30) { unlockedLevel++; localStorage.setItem("trollCat_unlocked", unlockedLevel); } endGame(currentLevel >= 29 ? "TAMAT ASTRONOT!" : "BERHASIL!", "Misi Selesai!", true); }
function endGame(title, subtitle, isWin) { gameActive = false; screens.status.style.display = "flex"; document.getElementById("status-text").innerText = title; document.getElementById("status-text").style.color = isWin ? "#2ecc71" : "#e74c3c"; document.getElementById("final-stats").innerText = subtitle + (isWin ? "\n(Enter untuk lanjut)" : "\n(Enter untuk ulang)"); document.getElementById("btn-continue").style.display = (isWin && currentLevel < 29) ? "flex" : "none"; }

window.addEventListener("keydown", (e) => { keys[e.code] = true; if (e.code === "Enter" && !gameActive && screens.status.style.display === "flex") { uiClick(); if (isLevelWon) nextLevel(); else restartCurrentLevel(); } });
window.addEventListener("keyup", (e) => keys[e.code] = false);

// --- SISTEM PARTIKEL ---
function createParticles(x, y, color, count, speed = 1, lifeDecay = 0.05) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x: x, y: y,
            vx: (Math.random() - 0.5) * 4 * speed,
            vy: (Math.random() - 0.5) * 4 * speed,
            life: 1.0,
            decay: lifeDecay,
            color: color,
            size: Math.random() * 3 + 1
        });
    }
}

function updateAnimationLogic() {
    if (keys["KeyW"] && player.grounded) { 
        createParticles(player.x + 15, player.y + 40, "#bdc3c7", 8); 
        createParticles(player.x + 15, player.y + 40, "#ffaa00", 5, 0.5); 
    }
    if (Math.abs(player.dx) > 0.1 && player.grounded && Math.random() > 0.8) {
        createParticles(player.x + 15, player.y + 40, "rgba(0, 255, 255, 0.3)", 1, 0.3, 0.1);
    }
    if (!player.grounded && Math.random() > 0.6) {
        createParticles(player.x + 15, player.y + 40, "rgba(255, 180, 0, 0.4)", 1, 0.5, 0.1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

// --- FUNGSI DRAWING TANAH (REVISI BERDASARKAN GAMBAR) ---
function drawMoonPlatform(x, y, w, h) {
    // 1. Warna Dasar Permukaan (Biru Kelabu Gelap sesuai gambar)
    ctx.fillStyle = "#2c3e50";
    ctx.fillRect(x, y, w, h);

    // 2. Highlight Atas (Garis tipis kebiruan agar terlihat solid)
    ctx.fillStyle = "#5d6d7e";
    ctx.fillRect(x, y, w, 4);

    // 3. Efek Kawah (Craters)
    // Gunakan posisi x untuk membuat pola kawah yang tetap (deterministic) saat platform bergerak
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    let spacing = 55;
    for (let i = 12; i < w; i += spacing) {
        let posX = x + i + (Math.sin(x + i) * 8);
        let posY = y + 15 + (Math.cos(x + i) * 4);
        
        if (h > 20) {
            // Lubang kawah luar
            ctx.beginPath();
            ctx.ellipse(posX, posY, 13, 4, 0, 0, Math.PI * 2);
            ctx.fill();

            // Bayangan dalam kawah
            ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
            ctx.beginPath();
            ctx.ellipse(posX, posY + 1, 9, 2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(0, 0, 0, 0.25)"; // Reset warna loop
        }
    }
}

function drawThruster(ctx, x, y, width, length, colorCore, colorOuter) {
    const flicker = Math.random() * 0.2 + 0.8;
    const l = length * flicker; const w = width * flicker;
    ctx.save();
    ctx.shadowBlur = 10; ctx.shadowColor = colorOuter; ctx.fillStyle = colorOuter;
    ctx.beginPath(); ctx.ellipse(x, y + l/2, w, l, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = colorCore;
    ctx.beginPath(); ctx.moveTo(x - w/2, y); ctx.quadraticCurveTo(x, y + l, x + w/2, y); ctx.fill();
    ctx.restore();
}

function drawPixelAstronaut() {
    const pSize = player.width / 11;
    const isIdle = Math.abs(player.dx) < 0.1 && player.grounded;
    const bob = isIdle ? Math.sin(Date.now() * 0.005) * 3 : Math.sin(Date.now() * 0.015) * 2;
    const tilt = (Math.abs(player.dx) / player.speed) * 0.2;

    ctx.save(); 
    ctx.translate(player.x + player.width / 2, player.y + player.height / 2 + bob - 5);
    if (player.direction === "left") ctx.scale(-1, 1);
    ctx.rotate(tilt);

    const legLeftX = -6, legRightX = 6, legY = 18;
    ctx.globalCompositeOperation = 'lighter'; 
    if (!player.grounded) {
        drawThruster(ctx, legLeftX, legY, 3.5, 20, "#ffffff", "#ffaa00");
        drawThruster(ctx, legRightX, legY, 3.5, 20, "#ffffff", "#ffaa00");
    } else if (Math.abs(player.dx) > 0.1) {
        ctx.save(); ctx.translate(legLeftX, legY); ctx.rotate(0.8); drawThruster(ctx, 0, 0, 2.5, 12, "#ccffff", "#00ccff"); ctx.restore();
        ctx.save(); ctx.translate(legRightX, legY); ctx.rotate(0.8); drawThruster(ctx, 0, 0, 2.5, 12, "#ccffff", "#00ccff"); ctx.restore();
    } else {
        drawThruster(ctx, legLeftX, legY, 1.5, 6, "#ffffff", "#0055ff");
        drawThruster(ctx, legRightX, legY, 1.5, 6, "#ffffff", "#0055ff");
    }
    ctx.globalCompositeOperation = 'source-over'; 

    astroMap.forEach((row, rIdx) => { 
        row.forEach((pixel, cIdx) => { 
            if (pixel !== ".") {
                if (pixel === "W") ctx.fillStyle = "#FFFFFF"; 
                else if (pixel === "B") ctx.fillStyle = "#1a1c2c"; 
                else if (pixel === "O") ctx.fillStyle = "#f26d3d"; 
                else if (pixel === "G") ctx.fillStyle = "#847e87"; 
                else if (pixel === "S") ctx.fillStyle = "#6dcadb";
                ctx.fillRect(-player.width/2 + cIdx*pSize, -player.height/2 + rIdx*(player.height/16), pSize+0.5, (player.height/16)+0.5);
            } 
        }); 
    });
    ctx.restore();
}

function drawPixelAlien(en) {
    const pSize = en.w / 10;
    const dir = en.speed > 0 ? "right" : "left";
    const floatY = Math.sin(Date.now() * 0.005) * 4; 

    ctx.save(); 
    ctx.translate(dir === "left" ? en.x + en.w : en.x, en.y + floatY); 
    if (dir === "left") ctx.scale(-1, 1);

    aliMap.forEach((row, rIdx) => { 
        row.forEach((pixel, cIdx) => { 
            if (pixel !== ".") {
                ctx.fillStyle = (pixel === "G") ? "#2ecc71" : "#000000";
                ctx.fillRect(cIdx * pSize, rIdx * (en.h/10), pSize + 0.1, (en.h/10) + 0.1);
            } 
        }); 
    });
    ctx.restore();
}

function drawPixelPortal(p) {
    const time = Date.now() * 0.001;
    const hover = Math.sin(time * 1.5) * 3; 
    const visualOffset = 18; 
    const cx = p.x + p.w / 2;
    const cy = (p.y + p.h / 2) - visualOffset + hover;
    const radius = 28; 

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = 'lighter'; 

    // 1. EFEK GLOW
    const glowPulse = Math.sin(time * 2) * 0.1 + 0.9;
    const gradGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2.5);
    gradGlow.addColorStop(0, "rgba(0, 255, 255, 0.4)");
    gradGlow.addColorStop(0.5, "rgba(0, 50, 150, 0.2)");
    gradGlow.addColorStop(1, "rgba(0, 0, 20, 0)");
    ctx.fillStyle = gradGlow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 2.5 * glowPulse, 0, Math.PI * 2);
    ctx.fill();

    // 2. BAGIAN DALAM PORTAL
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.9, 0, Math.PI * 2);
    ctx.clip(); 
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = "#000510"; 
    ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for(let i=0; i<20; i++) {
        const speed = 0.2 + (i % 3) * 0.1; 
        const angle = (i * 1.2) + (time * speed);
        const dist = ((i * 7 + time * 10) % (radius * 0.8)); 
        const sx = Math.cos(angle) * dist;
        const sy = Math.sin(angle) * dist;
        const size = Math.random() * 1.5;
        ctx.fillStyle = `rgba(180, 240, 255, ${1 - dist/(radius*0.8)})`; 
        ctx.beginPath();
        ctx.arc(sx, sy, size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    // 3. RING LUAR
    ctx.globalCompositeOperation = 'source-over'; 
    ctx.save();
    ctx.rotate(time * 0.1); 
    ctx.strokeStyle = "#1a2639"; 
    ctx.lineWidth = 7;
    ctx.setLineDash([15, 5]); 
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4. RING NEON
    ctx.globalCompositeOperation = 'lighter'; 
    ctx.save();
    ctx.rotate(-time * 0.4); 
    ctx.strokeStyle = "#00e5ff"; 
    ctx.lineWidth = 2;
    ctx.shadowBlur = 15; 
    ctx.shadowColor = "#00e5ff";
    ctx.setLineDash([2, 18]); 
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
}

// --- UPDATE & RENDER LOOP ---
function update() {
    if (!gameActive) return;

    // Logika Troll Levels
    if (currentLevel === 19 && player.x > 620 && !lvl20TrollTriggered) {
        const goal = currentPlatforms.find(p => p.type === 'goal');
        if (goal) { goal.currX = 20; goal.x = 20; lvl20TrollTriggered = true; playTeleportSound(); }
    }
    if (currentLevel === 24 && player.x > 620 && !lvl25TrollTriggered) {
        const goal = currentPlatforms.find(p => p.type === 'goal');
        if (goal) { goal.currX = 30; goal.currY = 150; goal.x = 30; goal.y = 150; lvl25TrollTriggered = true; playTeleportSound(); }
    }
    if (currentLevel === 26 && player.x > 650 && !lvl27TrollTriggered) {
        const goal = currentPlatforms.find(p => p.type === 'goal');
        if (goal) { goal.currX = 20; goal.x = 20; goal.currY = 200; goal.y = 200; lvl27TrollTriggered = true; playTeleportSound(); }
    }
    if (currentLevel === 26 && player.x > canvas.width) player.x = -player.width;
    if (currentLevel === 27) {
        const goal = currentPlatforms.find(p => p.type === 'goal');
        if (goal) {
            if (player.x > 650 && lvl28TrollStep === 0) { goal.currX = 20; goal.x = 20; goal.currY = 200; goal.y = 200; lvl28TrollStep = 1; playTeleportSound(); } 
            else if (player.x < 100 && lvl28TrollStep === 1) { goal.currX = 750; goal.x = 750; goal.currY = 200; goal.y = 200; lvl28TrollStep = 2; playTeleportSound(); }
        }
    }
    if (currentLevel === 28 && player.x < -player.width) { player.x = 660; player.y = 50; playTeleportSound(); }
    if (currentLevel === 28 && player.y < 150 && player.x > 400 && !lvl29TrollTriggered) {
        const trapPlatform = currentPlatforms.find(p => p.id === 2);
        if (trapPlatform) { trapPlatform.currX = -1000; lvl29TrollTriggered = true; }
    }
    if (currentLevel === 29) {
        if (player.x > canvas.width) player.x = -player.width; 
        const goal = currentPlatforms.find(p => p.type === 'goal');
        if (goal) {
            if (player.x > 680 && lvl30TrollCount === 0) { goal.currX = 30; goal.x = 30; goal.currY = 200; goal.y = 200; lvl30TrollCount = 1; playTeleportSound(); } 
            else if (player.x < 100 && lvl30TrollCount === 1) { goal.currX = 750; goal.x = 750; goal.currY = 200; goal.y = 200; lvl30TrollCount = 2; playTeleportSound(); } 
            else if (player.x > 680 && lvl30TrollCount === 2) { goal.currX = 30; goal.x = 30; goal.currY = 200; goal.y = 200; lvl30TrollCount = 3; playTeleportSound(); } 
            else if (player.x < 100 && lvl30TrollCount === 3) { goal.currX = 750; goal.x = 750; goal.currY = 200; goal.y = 200; lvl30TrollCount = 4; playTeleportSound(); } 
            else if (player.x > 680 && lvl30TrollCount === 4) { goal.currX = 515; goal.x = 515; goal.currY = 100; goal.y = 100; lvl30TrollCount = 5; playTeleportSound(); }
        }
    }

    // Input & Fisika
    if (keys["KeyD"]) { player.dx = player.speed; player.direction = "right"; }
    else if (keys["KeyA"]) { player.dx = -player.speed; player.direction = "left"; }
    else player.dx = 0;
    if (keys["KeyW"] && player.grounded) { player.dy = player.jumpPower; player.grounded = false; playJumpSound(); }
    player.dy += player.gravity; player.x += player.dx; player.y += player.dy;

    updateAnimationLogic(); 

    // Collisions
    currentPortals.forEach((p) => { if (p.targetX !== undefined && player.x < p.x + p.w && player.x + player.width > p.x && player.y < p.y + p.h && player.y + player.height > p.y) { player.x = p.targetX; player.y = p.targetY; playTeleportSound(); } });
    currentPlatforms.forEach(rect => {
        if (rect.type === 'moving-h') { rect.currX += rect.speed * rect.speedDir; if (rect.currX > rect.startX + rect.range || rect.currX < rect.startX) rect.speedDir *= -1; } 
        else if (rect.type === 'moving-v') { rect.currY += rect.speed * rect.speedDir; if (rect.currY > rect.startY + rect.range || rect.currY < rect.startY) rect.speedDir *= -1; }
        if (rect.trollSpike && !lvl20TrollTriggered) return;
        if (rect.trollSpike28 && lvl28TrollStep !== 2) return;
        if (rect.type === 'invisible' && !rect.activated) {
            if (player.x < rect.currX + rect.w && player.x + player.width > rect.currX && player.y + player.height > rect.currY && player.y + player.height < rect.currY + rect.h + 10 && player.dy >= 0) { 
                rect.activated = true; levels[currentLevel].platforms[rect.id].revealed = true; player.y = rect.currY - player.height; player.dy = 0; player.grounded = true;
            } else return;
        }
        if (rect.type === 'hidden-spike' && !rect.activated) { if (Math.abs(player.x - rect.currX) < 80 && player.y > rect.currY - 150) { rect.activated = true; } }
        if (player.x < rect.currX + rect.w && player.x + player.width > rect.currX && player.y < rect.currY + rect.h && player.y + player.height > rect.currY) {
            if (rect.type === 'goal') { winLevel(); return; }
            if (rect.type === 'spike' || (rect.type === 'hidden-spike' && rect.activated)) { handleDeath(); return; }
            if (player.dy > 0 && player.y + player.height < rect.currY + (rect.h / 2) + 10) {
                player.y = rect.currY - player.height; player.dy = 0; player.grounded = true; 
                if (rect.type === 'falling') rect.activated = true;
                if (rect.type === 'moving-h') player.x += rect.speed * rect.speedDir;
                if (rect.type === 'moving-v') player.y += rect.speed * rect.speedDir;
            } else if (player.dy < 0 && player.y > rect.currY + rect.h - 10) { player.y = rect.currY + rect.h; player.dy = 0; }
        }
    });

    currentPlatforms.forEach(p => { if (p.type === 'falling' && p.activated) { let fs = (currentLevel === 28) ? 0.8 : (currentLevel >= 10 ? 0.15 : 0.5); p.dy += fs; p.currY += p.dy; } });
    currentEnemies.forEach(en => { en.x += en.speed; if (en.x > en.startX + en.range || en.x < en.startX) en.speed *= -1; if (player.x < en.x + en.w && player.x + player.width > en.x && player.y < en.y + en.h && player.y + player.height > en.y) handleDeath(); });
    if (player.y > canvas.height) handleDeath();
    
    draw();
    requestAnimationFrame(update);
}

function draw() {
    ctx.fillStyle = "#050508"; ctx.fillRect(0, 0, canvas.width, canvas.height); 
    stars.forEach(s => { ctx.fillStyle = `rgba(255, 255, 255, ${s.opacity})`; if (Math.random() > 0.98) s.opacity = Math.random(); ctx.fillRect(s.x, s.y, s.size, s.size); });
    
    currentPlatforms.forEach(rect => {
        if (rect.trollSpike && !lvl20TrollTriggered) return;
        if (rect.trollSpike28 && lvl28TrollStep !== 2) return;
        if ((rect.type === 'invisible' || rect.type === 'hidden-spike') && !rect.activated) return;
        if (rect.type === 'ground' || rect.type === 'falling' || rect.type.startsWith('moving') || (rect.type === 'invisible' && rect.activated)) drawMoonPlatform(rect.currX, rect.currY, rect.w, rect.h);
        else if (rect.type === 'spike' || (rect.type === 'hidden-spike' && rect.activated)) {
            ctx.fillStyle = "#ff7675"; for(let i=0; i<rect.w; i+=10){ ctx.beginPath(); ctx.moveTo(rect.currX+i, rect.currY+rect.h); ctx.lineTo(rect.currX+i+5, rect.currY); ctx.lineTo(rect.currX+i+10, rect.currY+rect.h); ctx.fill(); }
        } else if (rect.type === 'goal') { 
            ctx.fillStyle = "#34495e"; ctx.fillRect(rect.currX + rect.w/2 - 2, rect.currY, 4, rect.h); 
            ctx.fillStyle = "#e74c3c"; ctx.beginPath(); ctx.moveTo(rect.currX + rect.w/2, rect.currY + 10); ctx.lineTo(rect.currX + rect.w/2 - 25, rect.currY + 25); ctx.lineTo(rect.currX + rect.w/2, rect.currY + 40); ctx.fill();
        }
    });

    particles.forEach(p => {
        ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1.0;

    currentPortals.forEach(p => drawPixelPortal(p));
    currentEnemies.forEach(en => drawPixelAlien(en));
    drawPixelAstronaut();
}

canvas.width = 800; canvas.height = 400; showMainMenu();