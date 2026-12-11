"use client";

import { useEffect, useRef, useState } from "react";
import map from "@/data/map.json";
import type { SiteId } from "@/lib/data";

/** One season at one site: Han onset as a season day index (0 = 1 April), or null. */
export interface TowerSeason {
  year: number;
  han: number | null;
  falseDays: number;
}
export interface Tower {
  id: SiteId;
  seasons: TowerSeason[];
}

/** Onset colour: lightness falls monotonically from early (dark cyan) to late (sand),
 *  so order reads without hue. Shared with the HTML key. */
export const ONSET_RAMP: [number, [number, number, number]][] = [
  [0, [11, 79, 122]],
  [0.3, [63, 134, 176]],
  [0.6, [157, 196, 216]],
  [1, [233, 217, 181]],
];
export const RAMP_FROM = 44; // 15 May
export const RAMP_TO = 167; // 15 Sep
export function onsetRgb(han: number): [number, number, number] {
  const t = Math.min(1, Math.max(0, (han - RAMP_FROM) / (RAMP_TO - RAMP_FROM)));
  let i = 0;
  while (i < ONSET_RAMP.length - 2 && t > (ONSET_RAMP[i + 1]?.[0] ?? 1)) i++;
  const [t0, a] = ONSET_RAMP[i] as (typeof ONSET_RAMP)[number];
  const [t1, b] = ONSET_RAMP[i + 1] as (typeof ONSET_RAMP)[number];
  const k = (t - t0) / (t1 - t0);
  return a.map((v, j) => Math.round(v + ((b[j] as number) - v) * k)) as [
    number,
    number,
    number,
  ];
}

const LAND = 16; // height of the lifted country block, map units
const SLICE = 3.1;
const GAP = 0.45;
const R = 13;

/**
 * Bangladesh lifted off the survey sheet, with one tower of season slices per site.
 * three.js loads only on the client, from the bundle (no network), so the export stays offline.
 */
export function TowerMap({
  towers,
  selected,
  labels,
  bayLabel,
  ariaLabel,
  noWebgl,
  onSelect,
  onHover,
}: {
  towers: Tower[];
  selected: SiteId;
  labels: Record<SiteId, { name: string; sub: string }>;
  bayLabel: string;
  ariaLabel: string;
  noWebgl: string;
  onSelect: (id: SiteId) => void;
  onHover: (hit: { id: SiteId; season: TowerSeason } | null) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  // Live values the render loop reads without rebuilding the scene.
  const live = useRef({ selected, labels, bayLabel, onSelect, onHover });
  live.current = { selected, labels, bayLabel, onSelect, onHover };
  const apply = useRef<() => void>(() => {});

  useEffect(() => {
    const el = stage.current;
    if (!el || towers.length === 0) return;
    let stop = () => {};
    let cancelled = false;
    (async () => {
      const THREE = await import("three");
      const { OrbitControls } = await import(
        "three/examples/jsm/controls/OrbitControls.js"
      );
      const { SVGLoader } = await import(
        "three/examples/jsm/loaders/SVGLoader.js"
      );
      const { CSS2DRenderer, CSS2DObject } = await import(
        "three/examples/jsm/renderers/CSS2DRenderer.js"
      );
      if (cancelled) return;

      let gl: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        gl = new THREE.WebGLRenderer({ antialias: true });
      } catch {
        setFailed(true);
        return;
      }
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      gl.setPixelRatio(Math.min(devicePixelRatio, 2));
      el.prepend(gl.domElement);
      const css = new CSS2DRenderer();
      css.domElement.style.cssText =
        "position:absolute;inset:0;pointer-events:none";
      el.appendChild(css.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#fbfbf8");
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 4000);
      cam.position.set(-420, 560, 520);
      const controls = new OrbitControls(cam, gl.domElement);
      controls.target.set(-20, 90, 20);
      controls.enableDamping = true;
      controls.minPolarAngle = 0.15;
      controls.maxPolarAngle = 1.38;
      controls.minZoom = 0.7;
      controls.maxZoom = 3.5;
      // The wheel scrolls the page; zooming needs Ctrl/⌘ + wheel or a trackpad pinch.
      // On touch, one finger scrolls the page and two fingers turn and zoom the map.
      controls.enableZoom = false;
      const onWheelGate = (e: WheelEvent) => {
        controls.enableZoom = e.ctrlKey || e.metaKey;
      };
      el.addEventListener("wheel", onWheelGate, {
        capture: true,
        passive: true,
      });
      controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_ROTATE };
      gl.domElement.style.touchAction = "pan-y";
      scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c4, 2.2));
      const sun = new THREE.DirectionalLight(0xffffff, 1.4);
      sun.position.set(-300, 600, 300);
      scene.add(sun);

      // The sheet: sea with survey hatching, framed by the neatline.
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g2 = c.getContext("2d");
      if (g2) {
        g2.fillStyle = "#dceef8";
        g2.fillRect(0, 0, 64, 64);
        g2.strokeStyle = "rgba(14,134,200,.45)";
        for (let y = 4; y < 64; y += 8) {
          g2.beginPath();
          g2.moveTo(0, y + 0.5);
          g2.lineTo(64, y + 0.5);
          g2.stroke();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(26, 32);
      tex.anisotropy = 4;
      const W = map.width;
      const H = map.height;
      const sea = new THREE.Mesh(
        new THREE.PlaneGeometry(W, H),
        new THREE.MeshBasicMaterial({ map: tex }),
      );
      sea.rotation.x = -Math.PI / 2;
      scene.add(sea);
      scene.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(W, 0.01, H)),
          new THREE.LineBasicMaterial({ color: 0x111111 }),
        ),
      );

      const loader = new SVGLoader();
      const parse = (d: string) =>
        loader.parse(
          `<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`,
        ).paths;
      const slab = (d: string, depth: number, fill: number, edge: number) => {
        const geo = new THREE.ExtrudeGeometry(
          parse(d).flatMap((p) => SVGLoader.createShapes(p)),
          { depth, bevelEnabled: false, curveSegments: 1 },
        );
        geo.rotateX(Math.PI / 2);
        geo.translate(-W / 2, depth, -H / 2);
        const grp = new THREE.Group();
        grp.add(
          new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: fill })),
        );
        grp.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(geo, 80),
            new THREE.LineBasicMaterial({ color: edge }),
          ),
        );
        return grp;
      };
      scene.add(slab(map.neighbours, 2, 0xf2f0ea, 0x9c8f7a));
      const land = slab(map.bangladesh, LAND, 0xffffff, 0x111111);
      scene.add(land);
      const gratMat = new THREE.LineBasicMaterial({
        color: 0x0e86c8,
        transparent: true,
        opacity: 0.45,
      });
      for (const p of parse(map.graticule))
        for (const sp of p.subPaths)
          scene.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(
                sp
                  .getPoints()
                  .map((v) => new THREE.Vector3(v.x - W / 2, 0.3, v.y - H / 2)),
              ),
              gratMat,
            ),
          );
      const label = (cls: string, x: number, y: number, z: number) => {
        const div = document.createElement("div");
        div.className = cls;
        const o = new CSS2DObject(div);
        o.position.set(x, y, z);
        return { div, o };
      };
      const bay = label(
        "font-water italic text-[16px] text-rain pointer-events-none",
        map.bay[0] - W / 2,
        1,
        map.bay[1] - H / 2,
      );
      scene.add(bay.o);
      const north = label(
        "font-display font-bold text-[15px] pointer-events-none",
        -W / 2 + 10,
        1,
        -H / 2 - 15,
      );
      north.div.textContent = "N";
      scene.add(north.o);

      // Towers: one slice per season, oldest at the bottom.
      const disc = new THREE.CylinderGeometry(R, R, SLICE, 48);
      const ring = new THREE.EdgesGeometry(disc, 30);
      const sites = map.sites as Record<SiteId, [number, number]>;
      type Slice = InstanceType<typeof THREE.Mesh> & {
        userData: { id: SiteId; season: TowerSeason; i: number };
      };
      const slices: Slice[] = [];
      const groups = new Map<
        SiteId,
        {
          g: InstanceType<typeof THREE.Group>;
          tag: HTMLDivElement;
          years: HTMLDivElement[];
        }
      >();
      for (const t of towers) {
        const [sx, sy] = sites[t.id];
        const g = new THREE.Group();
        g.position.set(sx - W / 2, LAND, sy - H / 2);
        t.seasons.forEach((season, i) => {
          const rgb = season.han == null ? null : onsetRgb(season.han);
          const m = new THREE.Mesh(
            disc,
            new THREE.MeshLambertMaterial({
              color: rgb
                ? new THREE.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255)
                : 0xffffff,
            }),
          ) as unknown as Slice;
          m.position.y = SLICE / 2 + i * (SLICE + GAP);
          m.userData = { id: t.id, season, i };
          g.add(m);
          slices.push(m);
          if (season.han == null) {
            const e = new THREE.LineSegments(
              ring,
              new THREE.LineBasicMaterial({ color: 0x111111 }),
            );
            e.position.copy(m.position);
            g.add(e);
          }
        });
        const top = t.seasons.length * (SLICE + GAP);
        const tag = label(
          "map-tag pointer-events-none whitespace-nowrap px-3 py-1 font-display text-[14px] font-semibold -translate-y-3.5",
          0,
          top + 8,
          0,
        );
        const y0 = label(
          "pointer-events-none text-[12px] text-fg-muted",
          R + 12,
          2,
          0,
        );
        const y1 = label(
          "pointer-events-none text-[12px] text-fg-muted",
          R + 12,
          top - 2,
          0,
        );
        y0.div.textContent = String(t.seasons[0]?.year ?? "");
        y1.div.textContent = String(t.seasons.at(-1)?.year ?? "");
        g.add(tag.o, y0.o, y1.o);
        scene.add(g);
        groups.set(t.id, { g, tag: tag.div, years: [y0.div, y1.div] });
      }

      let dirty = 2;
      const kick = () => {
        dirty = 2;
      };
      // Reflect selection and language without rebuilding: others fade so one site reads alone.
      apply.current = () => {
        kick();
        const { selected: sel, labels: lb, bayLabel: bl } = live.current;
        bay.div.textContent = bl;
        for (const [id, t] of groups) {
          const on = id === sel;
          t.tag.innerHTML = "";
          t.tag.append(lb[id].name);
          const sub = document.createElement("small");
          sub.className =
            "block font-sans text-[12px] font-normal normal-case tracking-normal";
          sub.textContent = lb[id].sub;
          t.tag.append(sub);
          t.tag.style.opacity = on ? "1" : "0.4";
          for (const y of t.years)
            y.style.visibility = on ? "visible" : "hidden";
          for (const ch of t.g.children) {
            const mat = (
              ch as { material?: { transparent: boolean; opacity: number } }
            ).material;
            if (mat) {
              mat.transparent = !on;
              mat.opacity = on ? 1 : 0.4;
            }
          }
        }
      };
      apply.current();

      const ray = new THREE.Raycaster();
      const ptr = new THREE.Vector2();
      let hot: Slice | null = null;
      const pick = (e: PointerEvent | MouseEvent) => {
        const r = gl.domElement.getBoundingClientRect();
        ptr.set(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          -((e.clientY - r.top) / r.height) * 2 + 1,
        );
        ray.setFromCamera(ptr, cam);
        return (ray.intersectObjects(slices)[0]?.object as Slice) ?? null;
      };
      // Hit-test at most once per frame, not on every pointer event.
      let pending: PointerEvent | null = null;
      const onMove = (e: PointerEvent) => {
        if (pending) {
          pending = e;
          return;
        }
        pending = e;
        requestAnimationFrame(() => {
          const ev = pending;
          pending = null;
          if (!ev) return;
          const o = pick(ev);
          if (o === hot) return;
          if (hot) hot.scale.set(1, 1, 1);
          hot = o;
          if (o) o.scale.set(1.35, 1, 1.35);
          kick();
          live.current.onHover(
            o ? { id: o.userData.id, season: o.userData.season } : null,
          );
        });
      };
      const onLeave = () => {
        pending = null;
        if (hot) hot.scale.set(1, 1, 1);
        hot = null;
        kick();
        live.current.onHover(null);
      };
      const onClick = (e: MouseEvent) => {
        const o = pick(e);
        if (o) live.current.onSelect(o.userData.id);
      };
      gl.domElement.addEventListener("pointermove", onMove);
      gl.domElement.addEventListener("pointerleave", onLeave);
      gl.domElement.addEventListener("click", onClick);

      const fit = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        // Keep about 760 map units across on narrow screens so all four towers stay in view.
        const narrow = w < 640;
        const vh = Math.max(narrow ? 0 : 600, ((narrow ? 600 : 760) * h) / w);
        const vw = (vh * w) / h;
        gl.setSize(w, h);
        css.setSize(w, h);
        cam.left = -vw / 2;
        cam.right = vw / 2;
        cam.top = vh / 2;
        cam.bottom = -vh / 2;
        cam.updateProjectionMatrix();
        kick();
      };
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      fit();

      // One authored moment: the land lifts off the sheet, then seasons stack up, oldest first.
      const t0 = performance.now();
      const ease = (t: number) => 1 - (1 - t) ** 4;
      let intro = true;
      const step = (now: number) => {
        const t = reduce ? 1 : Math.min(1, (now - t0) / 1600);
        land.scale.y = Math.max(0.001, ease(Math.min(1, t / 0.45)));
        for (const { g } of groups.values()) g.position.y = LAND * land.scale.y;
        for (const m of slices) {
          const u = Math.min(
            1,
            Math.max(0, (t - 0.35 - m.userData.i * 0.012) / 0.2),
          );
          m.visible = u > 0;
          if (m !== hot) m.scale.y = Math.max(0.001, ease(u));
        }
        return t < 1;
      };
      // Render on demand: drawing every frame while idle (WebGL + ~200 label transforms)
      // was the main cause of lag. Anything that changes the picture calls kick().
      controls.addEventListener("change", kick);
      gl.setAnimationLoop((now) => {
        if (intro) {
          intro = step(now);
          kick();
        }
        const moved = controls.update(); // true while damping is still settling
        if (!moved && dirty <= 0) return;
        dirty--;
        gl.render(scene, cam);
        css.render(scene, cam);
      });

      stop = () => {
        el.removeEventListener("wheel", onWheelGate, { capture: true });
        gl.setAnimationLoop(null);
        ro.disconnect();
        controls.dispose();
        gl.domElement.removeEventListener("pointermove", onMove);
        gl.domElement.removeEventListener("pointerleave", onLeave);
        gl.domElement.removeEventListener("click", onClick);
        scene.traverse((o) => {
          const m = o as {
            geometry?: { dispose(): void };
            material?: { dispose(): void };
          };
          m.geometry?.dispose();
          m.material?.dispose();
        });
        tex.dispose();
        gl.dispose();
        gl.domElement.remove();
        css.domElement.remove();
      };
    })().catch(() => setFailed(true));
    return () => {
      cancelled = true;
      stop();
    };
  }, [towers]);

  // Selection or language changed: update the live scene in place.
  // biome-ignore lint/correctness/useExhaustiveDependencies: apply reads live.current, which these values feed.
  useEffect(() => {
    apply.current();
  }, [selected, labels, bayLabel]);

  return (
    <div
      ref={stage}
      role="img"
      aria-label={ariaLabel}
      className="relative h-[min(118vw,500px)] lg:h-[clamp(420px,62vh,660px)] cursor-grab overflow-hidden rounded-[18px] border border-rule bg-ink-900 active:cursor-grabbing"
    >
      {failed && <p className="p-6 text-[15px]">{noWebgl}</p>}
    </div>
  );
}
