import * as THREE from 'three';
import { Player } from './Player.js';
import { World } from './World.js';

class Game {
    constructor() {
        console.log("Game constructor starting...");
        this.canvas = document.querySelector('#game-canvas');
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true,
            powerPreference: "high-performance"
        });

        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

        console.log("Initializing World...");
        this.world = new World(this.scene);
        console.log("Initializing Player...");
        this.player = new Player(this.camera, this.canvas, this.scene);
        this.world.setPlayer(this.player);

        this.clock = new THREE.Clock();
        this.setupEventListeners();
        this.animate();
        console.log("Game initialized and animating.");
    }

    setupEventListeners() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        const startBtn = document.getElementById('start-btn');
        const menu = document.getElementById('menu');
        const dayBtn = document.getElementById('day-btn');
        const nightBtn = document.getElementById('night-btn');

        console.log("Buttons found:", { startBtn: !!startBtn, dayBtn: !!dayBtn, nightBtn: !!nightBtn });

        const handleDay = (e) => {
            console.log("Day button clicked/pressed");
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            dayBtn.classList.add('active');
            nightBtn.classList.remove('active');
            this.world.setMode('day');
        };

        const handleNight = (e) => {
            console.log("Night button clicked/pressed");
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            nightBtn.classList.add('active');
            dayBtn.classList.remove('active');
            this.world.setMode('night');
        };

        const handleStart = (e) => {
            console.log("Play button clicked/pressed");
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            if (this.player && this.player.controls) {
                this.player.controls.lock();
            } else {
                console.error("Player or controls not found!");
            }
        };

        // Attach multiple event types for maximum compatibility
        if (dayBtn) {
            dayBtn.addEventListener('click', handleDay);
            dayBtn.addEventListener('pointerdown', handleDay);
        }

        if (nightBtn) {
            nightBtn.addEventListener('click', handleNight);
            nightBtn.addEventListener('pointerdown', handleNight);
        }

        if (startBtn) {
            startBtn.addEventListener('click', handleStart);
            startBtn.addEventListener('pointerdown', handleStart);
        }

        if (this.player && this.player.controls) {
            this.player.controls.addEventListener('lock', () => {
                console.log("Pointer Locked");
                menu.classList.add('hidden');
            });

            this.player.controls.addEventListener('unlock', () => {
                console.log("Pointer Unlocked");
                if (!this.player.inVehicle) menu.classList.remove('hidden');
            });
        }

        // Interaction Key
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyE') {
                if (this.player.inVehicle) {
                    this.player.exitVehicle();
                    // Re-lock pointer so player can move immediately
                    setTimeout(() => {
                        if (this.player.controls && !this.player.controls.isLocked) {
                            this.player.controls.lock();
                        }
                    }, 100);
                } else if (this.world.car) {
                    // Use world position for distance check when in vehicle
                    const playerWorldPos = new THREE.Vector3();
                    this.player.camera.getWorldPosition(playerWorldPos);
                    const dist = playerWorldPos.distanceTo(this.world.car.position);
                    console.log("Distance to car:", dist);
                    if (dist < 6) {
                        this.player.enterVehicle(this.world.car);
                    }
                }
            }
        });
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const delta = Math.min(this.clock.getDelta(), 0.1);

        // Update player even if unlocked (but maybe with different logic)
        // Actually character movement is inside player.update(delta) checks
        this.player.update(delta);

        // World always updates (zombies)
        this.world.update(delta);

        // Proximity Prompt for Car
        if (!this.player.inVehicle && this.world.car) {
            const dist = this.player.camera.position.distanceTo(this.world.car.position);
            const prompt = document.getElementById('shop-prompt'); // Re-use prompt area for simplicity
            if (dist < 6) {
                if (prompt) {
                    prompt.innerText = "PRESS 'E' TO DRIVE BMW";
                    prompt.style.display = 'block';
                    prompt.style.color = '#00ffff';
                }
            } else {
                if (prompt && prompt.innerText.includes('DRIVE')) {
                    prompt.style.display = 'none';
                }
            }
        }

        this.renderer.render(this.scene, this.camera);
    }
}

// Global error handling for debugging
window.onerror = function (msg, url, lineNo, columnNo, error) {
    console.error("GLOBAL ERROR:", msg, "at", url, ":", lineNo);
    return false;
};

// Robust Initialization
const startGame = () => {
    if (window.gameInstance) return;
    try {
        window.gameInstance = new Game();
    } catch (err) {
        console.error("Failed to start game:", err);
    }
};

if (document.readyState === 'complete' || document.readyState === 'interactive') {
    startGame();
} else {
    window.addEventListener('DOMContentLoaded', startGame);
}
