// To add a weapon: add one entry. kind decides what it does:
//   tool   mines blocks and hits one creature; mines says how:
//          one block, a tree, soft ground 3 wide, everything 3 wide, or liquid;
//          fish, wand, paint, hook, light and rocket are explained in help
//   melee  hits one creature
//   smash  hits every creature around the point of impact
//   shoot  fires what shot says        throw  lobs a bomb
// parts: [color, width, height, depth, x, y, z, rotation around z]
export const WEAPONS = [
    {
        label: 'Pickaxe', kind: 'tool', mines: 'one', damage: 1, reach: 4, cooldown: 0.25, push: 10, up: 5,
        parts: [
            [0x7A5236, 0.045, 0.6, 0.045, 0, 0, 0], [0x9AA2AE, 0.36, 0.08, 0.08, 0, 0.3, 0],
            [0xC4CCD6, 0.08, 0.07, 0.07, 0.2, 0.26, 0], [0xC4CCD6, 0.08, 0.07, 0.07, -0.2, 0.26, 0],
            [0xC4CCD6, 0.05, 0.07, 0.06, 0.24, 0.21, 0], [0xC4CCD6, 0.05, 0.07, 0.06, -0.24, 0.21, 0],
            [0x5B616C, 0.08, 0.1, 0.1, 0, 0.3, 0], [0x3D2A1C, 0.05, 0.12, 0.05, 0, -0.22, 0]
        ]
    },
    {
        label: 'Axe', kind: 'tool', mines: 'tree', damage: 2, reach: 4, cooldown: 0.3, push: 8, up: 4,
        parts: [
            [0x7A5236, 0.045, 0.62, 0.045, 0, 0, 0], [0xC4CCD6, 0.2, 0.2, 0.05, -0.1, 0.24, 0],
            [0xF0F4F8, 0.04, 0.26, 0.04, -0.21, 0.24, 0], [0x5B616C, 0.08, 0.12, 0.08, 0, 0.26, 0]
        ]
    },
    {
        label: 'Shovel', kind: 'tool', mines: 'soft', damage: 1, reach: 4, cooldown: 0.35, push: 8, up: 4,
        parts: [
            [0x7A5236, 0.045, 0.6, 0.045, 0, -0.04, 0], [0xC4CCD6, 0.16, 0.2, 0.04, 0, 0.34, 0],
            [0xF0F4F8, 0.1, 0.06, 0.035, 0, 0.46, 0], [0x3D2A1C, 0.14, 0.04, 0.05, 0, -0.34, 0]
        ]
    },
    {
        label: 'Mega Drill', kind: 'tool', mines: 'wide', damage: 2, reach: 4, cooldown: 0.55, push: 8, up: 4,
        parts: [
            [0xF2B90F, 0.16, 0.16, 0.34, 0, 0.08, 0.05], [0x5B616C, 0.18, 0.18, 0.06, 0, 0.08, -0.12],
            [0xC4CCD6, 0.14, 0.14, 0.1, 0, 0.08, -0.2], [0xC4CCD6, 0.09, 0.09, 0.1, 0, 0.08, -0.29],
            [0xF0F4F8, 0.04, 0.04, 0.1, 0, 0.08, -0.38], [0x26262E, 0.06, 0.18, 0.08, 0, -0.07, 0.12]
        ]
    },
    {
        label: 'Bucket', kind: 'tool', mines: 'liquid', damage: 1, reach: 4, cooldown: 0.25, push: 6, up: 3,
        help: 'TAKES WATER OR LAVA. USE IT AGAIN TO POUR IT OUT',
        parts: [
            [0xAEB6C2, 0.24, 0.24, 0.24, 0, 0.06, 0], [0xD8DCE2, 0.28, 0.05, 0.28, 0, 0.19, 0],
            [0x3E434C, 0.2, 0.02, 0.2, 0, 0.21, 0], [0x5B616C, 0.02, 0.18, 0.02, 0.13, 0.28, 0],
            [0x5B616C, 0.02, 0.18, 0.02, -0.13, 0.28, 0], [0x5B616C, 0.28, 0.02, 0.02, 0, 0.37, 0]
        ]
    },
    {
        label: 'Fishing Rod', kind: 'tool', mines: 'fish', damage: 1, reach: 4, cooldown: 0.6, push: 6, up: 3,
        help: 'POINT AT WATER NEAR A FISH TO CATCH IT',
        parts: [
            [0x7A5236, 0.035, 0.75, 0.035, 0, 0.06, 0], [0x3D2A1C, 0.055, 0.2, 0.055, 0, -0.24, 0],
            [0xC4CCD6, 0.09, 0.09, 0.05, 0.05, -0.12, 0], [0xF4F4F4, 0.008, 0.5, 0.008, 0.14, 0.17, 0],
            [0xF4F4F4, 0.14, 0.008, 0.008, 0.07, 0.42, 0], [0xE8203A, 0.05, 0.05, 0.05, 0.14, -0.08, 0]
        ]
    },
    {
        label: 'Builder Wand', kind: 'tool', mines: 'wand', damage: 1, reach: 4, cooldown: 0.35, push: 6, up: 3,
        help: 'ADDS A WHOLE LAYER OF THE BLOCK YOU POINT AT',
        parts: [
            [0x6E4A2E, 0.04, 0.6, 0.04, 0, -0.02, 0], [0xF2B90F, 0.08, 0.05, 0.08, 0, 0.26, 0],
            [0x40E0FF, 0.13, 0.13, 0.13, 0, 0.36, 0], [0xFFFFFF, 0.05, 0.05, 0.14, -0.02, 0.39, 0]
        ]
    },
    {
        label: 'Paint Roller', kind: 'tool', mines: 'paint', damage: 1, reach: 4, cooldown: 0.25, push: 6, up: 3,
        help: 'TURNS BLOCKS INTO THE ONE YOU HOLD',
        parts: [
            [0xD22B2B, 0.05, 0.26, 0.05, 0, -0.14, 0], [0x9AA2AE, 0.02, 0.22, 0.02, 0, 0.1, 0],
            [0x9AA2AE, 0.2, 0.02, 0.02, 0.09, 0.2, 0], [0x9AA2AE, 0.02, 0.12, 0.02, 0.18, 0.25, 0],
            [0xFF8FC0, 0.34, 0.12, 0.12, 0, 0.34, 0], [0xFFFFFF, 0.02, 0.09, 0.09, -0.18, 0.34, 0]
        ]
    },
    {
        label: 'Grappling Hook', kind: 'tool', mines: 'hook', damage: 1, reach: 4, cooldown: 0.4, push: 6, up: 3,
        help: 'SHOOT A WALL AND FLY TO IT. JUMP TO LET GO',
        parts: [
            [0x5C4033, 0.07, 0.2, 0.08, 0, -0.06, 0.1], [0x5B616C, 0.1, 0.1, 0.34, 0, 0.08, 0],
            [0xC4CCD6, 0.04, 0.04, 0.16, 0, 0.08, -0.24], [0xC4CCD6, 0.2, 0.03, 0.03, 0, 0.08, -0.32],
            [0xC4CCD6, 0.03, 0.2, 0.03, 0, 0.08, -0.32], [0xB8864B, 0.12, 0.12, 0.06, 0, 0.08, 0.1]
        ]
    },
    {
        label: 'Lighter', kind: 'tool', mines: 'light', damage: 1, reach: 4, cooldown: 0.25, push: 6, up: 3,
        help: 'LIGHTS TNT FROM A SAFE DISTANCE',
        parts: [
            [0xD8322A, 0.14, 0.24, 0.08, 0, 0, 0], [0xC4CCD6, 0.14, 0.1, 0.08, 0, 0.17, 0],
            [0x5B616C, 0.05, 0.05, 0.09, 0.05, 0.24, 0], [0xFF8A00, 0.06, 0.12, 0.06, -0.02, 0.28, 0],
            [0xFFE98A, 0.03, 0.07, 0.065, -0.02, 0.27, 0]
        ]
    },
    {
        label: 'Sword', kind: 'melee', damage: 3, reach: 4.5, cooldown: 0.35, push: 9, up: 4,
        parts: [
            [0x5C4033, 0.05, 0.18, 0.05, 0, -0.12, 0], [0xF2B90F, 0.24, 0.05, 0.08, 0, 0, 0],
            [0xC4D4E4, 0.1, 0.56, 0.03, 0, 0.3, 0], [0xC4D4E4, 0.06, 0.08, 0.03, 0, 0.61, 0],
            [0xFFFFFF, 0.03, 0.58, 0.035, 0, 0.31, 0], [0xE8203A, 0.06, 0.06, 0.09, 0, 0, 0], [0xF2B90F, 0.07, 0.05, 0.07, 0, -0.22, 0]
        ]
    },
    {
        label: 'Hammer', kind: 'smash', damage: 4, reach: 5, radius: 3.5, cooldown: 0.9, push: 15, up: 8,
        parts: [
            [0x5C4033, 0.05, 0.7, 0.05, 0, 0, 0], [0x555B66, 0.34, 0.17, 0.17, 0, 0.36, 0],
            [0xF2B90F, 0.04, 0.19, 0.19, 0.1, 0.36, 0], [0xF2B90F, 0.04, 0.19, 0.19, -0.1, 0.36, 0]
        ]
    },
    {
        label: 'Carrot Blaster', kind: 'shoot', shot: 'carrot', damage: 2, speed: 32, cooldown: 0.4, push: 6, up: 3,
        parts: [
            [0x3F7D3A, 0.1, 0.12, 0.5, 0, 0.08, 0], [0xFF8C00, 0.07, 0.07, 0.2, 0, 0.08, -0.32],
            [0x5C4033, 0.06, 0.2, 0.08, 0, -0.06, 0.12], [0x2D5A27, 0.05, 0.12, 0.05, 0, 0.2, 0.05]
        ]
    },
    {
        label: 'Popcorn Bomb', kind: 'throw', damage: 8, speed: 14, cooldown: 1.5, push: 14, up: 8,
        parts: [
            [0xD22B2B, 0.2, 0.18, 0.2, 0, 0.05, 0], [0xFFFFFF, 0.06, 0.185, 0.205, 0, 0.05, 0],
            [0xFFF3B0, 0.22, 0.08, 0.22, 0, 0.17, 0], [0x222222, 0.025, 0.1, 0.025, 0.04, 0.25, 0]
        ]
    },
    {
        label: 'Crossbow', kind: 'shoot', shot: 'arrow', damage: 3, speed: 90, cooldown: 0.8, push: 5, up: 2, pierces: true,
        help: 'THE CLOSER YOU ARE, THE MORE IT HURTS THE DRAGON',
        parts: [
            [0x6B4A2E, 0.08, 0.09, 0.62, 0, 0.06, 0.02], [0x5C4033, 0.07, 0.2, 0.09, 0, -0.07, 0.18],
            [0x8A5A34, 0.32, 0.05, 0.07, 0, 0.09, -0.24], [0x8A5A34, 0.16, 0.05, 0.07, 0.2, 0.09, -0.2],
            [0x8A5A34, 0.16, 0.05, 0.07, -0.2, 0.09, -0.2], [0xF4F4F4, 0.52, 0.012, 0.012, 0, 0.1, -0.1],
            [0xC4CCD6, 0.1, 0.06, 0.08, 0, 0.1, -0.3], [0xE8D9B0, 0.025, 0.025, 0.5, 0, 0.13, -0.14], [0xC4CCD6, 0.05, 0.05, 0.08, 0, 0.13, -0.42]
        ]
    },
    {
        label: 'Fireworks', kind: 'tool', mines: 'rocket', damage: 1, reach: 4, cooldown: 0.45, push: 6, up: 3,
        help: 'SENDS UP A ROCKET. LOOK UP TO AIM IT',
        parts: [
            [0xD22B2B, 0.12, 0.3, 0.12, 0, 0.12, 0], [0xFFFFFF, 0.125, 0.05, 0.125, 0, 0.06, 0], [0xFFFFFF, 0.125, 0.05, 0.125, 0, 0.18, 0],
            [0xF2B90F, 0.16, 0.05, 0.16, 0, 0.29, 0], [0x2F6FB0, 0.1, 0.07, 0.1, 0, 0.35, 0], [0x2F6FB0, 0.05, 0.06, 0.05, 0, 0.41, 0],
            [0xB8864B, 0.025, 0.5, 0.025, 0.07, -0.14, 0]
        ]
    },
    {
        label: 'Bubble Blower', kind: 'shoot', shot: 'bubble', damage: 0, speed: 15, cooldown: 0.55, push: 0, up: 0,
        help: 'CATCHES ANYONE ON LAND. HURTS NOBODY',
        parts: [
            [0xFF7FC8, 0.06, 0.34, 0.06, 0, -0.1, 0], [0xFFFFFF, 0.065, 0.05, 0.065, 0, -0.02, 0], [0xFFFFFF, 0.065, 0.05, 0.065, 0, -0.16, 0],
            [0xFF7FC8, 0.2, 0.05, 0.05, 0, 0.09, 0], [0xFF7FC8, 0.2, 0.05, 0.05, 0, 0.37, 0], [0xFF7FC8, 0.05, 0.2, 0.05, 0.12, 0.23, 0], [0xFF7FC8, 0.05, 0.2, 0.05, -0.12, 0.23, 0],
            [0xBDEBFF, 0.19, 0.23, 0.012, 0, 0.23, 0], [0xFFFFFF, 0.05, 0.05, 0.016, -0.045, 0.285, 0]
        ]
    }
];

const REST = { x: 0.5, y: -0.4, z: -0.8, ry: -0.2, rz: 0.2 };

// The weapon in the player's hand: which one is chosen, and how it moves.
export class WeaponRack {
    constructor(camera, onChange) {
        this.onChange = onChange;
        this.index = 0;
        this.holder = new THREE.Group();        // sways while walking
        camera.add(this.holder);
        this.walk = 0;
        this.sway = 0;
        this.models = WEAPONS.map(weapon => {
            const group = new THREE.Group();
            for (const [color, w, h, d, x, y, z] of weapon.parts) {
                const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
                part.position.set(x, y, z);
                group.add(part);
            }
            this.holder.add(group);
            return group;
        });
        this.swinging = false;
        this.timer = 0;
        this.select(0);
    }

    get current() { return WEAPONS[this.index]; }

    select(index) {
        this.index = (index + WEAPONS.length) % WEAPONS.length;
        this.models.forEach((m, i) => { m.visible = i === this.index; });
        this.pose(0);
        this.onChange(this.current);
    }

    // Shows what is in the bucket.
    fillBucket(color) {
        this.models[WEAPONS.findIndex(w => w.mines === 'liquid')].children[2].material.color.setHex(color);
    }

    step(by) { this.select(this.index + by); }
    swing() { this.swinging = true; }

    update(dt, keepSwinging, speed) {
        this.walk += speed * dt * 1.3;
        this.sway += (Math.min(1, speed / 8) - this.sway) * Math.min(1, dt * 8);
        this.holder.position.set(Math.cos(this.walk) * 0.025 * this.sway, -Math.abs(Math.sin(this.walk)) * 0.035 * this.sway, 0);
        if (!this.swinging) return;
        this.timer += dt * 25 * Math.min(1, 0.25 / this.current.cooldown + 0.3);
        if (this.timer > Math.PI) {
            this.timer = 0;
            this.swinging = keepSwinging && this.current.kind === 'tool';
        }
        this.pose(Math.sin(this.timer));
    }

    pose(s) {
        const model = this.models[this.index];
        if (this.current.kind === 'shoot') {            // recoil instead of a swing
            model.position.set(REST.x - 0.1, REST.y + s * 0.05, REST.z + s * 0.15);
            model.rotation.set(s * 0.25, 0, 0);
            return;
        }
        model.position.set(REST.x, REST.y - s * 0.2, REST.z - s * 0.4);
        model.rotation.set(-s * 1.5, REST.ry + s * 0.5, REST.rz);
    }
}
