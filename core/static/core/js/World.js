import * as THREE from 'three';

export class World {
    constructor(scene) {
        this.scene = scene;
        this.targets = [];
        this.player = null;
        this.mode = 'night'; // default
        this.zombieLimit = 30;
        this.boundary = 250;

        this.createLights();
        this.createEnvironment();
        this.createRoads();
        this.createCity();
        this.car = this.createCar();
        this.createShops();

        // Initial spawn
        for (let i = 0; i < 15; i++) {
            this.spawnZombie();
        }
    }

    setPlayer(player) {
        this.player = player;
    }

    setMode(mode) {
        this.mode = mode;
        this.updateAtmosphere();
    }

    updateAtmosphere() {
        if (!this.sunLight || !this.ambientLight) {
            console.warn("Attempted to update atmosphere before lights were initialized.");
            return;
        }

        if (this.mode === 'day') {
            this.scene.background = new THREE.Color(0x87ceeb); // Sky blue
            this.scene.fog = new THREE.Fog(0x87ceeb, 20, 400);
            this.sunLight.intensity = 2.0;
            if (this.sunLight.color) this.sunLight.color.set(0xffffff);
            this.ambientLight.intensity = 1.0;
        } else {
            this.scene.background = new THREE.Color(0x050b1a); // Dark blue dusk
            this.scene.fog = new THREE.Fog(0x050b1a, 10, 300);
            this.sunLight.intensity = 1.5;
            if (this.sunLight.color) this.sunLight.color.set(0xaabbff);
            this.ambientLight.intensity = 0.8;
        }
        console.log("Atmosphere updated to:", this.mode);
    }

    createRoads() {
        const roadMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
        const lineMat = new THREE.MeshBasicMaterial({ color: 0xaaaaaa });
        const roadWidth = 20;
        const b = this.boundary;

        // X-axis roads
        for (let z = -b + 50; z < b; z += 100) {
            const road = new THREE.Mesh(new THREE.PlaneGeometry(b * 2, roadWidth), roadMat);
            road.rotation.x = -Math.PI / 2;
            road.position.set(0, 0.06, z);
            road.receiveShadow = true;
            this.scene.add(road);

            // Lines
            for (let x = -b + 5; x < b; x += 10) {
                const line = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.4), lineMat);
                line.rotation.x = -Math.PI / 2;
                line.position.set(x, 0.07, z);
                this.scene.add(line);
            }
        }

        // Z-axis roads
        for (let x = -b + 50; x < b; x += 100) {
            const road = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, b * 2), roadMat);
            road.rotation.x = -Math.PI / 2;
            road.position.set(x, 0.055, 0);
            road.receiveShadow = true;
            this.scene.add(road);

            // Lines
            for (let z = -b + 5; z < b; z += 10) {
                const line = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 4), lineMat);
                line.rotation.x = -Math.PI / 2;
                line.position.set(x, 0.07, z);
                this.scene.add(line);
            }
        }
    }

    createLights() {
        this.ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        this.scene.add(this.ambientLight);

        this.sunLight = new THREE.DirectionalLight(0xaabbff, 1.5);
        this.sunLight.position.set(100, 200, 100);
        this.sunLight.castShadow = true;

        this.sunLight.shadow.mapSize.width = 2048;
        this.sunLight.shadow.mapSize.height = 2048;
        this.sunLight.shadow.camera.near = 0.5;
        this.sunLight.shadow.camera.far = 1000;
        this.sunLight.shadow.camera.left = -300;
        this.sunLight.shadow.camera.right = 300;
        this.sunLight.shadow.camera.top = 300;
        this.sunLight.shadow.camera.bottom = -300;

        this.scene.add(this.sunLight);

        const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x333333, 1.0);
        this.scene.add(hemiLight);
    }

    createEnvironment() {
        // Floor matches boundaries - LUSH GRASS EFFECT
        const floorSize = this.boundary * 2;
        const floorGeo = new THREE.PlaneGeometry(floorSize, floorSize);

        // Use a high-quality green material with roughness for realism
        const floorMat = new THREE.MeshStandardMaterial({
            color: 0x2d5a27, // Forest Green
            roughness: 0.8,
            metalness: 0.0,
            flatShading: false
        });

        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        this.scene.add(floor);

        // Subtle dark grid to prevent "pixelated" look and preserve depth
        const grid = new THREE.GridHelper(floorSize, 40, 0x112211, 0x112211);
        grid.position.y = 0.05;
        grid.material.opacity = 0.2;
        grid.material.transparent = true;
        this.scene.add(grid);

        // Boundary Walls (Optional visual guide)
        const wallMat = new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.1, side: THREE.DoubleSide });
        const wallH = 10;

        // North
        const nWall = new THREE.Mesh(new THREE.PlaneGeometry(floorSize, wallH), wallMat);
        nWall.position.set(0, wallH / 2, -this.boundary);
        this.scene.add(nWall);
        // South
        const sWall = new THREE.Mesh(new THREE.PlaneGeometry(floorSize, wallH), wallMat);
        sWall.position.set(0, wallH / 2, this.boundary);
        sWall.rotation.y = Math.PI;
        this.scene.add(sWall);
        // East
        const eWall = new THREE.Mesh(new THREE.PlaneGeometry(floorSize, wallH), wallMat);
        eWall.position.set(this.boundary, wallH / 2, 0);
        eWall.rotation.y = -Math.PI / 2;
        this.scene.add(eWall);
        // West
        const wWall = new THREE.Mesh(new THREE.PlaneGeometry(floorSize, wallH), wallMat);
        wWall.position.set(-this.boundary, wallH / 2, 0);
        wWall.rotation.y = Math.PI / 2;
        this.scene.add(wWall);

        this.updateAtmosphere();
    }

    createCity() {
        const buildingMat = new THREE.MeshStandardMaterial({
            color: 0x333333,
            roughness: 0.5,
            metalness: 0.2
        });
        const windowMat = new THREE.MeshBasicMaterial({ color: 0xffffaa });

        const b = this.boundary - 50;
        for (let x = -b; x <= b; x += 50) {
            for (let z = -b; z <= b; z += 50) {
                // Respect Road areas (roads are at +/- 50, 150, 250 etc relative to start)
                // Roads are 20 wide, so we skip if x or z is close to a road line
                const isNearXRoad = (Math.abs(x - 50) % 100 < 30) || (Math.abs(x + 50) % 100 < 30);
                const isNearZRoad = (Math.abs(z - 50) % 100 < 30) || (Math.abs(z + 50) % 100 < 30);

                if (isNearXRoad || isNearZRoad) continue;
                if (Math.abs(x) < 30 && Math.abs(z) < 30) continue;

                const height = 15 + Math.random() * 60;
                const width = 20 + Math.random() * 10;
                const depth = 20 + Math.random() * 10;

                const building = this.addBox(width, height, depth, x, height / 2, z, buildingMat);

                for (let h = 4; h < height - 4; h += 6) {
                    for (let side = 0; side < 4; side++) {
                        if (Math.random() > 0.4) {
                            const winColor = Math.random() > 0.3 ? 0xffffaa : (Math.random() > 0.5 ? 0xccffff : 0xffaaaa);
                            const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2), new THREE.MeshBasicMaterial({ color: winColor }));
                            if (side === 0) { win.position.set(width / 2 + 0.1, h - height / 2, (Math.random() - 0.5) * depth * 0.7); win.rotation.y = Math.PI / 2; }
                            if (side === 1) { win.position.set(-width / 2 - 0.1, h - height / 2, (Math.random() - 0.5) * depth * 0.7); win.rotation.y = -Math.PI / 2; }
                            if (side === 2) { win.position.set((Math.random() - 0.5) * width * 0.7, h - height / 2, depth / 2 + 0.1); }
                            if (side === 3) { win.position.set((Math.random() - 0.5) * width * 0.7, h - height / 2, -depth / 2 - 0.1); win.rotation.y = Math.PI; }
                            building.add(win);
                        }
                    }
                }
            }
        }
    }

    createCar() {
        const carGroup = new THREE.Group();

        // Materials
        const bodyMat = new THREE.MeshStandardMaterial({
            color: 0x0033aa,
            metalness: 1.0,
            roughness: 0.2,
            envMapIntensity: 1.0
        });
        const glassMat = new THREE.MeshStandardMaterial({ color: 0x88ccff, transparent: true, opacity: 0.5 });
        const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
        const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff }); // Headlights
        const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff0000 }); // Taillights

        // Main Body
        const body = new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 4.2), bodyMat);
        body.position.y = 0.6;
        body.castShadow = true;
        carGroup.add(body);

        // Upper part (Cabin)
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 2.4), bodyMat);
        cabin.position.set(0, 1.2, -0.2);
        cabin.castShadow = true;
        carGroup.add(cabin);

        // Windows (Front/Back)
        const fWin = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), glassMat);
        fWin.position.set(0, 1.2, -1.41);
        fWin.rotation.x = -0.4;
        carGroup.add(fWin);

        const bWin = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), glassMat);
        bWin.position.set(0, 1.2, 1.01);
        bWin.rotation.x = 0.4;
        carGroup.add(bWin);

        // Headlights (Glowing)
        const hlGeo = new THREE.BoxGeometry(0.4, 0.2, 0.1);
        const lHl = new THREE.Mesh(hlGeo, lightMat);
        lHl.position.set(-0.7, 0.6, -2.11);
        carGroup.add(lHl);
        const rHl = new THREE.Mesh(hlGeo, lightMat);
        rHl.position.set(0.7, 0.6, -2.11);
        carGroup.add(rHl);

        // Tail lights
        const tlGeo = new THREE.BoxGeometry(0.5, 0.15, 0.1);
        const lTl = new THREE.Mesh(tlGeo, tailLightMat);
        lTl.position.set(-0.7, 0.7, 2.11);
        carGroup.add(lTl);
        const rTl = new THREE.Mesh(tlGeo, tailLightMat);
        rTl.position.set(0.7, 0.7, 2.11);
        carGroup.add(rTl);

        // Kidney Grille (BMW Signature)
        const grilleMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const lGrille = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.1), grilleMat);
        lGrille.position.set(-0.2, 0.55, -2.11);
        carGroup.add(lGrille);
        const rGrille = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.1), grilleMat);
        rGrille.position.set(0.2, 0.55, -2.11);
        carGroup.add(rGrille);

        // Wheels
        const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.4, 16);
        wheelGeo.rotateZ(Math.PI / 2);

        const wPos = [[0.95, 0.45, 1.3], [-0.95, 0.45, 1.3], [0.95, 0.45, -1.5], [-0.95, 0.45, -1.5]];
        wPos.forEach(p => {
            const wheel = new THREE.Mesh(wheelGeo, wheelMat);
            wheel.position.set(...p);
            carGroup.add(wheel);
        });

        carGroup.position.set(10, 0, 10);
        carGroup.userData.isVehicle = true;
        carGroup.userData.speed = 0;
        carGroup.userData.maxSpeed = 25;
        carGroup.userData.acceleration = 15;
        carGroup.userData.steering = 0;

        this.scene.add(carGroup);
        return carGroup;
    }

    createShops() {
        const stallMat = new THREE.MeshStandardMaterial({ color: 0x553311 });
        const roofMat = new THREE.MeshStandardMaterial({ color: 0xaa2222 });
        const interiorMat = new THREE.MeshStandardMaterial({ color: 0x332211 });

        const b = this.boundary - 20;
        for (let x = -b; x < b; x += 100) {
            const shop = new THREE.Group();

            // Exterior (U-shape to have an open front)
            const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 4), stallMat);
            leftWall.position.set(-1.9, 1.5, 0);
            shop.add(leftWall);
            const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 4), stallMat);
            rightWall.position.set(1.9, 1.5, 0);
            shop.add(rightWall);
            const backWall = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.2), stallMat);
            backWall.position.set(0, 1.5, -1.9);
            shop.add(backWall);

            // Roof
            const roof = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.4, 4.5), roofMat);
            roof.position.y = 3.2;
            shop.add(roof);

            // Interior Details: Counter
            const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1, 1), interiorMat);
            counter.position.set(0, 0.5, 1);
            shop.add(counter);

            // Shelves on back wall
            for (let h = 1.2; h < 2.5; h += 0.6) {
                const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 0.5), interiorMat);
                shelf.position.set(0, h, -1.6);
                shop.add(shelf);
            }

            // Weapon Prop on counter
            const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.05), new THREE.MeshStandardMaterial({ color: 0x111111 }));
            gunBody.position.set(0.5, 1.1, 1);
            shop.add(gunBody);

            // "OPEN" sign
            const signMat = new THREE.MeshBasicMaterial({ color: 0xffcc00 });
            const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.4), signMat);
            sign.position.set(0, 2.7, 1.91);
            shop.add(sign);

            shop.position.set(x + 15, 0, 50 + 15);
            shop.rotation.y = Math.PI; // Face the road
            this.scene.add(shop);
        }
    }

    addBox(w, h, d, x, y, z, mat) {
        const geo = new THREE.BoxGeometry(w, h, d);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);
        return mesh;
    }

    spawnZombie() {
        if (this.targets.length >= this.zombieLimit) return;

        const npcGroup = new THREE.Group();
        const skinColor = 0x88bb77;
        const clothColor = 0x442222;
        const skinMat = () => new THREE.MeshStandardMaterial({ color: skinColor });

        // === LEGS ===
        const legGeo = new THREE.CylinderGeometry(0.09, 0.07, 0.85, 8);
        legGeo.translate(0, -0.425, 0);
        const legMat = new THREE.MeshStandardMaterial({ color: 0x222244 });
        const lLeg = new THREE.Mesh(legGeo, legMat); lLeg.position.set(-0.14, 0.85, 0);
        const rLeg = new THREE.Mesh(legGeo, legMat); rLeg.position.set(0.14, 0.85, 0);
        npcGroup.userData.legs = [lLeg, rLeg];

        // === TORSO ===
        const torsoMat = new THREE.MeshStandardMaterial({ color: clothColor });
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.75, 0.28), torsoMat);
        torso.position.y = 1.25;

        // === NECK ===
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 8), skinMat());
        neck.position.y = 1.68;

        // === HEAD ===
        const headGroup = new THREE.Group();
        headGroup.position.y = 1.88;

        const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), skinMat());
        headGroup.add(headMesh);

        // --- Eyes ---
        const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });

        const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8);
        const pupilGeo = new THREE.SphereGeometry(0.022, 8, 8);

        const lEye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
        lEye.position.set(-0.082, 0.04, -0.185);
        const lPupil = new THREE.Mesh(pupilGeo, pupilMat);
        lPupil.position.set(-0.082, 0.04, -0.203);

        const rEye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
        rEye.position.set(0.082, 0.04, -0.185);
        const rPupil = new THREE.Mesh(pupilGeo, pupilMat);
        rPupil.position.set(0.082, 0.04, -0.203);

        headGroup.add(lEye, lPupil, rEye, rPupil);

        // --- Eyebrows ---
        const browMat = new THREE.MeshBasicMaterial({ color: 0x221100 });
        const browGeo = new THREE.BoxGeometry(0.08, 0.018, 0.018);

        const lBrow = new THREE.Mesh(browGeo, browMat);
        lBrow.position.set(-0.082, 0.1, -0.195);
        lBrow.rotation.z = 0.15;

        const rBrow = new THREE.Mesh(browGeo, browMat);
        rBrow.position.set(0.082, 0.1, -0.195);
        rBrow.rotation.z = -0.15;

        headGroup.add(lBrow, rBrow);

        // --- Nose ---
        const noseMat = new THREE.MeshStandardMaterial({ color: 0x77aa66 });
        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.05), noseMat);
        nose.position.set(0, -0.02, -0.21);
        headGroup.add(nose);

        // --- Mouth ---
        const mouthMat = new THREE.MeshBasicMaterial({ color: 0x882222 });
        const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.02), mouthMat);
        mouth.position.set(0, -0.09, -0.2);
        headGroup.add(mouth);

        // --- Ears ---
        const earGeo = new THREE.SphereGeometry(0.04, 8, 8);
        const lEar = new THREE.Mesh(earGeo, skinMat());
        lEar.position.set(-0.21, 0.0, 0.0);
        lEar.scale.set(0.6, 1.0, 0.5);
        const rEar = new THREE.Mesh(earGeo, skinMat());
        rEar.position.set(0.21, 0.0, 0.0);
        rEar.scale.set(0.6, 1.0, 0.5);
        headGroup.add(lEar, rEar);

        // === ARMS ===
        const armGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.65, 8);
        const leftArm = new THREE.Mesh(armGeo, skinMat());
        leftArm.position.set(-0.34, 1.3, 0); leftArm.rotation.z = 0.25;
        const rightArm = new THREE.Mesh(armGeo, skinMat());
        rightArm.position.set(0.34, 1.3, 0); rightArm.rotation.z = -0.25;

        npcGroup.add(lLeg, rLeg, torso, neck, headGroup, leftArm, rightArm);

        let spawnX, spawnZ;
        const range = this.boundary - 10;
        do {
            spawnX = (Math.random() - 0.5) * (range * 2);
            spawnZ = (Math.random() - 0.5) * (range * 2);
        } while (Math.sqrt(spawnX * spawnX + spawnZ * spawnZ) < 50);

        npcGroup.position.set(spawnX, 0, spawnZ);
        npcGroup.userData.isTarget = true;
        npcGroup.userData.health = 60;
        npcGroup.userData.speed = 3 + Math.random() * 4;
        npcGroup.userData.attackTimer = 0;

        npcGroup.userData.onHit = (damage) => {
            npcGroup.userData.health -= damage;
            torso.material.color.set(0xff0000);
            setTimeout(() => torso.material.color.set(clothColor), 50);
            if (npcGroup.userData.health <= 0) {
                this.scene.remove(npcGroup);
                this.targets = this.targets.filter(t => t !== npcGroup);
                setTimeout(() => this.spawnZombie(), 3000);
            }
        };

        this.scene.add(npcGroup);
        this.targets.push(npcGroup);
    }

    update(delta) {
        if (!this.player) return;

        // Use world position so it works correctly when camera is inside a vehicle
        const pPos = new THREE.Vector3();
        this.player.camera.getWorldPosition(pPos);

        this.targets.forEach(z => {
            const dx = pPos.x - z.position.x;
            const dz = pPos.z - z.position.z;
            const dist = Math.sqrt(dx * dx + dz * dz);

            if (dist < 100) {
                const nx = dx / dist;
                const nz = dz / dist;
                z.position.x += nx * z.userData.speed * delta;
                z.position.z += nz * z.userData.speed * delta;
                // + Math.PI fixes pedestrians walking backwards
                z.rotation.y = Math.atan2(nx, nz) + Math.PI;

                // Walking animation
                z.userData.walkTimer = (z.userData.walkTimer || 0) + delta * z.userData.speed * 2.5;
                if (z.userData.legs) {
                    z.userData.legs[0].rotation.x = Math.sin(z.userData.walkTimer) * 0.6;
                    z.userData.legs[1].rotation.x = Math.sin(z.userData.walkTimer + Math.PI) * 0.6;
                    // Body bobbing
                    z.position.y = Math.abs(Math.sin(z.userData.walkTimer * 2)) * 0.05;
                }

                if (dist < 2.0) {
                    z.userData.attackTimer -= delta;
                    if (z.userData.attackTimer <= 0) {
                        this.player.takeDamage(15);
                        z.userData.attackTimer = 1.0;
                    }
                }
            }
        });
    }
}
