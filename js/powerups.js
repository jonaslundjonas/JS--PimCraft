import { POWERUPS } from './config.js';

// To add a power-up: add one entry. weight is how often it appears.
// parts: [color, width, height, depth, x, y, z]
export const POWERUP_KINDS = {
    strawberry: {
        weight: 5, message: 'STRAWBERRY +20', food: true, use: p => p.heal(20),
        parts: [[0xE8203A, 0.34, 0.22, 0.34, 0, 0.12, 0], [0xE8203A, 0.2, 0.16, 0.2, 0, -0.06, 0],
            [0x2E9E3A, 0.28, 0.06, 0.28, 0, 0.26, 0], [0xFFE66B, 0.05, 0.05, 0.36, 0.08, 0.14, 0], [0xFFE66B, 0.05, 0.05, 0.36, -0.08, 0.08, 0]]
    },
    heart: {
        weight: 2, message: 'BIG HEART +50', food: true, use: p => p.heal(50),
        parts: [[0xFF2D55, 0.2, 0.2, 0.16, -0.12, 0.16, 0], [0xFF2D55, 0.2, 0.2, 0.16, 0.12, 0.16, 0],
            [0xFF2D55, 0.44, 0.14, 0.16, 0, 0.04, 0], [0xFF2D55, 0.24, 0.12, 0.16, 0, -0.08, 0], [0xFFFFFF, 0.07, 0.07, 0.18, -0.14, 0.2, 0]]
    },
    shield: {
        weight: 1, message: 'SHIELD 10 SECONDS', use: p => p.boost('shield', 10),
        parts: [[0x40A0FF, 0.36, 0.3, 0.1, 0, 0.12, 0], [0x40A0FF, 0.2, 0.16, 0.1, 0, -0.1, 0], [0xFFFFFF, 0.08, 0.3, 0.12, 0, 0.08, 0]]
    },
    speed: {
        weight: 1, message: 'SPEED 10 SECONDS', use: p => p.boost('speed', 10),
        parts: [[0xFFE12E, 0.14, 0.24, 0.1, 0.06, 0.2, 0], [0xFFE12E, 0.32, 0.1, 0.1, 0, 0.06, 0], [0xFFE12E, 0.14, 0.24, 0.1, -0.06, -0.08, 0]]
    },
    power: {
        weight: 1, message: 'DOUBLE DAMAGE 10 SECONDS', use: p => p.boost('power', 10),
        parts: [[0xFF6A00, 0.18, 0.4, 0.18, 0, 0.06, 0], [0xFFC400, 0.1, 0.24, 0.2, 0, 0, 0], [0x2E9E3A, 0.08, 0.12, 0.08, 0, 0.32, 0]]
    }
};
// Food from animals. It never appears by itself, so it has no weight.
const meal = (energy, message, parts) => ({ weight: 0, food: true, message: `${message} +${energy}`, use: p => p.heal(energy), parts });
Object.assign(POWERUP_KINDS, {
    steak: meal(40, 'STEAK', [[0x9C3B2E, 0.42, 0.12, 0.3, 0, 0.06, 0], [0xF3D9C4, 0.44, 0.06, 0.08, 0, 0.09, 0.14], [0xC4574A, 0.3, 0.13, 0.16, -0.02, 0.06, -0.02], [0xFFFFFF, 0.1, 0.13, 0.1, 0.14, 0.06, -0.06]]),
    ham: meal(35, 'HAM', [[0xE88A94, 0.32, 0.28, 0.28, -0.05, 0.1, 0], [0xC4574A, 0.05, 0.22, 0.22, -0.22, 0.1, 0], [0xFFF6E8, 0.22, 0.08, 0.08, 0.2, 0.1, 0], [0xFFF6E8, 0.07, 0.15, 0.12, 0.32, 0.1, 0]]),
    mutton: meal(30, 'MUTTON', [[0xB5523F, 0.3, 0.24, 0.22, -0.06, 0.1, 0], [0xF3D9C4, 0.31, 0.07, 0.23, -0.06, 0.19, 0], [0xFFF6E8, 0.26, 0.07, 0.07, 0.18, 0.08, 0]]),
    drumstick: meal(25, 'DRUMSTICK', [[0xC9803A, 0.24, 0.26, 0.24, 0, 0.18, 0], [0xE0A050, 0.16, 0.1, 0.25, -0.02, 0.22, 0], [0xFFF6E8, 0.07, 0.22, 0.07, 0, -0.04, 0], [0xFFF6E8, 0.14, 0.07, 0.09, 0, -0.16, 0]]),
    stew: meal(20, 'STEW', [[0x8A5A34, 0.4, 0.18, 0.4, 0, 0.0, 0], [0x6B4426, 0.28, 0.06, 0.28, 0, -0.11, 0], [0xC9702E, 0.34, 0.03, 0.34, 0, 0.1, 0], [0xFF9A3A, 0.08, 0.06, 0.08, 0.07, 0.12, 0.05], [0x4FA34A, 0.06, 0.06, 0.06, -0.08, 0.12, -0.04]]),
    burger: meal(35, 'BURGER', [[0xD99A4E, 0.4, 0.13, 0.4, 0, 0.22, 0], [0x55A845, 0.44, 0.04, 0.44, 0, 0.13, 0], [0x6E3B26, 0.4, 0.09, 0.4, 0, 0.06, 0], [0xFFD23F, 0.42, 0.03, 0.42, 0, 0.115, 0], [0xD99A4E, 0.38, 0.08, 0.38, 0, -0.03, 0]]),
    froglegs: meal(15, 'FROG LEGS', [[0x8FBF4A, 0.12, 0.26, 0.12, -0.08, 0.12, 0], [0x8FBF4A, 0.12, 0.26, 0.12, 0.08, 0.12, 0], [0xF3E6CF, 0.07, 0.16, 0.07, -0.1, -0.06, 0], [0xF3E6CF, 0.07, 0.16, 0.07, 0.1, -0.06, 0], [0xA8D060, 0.26, 0.1, 0.14, 0, 0.26, 0]]),
    fish: meal(20, 'FISH', [[0xE8935A, 0.36, 0.2, 0.12, -0.03, 0.08, 0], [0xF6C9A0, 0.3, 0.08, 0.13, -0.03, 0.02, 0], [0xE8935A, 0.1, 0.26, 0.06, 0.22, 0.08, 0], [0x111111, 0.04, 0.04, 0.13, -0.14, 0.11, 0]]),
    seaweed: meal(20, 'SEAWEED', [[0x2F8F4A, 0.08, 0.44, 0.05, -0.12, 0.08, 0], [0x46B05C, 0.08, 0.34, 0.05, 0, 0.04, 0.05], [0x2F8F4A, 0.08, 0.4, 0.05, 0.12, 0.06, -0.03], [0x46B05C, 0.12, 0.06, 0.05, -0.06, 0.2, 0], [0x1F6B38, 0.36, 0.07, 0.14, 0, -0.13, 0]]),
    bamboo: meal(20, 'BAMBOO', [[0x7CC242, 0.1, 0.5, 0.1, -0.07, 0.08, 0], [0x5DA331, 0.12, 0.04, 0.12, -0.07, 0.18, 0], [0x5DA331, 0.12, 0.04, 0.12, -0.07, 0, 0], [0x7CC242, 0.1, 0.38, 0.1, 0.09, 0.02, 0.03], [0x5DA331, 0.12, 0.04, 0.12, 0.09, 0.08, 0.03], [0x3F8F2E, 0.2, 0.05, 0.08, 0.1, 0.3, 0]]),
    banana: meal(20, 'BANANA', [[0xFFD93B, 0.12, 0.26, 0.12, 0.1, 0.04, 0], [0xFFD93B, 0.12, 0.18, 0.12, 0.04, 0.2, 0], [0xFFD93B, 0.12, 0.16, 0.12, 0.03, -0.12, 0], [0xFFD93B, 0.14, 0.1, 0.12, -0.07, -0.19, 0], [0x7A5A22, 0.06, 0.1, 0.06, 0, 0.32, 0], [0x7A5A22, 0.05, 0.06, 0.06, -0.15, -0.19, 0]])
});
const NAMES = Object.keys(POWERUP_KINDS);

export class PowerUps {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.list = [];
        this.timer = 0;
        this.time = 0;
        this.plenty = 1;                // how often food appears, from the difficulty
        this.onPickup = () => {};       // (kind)
        this.models = {};
        for (const name of NAMES) {
            this.models[name] = POWERUP_KINDS[name].parts.map(([color, w, h, d, x, y, z]) => ({
                geometry: new THREE.BoxGeometry(w, h, d),
                material: new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.45 }),
                at: [x, y, z]
            }));
        }
    }

    clear() {
        this.list.forEach(p => this.scene.remove(p.mesh));
        this.list = [];
        this.timer = 2;
    }

    // Food is chosen more often when the player is hurt.
    randomName(health) {
        const weight = n => POWERUP_KINDS[n].weight * (POWERUP_KINDS[n].food && health < POWERUPS.lowHealth ? 3 : 1);
        let pick = Math.random() * NAMES.reduce((sum, n) => sum + weight(n), 0);
        return NAMES.find(n => (pick -= weight(n)) < 0) || NAMES[0];
    }

    // chase: flies to the player from any distance, like a fish on a line.
    add(name, x, y, z, life = Infinity, chase = false) {
        const mesh = new THREE.Group();
        for (const part of this.models[name]) {
            const m = new THREE.Mesh(part.geometry, part.material);
            m.position.set(...part.at);
            m.castShadow = true;
            mesh.add(m);
        }
        mesh.scale.setScalar(1.4);
        mesh.position.set(x, y, z);
        this.scene.add(mesh);
        this.list.push({ name, mesh, y, life, chase });
    }

    // Falls to the ground first, so nothing hangs in the air out of reach.
    drop(name, x, y, z, life, chase = false) {
        const down = this.world.raycast(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0), 30);
        this.add(name, x, down ? y - down.distance + 0.5 : y, z, life, chase);
    }

    spawnNear(player) {
        for (let i = 0; i < 10; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = POWERUPS.minDistance + Math.random() * (POWERUPS.maxDistance - POWERUPS.minDistance);
            const x = Math.floor(player.pos.x + Math.cos(angle) * distance);
            const z = Math.floor(player.pos.z + Math.sin(angle) * distance);
            // On open ground only: not on tree tops or roofs, where you cannot see them.
            const y = this.world.terrain.height(x, z) + 1;
            if (!this.world.isLoaded(x, z) || this.world.topOf(x, z) > y || !this.world.isDry(x, z)) continue;
            this.add(this.randomName(player.health), x + 0.5, this.world.topOf(x, z) + 0.5, z + 0.5);
            return;
        }
    }

    update(dt, player, appear = true) {
        this.time += dt;
        if (appear) this.timer -= dt * (player.health < POWERUPS.lowHealth ? 2 : 1) * this.plenty;
        if (this.timer <= 0) {
            this.timer = POWERUPS.spawnEvery;
            if (this.list.length < POWERUPS.max) this.spawnNear(player);
        }
        this.list = this.list.filter(item => {
            const { mesh } = item;
            const kind = POWERUP_KINDS[item.name];
            item.life -= dt;
            mesh.rotation.y += dt * 2;
            mesh.position.y = item.y + Math.sin(this.time * 3 + mesh.position.x) * 0.1;
            // Close by, it flies to you, so you never have to aim for it.
            const dx = player.pos.x - mesh.position.x, dz = player.pos.z - mesh.position.z;
            const dy = player.pos.y + 0.9 - item.y;
            const distance = Math.hypot(dx, dy, dz);
            if (distance < 1.3) {
                kind.use(player);
                this.onPickup(kind);
            } else if (item.life > 0 && distance < 70) {
                if (item.chase || distance < POWERUPS.magnet) {
                    const pull = Math.min(1, dt * (5 + 16 / distance));
                    mesh.position.x += dx * pull;
                    mesh.position.z += dz * pull;
                    item.y += dy * pull;
                }
                return true;
            }
            this.scene.remove(mesh);
            return false;
        });
    }
}
