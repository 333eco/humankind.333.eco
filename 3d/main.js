// The Forest of Humankind in 3D (founder 2026-11-30). Three passes each frame:
//   1. BEHIND: the painted sky and far field in screen pixels (backdrop(): never given the file). Farthest back the sky, then the
//      stars, the sun and the moon with Tonsay and the B-Elves, then the clouds IN FRONT of them, drifting across ("put the stars, moon
//      and sun behind the clouds").
//   2. THE FOREST in 3D: world() places every tree (from the day's seed, never its size) and the Tree of Humanity in the middle (no
//      family, the same over any forest). This file only draws it. The camera stays six forest-radii away; the lens narrows to fit, and
//      zoom narrows it further (pinch, a trackpad pinch, or the page's buttons).
//   3. IN FRONT: the rain, even over the whole screen.
// The WebGL context is made ONCE; update(file, moment) rebuilds what is drawn (a timeline day, the theme, the weather buttons) and keeps
// the viewer's turn and zoom. A tap on anything names it (onPick): the page explains it. ⛔ Nothing here decides where a tree goes or
// how big it is. Motion: the drift; clouds crossing; stars twinkling; the sun shining; the robots' lamps pulsing; the Christmas lights
// twinkling at random, each light its own, never by tree; the B-Elves hiding and peeking.
import * as THREE from "three";
import { world, backdrop, tonsaySpot, TONSAY_SLOT, GEMS, LIGHT_R } from "../world.js";
import { EMBLEM, EMBLEM_CENTER, EMBLEM_SIZE, TONSAY, LOOK } from "../scene.js";

/** The B-Emblem as a flat shape one unit across, centered on its ink (the brand's own path; M, L, C and Z only). */
function emblemShape() {
    const sh = new THREE.Shape(), tok = EMBLEM.match(/[MLCZ]|-?\d*\.?\d+/g), [cx, cy] = EMBLEM_CENTER, P = () => { const x = Number(tok[i++]), y = Number(tok[i++]); return [(x - cx) / EMBLEM_SIZE, -(y - cy) / EMBLEM_SIZE]; };
    let i = 0, cmd = "";
    while (i < tok.length) {
        if (/[MLCZ]/.test(tok[i])) cmd = tok[i++];
        if (cmd === "M") sh.moveTo(...P());
        else if (cmd === "L") sh.lineTo(...P());
        else if (cmd === "C") { const a = P(), b = P(), c = P(); sh.bezierCurveTo(...a, ...b, ...c); }
        else if (cmd === "Z") { sh.closePath(); }
    }
    return sh;
}

const LIGHTS = ["#ffd27a", "#ff8a8a", "#9fd3ff", "#ffe9a8"];
const col = (c) => new THREE.Color(c);
const ELEV = 0.37, ZMIN = 0.8, ZMAX = 4;

function rng(seed) { let h = 2166136261; for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h >>>= 0; return () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 2 ** 32; }; }
const texCircle = (inner, outer) => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
/** Tonsay™ on the ground (founder 2026-12-01: "one furry Tonsay rabit that appears only during the day"): the brand's fur form, pearl fur,
 *  three whiskers a side, mute; low-poly like the trees. Faces +x, about 1 unit to the ear tips. No heart is drawn on it. */
function rabbitModel() {
    const fur = new THREE.MeshLambertMaterial({ color: "#f4efe4", emissive: "#2e2a24", flatShading: true }), pink = new THREE.MeshLambertMaterial({ color: "#f2b8c6", flatShading: true }), dark = new THREE.MeshBasicMaterial({ color: "#16141c" });
    const g = new THREE.Group(); g.userData.kind = "tonsayDay";
    const part = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const p = new THREE.Mesh(geo, mat); p.position.set(x, y, z); p.scale.set(sx, sy, sz); g.add(p); return p; };
    part(new THREE.IcosahedronGeometry(0.3, 1), fur, 0, 0.3, 0, 1.25, 0.95, 0.95); // body
    part(new THREE.IcosahedronGeometry(0.22, 1), fur, -0.17, 0.24, 0, 1, 1, 1.2); // haunch
    part(new THREE.IcosahedronGeometry(0.2, 1), fur, 0.32, 0.56, 0); // head
    part(new THREE.IcosahedronGeometry(0.09, 0), fur, -0.4, 0.36, 0); // tail
    for (const sd of [-1, 1]) {
        const ear = part(new THREE.CapsuleGeometry(0.055, 0.3, 3, 8), fur, 0.25, 0.86, sd * 0.07); ear.rotation.set(sd * 0.18, 0, 0.3);
        const inner = part(new THREE.CapsuleGeometry(0.03, 0.24, 3, 6), pink, 0.275, 0.86, sd * 0.07); inner.rotation.set(sd * 0.18, 0, 0.3);
        part(new THREE.SphereGeometry(0.032, 8, 6), dark, 0.44, 0.61, sd * 0.11); // eyes
        part(new THREE.SphereGeometry(0.06, 8, 6), fur, 0.22, 0.06, sd * 0.1, 1.4, 0.7, 1); // front paws
    }
    part(new THREE.SphereGeometry(0.026, 8, 6), pink, 0.51, 0.54, 0); // nose
    const wh = [];
    for (const sd of [-1, 1]) for (const dy of [-0.04, 0, 0.04]) wh.push(0.5, 0.53, sd * 0.03, 0.68, 0.53 + dy * 1.6, sd * 0.2);
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wh, 3)), new THREE.LineBasicMaterial({ color: "#cfc8bb" })));
    return g;
}
/** A B-Elf™ come down from the moon for a visit (Christmas nights, founder 2026-12-01): the moon's pale head and bistable ears, a ruby coat.
 *  Faces +x. */
function elfModel() {
    const pale = new THREE.MeshLambertMaterial({ color: "#eef1f7", flatShading: true }), ears = new THREE.MeshLambertMaterial({ color: "#dfe4ee", flatShading: true });
    const coat = new THREE.MeshLambertMaterial({ color: "#c8102e", flatShading: true }), dark = new THREE.MeshBasicMaterial({ color: "#16141c" });
    const g = new THREE.Group(); g.userData.kind = "elf";
    const add = (geo, mat, x, y, z) => { const p = new THREE.Mesh(geo, mat); p.position.set(x, y, z); g.add(p); return p; };
    add(new THREE.ConeGeometry(0.2, 0.45, 8), coat, 0, 0.23, 0);
    add(new THREE.IcosahedronGeometry(0.16, 1), pale, 0, 0.58, 0);
    for (const sd of [-1, 1]) { const e = add(new THREE.CapsuleGeometry(0.04, 0.22, 3, 6), ears, 0, 0.8, sd * 0.08); e.rotation.x = sd * 0.35; add(new THREE.SphereGeometry(0.026, 8, 6), dark, 0.14, 0.6, sd * 0.06); }
    return g;
}
const RABBIT_SCALE = 1.6, ELF_SCALE = 1.3;
const ease = (k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

const disposeTree = (o) => o?.traverse((x) => { x.geometry?.dispose?.(); const mm = x.material; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach((y) => y.dispose?.()); });

/** Draw into `box` (the page's #scene). Returns { resize(top, bottom), update(file, m), zoomBy(f), dispose() }, or null without WebGL. */
export function mount(box, file0, m0, bands, onFirstFrame, onPick) {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "forest3d";
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" }); } catch { return null; }
    if (!renderer.getContext()) return null;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.autoClear = false;
    box.appendChild(canvas);
    const glowTex = texCircle("rgba(255,246,216,.9)", "rgba(255,246,216,0)"), dotTex = texCircle("rgba(255,255,255,1)", "rgba(255,255,255,0)");
    const gladeTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.45, "rgba(255,255,255,.8)"); r.addColorStop(0.75, "rgba(255,255,255,.38)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
    const glow = (x, y, z, size, opacity) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, depthWrite: false, transparent: true, opacity })); sp.position.set(x, y, z); sp.scale.setScalar(size); return sp; };
    const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 20000), ortho = new THREE.OrthographicCamera(0, 1, 0, -1, -1000, 1000);
    const target = new THREE.Vector3(0, 1.5, 0);
    let file = file0, m = m0, w, s, night, look, key, shades = null, field, scene = null, back = null, front = null, bd = null, tallest = 2, fitFov = 30, dist = 100, Wpx = 1, Hpx = 1, top = bands.top, bottom = bands.bottom;
    const anim = { bots: [], lights: null, stars: [], tonsay: [], sun: null, elves: [], clouds: [], drops: null, rabbit: null, beam: null, treeElf: null, elfUp: null, tonsayGroup: null, flies: null }; // what the frame loop moves

    // ── the beams (founder 2026-12-01): screen-space effects drawn over everything, a column of light, Tonsay's seven gems, a flash ──
    const fx = new THREE.Scene();
    const beamTex = (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 2; const x = c.getContext("2d"), gr = x.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "rgba(255,246,216,0)"); gr.addColorStop(0.5, "rgba(255,246,216,.9)"); gr.addColorStop(1, "rgba(255,246,216,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 2); return new THREE.CanvasTexture(c); })();
    const v3 = new THREE.Vector3();
    const scr = (x, y, z) => { v3.set(x, y, z).project(camera); return [((v3.x + 1) / 2) * Wpx, ((1 - v3.y) / 2) * Hpx]; };
    function beamMesh() { const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 })); fx.add(b); return b; }
    function setBeam(b, p, q, width, opacity) { const dx = q[0] - p[0], dy = q[1] - p[1]; b.position.set((p[0] + q[0]) / 2, -(p[1] + q[1]) / 2, 0); b.scale.set(width, Math.max(1, Math.hypot(dx, dy)), 1); b.rotation.z = Math.atan2(-dy, dx) - Math.PI / 2; b.material.opacity = Math.max(0, opacity); }
    function gemMesh(color, r = 5) {
        const g = new THREE.Group(), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
        halo.scale.setScalar(r * 5); g.add(halo, new THREE.Mesh(new THREE.CircleGeometry(r, 16), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, depthTest: false })));
        g.visible = false; fx.add(g); return g;
    }
    const fxDrop = (o) => { if (o) { fx.remove(o); disposeTree(o); } };
    /** Fade a group to `a` of its own opacities (each material's first opacity is kept as its 1). */
    const fadeGroup = (g, a) => g.traverse((o) => { const mm = o.material; if (!mm) return; if (o.userData.a0 === undefined) o.userData.a0 = mm.opacity ?? 1; mm.transparent = true; mm.opacity = o.userData.a0 * a; });
    function dropLinger() {
        const Lg = anim.linger; if (!Lg) return;
        if (Lg.g) { back.remove(Lg.g); disposeTree(Lg.g); }
        anim.linger = null;
        if (!bd || !bd.moon) { anim.elves = []; anim.tonsay = []; anim.tonsayGroup = null; }
    }
    const starsAt = (mo) => TONSAY.stars.map(([a, b]) => [mo.x + a * mo.r, mo.y + b * mo.r]);

    // ── 2. THE FOREST ──
    function buildForest() {
        disposeTree(scene);
        w = world(file, m); s = w.sky; night = s.night;
        look = LOOK[s.phase]; field = col(look.meadow[0]).lerp(col(look.meadow[1]), 0.45).lerp(col("#5d6b7a"), s.grey * 0.3);
        scene = new THREE.Scene();
        scene.add(new THREE.HemisphereLight(night ? "#8fa3e6" : s.phase === "day" ? "#e4f4ff" : "#ffe6d2", night ? "#1f4a45" : "#6f9a4e", night ? 1.5 : s.grey ? 1.5 : 1.35));
        // the light comes from where the sun or the moon is painted, so it stays with the viewer as the forest turns (frame())
        key = new THREE.DirectionalLight(night ? "#cfd9ff" : s.phase === "day" ? "#fff1cf" : "#ffcb96", night ? 1.35 : s.grey ? 1.0 : 2.2);
        scene.add(key, key.target);
        const disc = (r, mat, y, kind) => { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 72), mat); d.rotation.x = -Math.PI / 2; d.position.y = y; d.userData.kind = kind; d.renderOrder = -3; return d; };
        // the glade: light in the middle, melting into the painted meadow at its edge (no rim, so no slab floating in a field)
        scene.add(disc(w.path + 9, new THREE.MeshBasicMaterial({ map: gladeTex, color: look.glade, transparent: true, opacity: night ? 0.55 : s.grey ? 0.6 : 0.9, depthWrite: false }), 0, "clearing"));
        for (const [r0, r1, o, y] of [[-0.95, 0.95, 0.3, 0.012], [-0.6, 0.6, night ? 0.55 : 0.9, 0.02]]) {
            const ring = new THREE.Mesh(new THREE.RingGeometry(w.path + r0, w.path + r1, 120), new THREE.MeshBasicMaterial({ color: look.path, transparent: true, opacity: o, depthWrite: false }));
            ring.rotation.x = -Math.PI / 2; ring.position.y = y; ring.renderOrder = -2; ring.userData.kind = "path"; scene.add(ring);
        }
        // a soft shade under every crown, the same dark for each, falling away from the light
        {
            const at = w.trees.map((t) => [t.x, t.z, t.crown * 1.25]).concat([[0, 0, w.humanity.crown * 1.15]], w.bushes.map((b) => [b.x, b.z, b.s * 1.5]));
            shades = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dotTex, color: night ? "#041518" : "#174a35", transparent: true, opacity: night ? 0.6 : s.grey ? 0.32 : 0.5, depthWrite: false }), at.length);
            const mx = new THREE.Matrix4(); at.forEach(([x, z, r], i) => { mx.makeScale(r, 1, r); mx.setPosition(x, 0.04, z); shades.setMatrixAt(i, mx); });
            shades.renderOrder = -1; shades.raycast = () => {}; scene.add(shades);
        }
        // the meadow (world.js): flowers beyond the path, lamps beside it, fireflies by night; always the same number
        {
            const F = w.meadow.flowers, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshLambertMaterial({ flatShading: true }), F.length), mx = new THREE.Matrix4(), hues = ["#fff6e6", "#ffd05e", "#f58fae", "#c9a7f0", "#ff9a6b"];
            F.forEach(([a, k, tone], i) => { const d = w.path + 1.7 + k * 7.5, sc = 0.7 + tone * 0.9; mx.makeScale(sc, sc, sc); mx.setPosition(Math.cos(a) * d, 0.16 * sc, Math.sin(a) * d); im.setMatrixAt(i, mx); im.setColorAt(i, col(hues[(i + Math.floor(a * 1.6)) % 5]).multiplyScalar(night ? 0.55 : 1)); });
            im.raycast = () => {}; scene.add(im);
            const postM = new THREE.MeshLambertMaterial({ color: night ? "#5b4a3c" : "#8a6a4a" }), capM = new THREE.MeshLambertMaterial({ color: "#b5483a" }), litM = new THREE.MeshBasicMaterial({ color: night ? "#ffe2a0" : "#fff3d6" });
            for (const a of w.meadow.lamps) {
                const g = new THREE.Group(), add = (geo, mat, y, x = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, 0); g.add(q); return q; };
                add(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 6), postM, 0.85); add(new THREE.CapsuleGeometry(0.17, 0.12, 3, 10), litM, 1.78); add(new THREE.ConeGeometry(0.3, 0.22, 8), capM, 2.08);
                if (night) { { const gl = glow(0, 1.78, 0, 3.4, 0.75); gl.material.color.set("#ffc46b"); gl.material.blending = THREE.AdditiveBlending; g.add(gl); } const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, color: "#ffc873", transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending })); pool.position.y = 0.05; g.add(pool); }
                g.position.set(Math.cos(a) * (w.path + 1.05), 0, Math.sin(a) * (w.path + 1.05)); g.traverse((o) => { o.raycast = () => {}; }); scene.add(g);
            }
            anim.flies = null;
            if (night) {
                const fg = new THREE.BufferGeometry(), N = w.meadow.fireflies; fg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N.length * 3), 3));
                const pt = new THREE.Points(fg, new THREE.PointsMaterial({ map: dotTex, color: "#ffe08a", size: (box.clientWidth < 600 ? 5 : 9) * Math.min(devicePixelRatio || 1, 1.75), sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
                pt.frustumCulled = false; pt.raycast = () => {}; scene.add(pt); anim.flies = { pt, at: N.map(([a, k, tone]) => ({ a, d: k * (w.path + 5), h: 0.6 + tone * 3.4, p: tone * 20 })) };
            }
        }

        const lit = night ? 0.86 : 1.12, trunkM = new THREE.MeshLambertMaterial({ color: night ? "#6b5243" : "#8a5f42", flatShading: true });
        const leaf = new Map(), mat = (hue, k) => { const id = `${hue}|${k}`; if (!leaf.has(id)) leaf.set(id, new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL(hue / 360, (44 + k * 4) / 100, ((29 + k * 6.5) * lit) / 100), flatShading: true })); return leaf.get(id); };
        const geo = new Map(), cached = (id, make) => { if (!geo.has(id)) geo.set(id, make()); return geo.get(id); };
        tallest = 2;
        for (const t of w.trees) {
            const g = new THREE.Group(); g.userData = { kind: "tree", size: t.size, gen: t.gen };
            const trunk = new THREE.Mesh(cached(`trunk${t.crown}`, () => new THREE.CylinderGeometry(0.12 + t.crown * 0.05, 0.16 + t.crown * 0.06, 1.2, 7)), trunkM); trunk.position.y = 0.6; g.add(trunk);
            // the crown exactly as world.js describes it (its lights are placed on this same shape)
            if (t.shape.tiers) t.shape.tiers.forEach((T, k) => { const cone = new THREE.Mesh(cached(`cone${T.r.toFixed(3)}|${T.h.toFixed(3)}`, () => new THREE.ConeGeometry(T.r, T.h, 8)), mat(t.hue, k)); cone.position.y = T.cy; g.add(cone); });
            else { const R = t.shape.round, c = new THREE.Mesh(cached(`ico${R.r}`, () => new THREE.IcosahedronGeometry(R.r, 1)), mat(t.hue, 1)); c.position.y = R.cy; c.scale.y = R.ry / R.r; g.add(c); }
            tallest = Math.max(tallest, t.height + t.crown * 0.6);
            g.position.set(t.x, 0, t.z); scene.add(g);
        }
        // The Tree of Humanity: a broad, many-crowned tree of a warmer green; the same tree over any forest.
        {
            const g = new THREE.Group(); g.userData = { kind: "humanity" };
            const H = w.humanity, k0 = H.scale;
            // roots and boughs, so the crown is carried
            for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.3, root = new THREE.Mesh(new THREE.ConeGeometry(0.24 * k0, 1.7 * k0, 5), trunkM); root.position.set(Math.cos(a) * 0.72 * k0, 0.3 * k0, Math.sin(a) * 0.72 * k0); root.rotation.set(Math.sin(a) * -0.95, 0, Math.cos(a) * 0.95); g.add(root); }
            for (const [x, y, z] of H.crowns.slice(1, 5)) { const from = new THREE.Vector3(0, H.trunk.h * 0.62, 0), to = new THREE.Vector3(x, y, z), d = to.clone().sub(from), bough = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * k0, 0.3 * k0, d.length(), 6), trunkM); bough.position.copy(from).addScaledVector(d, 0.5); bough.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(bough); }
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(H.trunk.r0, H.trunk.r1, H.trunk.h, 9), trunkM); trunk.position.y = H.trunk.h / 2; g.add(trunk);
            const warm = (k) => new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL((84 + k * 5) / 360, 0.52, ((35 + k * 6) * lit) / 100), flatShading: true });
            H.crowns.forEach(([x, y, z, r], i) => { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), warm([1, 0, 0, 0, 0, 1, 1, 2, 2, 3][i] ?? 1)); c.position.set(x, y, z); g.add(c); });
            scene.add(g);
        }
        // Christmas: seven lights on every tree (the Tree of Humanity too), one size; each twinkles at its own random pace, never by tree.
        anim.lights = null;
        if (w.christmas) {
            // each light a small B-Emblem lying on its crown, facing out along the surface's normal
            const list = w.trees.flatMap((t) => t.lights.map((l, k) => [t.x + l[0], l[1], t.z + l[2], l[3], l[4], l[5], k])).concat(w.humanity.lights.map((l, k) => [...l, k]));
            const im = new THREE.InstancedMesh(new THREE.ShapeGeometry(emblemShape(), 6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), list.length), mtx = new THREE.Matrix4(), r = rng(`lights|${list.length}`);
            const base = [], pace = [], q = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1), nrm = new THREE.Vector3(), size = new THREE.Vector3(LIGHT_R * 2.4, LIGHT_R * 2.4, 1);
            list.forEach(([x, y, z, nx, ny, nz, k], i) => { q.setFromUnitVectors(zAxis, nrm.set(nx, ny, nz)); mtx.compose(new THREE.Vector3(x, y, z), q, size); im.setMatrixAt(i, mtx); base.push(col(LIGHTS[(k + i) % 4])); im.setColorAt(i, base[i]); pace.push([0.6 + r() * 1.8, r() * Math.PI * 2]); });
            im.userData.kind = "lights"; scene.add(im);
            // by night each light has its own small glow, the same on every tree
            let halo = null;
            if (night) {
                const hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.Float32BufferAttribute(list.flatMap(([x, y, z, nx, ny, nz]) => [x + nx * 0.12, y + ny * 0.12, z + nz * 0.12]), 3)); hg.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(list.length * 3), 3));
                halo = new THREE.Points(hg, new THREE.PointsMaterial({ map: dotTex, vertexColors: true, size: 1.5, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.raycast = () => {}; scene.add(halo);
            }
            anim.lights = { im, base, pace, halo, tmp: new THREE.Color() };
        }
        if (w.bushes.length) {
            const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), w.bushes.length), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
            w.bushes.forEach((b, i) => { sc.set(b.s, b.s * 0.75, b.s); mtx.compose(new THREE.Vector3(b.x, b.s * 0.55, b.z), q, sc); im.setMatrixAt(i, mtx); im.setColorAt(i, col(night ? (b.tone > 0.5 ? "#4c9a72" : "#3f8566") : b.tone > 0.5 ? "#79bf62" : "#5fae5a")); });
            im.userData.kind = "undergrowth"; scene.add(im);
        }
        // The B-Bots™: small round caretakers on the path; a broom by day, a lantern by night (its light pulses); no heart drawn on them.
        const bodyM = new THREE.MeshLambertMaterial({ color: night ? "#c9cfdc" : "#eef1f7" }), trimM = new THREE.MeshLambertMaterial({ color: "#0f52ba" }), dark = new THREE.MeshBasicMaterial({ color: "#16141c" }), warmM = new THREE.MeshBasicMaterial({ color: "#ffd27a" });
        anim.bots = w.bots.map((b, i) => {
            const g = new THREE.Group(); g.userData.kind = "bot";
            const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.3, 4, 10), bodyM); body.position.y = 0.55; g.add(body);
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), bodyM); head.position.y = 1.15; g.add(head);
            const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 16), trimM); band.rotation.x = Math.PI / 2; band.position.y = 0.6; g.add(band);
            for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), dark); eye.position.set(sx * 0.1, 1.18, 0.26); g.add(eye); }
            const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.25, 5), trimM); ant.position.y = 1.52; g.add(ant);
            const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), warmM); tip.position.y = 1.66; g.add(tip);
            let lamp = null;
            if (night) {
                const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), warmM); lantern.position.set(0.42, 0.75, 0.15); g.add(lantern);
                const halo = glow(0.42, 0.75, 0.15, 2.4, 0.75); g.add(halo);
                const pl = new THREE.PointLight("#ffd27a", 2.4, 5, 1.6); pl.position.set(0.42, 0.85, 0.15); g.add(pl);
                lamp = { halo, pl, phase: i * 1.7 };
            } else {
                const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 5), new THREE.MeshLambertMaterial({ color: "#8a6a44" })); stick.position.set(0.38, 0.55, 0.2); stick.rotation.z = 0.45; g.add(stick);
                const brush = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.25, 6), new THREE.MeshLambertMaterial({ color: "#c9a36a" })); brush.position.set(0.62, 0.08, 0.2); g.add(brush);
            }
            scene.add(g);
            return { g, lamp, ...b };
        });
        // Tonsay™ by day (founder 2026-12-01: "I want Tonsay to appear randomly inside the forest"): one rabbit popping up at a spot among the
        // trees, a new spot every TONSAY_SLOT seconds, from the date and the clock's slot (world.js), so everyone sees it in the same place.
        if (anim.rabbit) fxDrop(anim.rabbit.puff);
        anim.rabbit = null;
        if (w.tonsay) { const g = rabbitModel(); scene.add(g); anim.rabbit = { g, spots: w.tonsay.spots, show: 1, slot: -1, at: w.tonsay.spots[0], face: 0, puff: gemMesh("#fff6d8", 6) }; }
        // The tree elf (same day: "B-Elf to appear at the topmost point of the tree of humanity, a tree elf watching over the entire forest", then
        // "make the B-Elf beam down from the moon at dusk and beam up to the moon at dawn"): on Christmas nights one B-Elf™ on the Tree of
        // Humanity's highest point, the moon keeping the other two; when the sky turns on an open page it travels a beam (`update`).
        if (anim.treeElf) { fxDrop(anim.treeElf.beam); fxDrop(anim.treeElf.spark); }
        anim.treeElf = null;
        if (w.treeElf) {
            const g = elfModel(); if (night) g.add(glow(0, 0.55, 0, 1.8, 0.35));
            g.position.set(w.treeElf.x, w.treeElf.y, w.treeElf.z); scene.add(g);
            anim.treeElf = { g, top: [w.treeElf.x, w.treeElf.y, w.treeElf.z], arriving: 0, beam: null, spark: null };
        }
    }

    /** Dawn and dusk (founder 2026-12-01: "make Tonsay beam down from his constellation at dawn, and beam up to form his constellation at
     *  dusk"): when the sky turns while the page is open (the clock, or the Day / Night switch), the seven gems travel the beam. */
    function startBeam(dir, moonWas, rabbitWas, delay = 0) {
        endBeam();
        const sky = dir === "down" ? (moonWas ? starsAt(moonWas) : null) : bd.moon ? starsAt(bd.moon) : null;
        if (!sky) return;
        anim.beam = { dir, t0: performance.now() + delay, dur: 2600, sky, from: dir === "up" ? rabbitWas || [Wpx / 2, Hpx * 0.7] : null, beam: beamMesh(), flash: gemMesh("#fff6d8", 10), gems: sky.map((_, i) => gemMesh(GEMS[i])) };
        if (dir === "down" && anim.rabbit) anim.rabbit.show = 0;
        if (dir === "up" && anim.tonsayGroup) anim.tonsayGroup.visible = false;
    }
    function endBeam() {
        const B = anim.beam; if (!B) return;
        fxDrop(B.beam); fxDrop(B.flash); B.gems.forEach(fxDrop);
        if (anim.rabbit) anim.rabbit.show = 1;
        if (B.dir === "up" && anim.tonsayGroup) anim.tonsayGroup.visible = true; // at dawn the constellation stays gone (its stars are in the forest)
        anim.beam = null;
    }
    function stepBeam(now) {
        const B = anim.beam, k = (now - B.t0) / B.dur;
        if (k >= 1) return endBeam();
        if (k < 0) {
            // waiting its turn (founder 2026-12-01: "make the beams take turn (not simultaneous)"): nothing travels yet; at dawn the stars still
            // hang in the sky and the rabbit is not down; at dusk the constellation is not formed yet
            B.beam.material.opacity = 0; B.flash.visible = false; B.gems.forEach((g) => { g.visible = false; });
            if (B.dir === "down") { if (anim.rabbit) anim.rabbit.show = 0; if (anim.tonsayGroup) anim.tonsayGroup.visible = true; }
            else if (anim.tonsayGroup) anim.tonsayGroup.visible = false;
            return;
        }
        const cx = B.sky.reduce((a, p) => a + p[0], 0) / B.sky.length, cy = B.sky.reduce((a, p) => a + p[1], 0) / B.sky.length;
        const flash = (p, f) => { B.flash.visible = f > 0.01; B.flash.position.set(p[0], -p[1], 2); B.flash.children[0].material.opacity = f; B.flash.scale.setScalar(1 + f); };
        if (B.dir === "down") {
            const R = anim.rabbit, land = R ? scr(R.g.position.x, 0.4, R.g.position.z) : [Wpx / 2, Hpx * 0.7], e = ease(k / 0.75);
            setBeam(B.beam, [cx, cy], land, 28, 0.85 * Math.sin(Math.PI * Math.min(1, k / 0.95)));
            B.gems.forEach((g, i) => { const [sx, sy] = B.sky[i]; g.position.set(sx + (land[0] - sx) * e, -(sy + (land[1] - sy) * e), 1); g.visible = k < 0.8; });
            flash(land, k < 0.7 ? 0 : Math.sin((Math.PI * (k - 0.7)) / 0.3));
            if (R) R.show = ease((k - 0.75) / 0.25);
            if (anim.tonsayGroup) anim.tonsayGroup.visible = false; // the stars have left the sky
        } else {
            const p = B.from, e = ease((k - 0.15) / 0.8);
            setBeam(B.beam, p, [cx, cy], 28, 0.8 * Math.sin(Math.PI * k));
            B.gems.forEach((g, i) => { const [sx, sy] = B.sky[i]; g.position.set(p[0] + (sx - p[0]) * e, -(p[1] + (sy - p[1]) * e), 1); g.visible = k > 0.08 && k < 0.97; });
            flash(p, k < 0.3 ? Math.sin((Math.PI * k) / 0.3) : 0);
            if (anim.tonsayGroup) anim.tonsayGroup.visible = k > 0.93;
        }
    }

    // ── 1. BEHIND and 3. IN FRONT, for this screen and its bands ──
    function paint() {
        disposeTree(back); disposeTree(front);
        bd = backdrop(m, Wpx, Hpx, top, bottom);
        back = new THREE.Scene(); front = new THREE.Scene();
        ortho.left = 0; ortho.right = Wpx; ortho.top = 0; ortho.bottom = -Hpx; ortho.updateProjectionMatrix();
        const L = LOOK[bd.phase], grey = col(bd.night ? "#4a5568" : "#9aa8ba"), wet = (c, k = 1) => col(c).lerp(grey, bd.grey * k), midY = top + (bd.horizon - top) * 0.35;
        const band = (y0, y1, c0, c1, kind) => {
            const g = new THREE.BufferGeometry();
            g.setAttribute("position", new THREE.Float32BufferAttribute([0, -y0, -500, Wpx, -y0, -500, 0, -y1, -500, Wpx, -y1, -500], 3));
            g.setAttribute("color", new THREE.Float32BufferAttribute([c0.r, c0.g, c0.b, c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c1.r, c1.g, c1.b], 3));
            g.setIndex([0, 1, 2, 1, 3, 2]);
            const mm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
            mm.userData.kind = kind;
            return mm;
        };
        back.add(band(0, midY, wet(L.sky[0]), wet(L.sky[1]), "sky"), band(midY, bd.horizon + 2, wet(L.sky[1]), wet(L.sky[2], 0.8), "sky"), band(bd.horizon, Hpx, wet(L.meadow[0], 0.5), wet(L.meadow[1], 0.5), "clearing"));
        back.children[back.children.length - 1].position.z = 330; // drawn at -500, so -170: the meadow hides the foot of the sun's and the moon's glow
        // the hills (z -180, behind the clouds, in front of the sun and the moon), a little mist at their feet
        bd.hills.forEach((pts, i) => {
            const sh = new THREE.Shape(); sh.moveTo(-2, -bd.horizon - 3); for (const [x, y] of pts) sh.lineTo(x, -y); sh.lineTo(Wpx + 2, -bd.horizon - 3);
            const hill = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: wet(L.hills[i], i === 2 ? 0.5 : 0.7), side: THREE.DoubleSide })); hill.position.z = -180 + i * 4; hill.userData.kind = "sky"; back.add(hill);
        });
        {
            const mistH = Math.max(34, (bd.horizon - top) * 0.42), g = new THREE.BufferGeometry(), c = col(L.sky[2]), y0 = bd.horizon - mistH * 0.62, y1 = bd.horizon + 1, y2 = bd.horizon + mistH;
            g.setAttribute("position", new THREE.Float32BufferAttribute([0, -y0, 0, Wpx, -y0, 0, 0, -y1, 0, Wpx, -y1, 0, 0, -y2, 0, Wpx, -y2, 0], 3)); g.setAttribute("color", new THREE.Float32BufferAttribute([0, 0, 0.55, 0.55, 0, 0].flatMap((a) => [c.r, c.g, c.b, a]), 4)); g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]);
            const mist = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: bd.night ? 0.55 : 0.9, depthWrite: false, side: THREE.DoubleSide })); mist.position.z = -160; mist.raycast = () => {}; back.add(mist);
        }
        // tufts of grass across the painted meadow, by the screen alone
        {
            const r = rng("tufts"), v = [], n = Math.round(Wpx / 7), h = Hpx - bd.horizon;
            for (let i = 0; i < n; i++) { const k = 0.1 + r() * 0.9, x = r() * Wpx, y = bd.horizon + h * k, q = 3 + k * 7; for (const dx of [-0.6, 0, 0.6]) v.push(x, -y, 0, x + dx * q, -y + q * (dx ? 0.8 : 1.1), 0); }
            const tuft = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(v, 3)), new THREE.LineBasicMaterial({ color: bd.night ? "#3f7f70" : "#4f9a57", transparent: true, opacity: 0.55 })); tuft.position.z = -150; tuft.raycast = () => {}; back.add(tuft);
        }
        // the stars (z -400), in four groups that twinkle at their own paces
        anim.stars = [];
        if (bd.stars.length) for (let k = 0; k < 4; k++) {
            const pts = bd.stars.filter((_, i) => i % 4 === k), sg = new THREE.BufferGeometry();
            sg.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap(([x, y]) => [x, -y, -400]), 3));
            const p = new THREE.Points(sg, new THREE.PointsMaterial({ color: "#ffffff", map: dotTex, alphaTest: 0.05, size: (2.2 + k * 0.5) * Math.min(devicePixelRatio || 1, 1.75), sizeAttenuation: false, transparent: true, opacity: 0.9 }));
            p.userData.kind = "star";
            back.add(p);
            anim.stars.push({ p, pace: 0.7 + k * 0.45, phase: k * 1.3 });
        }
        back.add(new THREE.HemisphereLight("#ffffff", night ? "#5a6488" : "#c4cddc", night ? 1.1 : 1.9));
        const sunL = new THREE.DirectionalLight("#ffffff", night ? 0.4 : 0.9);
        sunL.position.set(0.3, 1, 1);
        back.add(sunL);
        // the sun (z -200): a disc, its glow breathing and its rays turning
        anim.sun = null;
        if (bd.sun) {
            const G = new THREE.Group();
            G.userData.kind = "sun";
            G.position.set(bd.sun.x, -bd.sun.y, -200);
            const halo = glow(0, 0, -1, bd.sun.r * 6.4, bd.grey ? 0.45 : 0.9);
            G.add(halo);
            const rays = new THREE.Group(), rm = new THREE.MeshBasicMaterial({ color: bd.phase === "day" ? "#ffe9a8" : "#ffd08a", transparent: true, opacity: bd.grey ? 0.25 : 0.55 });
            for (let i = 0; i < 12; i++) {
                const sh = new THREE.Shape();
                sh.moveTo(-bd.sun.r * 0.12, bd.sun.r * 1.25); sh.lineTo(bd.sun.r * 0.12, bd.sun.r * 1.25); sh.lineTo(0, bd.sun.r * (i % 2 ? 1.75 : 2.05));
                const r = new THREE.Mesh(new THREE.ShapeGeometry(sh), rm);
                r.rotation.z = (i / 12) * Math.PI * 2;
                rays.add(r);
            }
            G.add(rays);
            const disc = new THREE.Mesh(new THREE.CircleGeometry(bd.sun.r, 40), new THREE.MeshBasicMaterial({ color: L.sun }));
            disc.position.z = 1;
            G.add(disc);
            back.add(G);
            anim.sun = { halo, rays, size: bd.sun.r * 6.4 };
        }
        anim.elves = []; anim.tonsay = []; anim.tonsayGroup = null;
        if (bd.moon) back.add(moonGroup(bd.moon, bd.elves));
        else if (anim.linger) back.add((anim.linger.g = moonGroup(anim.linger.mo, anim.linger.elves))); // dawn: the moon stays until the beams are done
        // the clouds (z -60, in front of the stars, the sun and the moon), crossing the sky and coming round again
        anim.clouds = [];
        const puff = new THREE.SphereGeometry(1, 16, 12), cloudC = night ? (bd.grey ? "#4a5178" : "#5d6aa8") : bd.grey ? (bd.grey > 0.4 ? "#a3aebd" : "#d3dbe4") : "#ffffff", cm = new THREE.MeshLambertMaterial({ color: cloudC, emissive: cloudC, emissiveIntensity: night ? 0.25 : 0.5 });
        for (const c of bd.clouds) {
            const s0 = 34 * c.k, cg = new THREE.Group();
            cg.userData.kind = "cloud";
            for (const [dx, dy, r] of [[-0.6, 0, 0.55], [0.1, -0.25, 0.75], [0.8, 0.05, 0.5], [0, 0.22, 0.6], [-1.1, 0.2, 0.4], [1.3, 0.25, 0.38]]) {
                const p = new THREE.Mesh(puff, cm);
                p.position.set(dx * s0, -dy * s0, 0);
                p.scale.set(r * s0, r * s0 * 0.8, r * s0 * 0.4);
                cg.add(p);
            }
            cg.position.set(c.x, -c.y, -60);
            back.add(cg);
            anim.clouds.push({ g: cg, speed: (6 + c.k * 8) * (bd.grey ? 1.6 : 1), span: s0 * 1.8 });
        }
        if (bd.grey) {
            const gr = new THREE.Mesh(new THREE.PlaneGeometry(Wpx, bd.horizon + 24), new THREE.MeshBasicMaterial({ color: "#4a5568", transparent: true, opacity: bd.grey * 0.35, depthWrite: false }));
            gr.position.set(Wpx / 2, -(bd.horizon + 24) / 2, 5);
            gr.raycast = () => {};
            back.add(gr);
        }
        anim.drops = null;
        if (bd.rain) {
            const n = bd.rain.drops.length, arr = new Float32Array(n * 6), rg = new THREE.BufferGeometry();
            rg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
            anim.drops = { arr, rg, ys: bd.rain.drops.map((d) => d[1]), xs: bd.rain.drops.map((d) => d[0]), len: bd.rain.len, speed: bd.rain.heavy ? Hpx * 0.9 : Hpx * 0.38 };
            front.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: "#dbe7f5", transparent: true, opacity: bd.rain.heavy ? 0.7 : 0.55 })));
        }
    }
    function moonGroup(mo, elves) {
        const G = new THREE.Group(), R = mo.r;
        const flat = (geo, color, z = 0, opacity = 1) => { const mm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide })); mm.position.z = z; return mm; };
        const halo = glow(0, 0, -3, R * 4.4, 0.4);
        halo.userData.kind = "moon";
        G.add(halo);
        // the B-Elves sit BEHIND the bowl (z below it): when they sink they hide, when they rise they peek over its rim
        if (elves) [-0.45, 0, 0.45].forEach((k, i) => {
            const e = new THREE.Group(), sz = R * 0.17;
            e.userData.kind = "elf";
            for (const sx of [-1, 1]) { const ear = flat(new THREE.CircleGeometry(sz * 0.26, 16), "#dfe4ee", -0.5); ear.scale.y = 3.6; ear.position.set(sx * sz * 0.45, sz * 1.25, 0); ear.rotation.z = -sx * 0.25; e.add(ear); }
            e.add(flat(new THREE.CircleGeometry(sz * 0.75, 20), "#eef1f7", -0.4));
            for (const sx of [-1, 1]) { const eye = flat(new THREE.CircleGeometry(sz * 0.13, 10), "#16141c", -0.3); eye.position.set(sx * sz * 0.26, sz * 0.15, 0); e.add(eye); }
            e.position.set(k * R, sz * 0.4, 0);
            G.add(e);
            anim.elves.push({ e, up: sz * 0.4, down: -sz * 2.6, phase: i * 2.3, pace: 0.5 + i * 0.17 });
        });
        const half = new THREE.Shape();
        half.absarc(0, 0, R, Math.PI, 2 * Math.PI, false); half.lineTo(-R, 0);
        const bowl = flat(new THREE.ShapeGeometry(half, 32), "#f6e7b8", 0.2);
        bowl.userData.kind = "moon";
        G.add(bowl);
        const rim = flat(new THREE.CircleGeometry(R, 40), "#e9d293", 0.3);
        rim.scale.y = 0.16; rim.userData.kind = "moon";
        G.add(rim);
        // Tonsay (scene.js TONSAY): left of the moon and BEHIND it (z below the halo's front, the B-Elves and the bowl), each star twinkling
        const P = TONSAY.stars.map(([a, b]) => new THREE.Vector3(a * R, -b * R, 0));
        const T = new THREE.Group();
        T.userData.kind = "tonsay";
        T.position.z = -1;
        T.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(TONSAY.lines.flatMap(([a, b]) => [P[a], P[b]])), new THREE.LineBasicMaterial({ color: "#dfe4ff", transparent: true, opacity: 0.6 })));
        P.forEach((p, i) => {
            const g = glow(p.x, p.y, 0.05, R * 0.5, 0.5);
            T.add(g);
            const st = new THREE.Mesh(new THREE.CircleGeometry(Math.max(3.2, R * 0.1), 16), new THREE.MeshBasicMaterial({ color: GEMS[i], transparent: true, side: THREE.DoubleSide }));
            st.position.set(p.x, p.y, 0.1);
            T.add(st);
            anim.tonsay.push({ st, g, pace: 0.8 + (i % 3) * 0.35, phase: i * 0.9 });
        });
        G.add(T);
        anim.tonsayGroup = T;
        if (anim.beam && anim.beam.dir === "up") T.visible = false; // re-formed by the beam, not before
        G.position.set(mo.x, -mo.y, -200);
        return G;
    }

    // ── the camera: fitted below the sky band, above the bottom note; the lens narrows to fit, and zoom narrows it more ──
    let az = 0.7, zoom = 1, panX = 0, panY = 0, viewY = 0;
    const tmp = new THREE.Vector3();
    // Panning (founder 2026-12-01: "allow panning?"): the picture moves under the finger, in screen pixels, only as far as zooming has pushed
    // the forest out of view, so at the full view there is nothing to pan and the whole forest always fits.
    const zoomed = () => zoom > 1.02;
    function clampPan() {
        const mx = Math.max(0, (zoom - 1) * Wpx / 2), my = Math.max(0, (zoom - 1) * Hpx / 2);
        panX = Math.min(mx, Math.max(-mx, panX)); panY = Math.min(my, Math.max(-my, panY));
    }
    function applyView() { camera.setViewOffset(Wpx, Hpx, -panX, viewY - panY, Wpx, Hpx); camera.updateProjectionMatrix(); }
    function applyLens() {
        camera.fov = Math.max(1.2, fitFov / zoom); clampPan(); applyView();
        canvas.style.touchAction = zoomed() ? "none" : "pan-y"; // zoomed in, a finger pans the forest instead of scrolling the page
    }
    function fit() {
        Wpx = Math.max(1, box.clientWidth); Hpx = Math.max(1, box.clientHeight);
        renderer.setSize(Wpx, Hpx, false);
        paint();
        camera.aspect = Wpx / Hpx;
        const lo = bd.horizon - 10, hi = Hpx - bottom - 4, Rb = w.path + 1.2;
        dist = Math.max(6 * w.clearing, 30);
        const ring = [];
        // the box to fit: the ground to the path, the families' tallest at the clearing's edge, and the Tree of Humanity at its own reach
        // (its height counted across the whole clearing would fit the forest to a much wider lens)
        // The Tree of Humanity may rise into the sky band (a landmark against the sky), never above the page's title: its crown is
        // checked apart (`tall`), the ground and the families must sit between the sky band and the card.
        const tall = [];
        for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); ring.push([c * Rb, 0, sn * Rb], [c * w.clearing, tallest, sn * w.clearing]); tall.push([c * w.humanity.crown, w.humanity.height, sn * w.humanity.crown]); }
        const box2 = (pts) => { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const [x, y, z] of pts) { tmp.set(x, y, z).project(camera); const sx = (tmp.x + 1) / 2 * Wpx, sy = (1 - tmp.y) / 2 * Hpx; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); } return { x0, x1, y0, y1 }; };
        const bbox = (yc) => {
            camera.setViewOffset(Wpx, Hpx, 0, Hpx / 2 - yc, Wpx, Hpx);
            camera.position.set(Math.cos(ELEV) * dist, target.y + Math.sin(ELEV) * dist, 0);
            camera.lookAt(target); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
            const g = box2(ring), t = box2(tall);
            return { x0: Math.min(g.x0, t.x0), x1: Math.max(g.x1, t.x1), y0: g.y0, y1: Math.max(g.y1, t.y1), top: t.y0 };
        };
        let yc = (lo + hi) / 2;
        const FOVMAX = 50, minDist = dist;
        for (let it = 0; it < 4; it++) {
            // after centering, the ground and families move by `shift`: the tree's crown must then still sit below the title
            const fits = () => { const q = bbox(yc), shift = (lo + hi) / 2 - (q.y0 + q.y1) / 2; return q.x1 - q.x0 <= Wpx - 16 && q.y1 - q.y0 <= Math.max(20, hi - lo) && q.top + shift >= top + 6; };
            dist = minDist; camera.fov = FOVMAX;
            if (fits()) {
                let a = 3, b = FOVMAX; // the NARROWEST lens that still fits: the biggest forest the room allows
                for (let k = 0; k < 30; k++) { camera.fov = (a + b) / 2; if (fits()) b = camera.fov; else a = camera.fov; }
                camera.fov = b;
            } else {
                // a small room (a short phone, a long explanation open): the camera steps back, never the lens wider; farther away only
                // flattens the perspective more, so the forest gets smaller and never runs under the words
                let a = minDist, b = minDist * 40;
                for (let k = 0; k < 40; k++) { dist = (a + b) / 2; if (fits()) b = dist; else a = dist; }
                dist = b;
            }
            const q = bbox(yc);
            yc += (lo + hi) / 2 - (q.y0 + q.y1) / 2;
        }
        bbox(yc);
        viewY = Hpx / 2 - yc;
        fitFov = camera.fov;
        applyLens();
    }
    buildForest();
    fit();

    // ── input: a sideways drag turns it; two fingers or a trackpad pinch zoom; zoomed in, a drag pans (Shift turns) and two fingers pan as
    // they pinch; a tap names what is under it ──
    canvas.style.touchAction = "pan-y";
    const ptrs = new Map();
    let drag = null, pinch = null, resumeAt = 0, moved = 0;
    const span = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    canvas.addEventListener("pointerdown", (e) => {
        ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        moved = 0;
        if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, az, px: panX, py: panY, pan: zoomed() && !e.shiftKey };
        if (ptrs.size === 2) { drag = null; const [a, b] = [...ptrs.values()]; pinch = { d: span(), zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, px: panX, py: panY }; }
    });
    canvas.addEventListener("pointermove", (e) => {
        if (!ptrs.has(e.pointerId)) return;
        ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && ptrs.size === 2) {
            const [a, b] = [...ptrs.values()];
            zoom = Math.min(ZMAX, Math.max(ZMIN, pinch.zoom * span() / Math.max(1, pinch.d)));
            panX = pinch.px + ((a.x + b.x) / 2 - pinch.mx); panY = pinch.py + ((a.y + b.y) / 2 - pinch.my);
            applyLens(); moved = 99;
        } else if (drag) {
            moved = Math.max(moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
            if (drag.pan) { panX = drag.px + (e.clientX - drag.x); panY = drag.py + (e.clientY - drag.y); clampPan(); applyView(); }
            else az = drag.az - (e.clientX - drag.x) * 0.006 / Math.sqrt(zoom);
        }
        resumeAt = performance.now() + 4000;
    });
    const end = (e) => {
        const tap = drag && moved < 6 && ptrs.size === 1 && e.type === "pointerup";
        ptrs.delete(e.pointerId);
        if (ptrs.size < 2) pinch = null;
        if (tap) pick(e);
        drag = null;
        resumeAt = performance.now() + 4000;
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("wheel", (e) => { if (!e.ctrlKey) return; e.preventDefault(); zoom = Math.min(ZMAX, Math.max(ZMIN, zoom * Math.exp(-e.deltaY * 0.01))); applyLens(); resumeAt = performance.now() + 4000; }, { passive: false });

    const ray = new THREE.Raycaster();
    ray.params.Points.threshold = 6;
    const kindOf = (o) => { for (let x = o; x; x = x.parent) if (x.userData?.kind) return x; return null; };
    function pick(e) {
        const r = canvas.getBoundingClientRect(), ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        let hit = ray.intersectObjects(scene.children, true).map((h) => kindOf(h.object)).find(Boolean) || null;
        // the ground was hit, or nothing: what is painted behind (the sky band, the sun, the moon, a cloud, a star) answers instead
        if (!hit || hit.userData.kind === "clearing") {
            ray.setFromCamera(ndc, ortho);
            const sky = ray.intersectObjects(back.children, true).map((h) => kindOf(h.object)).find(Boolean) || null;
            if (sky && sky.userData.kind !== "clearing") hit = sky;
            else hit = hit || sky;
        }
        if (hit) onPick?.({ ...hit.userData });
    }

    // ── the frame ──
    let raf = 0, last = performance.now(), t0 = last, shown = true, first = true;
    const io = "IntersectionObserver" in window ? new IntersectionObserver((e) => { shown = e[e.length - 1].isIntersecting; loop(); }) : null;
    io?.observe(canvas);
    const vis = () => loop();
    document.addEventListener("visibilitychange", vis);
    function frame(now) {
        raf = 0;
        const dt = Math.min(0.05, (now - last) / 1000), t = (now - t0) / 1000;
        last = now;
        if (!drag && !pinch && now > resumeAt && !zoomed()) az += dt * 0.05; // the slow drift, paused while zoomed in (a panned view stays put)
        camera.position.set(target.x + Math.cos(ELEV) * Math.cos(az) * dist, target.y + Math.sin(ELEV) * dist, target.z + Math.cos(ELEV) * Math.sin(az) * dist);
        camera.lookAt(target);
        {
            const mo = bd.sun || bd.moon, side = mo ? (mo.x / Wpx) * 2 - 1 : 0.4, r = az - Math.PI / 2, up = bd.sun ? 0.75 : 0.95; // behind the forest a little, on the sun's or the moon's side
            const lx = Math.cos(az) * 0.35 - Math.cos(r) * side * -0.9, lz = Math.sin(az) * 0.35 - Math.sin(r) * side * -0.9;
            key.position.set(lx * 50, up * 50, lz * 50); if (shades) shades.position.set(-lx * 0.7, 0, -lz * 0.7);
        }
        if (anim.flies) { const P = anim.flies.pt.geometry.attributes.position; anim.flies.at.forEach((f, i) => P.setXYZ(i, Math.cos(f.a + Math.sin(t * 0.11 + f.p) * 0.12) * f.d, f.h + Math.sin(t * 0.6 + f.p) * 0.5, Math.sin(f.a + Math.sin(t * 0.11 + f.p) * 0.12) * f.d)); P.needsUpdate = true; anim.flies.pt.material.opacity = 0.55 + 0.3 * Math.sin(t * 1.4); }
        for (const b of anim.bots) {
            const a = b.a0 + t * b.speed * 6;
            b.g.position.set(Math.cos(a) * b.ring, Math.abs(Math.sin(t * 3 + b.a0)) * 0.04, Math.sin(a) * b.ring);
            b.g.rotation.y = -a;
            if (b.lamp) { const p = 0.5 + 0.5 * Math.sin(t * 2.2 + b.lamp.phase); b.lamp.pl.intensity = 1.4 + 1.8 * p; b.lamp.halo.material.opacity = 0.45 + 0.45 * p; }
        }
        if (anim.lights) {
            const { im, base, pace, halo, tmp: c } = anim.lights;
            for (let i = 0; i < base.length; i++) { const v = 0.5 + 0.5 * Math.sin(t * pace[i][0] * 2.4 + pace[i][1]); im.setColorAt(i, c.copy(base[i]).multiplyScalar(0.55 + 0.6 * v * v)); if (halo) halo.geometry.attributes.color.setXYZ(i, c.r, c.g, c.b); }
            if (halo) halo.geometry.attributes.color.needsUpdate = true;
            im.instanceColor.needsUpdate = true;
        }
        for (const st of anim.stars) st.p.material.opacity = 0.5 + 0.45 * (0.5 + 0.5 * Math.sin(t * st.pace + st.phase));
        for (const s of anim.tonsay) { const v = 0.5 + 0.5 * Math.sin(t * s.pace + s.phase); s.st.material.opacity = 0.5 + 0.5 * v; s.g.material.opacity = 0.2 + 0.4 * v; }
        if (anim.sun) { anim.sun.rays.rotation.z = -t * 0.08; anim.sun.halo.scale.setScalar(anim.sun.size * (1 + 0.06 * Math.sin(t * 1.3))); }
        for (const el of anim.elves) { const v = Math.sin(t * el.pace + el.phase), k = v > 0.3 ? 1 : v < -0.3 ? 0 : (v + 0.3) / 0.6; el.e.position.y = el.down + (el.up - el.down) * k; }
        if (anim.rabbit) {
            // pops up (a puff of light), sits and looks round, hops in place now and then with a soft thump at 72 a minute, and pops away
            const R = anim.rabbit, secs = Date.now() / 1000, slot = Math.floor(secs / TONSAY_SLOT), u = secs - slot * TONSAY_SLOT;
            if (slot !== R.slot) { R.slot = slot; R.at = R.spots[tonsaySpot(m, slot, R.spots.length)]; R.face = (slot * 2.39996) % (Math.PI * 2); }
            const pop = Math.min(ease(u / 0.35), ease((TONSAY_SLOT - u) / 0.35)), c = u % 3.2;
            const y = c < 0.4 ? Math.sin((Math.PI * c) / 0.4) * 0.25 : Math.max(0, Math.sin((c - 0.4) * Math.PI * 2 * 1.2)) * 0.015;
            R.g.position.set(R.at[0], y, R.at[1]);
            R.g.rotation.y = R.face + Math.sin(u * 0.7) * 0.6;
            R.g.scale.setScalar(Math.max(0.001, R.show * pop) * RABBIT_SCALE);
            const p = R.show > 0.5 ? 1 - pop : 0, at = scr(R.at[0], 0.6, R.at[1]);
            R.puff.visible = p > 0.03; R.puff.position.set(at[0], -at[1], 1); R.puff.children[0].material.opacity = p; R.puff.children[1].material.opacity = p * 0.6;
        }
        if (anim.treeElf) {
            // watching over the forest: a slow look all round, a small bob; on the first Christmas night, the beam from the moon first
            const E = anim.treeElf, n = performance.now();
            E.g.rotation.y = Math.sin(t * 0.25) * 1.4;
            E.g.position.y = E.top[1] + Math.abs(Math.sin(t * 1.1)) * 0.03;
            let scale = 1;
            if (E.arriving) {
                const k = (n - E.arriving) / 1200;
                if (k < 0) scale = 0;
                else if (k < 1 && bd.moon) {
                    if (!E.beam) { E.beam = beamMesh(); E.spark = gemMesh("#f4f7ff", 4); }
                    const rim = [bd.moon.x, bd.moon.y - 0.1 * bd.moon.r], top = scr(E.top[0], E.top[1] + 0.5, E.top[2]), e = ease(k);
                    setBeam(E.beam, rim, top, 14, 0.75 * Math.sin(Math.PI * k));
                    E.spark.visible = true; E.spark.position.set(rim[0] + (top[0] - rim[0]) * e, -(rim[1] + (top[1] - rim[1]) * e), 1);
                    scale = ease((k - 0.75) / 0.25);
                } else { fxDrop(E.beam); fxDrop(E.spark); E.beam = E.spark = null; E.arriving = 0; }
            }
            E.g.scale.setScalar(Math.max(0.001, scale) * ELF_SCALE);
            const mid = anim.elves[1]?.e; if (mid) mid.visible = !!E.arriving && n < E.arriving + 120; // on the moon until it sets off
        }
        if (anim.linger) {
            // dawn's moon, kept in the morning sky while the beams take their turns, then faded away
            const Lg = anim.linger, n2 = performance.now();
            if (n2 > Lg.end && Lg.g) { const f = Math.min(1, (n2 - Lg.end) / 700); fadeGroup(Lg.g, 1 - f); if (f >= 1) dropLinger(); }
        }
        if (anim.elfUp) {
            // dawn: from the treetop back up the beam to the moon, which waits for it; the B-Elf is on the moon again as it arrives
            const U = anim.elfUp, k = (performance.now() - U.t0) / 1200;
            const mid = anim.elves[1]?.e; if (mid) mid.visible = k >= 0.95;
            if (k >= 1) { fxDrop(U.beam); fxDrop(U.spark); anim.elfUp = null; }
            // faint: against a morning sky a full beam reads as a white bar
            else { const e = ease(k); setBeam(U.beam, U.from, U.to, 18, 0.3 * Math.sin(Math.PI * k)); U.spark.visible = true; U.spark.position.set(U.from[0] + (U.to[0] - U.from[0]) * e, -(U.from[1] + (U.to[1] - U.from[1]) * e), 1); }
        }
        if (anim.beam) stepBeam(now);
        for (const c of anim.clouds) { c.g.position.x += c.speed * dt; if (c.g.position.x > Wpx + c.span) c.g.position.x = -c.span; }
        if (anim.drops) {
            const { arr, ys, xs, len, speed } = anim.drops;
            for (let i = 0; i < ys.length; i++) { ys[i] += speed * dt; if (ys[i] > Hpx) ys[i] -= Hpx + len; const o = i * 6; arr[o] = xs[i]; arr[o + 1] = -ys[i]; arr[o + 2] = 0; arr[o + 3] = xs[i] - 2; arr[o + 4] = -(ys[i] + len); arr[o + 5] = 0; }
            anim.drops.rg.attributes.position.needsUpdate = true;
        }
        renderer.clear();
        renderer.render(back, ortho);
        renderer.clearDepth();
        renderer.render(scene, camera);
        if (anim.drops) { renderer.clearDepth(); renderer.render(front, ortho); }
        if (fx.children.length) { renderer.clearDepth(); renderer.render(fx, ortho); }
        if (first) { first = false; onFirstFrame?.(); }
        loop();
    }
    function loop() { if (!raf && shown && !document.hidden) raf = requestAnimationFrame(frame); }
    loop();

    return {
        resize(t, b) { top = t; bottom = b; fit(); loop(); },
        update(f, mm, t = top, b = bottom) {
            const was = night, moonWas = bd && bd.moon ? { ...bd.moon } : null, R = anim.rabbit, rabbitWas = R ? scr(R.g.position.x, 0.4, R.g.position.z) : null;
            const E = anim.treeElf, elfWas = E ? scr(E.top[0], E.top[1] + 0.5, E.top[2]) : null, elvesWas = !!(bd && bd.elves);
            file = f; m = mm; top = t; bottom = b; buildForest(); fit();
            if (was !== night) {
                // One beam at a time (founder 2026-12-01: "make the beams take turn (not simultaneous); when changing from night to day, show the
                // moon until the beams finish"). Dusk: Tonsay's stars rise first, then the B-Elf comes down. Dawn, the mirror: the B-Elf goes up
                // first, then Tonsay's stars come down; the moon stays in the morning sky until both are done, then fades.
                dropLinger();
                if (anim.elfUp) { fxDrop(anim.elfUp.beam); fxDrop(anim.elfUp.spark); anim.elfUp = null; }
                if (night) {
                    startBeam("up", moonWas, rabbitWas);
                    if (anim.treeElf) anim.treeElf.arriving = performance.now() + 2800;
                } else {
                    const elf = !!(elfWas && moonWas), first = elf ? 1400 : 0;
                    if (moonWas) {
                        anim.linger = { mo: moonWas, elves: elvesWas, end: performance.now() + first + 2600 + 300, g: null };
                        back.add((anim.linger.g = moonGroup(moonWas, elvesWas)));
                        if (elf && anim.elves[1]) anim.elves[1].e.visible = false; // still on the tree
                    }
                    if (elf) anim.elfUp = { t0: performance.now(), from: elfWas, to: [moonWas.x, moonWas.y - 0.1 * moonWas.r], beam: beamMesh(), spark: gemMesh("#f4f7ff", 4) };
                    startBeam("down", moonWas, rabbitWas, first);
                }
            }
            loop();
        },
        zoomBy(f) { zoom = Math.min(ZMAX, Math.max(ZMIN, zoom * f)); applyLens(); resumeAt = performance.now() + 4000; loop(); },
        dispose() {
            cancelAnimationFrame(raf); io?.disconnect(); document.removeEventListener("visibilitychange", vis);
            disposeTree(back); disposeTree(front); disposeTree(scene); disposeTree(fx); beamTex.dispose(); glowTex.dispose(); dotTex.dispose(); renderer.dispose(); canvas.remove();
        },
    };
}
