import { CHUNK_SIZE, DAY_SECONDS, DEEP_DISTANCE, RENDER_DISTANCE, SHADOW_RANGE, VIEW, START_OF_DAY } from './config.js';

const color = hex => new THREE.Color(hex);
const DAY =    { top: color(0x3E97E6), low: color(0xB5E2F7), sun: color(0xFFF2D6), ambient: color(0xDDEBFF), ground: color(0x8A8F72) };
const SUNSET = { top: color(0x59569E), low: color(0xFF9E63), sun: color(0xFFA050), ambient: color(0xE8B8B8), ground: color(0x7A5A58) };
const NIGHT =  { top: color(0x060A22), low: color(0x1D2A5A), sun: color(0x9DB8FF), ambient: color(0x7088D8), ground: color(0x2A3058) };
const BLACK = color(0x000000);
const DAY_PART = 0.6;               // the share of a day with the sun up
const SHADOW_SNAP = 8;              // the shadow area moves in steps, so edges do not shimmer
const SUN_STEP = 0.004;             // and so does the sun
const CLOUD_AREA = 460;
const CLOUD_HEIGHT = 62;

const VERTEX = `
    varying vec3 vDirection;
    void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`;
const FRAGMENT = `
    uniform vec3 topColor;
    uniform vec3 lowColor;
    uniform vec3 glowColor;
    uniform vec3 sunDirection;
    uniform float stars;
    uniform float brightness;
    uniform float time;
    varying vec3 vDirection;

    float hash(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }

    // A square disc: this is a block world.
    float disc(vec3 dir, vec3 center, float size) {
        vec3 side = normalize(cross(center, vec3(0.0, 0.0, 1.0)));
        vec3 up = cross(side, center);
        float d = max(abs(dot(dir, side)), abs(dot(dir, up)));
        return dot(dir, center) > 0.0 ? 1.0 - smoothstep(size, size + 0.004, d) : 0.0;
    }

    void main() {
        vec3 dir = normalize(vDirection);
        vec3 sky = mix(lowColor, topColor, pow(clamp(dir.y * 1.25, 0.0, 1.0), 0.6));
        float toSun = max(dot(dir, sunDirection), 0.0);
        sky += glowColor * (pow(toSun, 6.0) * 0.28 + pow(toSun, 60.0) * 0.4);

        vec3 cell = floor(dir * 210.0);
        float star = step(0.9985, hash(cell)) * smoothstep(0.02, 0.3, dir.y);
        star *= 0.6 + 0.4 * sin(time * 2.0 + hash(cell + 7.0) * 40.0);
        sky += vec3(star * stars);

        sky = mix(sky, vec3(1.0, 0.97, 0.82), disc(dir, sunDirection, 0.055));
        vec3 moon = -sunDirection;
        float m = disc(dir, moon, 0.045);
        sky = mix(sky, vec3(0.86, 0.9, 1.0) * (0.86 + 0.14 * step(0.45, hash(floor(dir * 60.0)))), m * max(stars, 0.25));
        gl_FragColor = vec4(sky * brightness, 1.0);
    }`;

// Sun, moon, stars, clouds, fog, drifting pollen and fireflies,
// and the darkness when you dig down.
export class Sky {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.darkness = 0;
        this.time = 0;
        this.clock = START_OF_DAY;      // 0..1, one full day
        this.warmth = [1, 1, 1];        // the season's color
        this.low = new THREE.Color();
        this.sunDirection = new THREE.Vector3(0, 1, 0);
        scene.background = new THREE.Color();
        const far = RENDER_DISTANCE * CHUNK_SIZE;
        scene.fog = new THREE.Fog(0xffffff, far * 0.45, far - 4);

        this.ambient = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.6);
        scene.add(this.ambient);

        this.sun = new THREE.DirectionalLight(0xffffff, 0.6);
        this.sun.castShadow = true;
        const shadow = this.sun.shadow;
        shadow.mapSize.set(3072, 3072);
        shadow.bias = -0.0005;
        shadow.normalBias = 0.05;
        Object.assign(shadow.camera, {
            left: -SHADOW_RANGE, right: SHADOW_RANGE, top: SHADOW_RANGE, bottom: -SHADOW_RANGE, near: 20, far: 380
        });
        scene.add(this.sun, this.sun.target);

        // A weak light you carry, so caves are never completely black.
        this.headlamp = new THREE.PointLight(0xFFE2B8, 0, 15);
        scene.add(this.headlamp);

        this.dome = new THREE.Mesh(
            new THREE.SphereGeometry(400, 32, 24),
            new THREE.ShaderMaterial({
                uniforms: {
                    topColor: { value: new THREE.Color() }, lowColor: { value: new THREE.Color() },
                    glowColor: { value: new THREE.Color() }, sunDirection: { value: new THREE.Vector3() },
                    stars: { value: 0 }, brightness: { value: 1 }, time: { value: 0 }
                },
                vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.BackSide, depthWrite: false
            }));
        this.dome.renderOrder = -1;
        this.dome.frustumCulled = false;
        scene.add(this.dome);
        this.addClouds();
        this.addMotes();
    }

    // Puffy clouds made of a few blocks each.
    addClouds() {
        const geometry = new THREE.BoxGeometry(1, 1, 1);
        const shades = [];
        for (let i = 0; i < geometry.attributes.position.count; i++) {
            const s = geometry.attributes.position.getY(i) > 0 ? 1 : 0.82;
            shades.push(s, s, s);
        }
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
        this.cloudMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
        this.puffs = [];
        for (let i = 0; i < 34; i++) {
            const x = Math.random() * CLOUD_AREA, z = Math.random() * CLOUD_AREA, y = CLOUD_HEIGHT + Math.random() * 16;
            const size = 0.7 + Math.random() * 0.9;
            for (let j = 0, n = 3 + Math.floor(Math.random() * 3); j < n; j++) {
                this.puffs.push({
                    x, z, y,
                    dx: (Math.random() - 0.5) * 26 * size, dy: Math.random() * 3 - (j ? 1 : 0), dz: (Math.random() - 0.5) * 16 * size,
                    w: (12 + Math.random() * 14) * size, h: (3 + Math.random() * 4) * size, d: (9 + Math.random() * 10) * size
                });
            }
        }
        this.clouds = new THREE.InstancedMesh(geometry, this.cloudMaterial, this.puffs.length);
        this.clouds.frustumCulled = false;
        this.scene.add(this.clouds);
        this.helper = new THREE.Object3D();
    }

    addMotes() {
        const count = 110;
        this.moteHome = Array.from({ length: count }, () => [Math.random() * 40, Math.random() * 12, Math.random() * 40, Math.random() * 9]);
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
        this.moteMaterial = new THREE.PointsMaterial({ size: 0.07, transparent: true, depthWrite: false });
        this.motes = new THREE.Points(geometry, this.moteMaterial);
        this.motes.frustumCulled = false;
        this.scene.add(this.motes);
    }

    get night() { return this.nightness || 0; }

    // Blends day, sunset and night. sunset is strongest when the sun is low.
    blend(name, day, sunset, target) {
        return target.copy(NIGHT[name]).lerp(DAY[name], day).lerp(SUNSET[name], sunset * 0.85);
    }

    update(dt, eye) {
        this.time += dt;
        this.clock = (this.clock + dt / DAY_SECONDS) % 1;

        // The sun takes longer over the sky than the moon does.
        const c = Math.round(this.clock / SUN_STEP) * SUN_STEP;
        const angle = c < DAY_PART ? c / DAY_PART * Math.PI : Math.PI + (c - DAY_PART) / (1 - DAY_PART) * Math.PI;
        const smooth = this.clock < DAY_PART ? this.clock / DAY_PART * Math.PI : Math.PI + (this.clock - DAY_PART) / (1 - DAY_PART) * Math.PI;
        const height = Math.sin(smooth);
        const day = THREE.MathUtils.smoothstep(height, -0.18, 0.22);
        const sunset = Math.exp(-Math.pow((height - 0.03) / 0.2, 2));
        this.nightness = 1 - day;
        const liquid = this.world.liquidAt(eye.x, eye.y, eye.z);

        // Darkness depends on how far below the surface you are.
        const surface = this.world.terrain.surface(Math.floor(eye.x), Math.floor(eye.z)) + 1;
        const wanted = Math.max(0, Math.min(1, (surface - eye.y) / 16));
        this.darkness += (wanted - this.darkness) * (1 - Math.exp(-6 * dt));
        const brightness = 1 - this.darkness * 0.86;
        this.headlamp.position.copy(eye);
        this.headlamp.intensity = this.darkness * 1.1;

        this.blend('ambient', day, sunset, this.ambient.color);
        this.blend('ground', day, sunset, this.ambient.groundColor);
        this.ambient.intensity = (0.44 + 0.22 * day) * brightness;

        // One light plays both sun and moon; it fades out while they change places.
        const shine = Math.min(1, Math.abs(height) * 6);
        this.blend('sun', day, sunset, this.sun.color);
        this.sun.color.r *= this.warmth[0];
        this.sun.color.g *= this.warmth[1];
        this.sun.color.b *= this.warmth[2];
        this.sun.intensity = (height > 0 ? 0.72 : 0.3) * shine * brightness;
        this.sunDirection.set(Math.cos(angle) * 0.9, Math.sin(angle), 0.38).normalize();
        const from = this.sunDirection.clone();
        if (height < 0) from.set(-from.x, -from.y, 0.38).normalize();
        from.y = Math.max(from.y, 0.22);            // no endless shadows
        const snap = v => Math.round(v / SHADOW_SNAP) * SHADOW_SNAP;
        this.sun.target.position.set(snap(eye.x), snap(eye.y), snap(eye.z));
        this.sun.position.copy(this.sun.target.position).addScaledVector(from.normalize(), 200);

        const u = this.dome.material.uniforms;
        this.blend('top', day, sunset, u.topColor.value);
        this.blend('low', day, sunset, this.low);
        u.lowColor.value.copy(this.low);
        u.glowColor.value.copy(SUNSET.sun).multiplyScalar(0.35 + sunset).multiplyScalar(day);
        u.sunDirection.value.set(Math.cos(smooth) * 0.9, height, 0.38).normalize();
        u.stars.value = 1 - THREE.MathUtils.smoothstep(height, -0.25, 0.08);
        u.brightness.value = brightness;
        u.time.value = this.time;
        this.dome.position.copy(eye);
        this.dome.visible = this.darkness < 0.55;

        this.scene.fog.color.copy(this.low).lerp(BLACK, this.darkness).multiplyScalar(brightness);
        this.scene.background.copy(this.scene.fog.color);
        // Under the surface you only see a short way.
        // New land comes out of the mist slowly; when it gets less, the mist is there at once.
        const edge = VIEW.distance * CHUNK_SIZE;
        this.reach = Math.min(edge, (this.reach || edge) + dt * 2.5);
        const far = this.reach;
        const dim = this.darkness * this.darkness;
        this.scene.fog.near = liquid ? 0 : far * 0.45 - 26 * dim;
        this.scene.fog.far = liquid === 'lava' ? 3 : liquid ? 22 : far - 4 - (far - 4 - DEEP_DISTANCE * CHUNK_SIZE) * dim;
        if (liquid) {
            this.scene.fog.color.setHex(liquid === 'lava' ? 0xE04A00 : 0x1B56A8).multiplyScalar(liquid === 'lava' ? 1 : 0.25 + 0.75 * day * brightness);
            this.scene.background.copy(this.scene.fog.color);
            this.dome.visible = false;
        }
        if (liquid !== this.liquid) {
            this.liquid = liquid;
            document.getElementById('liquid-overlay').className = liquid || '';
        }
        this.moveClouds(eye, day, sunset, brightness);
        this.moveMotes(eye, day);
    }

    moveClouds(eye, day, sunset, brightness) {
        this.clouds.visible = this.darkness < 0.55;
        if (!this.clouds.visible) return;
        this.cloudMaterial.color.setRGB(0.2, 0.24, 0.42).lerp(DAY.sun, day * 0.98).lerp(SUNSET.low, sunset * 0.45).multiplyScalar(brightness);
        const wrap = v => ((v % CLOUD_AREA) + CLOUD_AREA) % CLOUD_AREA - CLOUD_AREA / 2;
        const h = this.helper;
        this.puffs.forEach((p, i) => {
            const x = wrap(p.x + this.time * 1.2 - eye.x), z = wrap(p.z - eye.z);
            // Grows and shrinks at the edge, so clouds never pop up.
            const edge = CLOUD_AREA / 2 - Math.max(Math.abs(x), Math.abs(z));
            const size = Math.max(0.001, Math.min(1, edge / 60));
            h.position.set(eye.x + x + p.dx * size, p.y + p.dy * size, eye.z + z + p.dz * size);
            h.scale.set(p.w * size, p.h * size, p.d * size);
            h.updateMatrix();
            this.clouds.setMatrixAt(i, h.matrix);
        });
        this.clouds.instanceMatrix.needsUpdate = true;
    }

    // Pollen by day, glowing fireflies by night.
    moveMotes(eye, day) {
        this.motes.visible = this.darkness < 0.3;
        if (!this.motes.visible) return;
        const position = this.motes.geometry.attributes.position;
        const wrap = (v, size) => ((v % size) + size) % size - size / 2;
        const t = this.time;
        this.moteHome.forEach(([x, y, z, phase], i) => {
            position.setXYZ(i,
                eye.x + wrap(x + t * 0.35 + Math.sin(t * 0.7 + phase) - eye.x, 40),
                eye.y + wrap(y + Math.sin(t * 0.5 + phase * 3) * 0.6 - eye.y, 12),
                eye.z + wrap(z + Math.cos(t * 0.6 + phase) - eye.z, 40));
        });
        position.needsUpdate = true;
        this.moteMaterial.color.setRGB(0.85, 1, 0.35).lerp(DAY.sun, day);
        this.moteMaterial.size = 0.05 + 0.07 * (1 - day);
        this.moteMaterial.opacity = day > 0.5 ? 0.55 : 0.65 + 0.3 * Math.sin(t * 2.2);
    }
}
