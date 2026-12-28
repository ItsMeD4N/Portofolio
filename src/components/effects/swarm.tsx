"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { afterBoot, currentSection } from "@/lib/fx";
import type { Pointer } from "../layout/neural-background";

// One swarm of particles (inside the background canvas) that re-forms for each section:
// stars on the hero, then a DNA helix, a git graph, a tesseract and a globe.
// Positions are relative to the camera, so a hologram stays put on screen while the camera moves.

const TAU = Math.PI * 2;
const DEPTH = 14; // distance from the camera at which the holograms float
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Called once per frame with the time; returns "where is particle i", in a roughly -1..1 box. */
type Shape = (t: number) => (i: number, out: THREE.Vector3) => void;

function helix(n: number): Shape {
  const base = Array.from({ length: n }, (_, i) => {
    const rung = i % 5 === 0;
    const h = rung ? (Math.floor(Math.random() * 20) / 20 - 0.475) * 2.8 : rand(-1.4, 1.4);
    // +/- reach are the two strands, anything between is a rung
    return [h, rung ? rand(-0.55, 0.55) : i % 2 ? 0.55 : -0.55];
  });
  return (t) => (i, out) => {
    const [h, reach] = base[i];
    const a = h * 3.2 + t * 0.7;
    out.set(Math.cos(a) * reach, h, Math.sin(a) * reach);
  };
}

// [x0, y0, x1, y1]: a change of x is drawn as a smooth branch/merge bend
const GIT_EDGES = [
  [0, -1.4, 0, 1.4],
  [0, -1, -0.6, -0.65], [-0.6, -0.65, -0.6, 0.15], [-0.6, 0.15, 0, 0.5],
  [0, -0.25, 0.6, 0.1], [0.6, 0.1, 0.6, 0.75], [0.6, 0.75, 0, 1.1],
];
const GIT_COMMITS = [
  [0, -1.4], [0, -1], [0, -0.25], [0, 0.5], [0, 1.1], [-0.6, -0.65], [-0.6, -0.25],
  [-0.6, 0.15], [0.6, 0.1], [0.6, 0.43], [0.6, 0.75], [0, 1.4], // last one is HEAD
];

function gitGraph(n: number): Shape {
  const base = Array.from({ length: n }, (_, i) => {
    if (i % 2) {
      const [x0, y0, x1, y1] = GIT_EDGES[i % GIT_EDGES.length];
      const s = Math.random();
      return [x0 + (x1 - x0) * s * s * (3 - 2 * s), y0 + (y1 - y0) * s, 0];
    }
    const k = (i / 2) % GIT_COMMITS.length;
    const [x, y] = GIT_COMMITS[k];
    const dot = new THREE.Vector3().randomDirection().multiplyScalar((k === GIT_COMMITS.length - 1 ? 0.17 : 0.09) * Math.cbrt(Math.random()));
    return [x + dot.x, y + dot.y, dot.z];
  });
  return (t) => {
    const a = Math.sin(t * 0.6) * 0.6;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return (i, out) => {
      const [x, y, z] = base[i];
      out.set(x * c - z * s, y, x * s + z * c);
    };
  };
}

function tesseract(n: number): Shape {
  // 32 edges of a 4D cube: one axis runs -1..1, the other three are fixed corners
  const base = Array.from({ length: n }, (_, i) => {
    const e = i % 32;
    const axis = e >> 3;
    let bit = 0;
    return [0, 1, 2, 3].map((d) => (d === axis ? rand(-1, 1) : (e >> bit++) & 1 ? 1 : -1));
  });
  return (t) => {
    const ca = Math.cos(t * 0.45), sa = Math.sin(t * 0.45);
    const cb = Math.cos(t * 0.3), sb = Math.sin(t * 0.3);
    return (i, out) => {
      const [x, y, z, w] = base[i];
      const k = 1.2 / (3 - (x * sa + w * ca)); // perspective from 4D down to 3D
      out.set((x * ca - w * sa) * k, (y * cb - z * sb) * k, (y * sb + z * cb) * k);
    };
  };
}

function globe(n: number): Shape {
  const base = Array.from({ length: n }, (_, i) => {
    const meridian = i % 2 === 0;
    const lat = meridian ? rand(-Math.PI / 2, Math.PI / 2) : ((i % 7) / 6 - 0.5) * 2.5;
    const lon = meridian ? (((i >> 1) % 12) / 12) * TAU : rand(0, TAU);
    return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
  });
  return (t) => {
    const c = Math.cos(t * 0.3), s = Math.sin(t * 0.3);
    return (i, out) => {
      const [x, y, z] = base[i];
      const rx = x * c - z * s;
      out.set(rx * 0.92 - y * 0.39, rx * 0.39 + y * 0.92, x * s + z * c); // spin, then tilt
    };
  };
}

/** Screen spot (px) where the hologram of a section floats. */
function anchor(section: string, w: number, h: number) {
  if (section === "home") return { x: w / 2, y: h / 2, r: 0, opacity: 0.6 };
  if (w < 1024) return { x: w / 2, y: h / 2, r: Math.min(w, h) * 0.4, opacity: 0.35 };
  if (section === "contact") return { x: w / 2, y: h * 0.52, r: h * 0.36, opacity: 0.45 };
  // the empty gutter left of the content column, under the side nav
  // (the tallest shape, the git graph, reaches 1.6 r above and below its centre)
  const gutter = Math.max(0, (w - 1152) / 2) + 256;
  return { x: gutter / 2, y: h * 0.58, r: Math.min(gutter / 2 - 10, h * 0.24), opacity: 0.95 };
}

export default function Swarm({ mouse }: { mouse: React.RefObject<Pointer> }) {
  const group = useRef<THREE.Group>(null);
  const pointGeo = useRef<THREE.BufferGeometry>(null);
  const lineGeo = useRef<THREE.BufferGeometry>(null);
  const pointMat = useRef<THREE.PointsMaterial>(null);
  const lineMat = useRef<THREE.LineBasicMaterial>(null);
  const section = useRef("home");
  const intro = useRef(0);
  const scrolled = useRef({ y: 0, warp: 0 });
  const tmp = useMemo(() => new THREE.Vector3(), []);

  const data = useMemo(() => {
    const count = window.innerWidth < 768 ? 1200 : 2600;
    const ambient = Math.round(count * 0.3); // these never leave the star field
    const stars = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) stars.set([rand(-18, 18), rand(-11, 11), rand(-34, -7)], i * 3);
    return {
      count,
      ambient,
      stars,
      pos: stars.slice(),
      lines: new Float32Array(count * 6),
      pace: Float32Array.from({ length: count }, () => rand(2.2, 6)),
      blast: Array.from({ length: count }, () => new THREE.Vector3().randomDirection()),
      shapes: {
        "about-me": helix(count - ambient),
        experiences: gitGraph(count - ambient),
        projects: tesseract(count - ambient),
        contact: globe(count - ambient),
      } as Record<string, Shape>,
    };
  }, []);

  useEffect(() => {
    const track = () => (section.current = currentSection());
    track();
    scrolled.current.y = window.scrollY;
    window.addEventListener("scroll", track, { passive: true });
    // hyperspace jump once the boot screen is gone: everything rushes in from far away
    const cancel = afterBoot(() => {
      intro.current = 1;
      for (let i = 0; i < data.count; i++) {
        data.pos[i * 3] *= 0.15;
        data.pos[i * 3 + 1] *= 0.15;
        data.pos[i * 3 + 2] = rand(-90, -45);
      }
    });
    return () => {
      cancel();
      window.removeEventListener("scroll", track);
    };
  }, [data]);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const camera = state.camera as THREE.PerspectiveCamera;
    g.position.z = camera.position.z;

    // the jump also opens the lens wide, then settles
    intro.current *= Math.exp(-dt * 1.8);
    const fov = 55 + intro.current * 40;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    const speed = Math.abs(window.scrollY - scrolled.current.y) / Math.max(dt, 0.001);
    scrolled.current.y = window.scrollY;
    scrolled.current.warp += (Math.min(speed / 3500, 1) - scrolled.current.warp) * 0.12;
    const warp = scrolled.current.warp * 0.2;

    const { width, height } = state.size;
    const unit = (2 * Math.tan((27.5 * Math.PI) / 180) * DEPTH) / height; // world units per screen px
    const spot = anchor(section.current, width, height);
    const cx = (spot.x - width / 2) * unit;
    const cy = (height / 2 - spot.y) * unit;
    const scale = spot.r * unit;
    const form = data.shapes[section.current]?.(state.clock.elapsedTime);
    const m = mouse.current;
    const mx = m ? (m.x * width * unit) / 2 : 0;
    const my = m ? (-m.y * height * unit) / 2 : 0;
    const surge = m?.surge ?? 0;
    const hurry = 1 + intro.current * 1.5;
    const { pos, lines, stars, ambient, pace, blast } = data;

    for (let i = 0; i < data.count; i++) {
      const o = i * 3;
      let tx = stars[o], ty = stars[o + 1], tz = stars[o + 2];
      const shaped = form !== undefined && i >= ambient;
      if (shaped) {
        form(i - ambient, tmp);
        tz = tmp.z * scale - DEPTH;
        // nearer points must grow around the hologram's own centre; without this the whole
        // shape drifts away from the middle of the screen and gets cut off at the edge
        const persp = -tz / DEPTH;
        tx = cx * persp + tmp.x * scale;
        ty = cy * persp + tmp.y * scale;
        // the cursor parts the hologram, a click blows it apart
        if (m?.on) {
          const dx = tx - mx * persp, dy = ty - my * persp;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 1.4) {
            tx += (dx / d) * (1.4 - d);
            ty += (dy / d) * (1.4 - d);
          }
        }
        tx += blast[i].x * surge * 4;
        ty += blast[i].y * surge * 4;
        tz += blast[i].z * surge * 4;
      }

      const k = 1 - Math.exp(-dt * pace[i] * hurry);
      const vx = (tx - pos[o]) * k, vy = (ty - pos[o + 1]) * k, vz = (tz - pos[o + 2]) * k;
      const x = (pos[o] += vx), y = (pos[o + 1] += vy), z = (pos[o + 2] += vz);

      // streak: a tail behind the movement; stars also stretch outward while scrolling
      const stretch = shaped ? 1 : 1 - warp;
      lines[i * 6] = x;
      lines[i * 6 + 1] = y;
      lines[i * 6 + 2] = z;
      lines[i * 6 + 3] = (x - vx * 3) * stretch;
      lines[i * 6 + 4] = (y - vy * 3) * stretch;
      lines[i * 6 + 5] = z - vz * 3;
    }

    pointGeo.current!.attributes.position.needsUpdate = true;
    lineGeo.current!.attributes.position.needsUpdate = true;
    const opacity = pointMat.current!.opacity + (spot.opacity - pointMat.current!.opacity) * 0.05;
    pointMat.current!.opacity = opacity;
    lineMat.current!.opacity = opacity * 0.55;
  });

  return (
    <group ref={group}>
      {/* never culled: both buffers are rewritten every frame */}
      <points frustumCulled={false}>
        <bufferGeometry ref={pointGeo}>
          <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={pointMat} size={0.085} color="#ffffff" transparent opacity={0.6} depthWrite={false} fog={false} />
      </points>
      <lineSegments frustumCulled={false}>
        <bufferGeometry ref={lineGeo}>
          <bufferAttribute attach="attributes-position" args={[data.lines, 3]} />
        </bufferGeometry>
        <lineBasicMaterial ref={lineMat} color="#ffffff" transparent opacity={0.3} depthWrite={false} fog={false} />
      </lineSegments>
    </group>
  );
}
