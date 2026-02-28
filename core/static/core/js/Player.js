import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export class Player {
    constructor(camera, domElement, scene) {
        this.camera = camera;
        this.scene = scene;
        this.controls = new PointerLockControls(camera, domElement);

        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.canJump = false;

        this.raycaster = new THREE.Raycaster();
        this.ammo = 30;
        this.maxAmmo = 30;
        this.reserveAmmo = 90;
        this.boundary = 250;
        this.health = 100;
        this.money = 0;
        this.inVehicle = false;
        this.currentVehicle = null;

        // Weapons system
        this.weapons = {
            rifle: { name: 'Assault Rifle', damage: 20, maxAmmo: 30, fireRate: 0.1, color: 0x151515 },
            smg: { name: 'SMG', damage: 15, maxAmmo: 50, fireRate: 0.05, color: 0x224422 }
        };
        this.currentWeapon = 'rifle';

        this.setupEventListeners();
        this.createWeapon();
        this.createFlashlight();
    }

    setupEventListeners() {
        const onKeyDown = (event) => {
            switch (event.code) {
                case 'KeyW': this.moveForward = true; break;
                case 'KeyA': this.moveLeft = true; break;
                case 'KeyS': this.moveBackward = true; break;
                case 'KeyD': this.moveRight = true; break;
                case 'Space': if (this.canJump) this.velocity.y += 12; this.canJump = false; break;
            }
        };

        const onKeyUp = (event) => {
            switch (event.code) {
                case 'KeyW': this.moveForward = false; break;
                case 'KeyA': this.moveLeft = false; break;
                case 'KeyS': this.moveBackward = false; break;
                case 'KeyD': this.moveRight = false; break;
            }
        };

        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('keyup', onKeyUp);
        document.addEventListener('mousedown', () => {
            if (!this.inVehicle) this.shoot();
        });
        document.addEventListener('keydown', (event) => {
            if (event.code === 'KeyR' && !this.inVehicle) this.reload();
            if (event.code === 'KeyB' && !this.inVehicle) this.buyWeapon('smg');
        });
    }

    enterVehicle(vehicle) {
        this.inVehicle = true;
        this.currentVehicle = vehicle;
        this.gun.visible = false;

        // Remove camera from scene and attach to vehicle for 3rd person follow
        this.scene.remove(this.camera);
        this.camera.position.set(0, 3, 8); // Behind and above the car (local Z+)
        this.camera.lookAt(new THREE.Vector3(0, 0, 0)); // Look at car center
        this.currentVehicle.add(this.camera);

        console.log("Player entered vehicle");
    }

    exitVehicle() {
        if (!this.currentVehicle) return;

        // Get world position before detaching
        const worldPos = new THREE.Vector3();
        this.camera.getWorldPosition(worldPos);
        this.currentVehicle.remove(this.camera);

        // Re-add camera to scene
        this.scene.add(this.camera);

        // Offset slightly from car to the side
        this.camera.position.copy(worldPos);
        this.camera.position.x += 3;
        this.camera.position.y = 1.7;
        this.camera.rotation.set(0, 0, 0); // Reset any tilt

        this.inVehicle = false;
        this.currentVehicle = null;
        this.gun.visible = true;
        console.log("Player exited vehicle");
    }

    addMoney(amount) {
        this.money += amount;
        this.updateHUD();
    }

    buyWeapon(weaponId) {
        if (this.money >= 500 && this.currentWeapon !== weaponId) {
            this.money -= 500;
            this.currentWeapon = weaponId;
            const w = this.weapons[weaponId];
            this.maxAmmo = w.maxAmmo;
            this.ammo = w.maxAmmo;
            this.reserveAmmo = 150;

            // Visual change (color)
            this.gun.children[0].material.color.set(w.color);
            this.updateHUD();
            alert(`SOTIB OLINDI: ${w.name}!`);
        } else if (this.currentWeapon === weaponId) {
            // Already owned
        } else {
            alert("MABLAG' YETARLI EMAS! ($500 kerak)");
        }
    }

    reload() {
        if (this.ammo < this.maxAmmo && this.reserveAmmo > 0) {
            const needed = this.maxAmmo - this.ammo;
            const toReload = Math.min(needed, this.reserveAmmo);
            this.ammo += toReload;
            this.reserveAmmo -= toReload;
            this.updateHUD();

            // Reload animation
            this.gun.rotation.x += 0.5;
            setTimeout(() => this.gun.rotation.x -= 0.5, 300);
        }
    }

    createFlashlight() {
        // High-intensity spotlight for dark city visibility
        this.flashlight = new THREE.SpotLight(0xffffff, 15, 80, Math.PI / 5, 0.3, 1);
        this.flashlight.position.set(0.2, -0.2, 0);
        this.flashlight.target.position.set(0, 0, -10);
        this.camera.add(this.flashlight);
        this.camera.add(this.flashlight.target);
    }

    createWeapon() {
        // Elite Realistic Assault Rifle Project
        const gunGroup = new THREE.Group();

        const steelMat = new THREE.MeshStandardMaterial({ color: 0x151515, metalness: 0.9, roughness: 0.2 });
        const blackPolymer = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });
        const chromeMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 1.0, roughness: 0.1 });

        // Receiver (Upper & Lower)
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.35), steelMat);
        const lower = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.25), steelMat);
        lower.position.set(0, -0.05, 0.05);

        // Barrel (Longer and more cylindrical segments)
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 12), chromeMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.z = -0.45;

        // Muzzle Break (Detailed tactical)
        const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), steelMat);
        muzzle.rotation.x = Math.PI / 2;
        muzzle.position.z = -0.75;

        // Handguard (Rail system look)
        const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.3), blackPolymer);
        handguard.position.z = -0.2;

        // Magazine (Tactical Curved)
        const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.1), blackPolymer);
        mag.position.set(0, -0.18, -0.05);
        mag.rotation.x = -0.15;

        // Pistol Grip (Ergonomic angle)
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.08), blackPolymer);
        grip.position.set(0, -0.16, 0.15);
        grip.rotation.x = -0.4;

        // Buffer Tube & Tactical Stock
        const buffer = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 8), steelMat);
        buffer.rotation.x = Math.PI / 2;
        buffer.position.z = 0.2;
        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.2), blackPolymer);
        stock.position.set(0, -0.05, 0.3);

        // Holographic Sight (EOTech style)
        const sightBase = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.12), blackPolymer);
        sightBase.position.y = 0.08;
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.01), new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.3 }));
        glass.position.set(0, 0.12, 0.03);
        const reticle = new THREE.Mesh(new THREE.CircleGeometry(0.012, 16), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
        reticle.position.set(0, 0.12, 0.02);

        gunGroup.add(upper, lower, barrel, muzzle, handguard, mag, grip, buffer, stock, sightBase, glass, reticle);

        // Final positioning (Deeper in hand for realism)
        gunGroup.position.set(0.35, -0.35, -0.5);
        this.camera.add(gunGroup);
        this.scene.add(this.camera);
        this.gun = gunGroup;
    }

    shoot() {
        if (!this.controls.isLocked || this.ammo <= 0) return;

        const weapon = this.weapons[this.currentWeapon];
        this.ammo--;
        this.updateHUD();

        // Muzzle Flash
        const flash = new THREE.PointLight(0xffaa00, 20, 10);
        flash.position.set(0.35, -0.3, -1.2);
        this.camera.add(flash);
        setTimeout(() => this.camera.remove(flash), 40);

        // Recoil
        this.gun.position.z += 0.08;
        this.gun.rotation.x -= 0.12;
        setTimeout(() => {
            this.gun.position.z -= 0.08;
            this.gun.rotation.x += 0.12;
        }, 60);

        // Raycasting
        this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
        const intersects = this.raycaster.intersectObjects(this.scene.children, true);

        if (intersects.length > 0) {
            let target = intersects[0].object;
            while (target && !target.userData.onHit && target.parent) {
                target = target.parent;
            }

            if (target && target.userData.onHit) {
                target.userData.onHit(weapon.damage);
                if (target.userData.health <= 0) {
                    this.addMoney(50); // Reward for kill
                }
            }

            const impact = new THREE.Mesh(
                new THREE.SphereGeometry(0.06),
                new THREE.MeshBasicMaterial({ color: 0xffdd00 })
            );
            impact.position.copy(intersects[0].point);
            this.scene.add(impact);
            setTimeout(() => this.scene.remove(impact), 100);
        }
    }

    takeDamage(amount) {
        if (this.health <= 0) return;
        this.health -= amount;
        this.updateHUD();

        this.camera.position.y -= 0.1;
        setTimeout(() => this.camera.position.y += 0.1, 50);

        if (this.health <= 0) {
            this.health = 0;
            this.onDeath();
        }
    }

    onDeath() {
        alert("YOU DIED! ZOMBIES ATE YOUR BRAINS. RESTARTING...");
        window.location.reload();
    }

    updateHUD() {
        const ammoEl = document.getElementById('ammo-count');
        if (ammoEl) ammoEl.innerText = `${this.ammo} / ${this.reserveAmmo}`;
        const healthEl = document.getElementById('health-bar');
        if (healthEl) healthEl.style.width = `${this.health}%`;
        const moneyEl = document.getElementById('money-count');
        if (moneyEl) moneyEl.innerText = `$${this.money}`;
    }

    update(delta) {
        if (this.inVehicle && this.currentVehicle) {
            const v = this.currentVehicle;
            const stats = v.userData;

            // Basic Car Physics
            if (this.moveForward) stats.speed += stats.acceleration * delta;
            if (this.moveBackward) stats.speed -= stats.acceleration * delta;

            // Steering
            if (Math.abs(stats.speed) > 1) {
                const steerDir = stats.speed > 0 ? 1 : -1;
                if (this.moveLeft) v.rotation.y += 2 * delta * steerDir;
                if (this.moveRight) v.rotation.y -= 2 * delta * steerDir;
            }

            // Friction/Drag
            stats.speed *= 0.98;
            if (Math.abs(stats.speed) < 0.1) stats.speed = 0;

            stats.speed = Math.min(Math.max(stats.speed, -stats.maxSpeed / 2), stats.maxSpeed);

            // Move car
            v.translateZ(-stats.speed * delta);

            // Boundary Clamping for Car
            v.position.x = Math.max(-this.boundary, Math.min(this.boundary, v.position.x));
            v.position.z = Math.max(-this.boundary, Math.min(this.boundary, v.position.z));

            return;
        }

        if (!this.controls.isLocked) return;

        this.velocity.x -= this.velocity.x * 12.0 * delta;
        this.velocity.z -= this.velocity.z * 12.0 * delta;
        this.velocity.y -= 9.8 * 4.0 * delta;

        this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
        this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
        this.direction.normalize();

        const speed = 120.0;
        if (this.moveForward || this.moveBackward) this.velocity.z -= this.direction.z * speed * delta;
        if (this.moveLeft || this.moveRight) this.velocity.x -= this.direction.x * speed * delta;

        this.controls.moveRight(-this.velocity.x * delta);
        this.controls.moveForward(-this.velocity.z * delta);

        // Boundary Clamping
        this.camera.position.x = Math.max(-this.boundary, Math.min(this.boundary, this.camera.position.x));
        this.camera.position.z = Math.max(-this.boundary, Math.min(this.boundary, this.camera.position.z));

        this.camera.position.y += (this.velocity.y * delta);

        if (this.camera.position.y < 1.7) {
            this.velocity.y = 0;
            this.camera.position.y = 1.7;
            this.canJump = true;
        }

        // Weapon Sway Logic
        const t = Date.now() * 0.005;
        if (this.moveForward || this.moveBackward || this.moveLeft || this.moveRight) {
            this.gun.position.y = -0.35 + Math.sin(t * 3.5) * 0.015;
            this.gun.position.x = 0.35 + Math.cos(t * 1.8) * 0.015;
        } else {
            this.gun.position.y = THREE.MathUtils.lerp(this.gun.position.y, -0.35, 0.1);
        }
    }
}
