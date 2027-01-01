// A creature is modelled from many small boxes, but drawing each one apart is
// slow, above all on a phone. This glues together the boxes that never move on
// their own: the color of each box goes into its corners.
const WHITE = 0xffffff;
const plain = m => !m.transparent && m.opacity === 1 && !m.map && (!m.emissive || m.emissive.getHex() === 0);

// Everything a creature keeps a hold of, because it moves it or changes its color.
function heldBy(mob) {
    const held = new Set();
    const look = (value, depth) => {
        if (!value || typeof value !== 'object' || depth > 3) return;
        if (value.isMesh || value.isMaterial) held.add(value);
        else if (Array.isArray(value)) value.forEach(v => look(v, depth + 1));
        else if (Object.getPrototypeOf(value) === Object.prototype) Object.values(value).forEach(v => look(v, depth + 1));
    };
    for (const [key, value] of Object.entries(mob)) {
        if (!['world', 'mobs', 'materials', 'headParts', 'blinkers'].includes(key)) look(value, 0);
    }
    return held;
}

// One geometry from several boxes. y: the height it will turn or shrink around.
export function glue(meshes, y = 0) {
    const position = [], normal = [], color = [], index = [];
    const p = new THREE.Vector3(), turn = new THREE.Matrix3();
    for (const mesh of meshes) {
        mesh.updateMatrix();
        turn.getNormalMatrix(mesh.matrix);
        const { attributes: a, index: i } = mesh.geometry, c = mesh.material.color, first = position.length / 3;
        for (let k = 0; k < a.position.count; k++) {
            p.fromBufferAttribute(a.position, k).applyMatrix4(mesh.matrix);
            position.push(p.x, p.y - y, p.z);
            p.fromBufferAttribute(a.normal, k).applyMatrix3(turn).normalize();
            normal.push(p.x, p.y, p.z);
            const shade = a.color && mesh.material.vertexColors ? a.color.getX(k) : 1;
            color.push(c.r * shade, c.g * shade, c.b * shade);
        }
        for (let k = 0; k < i.count; k++) index.push(first + i.getX(k));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    geometry.setIndex(index);
    return geometry;
}

export function bake(mob) {
    const held = heldBy(mob);
    const shared = {}, gone = new Set();
    mob.baked = [];

    // One material of each sort for the whole creature, so it still flashes when hit.
    const materialFor = old => {
        const key = `${old.type}${old.fog}`;
        if (!shared[key]) {
            shared[key] = old.type === 'MeshLambertMaterial' ? mob.lambert(WHITE) : mob.basic(WHITE);
            shared[key].vertexColors = true;
            shared[key].fog = old.fog;
        }
        return shared[key];
    };
    const free = m => m.isMesh && !held.has(m) && !held.has(m.material) && plain(m.material);
    const sorts = (meshes, key) => {
        const groups = new Map();
        for (const m of meshes) {
            const k = key(m);
            if (!groups.has(k)) groups.set(k, []);
            groups.get(k).push(m);
        }
        return [...groups.values()];
    };
    const join = (meshes, y = 0) => {
        const [first] = meshes, { parent } = first;
        const geometry = glue(meshes, y);
        const mesh = new THREE.Mesh(geometry, materialFor(first.material));
        mesh.position.y = y;
        mesh.castShadow = first.material.type === 'MeshLambertMaterial';
        for (const m of meshes) { parent.remove(m); gone.add(m.material); }
        parent.add(mesh);
        mob.baked.push(geometry);
        return mesh;
    };
    const sort = m => `${m.parent.uuid}${m.material.type}${m.material.fog}`;

    // Eyes close around their own middle; both together is fine.
    const inHead = new Set(mob.headParts?.map(h => h.mesh));
    const eyes = mob.blinkers.filter(free), blinkers = mob.blinkers.filter(m => !free(m));
    const headParts = mob.headParts?.filter(h => !free(h.mesh)) || [];
    for (const group of sorts(eyes, m => `${sort(m)}${m.position.y.toFixed(2)}${inHead.has(m)}`)) {
        const { y } = group[0].position, head = inHead.has(group[0]);
        group.forEach(m => m.scale.set(1, 1, 1));
        const mesh = join(group, y);
        mesh.castShadow = false;
        blinkers.push(mesh);
        if (head) headParts.push({ mesh, y, z: 0 });
    }
    // The head nods as one piece.
    if (mob.headParts) {
        const head = mob.headParts.map(h => h.mesh).filter(m => free(m) && !mob.blinkers.includes(m));
        for (const group of sorts(head, sort)) headParts.push({ mesh: join(group), y: 0, z: 0 });
        mob.headParts = headParts;
    }
    mob.blinkers = blinkers;

    // And everything else, limb by limb.
    const keep = new Set([...blinkers, ...headParts.map(h => h.mesh)]);
    const limbs = [];
    mob.mesh.traverse(o => { if (!o.isMesh) limbs.push(o); });
    for (const limb of limbs) {
        const rest = limb.children.filter(m => free(m) && !keep.has(m));
        for (const group of sorts(rest, sort)) join(group);
    }
    // Materials nobody uses any more.
    const used = new Set();
    mob.mesh.traverse(o => { if (o.isMesh) used.add(o.material); });
    for (const m of gone) if (!used.has(m) && !held.has(m)) m.dispose();
    mob.materials = mob.materials.filter(m => used.has(m) || held.has(m));
}
