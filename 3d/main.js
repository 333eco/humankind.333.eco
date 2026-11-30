// The Forest of Humankind in 3D (founder 2026-11-30: "Possible to use WebGL to make everything 3D?" → a slow cinematic drift by default,
// and the forest turns when dragged; on the live page, the flat drawing staying as the first paint and the fallback).
//
// Three passes, each frame:
//   1. BEHIND: the painted sky and the far field, in screen pixels (backdrop(): sun on its arc, the moon-bowl held by Tonsay's seven
//      stars, the B-Elves in the season, clouds, stars). backdrop() is never given the file, so nothing up there can read the data.
//   2. THE FOREST, in 3D: world() puts every tree; this file only draws it. A camera high and far (at least six forest-radii away, so
//      a tree in front looks at most ~1.4× one behind it) is fitted below the sky band and above the page's bottom note.
//   3. IN FRONT: the rain, even over the whole screen.
// ⛔ Nothing here decides where a tree goes or how big it is. Interaction: a sideways drag turns the forest (an up-down swipe still
// scrolls the page: touch-action pan-y); no zoom, so no one closes in on one tree. Untouched it drifts, again 4 s after a drag.
import * as THREE from "three";
import { world, backdrop, GEMS, LIGHT_R } from "../world.js";

const SKY = { night: ["#0b1030", "#2d2f5e"], dawn: ["#7fa8e0", "#ffd9a8"], dusk: ["#5e7fc4", "#f6c48e"], day: ["#5d9be0", "#d8ecfb"] };
const FIELD = { night: "#173226", day: "#6aa85c" };
const LIGHTS = ["#ffd27a", "#ff8a8a", "#9fd3ff", "#ffe9a8"];
const col = (c) => new THREE.Color(c);
const ELEV = 0.5;

/** Draw the forest into `box` (the page's #scene). Returns { resize(top, bottom), dispose() }, or null when WebGL is unavailable. */
export function mount(box, file, m, bands, onFirstFrame) {
    const w = world(file, m), s = w.sky, night = s.night;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "forest3d";
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" }); } catch { return null; }
    if (!renderer.getContext()) return null;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.autoClear = false;
    box.appendChild(canvas);
    const field = col(night ? FIELD.night : FIELD.day).lerp(col("#4a5568"), s.grey * 0.25);

    const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,246,216,.9)"); r.addColorStop(1, "rgba(255,246,216,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    // A round dot for the stars (a WebGL point is a square, and reads as one on a phone).
    const dotTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.beginPath(); g.arc(16, 16, 14, 0, Math.PI * 2); g.fill(); return new THREE.CanvasTexture(c); })();
    const glow = (x, y, z, size, opacity) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, depthWrite: false, transparent: true, opacity })); sp.position.set(x, y, z); sp.scale.setScalar(size); return sp; };

    // ── 2. THE FOREST (built once; the camera is fitted on every resize) ──
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(night ? "#5a6a9a" : s.phase === "day" ? "#cfe6ff" : "#ffe2c4", night ? "#1a2a22" : "#3d5a2e", night ? 1.0 : 1.15));
    const key = new THREE.DirectionalLight(night ? "#b8c6ff" : s.phase === "day" ? "#fff4dd" : "#ffcf9a", night ? 0.8 : s.grey ? 0.9 : 1.5);
    const lightDir = s.sun ? [Math.cos(s.sun.el) * Math.cos(s.sun.az), Math.sin(s.sun.el), Math.cos(s.sun.el) * Math.sin(s.sun.az)] : [0.5, 0.6, -0.4];
    key.position.set(lightDir[0] * 50, lightDir[1] * 50, lightDir[2] * 50);
    scene.add(key);
    const flatDisc = (r, color, y) => { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 72), new THREE.MeshBasicMaterial({ color })); d.rotation.x = -Math.PI / 2; d.position.y = y; return d; };
    // The 3D ground ends a little past the path, in the painted field's own color: beyond it the backdrop's field and sky show, so the
    // sky is never covered (a ground to the horizon fills the whole frame from this height).
    const groundR = w.path + 8;
    scene.add(flatDisc(groundR, field, 0));
    scene.add(flatDisc(w.path + 1.4, field.clone().offsetHSL(0, 0.02, night ? 0.02 : 0.04), 0.01));
    const ring = new THREE.Mesh(new THREE.RingGeometry(w.path - 0.5, w.path + 0.5, 96), new THREE.MeshBasicMaterial({ color: night ? "#3a3b2c" : "#cdbd8c" }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; scene.add(ring);

    const lit = night ? 0.8 : 1, trunkM = new THREE.MeshLambertMaterial({ color: night ? "#3d2d22" : "#6b4a33" });
    const leaf = new Map(), mat = (hue, k) => { const id = `${hue}|${k}`; if (!leaf.has(id)) leaf.set(id, new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL(hue / 360, (42 + k * 6) / 100, ((30 + k * 7) * lit) / 100), flatShading: true })); return leaf.get(id); };
    const geo = new Map(), cached = (id, make) => { if (!geo.has(id)) geo.set(id, make()); return geo.get(id); };
    let tallest = 2;
    for (const t of w.trees) {
        const g = new THREE.Group();
        const trunk = new THREE.Mesh(cached(`trunk${t.crown}`, () => new THREE.CylinderGeometry(0.12 + t.crown * 0.05, 0.16 + t.crown * 0.06, 1.2, 7)), trunkM);
        trunk.position.y = 0.6; g.add(trunk);
        if (t.layers) for (let k = 0; k < t.layers; k++) {
            const r = t.crown * (1 - k * 0.14), cone = new THREE.Mesh(cached(`cone${r.toFixed(3)}|${t.crown}`, () => new THREE.ConeGeometry(r, t.crown * 1.05, 8)), mat(t.hue, k));
            cone.position.y = 1.1 + k * t.crown * 0.62 + t.crown * 0.5; g.add(cone);
        }
        else {
            const crown = new THREE.Mesh(cached(`ico${t.crown}`, () => new THREE.IcosahedronGeometry(t.crown, 1)), mat(t.hue, 1));
            crown.position.y = 1.1 + (t.height - 1.1) / 2; crown.scale.y = (t.height - 1.1) / (2 * t.crown); g.add(crown);
        }
        tallest = Math.max(tallest, t.height + t.crown * 0.6);
        g.position.set(t.x, 0, t.z);
        scene.add(g);
    }
    // Christmas: the same seven lights on every tree; two twinkle phases by the light's own index, never by tree.
    const lightMats = [0, 1].map(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 1 }));
    if (w.christmas && w.trees.length) {
        const ball = new THREE.SphereGeometry(LIGHT_R, 8, 6);
        for (const phase of [0, 1]) {
            const list = w.trees.flatMap((t) => t.lights.map((l, k) => ({ t, l, k })).filter(({ k }) => k % 2 === phase));
            const im = new THREE.InstancedMesh(ball, lightMats[phase], list.length), mtx = new THREE.Matrix4();
            list.forEach(({ t, l, k }, i) => { mtx.makeTranslation(t.x + l[0], l[1], t.z + l[2]); im.setMatrixAt(i, mtx); im.setColorAt(i, col(LIGHTS[k % 4])); });
            scene.add(im);
        }
    }
    if (w.bushes.length) {
        const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), w.bushes.length), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
        w.bushes.forEach((b, i) => { sc.set(b.s, b.s * 0.75, b.s); mtx.compose(new THREE.Vector3(b.x, b.s * 0.55, b.z), q, sc); im.setMatrixAt(i, mtx); im.setColorAt(i, col(night ? (b.tone > 0.5 ? "#3b7a55" : "#336b4a") : b.tone > 0.5 ? "#5fa557" : "#4e9449")); });
        scene.add(im);
    }
    // The B-Bots™: small round caretakers on the path; a broom by day, a lantern by night; no heart drawn on them.
    const bodyM = new THREE.MeshLambertMaterial({ color: night ? "#c9cfdc" : "#eef1f7" }), trimM = new THREE.MeshLambertMaterial({ color: "#0f52ba" }), dark = new THREE.MeshBasicMaterial({ color: "#16141c" }), warm = new THREE.MeshBasicMaterial({ color: "#ffd27a" });
    const bots = w.bots.map((b) => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.3, 4, 10), bodyM); body.position.y = 0.55; g.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), bodyM); head.position.y = 1.15; g.add(head);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 6, 16), trimM); band.rotation.x = Math.PI / 2; band.position.y = 0.6; g.add(band);
        for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), dark); eye.position.set(sx * 0.1, 1.18, 0.26); g.add(eye); }
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.25, 5), trimM); ant.position.y = 1.52; g.add(ant);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), warm); tip.position.y = 1.66; g.add(tip);
        if (night) {
            const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), warm); lamp.position.set(0.42, 0.75, 0.15); g.add(lamp);
            g.add(glow(0.42, 0.75, 0.15, 2.4, 0.75));
            const pl = new THREE.PointLight("#ffd27a", 2.4, 5, 1.6); pl.position.set(0.42, 0.85, 0.15); g.add(pl);
        } else {
            const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 5), new THREE.MeshLambertMaterial({ color: "#8a6a44" })); stick.position.set(0.38, 0.55, 0.2); stick.rotation.z = 0.45; g.add(stick);
            const brush = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.25, 6), new THREE.MeshLambertMaterial({ color: "#c9a36a" })); brush.position.set(0.62, 0.08, 0.2); g.add(brush);
        }
        scene.add(g);
        return { g, ...b };
    });
    const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 20000);
    const target = new THREE.Vector3(0, 1.5, 0);

    // ── 1. BEHIND and 3. IN FRONT: built for the screen's size and bands, rebuilt on resize ──
    const ortho = new THREE.OrthographicCamera(0, 1, 0, -1, -1000, 1000);
    let back = null, front = null, bd = null, drops = null, cloudsG = null, Wpx = 1, Hpx = 1;
    const disposeScene = (sc) => sc?.traverse((o) => { o.geometry?.dispose?.(); const mm = o.material; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach((x) => x.dispose?.()); });
    function paint(top, bottom) {
        disposeScene(back); disposeScene(front);
        bd = backdrop(m, Wpx, Hpx, top, bottom);
        back = new THREE.Scene(); front = new THREE.Scene();
        ortho.left = 0; ortho.right = Wpx; ortho.top = 0; ortho.bottom = -Hpx; ortho.updateProjectionMatrix();
        const [skyTop, skyHor] = SKY[bd.phase], grey = col("#4a5568");
        const tc = col(skyTop).lerp(grey, bd.grey), hc = col(skyHor).lerp(grey, bd.grey * 0.8);
        const g = new THREE.BufferGeometry(), Y = [0, bd.horizon, bd.horizon, Hpx], C = [tc, hc, field, field.clone().multiplyScalar(0.85)], pos = [], cols = [], idx = [];
        // The sky and field sit farthest back (z -500), the stars at -400, the clouds at -60: everything else is in front of them.
        Y.forEach((y, i) => { pos.push(0, -y, -500, Wpx, -y, -500); cols.push(C[i].r, C[i].g, C[i].b, C[i].r, C[i].g, C[i].b); });
        for (const r of [0, 2]) idx.push(r * 2, r * 2 + 1, r * 2 + 2, r * 2 + 1, r * 2 + 3, r * 2 + 2);
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
        back.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
        if (bd.stars.length) {
            const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(bd.stars.flatMap(([x, y]) => [x, -y, -400]), 3));
            back.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: "#ffffff", map: dotTex, alphaTest: 0.3, size: 2.6 * Math.min(devicePixelRatio || 1, 1.75), sizeAttenuation: false, transparent: true, opacity: 0.9 })));
        }
        back.add(new THREE.HemisphereLight("#ffffff", night ? "#5a6488" : "#c4cddc", night ? 1.1 : 1.9));
        const sunL = new THREE.DirectionalLight("#ffffff", night ? 0.4 : 0.9); sunL.position.set(0.3, 1, 1); back.add(sunL);
        cloudsG = new THREE.Group();
        const puff = new THREE.SphereGeometry(1, 16, 12), cm = new THREE.MeshLambertMaterial({ color: night ? (bd.grey ? "#3b4160" : "#4a5078") : bd.grey ? (bd.grey > 0.4 ? "#8a93a3" : "#c7ced8") : "#ffffff" });
        for (const c of bd.clouds) {
            const s0 = 34 * c.k, cg = new THREE.Group();
            for (const [dx, dy, r] of [[-0.6, 0, 0.55], [0.1, -0.25, 0.75], [0.8, 0.05, 0.5], [0, 0.22, 0.6], [-1.1, 0.2, 0.4], [1.3, 0.25, 0.38]]) { const p = new THREE.Mesh(puff, cm); p.position.set(dx * s0, -dy * s0, 0); p.scale.set(r * s0, r * s0 * 0.8, r * s0 * 0.4); cg.add(p); }
            cg.position.set(c.x, -c.y, -60); /* far enough back that no puff, round in depth, comes in front of the moon or the sun */ cg.userData.x0 = c.x; cg.userData.k = 0.5 + c.k * 0.4; cloudsG.add(cg);
        }
        back.add(cloudsG);
        if (bd.sun) {
            back.add(glow(bd.sun.x, -bd.sun.y, -3, bd.sun.r * 6.4, bd.grey ? 0.45 : 0.9));
            const sun = new THREE.Mesh(new THREE.CircleGeometry(bd.sun.r, 40), new THREE.MeshBasicMaterial({ color: bd.phase === "day" ? "#ffe28a" : "#ffc46b" })); sun.position.set(bd.sun.x, -bd.sun.y, -1); back.add(sun);
        }
        if (bd.moon) back.add(moonGroup(bd.moon, bd.elves));
        if (bd.grey) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(Wpx, bd.horizon + 24), new THREE.MeshBasicMaterial({ color: "#4a5568", transparent: true, opacity: bd.grey * 0.35 })); gr.position.set(Wpx / 2, -(bd.horizon + 24) / 2, 5); back.add(gr); }
        drops = null;
        if (bd.rain) {
            const n = bd.rain.drops.length, arr = new Float32Array(n * 6), rg = new THREE.BufferGeometry();
            rg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
            drops = { arr, rg, ys: bd.rain.drops.map((d) => d[1]), xs: bd.rain.drops.map((d) => d[0]), len: bd.rain.len, speed: bd.rain.heavy ? Hpx * 0.9 : Hpx * 0.38 };
            front.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: "#dbe7f5", transparent: true, opacity: bd.rain.heavy ? 0.7 : 0.55 })));
        }
    }
    function moonGroup(mo, elves) {
        const G = new THREE.Group(), R = mo.r, flat = (geo, color, z = 0, opacity = 1) => { const mm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide })); mm.position.z = z; return mm; };
        G.add(glow(0, 0, -2, R * 4.4, 0.4));
        if (elves) for (const k of [-0.45, 0, 0.45]) {
            const e = new THREE.Group(), sz = R * 0.17;
            for (const sx of [-1, 1]) { const ear = flat(new THREE.CircleGeometry(sz * 0.26, 16), "#dfe4ee", -0.5); ear.scale.y = 3.6; ear.position.set(sx * sz * 0.45, sz * 1.25, 0); ear.rotation.z = -sx * 0.25; e.add(ear); }
            e.add(flat(new THREE.CircleGeometry(sz * 0.75, 20), "#eef1f7", -0.4));
            for (const sx of [-1, 1]) { const eye = flat(new THREE.CircleGeometry(sz * 0.13, 10), "#16141c", -0.3); eye.position.set(sx * sz * 0.26, sz * 0.15, 0); e.add(eye); }
            e.position.set(k * R, sz * 0.4, 0); G.add(e);
        }
        const half = new THREE.Shape(); half.absarc(0, 0, R, Math.PI, 2 * Math.PI, false); half.lineTo(-R, 0);
        G.add(flat(new THREE.ShapeGeometry(half, 32), "#f6e7b8", 0.2));
        const rim = flat(new THREE.CircleGeometry(R, 40), "#e9d293", 0.3); rim.scale.y = 0.16; G.add(rim);
        const P = [[-0.95, 1.75], [-0.45, 1.85], [-0.72, 0.72], [-1.5, 0.3], [-1.38, -0.62], [-0.22, -0.38], [0.48, -0.5]].map(([a, b]) => new THREE.Vector3(a * R, b * R, 0.4));
        G.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [2, 5], [5, 6]].flatMap(([a, b]) => [P[a], P[b]])), new THREE.LineBasicMaterial({ color: "#dfe4ff", transparent: true, opacity: 0.6 })));
        P.forEach((p, i) => { G.add(glow(p.x, p.y, 0.45, R * 0.5, 0.5)); const st = flat(new THREE.CircleGeometry(Math.max(3.2, R * 0.1), 16), GEMS[i], 0.5); st.position.x = p.x; st.position.y = p.y; G.add(st); });
        G.position.set(mo.x, -mo.y, 0);
        return G;
    }

    // ── the camera, fitted: the whole forest (and its path) below the sky band and above the bottom note, side to side with a margin ──
    let az = 0.7, dist = 100, drag = null, resumeAt = 0;
    const tmp = new THREE.Vector3();
    function fit(top, bottom) {
        Wpx = Math.max(1, box.clientWidth); Hpx = Math.max(1, box.clientHeight);
        renderer.setSize(Wpx, Hpx, false);
        paint(top, bottom);
        camera.aspect = Wpx / Hpx;
        const lo = bd.horizon - 10, hi = Hpx - bottom - 4, Rb = w.path + 1.2, minD = Math.max(6 * w.clearing, 30);
        const ring = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; ring.push([Math.cos(a) * Rb, 0, Math.sin(a) * Rb], [Math.cos(a) * w.clearing, tallest, Math.sin(a) * w.clearing]); }
        const box2 = (d, yc) => {
            camera.setViewOffset(Wpx, Hpx, 0, Hpx / 2 - yc, Wpx, Hpx);
            camera.position.set(Math.cos(ELEV) * d, target.y + Math.sin(ELEV) * d, 0); camera.lookAt(target); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
            let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
            for (const [x, y, z] of ring) { tmp.set(x, y, z).project(camera); const sx = (tmp.x + 1) / 2 * Wpx, sy = (1 - tmp.y) / 2 * Hpx; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
            return { x0, x1, y0, y1 };
        };
        // The camera stays six forest-radii away (a nearer tree looks at most ~1.4x a farther one); the LENS narrows until the forest
        // fills its room, telephoto, rather than the camera coming closer and enlarging the trees in front.
        dist = minD;
        let yc = (lo + hi) / 2;
        for (let it = 0; it < 4; it++) {
            const fits = (fov) => { camera.fov = fov; const q = box2(dist, yc); return q.x1 - q.x0 <= Wpx - 16 && q.y1 - q.y0 <= hi - lo; };
            let a = 3, b = 75; // the NARROWEST lens that still fits: the biggest forest the room allows
            for (let k = 0; k < 30; k++) { const mid = (a + b) / 2; if (fits(mid)) b = mid; else a = mid; }
            camera.fov = b;
            const q = box2(dist, yc);
            yc += (lo + hi) / 2 - (q.y0 + q.y1) / 2;
        }
        box2(dist, yc);
    }
    fit(bands.top, bands.bottom);

    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, az }; });
    canvas.addEventListener("pointermove", (e) => { if (drag) { az = drag.az - (e.clientX - drag.x) * 0.006; resumeAt = performance.now() + 4000; } });
    const end = () => { drag = null; resumeAt = performance.now() + 4000; };
    canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end); canvas.addEventListener("pointerleave", end);

    let raf = 0, last = performance.now(), t0 = last, shown = true, first = true;
    const io = "IntersectionObserver" in window ? new IntersectionObserver((e) => { shown = e[e.length - 1].isIntersecting; loop(); }) : null;
    io?.observe(canvas);
    const vis = () => loop();
    document.addEventListener("visibilitychange", vis);
    function frame(now) {
        raf = 0;
        const dt = Math.min(0.05, (now - last) / 1000), t = (now - t0) / 1000; last = now;
        if (!drag && now > resumeAt) az += dt * 0.05; // the slow drift
        camera.position.set(target.x + Math.cos(ELEV) * Math.cos(az) * dist, target.y + Math.sin(ELEV) * dist, target.z + Math.cos(ELEV) * Math.sin(az) * dist);
        camera.lookAt(target);
        for (const b of bots) { const a = b.a0 + t * b.speed * 6; b.g.position.set(Math.cos(a) * b.ring, Math.abs(Math.sin(t * 3 + b.a0)) * 0.04, Math.sin(a) * b.ring); b.g.rotation.y = -a; }
        lightMats[0].opacity = 0.7 + 0.3 * Math.sin(t * 2.6); lightMats[1].opacity = 0.7 + 0.3 * Math.sin(t * 2.6 + Math.PI);
        for (const c of cloudsG.children) c.position.x = c.userData.x0 + Math.sin(t * 0.02 * c.userData.k) * 40;
        if (drops) {
            const { arr, ys, xs, len, speed } = drops;
            for (let i = 0; i < ys.length; i++) { ys[i] += speed * dt; if (ys[i] > Hpx) ys[i] -= Hpx + len; const o = i * 6; arr[o] = xs[i]; arr[o + 1] = -ys[i]; arr[o + 2] = 0; arr[o + 3] = xs[i] - 2; arr[o + 4] = -(ys[i] + len); arr[o + 5] = 0; }
            drops.rg.attributes.position.needsUpdate = true;
        }
        renderer.clear();
        renderer.render(back, ortho);
        renderer.clearDepth();
        renderer.render(scene, camera);
        if (drops) { renderer.clearDepth(); renderer.render(front, ortho); }
        if (first) { first = false; onFirstFrame?.(); }
        loop();
    }
    function loop() { if (!raf && shown && !document.hidden) raf = requestAnimationFrame(frame); }
    loop();

    return {
        resize(top, bottom) { fit(top, bottom); loop(); },
        dispose() {
            cancelAnimationFrame(raf); io?.disconnect(); document.removeEventListener("visibilitychange", vis);
            disposeScene(back); disposeScene(front); disposeScene(scene); glowTex.dispose(); dotTex.dispose(); renderer.dispose(); canvas.remove();
        },
    };
}
