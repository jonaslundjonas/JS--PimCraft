import { CHUNK_SIZE, RENDER_DISTANCE, SHADOW_RANGE } from './config.js';

const SKY = new THREE.Color(0x87CEEB);
const SKY_TOP = new THREE.Color(0x95D8EE);
const BLACK = new THREE.Color(0x000000);
const CLOUD_SPEED = 0.04;
const CLOUD_AREA = 400;
const SUN_OFFSET = new THREE.Vector3(50, 200, 100);
const SHADOW_SNAP = 8;          // shadow area moves in steps, so edges do not shimmer

const VERTEX = `
    varying vec3 vWorldPosition;
    void main() {
        vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`;
const FRAGMENT = `
    uniform vec3 topColor;
    uniform vec3 bottomColor;
    varying vec3 vWorldPosition;
    void main() {
        float h = max(normalize(vWorldPosition).y, 0.0);
        gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.6)), 1.0);
    }`;

// Sky, clouds, sun, fog, and the darkness when you dig down.
export class Sky {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.darkness = 0;
        scene.background = SKY.clone();
        scene.fog = new THREE.Fog(SKY.getHex(), 20, RENDER_DISTANCE * CHUNK_SIZE - 5);

        this.ambient = new THREE.HemisphereLight(0xeeeeff, 0x777788, 0.8);
        this.ambient.position.set(0.5, 1, 0.75);
        scene.add(this.ambient);

        this.sun = new THREE.DirectionalLight(0xffffff, 0.6);
        this.sun.castShadow = true;
        const shadow = this.sun.shadow;
        shadow.mapSize.set(2048, 2048);
        shadow.bias = -0.0006;
        shadow.normalBias = 0.03;
        Object.assign(shadow.camera, {
            left: -SHADOW_RANGE, right: SHADOW_RANGE, top: SHADOW_RANGE, bottom: -SHADOW_RANGE, near: 50, far: 400
        });
        scene.add(this.sun, this.sun.target);

        this.dome = new THREE.Mesh(
            new THREE.SphereGeometry(400, 32, 15),
            new THREE.ShaderMaterial({
                uniforms: { topColor: { value: SKY_TOP.clone() }, bottomColor: { value: SKY.clone() } },
                vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.BackSide
            }));
        scene.add(this.dome);
        this.addClouds();
    }

    addClouds() {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 128;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 400; i++) {
            ctx.globalAlpha = Math.random() * 0.1 + 0.05;
            ctx.fillRect(Math.random() * 128, Math.random() * 128, Math.random() * 20, Math.random() * 10);
        }
        this.cloudTexture = new THREE.CanvasTexture(canvas);
        this.cloudTexture.magFilter = THREE.NearestFilter;
        this.cloudTexture.wrapS = this.cloudTexture.wrapT = THREE.RepeatWrapping;
        const material = new THREE.MeshBasicMaterial({
            map: this.cloudTexture, transparent: true, opacity: 0.8,
            depthWrite: false, blending: THREE.AdditiveBlending
        });
        const geometry = new THREE.PlaneGeometry(300, 300);
        this.clouds = [];
        for (let i = 0; i < 8; i++) {
            const mesh = new THREE.Mesh(geometry, material);
            mesh.rotation.x = -Math.PI / 2;
            mesh.position.y = 120 + Math.random() * 20;
            this.scene.add(mesh);
            this.clouds.push({ mesh, x: Math.random() * CLOUD_AREA, z: Math.random() * CLOUD_AREA });
        }
    }

    update(dt, eye) {
        // Darkness depends on how far below the surface you are.
        const surface = this.world.terrain.height(Math.floor(eye.x), Math.floor(eye.z)) + 1;
        const wanted = Math.max(0, Math.min(1, (surface - eye.y) / 16));
        this.darkness += (wanted - this.darkness) * (1 - Math.exp(-6 * dt));
        const brightness = 1 - this.darkness * 0.96;

        this.ambient.intensity = 0.8 * brightness;
        this.sun.intensity = 0.6 * brightness;
        this.scene.fog.color.copy(SKY).lerp(BLACK, this.darkness).multiplyScalar(brightness);
        this.scene.background.copy(this.scene.fog.color);

        this.dome.visible = this.darkness < 0.55;
        this.dome.position.copy(eye);
        this.dome.material.uniforms.topColor.value.copy(SKY_TOP).multiplyScalar(brightness);
        this.dome.material.uniforms.bottomColor.value.copy(SKY).multiplyScalar(brightness);

        this.cloudTexture.offset.x = (this.cloudTexture.offset.x + CLOUD_SPEED * dt) % 1;
        const wrap = (base, center) => {
            const d = (((base - center) % CLOUD_AREA) + CLOUD_AREA) % CLOUD_AREA;
            return center + d - CLOUD_AREA / 2;
        };
        for (const c of this.clouds) {
            c.mesh.position.x = wrap(c.x, eye.x);
            c.mesh.position.z = wrap(c.z, eye.z);
        }

        const snap = v => Math.round(v / SHADOW_SNAP) * SHADOW_SNAP;
        this.sun.target.position.set(snap(eye.x), snap(eye.y), snap(eye.z));
        this.sun.position.copy(this.sun.target.position).add(SUN_OFFSET);
    }
}
