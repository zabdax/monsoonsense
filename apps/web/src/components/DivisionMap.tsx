"use client";

import { useEffect, useRef, useState } from "react";
import shapes from "@/data/divisions-map.json";
import map from "@/data/map.json";

/** Share of seasons started (0–1) → colour. Darker = the monsoon has arrived in more seasons,
 *  the same reading as the overview towers (dark blue = monsoon here). */
export const SHARE_RAMP: [number, [number, number, number]][] = [
  [0, [228, 225, 216]],
  [0.35, [157, 196, 216]],
  [0.7, [63, 134, 176]],
  [1, [11, 79, 122]],
];
export function shareRgb(p: number): [number, number, number] {
  const t = Math.min(1, Math.max(0, p));
  let i = 0;
  while (i < SHARE_RAMP.length - 2 && t > (SHARE_RAMP[i + 1]?.[0] ?? 1)) i++;
  const [t0, a] = SHARE_RAMP[i] as (typeof SHARE_RAMP)[number];
  const [t1, b] = SHARE_RAMP[i + 1] as (typeof SHARE_RAMP)[number];
  const k = (t - t0) / (t1 - t0);
  return a.map((v, j) => Math.round(v + ((b[j] as number) - v) * k)) as [
    number,
    number,
    number,
  ];
}

const BASE = 4; // a division with no season started still stands off the sheet
const RISE = 110; // map units for 100%
type Id = keyof typeof shapes.divisions;

export interface DivisionView {
  id: string;
  share: number;
  borrowed: boolean;
  name: string;
  sub: string;
}

/**
 * Bangladesh's eight divisions as 3D blocks on the survey sheet. Height and colour = share of
 * past seasons with a real onset by the chosen date. Borrowed-rule divisions get a striped top.
 * three.js is bundled and loaded on the client only, so the export stays offline.
 */
export function DivisionMap({
  divisions,
  selected,
  sites,
  ariaLabel,
  noWebgl,
  bayLabel,
  onSelect,
  onHover,
}: {
  divisions: DivisionView[];
  selected: string;
  /** Sample places (lon, lat), the division whose block they stand on, and whether a station. */
  sites: { division: string; lon: number; lat: number; station: boolean }[];
  ariaLabel: string;
  noWebgl: string;
  bayLabel: string;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const live = useRef({ divisions, selected, bayLabel, onSelect, onHover });
  live.current = { divisions, selected, bayLabel, onSelect, onHover };
  const apply = useRef<() => void>(() => {});
  const sitesRef = useRef(sites);
  sitesRef.current = sites;
  const ids = divisions.map((d) => d.id).join(",");

  useEffect(() => {
    const el = stage.current;
    if (!el || !ids) return;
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

      const W = shapes.width;
      const H = shapes.height;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#fbfbf8");
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 4000);
      cam.position.set(-380, 620, 560);
      const controls = new OrbitControls(cam, gl.domElement);
      controls.target.set(0, 40, 10);
      controls.enableDamping = true;
      controls.minPolarAngle = 0.1;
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
      scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c4, 2.1));
      const sun = new THREE.DirectionalLight(0xffffff, 1.5);
      sun.position.set(-300, 600, 300);
      scene.add(sun);

      const canvasTex = (draw: (g: CanvasRenderingContext2D) => void) => {
        const c = document.createElement("canvas");
        c.width = c.height = 64;
        const g = c.getContext("2d");
        if (g) draw(g);
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4;
        return t;
      };
      // Survey hatching for the sea.
      const seaTex = canvasTex((g) => {
        g.fillStyle = "#dceef8";
        g.fillRect(0, 0, 64, 64);
        g.strokeStyle = "rgba(14,134,200,.45)";
        for (let y = 4; y < 64; y += 8) {
          g.beginPath();
          g.moveTo(0, y + 0.5);
          g.lineTo(64, y + 0.5);
          g.stroke();
        }
      });
      seaTex.repeat.set(26, 32);
      const sea = new THREE.Mesh(
        new THREE.PlaneGeometry(W, H),
        new THREE.MeshBasicMaterial({ map: seaTex }),
      );
      sea.rotation.x = -Math.PI / 2;
      scene.add(sea);
      scene.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(W, 0.01, H)),
          new THREE.LineBasicMaterial({ color: 0x111111 }),
        ),
      );
      // Diagonal stripes for divisions whose onset rule is borrowed: a white line beside an
      // ink line, on a transparent tile, so the pattern shows on pale and dark tops alike.
      const stripeTex = canvasTex((g) => {
        g.clearRect(0, 0, 64, 64);
        for (let k = -64; k < 128; k += 16) {
          g.lineWidth = 4;
          g.strokeStyle = "rgba(255,255,255,.8)";
          g.beginPath();
          g.moveTo(k, 0);
          g.lineTo(k + 64, 64);
          g.stroke();
          g.lineWidth = 2;
          g.strokeStyle = "rgba(17,17,17,.6)";
          g.beginPath();
          g.moveTo(k + 4, 0);
          g.lineTo(k + 68, 64);
          g.stroke();
        }
      });
      // Shape geometry takes raw map coordinates as UVs: one stripe tile every 14 map units.
      stripeTex.repeat.set(1 / 14, 1 / 14);

      const loader = new SVGLoader();
      const shapesOf = (d: string) =>
        loader
          .parse(
            `<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`,
          )
          .paths.flatMap((p) => SVGLoader.createShapes(p));
      const nb = new THREE.ExtrudeGeometry(shapesOf(map.neighbours), {
        depth: 2,
        bevelEnabled: false,
        curveSegments: 1,
      });
      nb.rotateX(Math.PI / 2);
      nb.translate(-W / 2, 2, -H / 2);
      scene.add(
        new THREE.Mesh(nb, new THREE.MeshLambertMaterial({ color: 0xf2f0ea })),
      );

      const label = (cls: string) => {
        const div = document.createElement("div");
        div.className = cls;
        return { div, o: new CSS2DObject(div) };
      };
      const bay = label(
        "pointer-events-none font-water italic text-[16px] text-rain",
      );
      bay.o.position.set(map.bay[0] - W / 2, 1, map.bay[1] - H / 2);
      scene.add(bay.o);

      type Block = {
        group: InstanceType<typeof THREE.Group>;
        cap: InstanceType<typeof THREE.MeshLambertMaterial>;
        side: InstanceType<typeof THREE.MeshLambertMaterial>;
        ring: InstanceType<typeof THREE.Line>;
        stripes: InstanceType<typeof THREE.Mesh>;
        tag: HTMLDivElement;
        tagO: InstanceType<typeof CSS2DObject>;
        h: number;
      };
      const blocks = new Map<string, Block>();
      const pickables: InstanceType<typeof THREE.Mesh>[] = [];
      for (const id of Object.keys(shapes.divisions) as Id[]) {
        const s = shapes.divisions[id];
        const shp = shapesOf(s.d);
        // Unit depth: the group's y-scale is the block height.
        const geo = new THREE.ExtrudeGeometry(shp, {
          depth: 1,
          bevelEnabled: false,
          curveSegments: 1,
        });
        geo.rotateX(Math.PI / 2);
        geo.translate(-W / 2, 1, -H / 2);
        const cap = new THREE.MeshLambertMaterial({ color: 0xe4e1d8 });
        const side = new THREE.MeshLambertMaterial({ color: 0xcfcac0 });
        const mesh = new THREE.Mesh(geo, [cap, side]);
        mesh.userData = { id };
        pickables.push(mesh);
        const group = new THREE.Group();
        group.add(mesh);
        group.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(geo, 80),
            new THREE.LineBasicMaterial({ color: 0x111111 }),
          ),
        );
        // Stripe layer laid just above the top face (inside the group, so it rises with it).
        const flat = new THREE.ShapeGeometry(shp, 1);
        flat.rotateX(Math.PI / 2);
        flat.translate(-W / 2, 1.004, -H / 2);
        const stripes = new THREE.Mesh(
          flat,
          new THREE.MeshBasicMaterial({
            map: stripeTex,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        );
        stripes.visible = false;
        group.add(stripes);
        scene.add(group);
        // Selection ring: the division's outline drawn on its top face.
        const pts = shp.flatMap((sh) => {
          const p = sh.getPoints();
          return p.length ? [...p, p[0] as (typeof p)[number]] : [];
        });
        const ring = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(
            pts.map((p) => new THREE.Vector3(p.x - W / 2, 0, p.y - H / 2)),
          ),
          new THREE.LineBasicMaterial({ color: 0x0b6fa8 }),
        );
        ring.visible = false;
        scene.add(ring);
        const tag = label(
          "map-tag pointer-events-none whitespace-nowrap px-3 py-1 text-center font-display text-[13px] font-semibold -translate-y-3",
        );
        tag.o.position.set(s.label[0] - W / 2, BASE, s.label[1] - H / 2);
        scene.add(tag.o);
        blocks.set(id, {
          group,
          cap,
          side,
          ring,
          stripes,
          tag: tag.div,
          tagO: tag.o,
          h: BASE,
        });
      }

      // Every sample place, standing on its division's block: study stations as survey
      // triangles, the other places as small dots. Positions use the map's own projection.
      const { scale: k, translate } = shapes.projection;
      const [tx = 0, ty = 0] = translate;
      const rad = Math.PI / 180;
      const siteMarks = sitesRef.current.map((s) => {
        const m = label("pointer-events-none -translate-y-1.5");
        m.div.innerHTML = s.station
          ? '<svg width="14" height="13" viewBox="0 0 14 13" aria-hidden="true"><path d="M7 1 L13 12 H1 Z" fill="#111" stroke="#fbfbf8" stroke-width="1.2"/></svg>'
          : '<svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="3" fill="#fbfbf8" stroke="#111" stroke-width="1.4"/></svg>';
        const x = tx + k * s.lon * rad;
        const y = ty - k * Math.log(Math.tan(Math.PI / 4 + (s.lat * rad) / 2));
        m.o.position.set(x - W / 2, BASE, y - H / 2);
        scene.add(m.o);
        return { o: m.o, division: s.division };
      });

      const target = new Map<string, number>();
      let dirty = 2;
      const kick = () => {
        dirty = 2;
      };
      apply.current = () => {
        kick();
        const { divisions: ds, selected: sel, bayLabel: bl } = live.current;
        bay.div.textContent = bl;
        for (const d of ds) {
          const b = blocks.get(d.id);
          if (!b) continue;
          target.set(d.id, BASE + d.share * RISE);
          const [r, g, bl2] = shareRgb(d.share);
          b.cap.color.setRGB(r / 255, g / 255, bl2 / 255, THREE.SRGBColorSpace);
          b.side.color.setRGB(
            (r * 0.82) / 255,
            (g * 0.82) / 255,
            (bl2 * 0.82) / 255,
            THREE.SRGBColorSpace,
          );
          b.stripes.visible = d.borrowed;
          b.tag.innerHTML = "";
          b.tag.append(d.name);
          const sub = document.createElement("small");
          sub.className =
            "block font-sans text-[12px] font-normal normal-case tracking-normal";
          sub.textContent = d.sub;
          b.tag.append(sub);
          b.tag.style.borderWidth = d.id === sel ? "2px" : "1px";
          b.ring.visible = d.id === sel;
        }
      };
      apply.current();

      const ray = new THREE.Raycaster();
      const ptr = new THREE.Vector2();
      let hot: string | null = null;
      const pick = (e: PointerEvent | MouseEvent) => {
        const r = gl.domElement.getBoundingClientRect();
        ptr.set(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          -((e.clientY - r.top) / r.height) * 2 + 1,
        );
        ray.setFromCamera(ptr, cam);
        return (
          (ray.intersectObjects(pickables)[0]?.object.userData.id as
            | string
            | undefined) ?? null
        );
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
          const id = pick(ev);
          if (id === hot) return;
          hot = id;
          live.current.onHover(id);
        });
      };
      const onLeave = () => {
        pending = null;
        hot = null;
        live.current.onHover(null);
      };
      const onClick = (e: MouseEvent) => {
        const id = pick(e);
        if (id) live.current.onSelect(id);
      };
      gl.domElement.addEventListener("pointermove", onMove);
      gl.domElement.addEventListener("pointerleave", onLeave);
      gl.domElement.addEventListener("click", onClick);

      const fit = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        // Phones: show ~580 map units across so Bangladesh fills the width.
        const narrow = w < 640;
        const vh = Math.max(narrow ? 0 : 640, ((narrow ? 580 : 780) * h) / w);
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

      // Heights ease toward their targets, so dragging the date reads as the monsoon moving.
      // Render on demand: drawing every frame while idle (WebGL + ~50 label transforms)
      // was the main cause of lag. Anything that changes the picture calls kick().
      controls.addEventListener("change", kick);
      gl.setAnimationLoop(() => {
        let easing = false;
        for (const [id, b] of blocks) {
          const to = target.get(id) ?? BASE;
          const d = to - b.h;
          if (d === 0 && b.group.scale.y === to) continue;
          easing = true;
          b.h = reduce || Math.abs(d) < 0.001 ? to : b.h + d * 0.18;
          b.group.scale.y = b.h;
          b.ring.position.y = b.h + 0.4;
          b.tagO.position.y = b.h;
        }
        if (easing)
          for (const m of siteMarks)
            m.o.position.y = blocks.get(m.division)?.h ?? BASE;
        const moved = controls.update(); // true while damping is still settling
        if (!easing && !moved && dirty <= 0) return;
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
            material?: { dispose(): void } | { dispose(): void }[];
          };
          m.geometry?.dispose();
          if (Array.isArray(m.material))
            for (const x of m.material) x.dispose();
          else m.material?.dispose();
        });
        seaTex.dispose();
        stripeTex.dispose();
        gl.dispose();
        gl.domElement.remove();
        css.domElement.remove();
      };
    })().catch(() => setFailed(true));
    return () => {
      cancelled = true;
      stop();
    };
  }, [ids]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: apply reads live.current, which these values feed.
  useEffect(() => {
    apply.current();
  }, [divisions, selected, bayLabel]);

  return (
    <div
      ref={stage}
      role="img"
      aria-label={ariaLabel}
      className="relative h-[min(118vw,500px)] lg:h-[clamp(440px,66vh,700px)] cursor-grab overflow-hidden rounded-[18px] border border-rule bg-ink-900 active:cursor-grabbing"
    >
      {failed && <p className="p-6 text-[15px]">{noWebgl}</p>}
    </div>
  );
}
