"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import shapes from "@/data/divisions-map.json";
import type { SiteId } from "@/lib/data";
import { EARTH_TEX, GPM_MODEL, paintEarth } from "@/lib/earth";
import {
  BD_BOX,
  latLonToXyz,
  RAIN_BOX,
  sphereArgs,
  unMercator,
} from "@/lib/geo";
import { gpmAt, gpmOrbit } from "@/lib/gpm";
import { rainFrame } from "@/lib/imerg";

export interface GlobeSite {
  id: SiteId;
  lat: number;
  lon: number;
  /** CSS colour of the marker (onset timing for the chosen year). */
  color: string;
  label: string;
  /** Put the name tag left of the dot (for a site close to another one). */
  labelLeft?: boolean;
}
/** Where the camera looks: the whole Earth, the Bay of Bengal, or one site up close. */
export type GlobeView = "earth" | "region" | { site: SiteId };

const EARTH_KM = 6371;

const VIEWS = {
  earth: { lat: 18, lon: 86, dist: 3.4 },
  region: { lat: 21, lon: 89, dist: 1.75 },
  site: 1.6,
};

/**
 * The real Earth floating in the page's sky: NASA Blue Marble, one day of NASA IMERG rain
 * in rain blue, the live GPM satellite, the study sites, and an optional division layer.
 * three.js and the satellite model load only on the client.
 */
export function Globe({
  sites,
  selected,
  onSelect,
  rainDate,
  divisions,
  view,
  lite,
  interactive,
  ariaLabel,
  noWebgl,
  fallback,
  className,
}: {
  sites: GlobeSite[];
  selected: SiteId | null;
  onSelect?: (id: SiteId) => void;
  rainDate: string | null;
  /** Division fill colours (null = no data); omit or null to hide the layer. */
  divisions?: Record<string, string | null> | null;
  view: GlobeView;
  lite: boolean;
  interactive: boolean;
  ariaLabel: string;
  noWebgl: string;
  /** Shown instead when WebGL is unavailable (the flat map). */
  fallback?: ReactNode;
  className?: string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  // Values the running scene reads each frame, without a rebuild.
  const live = useRef({ sites, selected, onSelect, rainDate, divisions, view });
  live.current = { sites, selected, onSelect, rainDate, divisions, view };
  const sync = useRef<{
    rain(): void;
    divisions(): void;
    markers(): void;
    view(): void;
  } | null>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let stop = () => {};
    let cancelled = false;
    (async () => {
      const THREE = await import("three");
      const { CSS2DRenderer, CSS2DObject } = await import(
        "three/examples/jsm/renderers/CSS2DRenderer.js"
      );
      if (cancelled) return;

      let gl: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        gl = new THREE.WebGLRenderer({ antialias: !lite, alpha: true });
      } catch {
        setFailed(true);
        return;
      }
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      gl.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 2));
      gl.setClearColor(0x000000, 0); // the page's sky shows through
      gl.domElement.style.cssText = "display:block;width:100%;height:100%";
      el.prepend(gl.domElement);
      const css = new CSS2DRenderer();
      css.domElement.style.cssText =
        "position:absolute;inset:0;pointer-events:none";
      el.appendChild(css.domElement);

      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
      scene.add(new THREE.AmbientLight(0xffffff, 2.1));
      const sun = new THREE.DirectionalLight(0xffffff, 1.1);
      scene.add(sun);
      const owned: { dispose(): void }[] = [];
      const own = <T extends { dispose(): void }>(x: T) => {
        owned.push(x);
        return x;
      };

      // Earth.
      const earthMat = new THREE.MeshLambertMaterial({ color: 0xdfe6ea });
      const earth = new THREE.Mesh(
        own(new THREE.SphereGeometry(1, lite ? 64 : 128, lite ? 48 : 96)),
        own(earthMat),
      );
      scene.add(earth);
      // A small Earth first so the globe is never blank, then the sharp one (desktop).
      const setEarth = (w: 1024 | 2048 | 4096) =>
        paintEarth(EARTH_TEX(w)).then((c) => {
          if (cancelled) return;
          const t = own(new THREE.CanvasTexture(c));
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = gl.capabilities.getMaxAnisotropy();
          earthMat.map = t;
          earthMat.color.set(0xffffff);
          earthMat.needsUpdate = true;
        });
      setEarth(1024)
        .then(() => setEarth(lite ? 2048 : 4096))
        .catch(() => {}); // whatever loaded stays; the plain pale sphere otherwise

      // Rain: a patch of sphere covering exactly the WMS box, so the image maps 1:1.
      const rainMat = new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        visible: false,
      });
      scene.add(
        new THREE.Mesh(
          own(new THREE.SphereGeometry(1.003, 96, 96, ...sphereArgs(RAIN_BOX))),
          own(rainMat),
        ),
      );
      const rainTex = new Map<
        string,
        InstanceType<typeof THREE.CanvasTexture>
      >();
      let rainWant = "";
      const syncRain = () => {
        const d = live.current.rainDate;
        rainWant = d ?? "";
        if (!d) {
          rainMat.visible = false;
          return;
        }
        const have = rainTex.get(d);
        if (have) {
          rainMat.map = have;
          rainMat.visible = true;
          rainMat.needsUpdate = true;
          return;
        }
        rainFrame(d).then((f) => {
          if (cancelled || rainWant !== d) return;
          if (!f) {
            rainMat.visible = false;
            return;
          }
          let t = rainTex.get(d);
          if (!t) {
            t = new THREE.CanvasTexture(f.canvas);
            t.colorSpace = THREE.SRGBColorSpace;
            rainTex.set(d, t);
          }
          rainMat.map = t;
          rainMat.visible = true;
          rainMat.needsUpdate = true;
        });
      };

      // Divisions: the Mercator outlines from divisions-map.json, unprojected and painted
      // into an equirectangular canvas laid on its own sphere patch.
      const divCanvas = document.createElement("canvas");
      divCanvas.width = 1024;
      divCanvas.height = Math.round(
        (1024 * (BD_BOX.north - BD_BOX.south)) / (BD_BOX.east - BD_BOX.west),
      );
      const divTex = own(new THREE.CanvasTexture(divCanvas));
      divTex.colorSpace = THREE.SRGBColorSpace;
      const divMat = own(
        new THREE.MeshBasicMaterial({
          map: divTex,
          transparent: true,
          depthWrite: false,
          visible: false,
        }),
      );
      scene.add(
        new THREE.Mesh(
          own(new THREE.SphereGeometry(1.0015, 48, 48, ...sphereArgs(BD_BOX))),
          divMat,
        ),
      );
      const { scale, translate } = shapes.projection;
      const [tx = 0, ty = 0] = translate;
      const divRings = Object.entries(
        shapes.divisions as Record<string, { d: string }>,
      ).map(([id, s]) => ({
        id,
        rings: s.d
          .split("Z")
          .filter((r) => r.trim())
          .map((r) =>
            r
              .replace(/^M/, "")
              .split(/[ML]/)
              .map((p) => {
                const [x = 0, y = 0] = p.split(",").map(Number);
                const [lon, lat] = unMercator(x, y, scale, tx, ty);
                return [
                  ((lon - BD_BOX.west) / (BD_BOX.east - BD_BOX.west)) *
                    divCanvas.width,
                  ((BD_BOX.north - lat) / (BD_BOX.north - BD_BOX.south)) *
                    divCanvas.height,
                ] as const;
              }),
          ),
      }));
      const syncDivisions = () => {
        const fills = live.current.divisions;
        divMat.visible = !!fills;
        if (!fills) return;
        const ctx = divCanvas.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, divCanvas.width, divCanvas.height);
        ctx.lineJoin = "round";
        for (const { id, rings } of divRings) {
          ctx.beginPath();
          for (const ring of rings)
            for (const [i, [x, y]] of ring.entries()) {
              if (i) ctx.lineTo(x, y);
              else ctx.moveTo(x, y);
            }
          ctx.closePath();
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = fills[id] ?? "#cfcfca";
          ctx.fill("evenodd");
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        divTex.needsUpdate = true;
      };

      // Study sites: a flat dot on the ground, a ring for the selected one, a name label.
      const dotGeo = own(new THREE.CircleGeometry(0.0085, 32));
      const ringGeo = own(new THREE.RingGeometry(0.012, 0.0155, 40));
      const markers = live.current.sites.map((s) => {
        const g = new THREE.Group();
        g.position.set(...latLonToXyz(s.lat, s.lon, 1.0035));
        g.lookAt(0, 0, 0);
        g.rotateY(Math.PI); // face outward
        const dot = new THREE.Mesh(
          dotGeo,
          own(
            new THREE.MeshBasicMaterial({ color: s.color, depthWrite: false }),
          ),
        );
        const ring = new THREE.Mesh(
          ringGeo,
          own(
            new THREE.MeshBasicMaterial({
              color: 0x111111,
              transparent: true,
              depthWrite: false,
            }),
          ),
        );
        dot.userData.site = s.id;
        g.add(dot, ring);
        const tag = document.createElement("div");
        tag.className =
          "pointer-events-none whitespace-nowrap rounded-full bg-white/85 px-2 py-0.5 text-[12px] font-semibold text-fg shadow-sm";
        tag.style.translate = s.labelLeft ? "-60% 0" : "60% 0";
        const label = new CSS2DObject(tag);
        g.add(label);
        scene.add(g);
        return { id: s.id, g, dot, ring, tag, label };
      });
      const syncMarkers = () => {
        const { sites: now, selected: sel } = live.current;
        for (const m of markers) {
          const s = now.find((x) => x.id === m.id);
          if (!s) continue;
          (
            m.dot.material as InstanceType<typeof THREE.MeshBasicMaterial>
          ).color.set(s.color);
          m.ring.visible = sel === m.id;
          m.tag.textContent = s.label;
          m.tag.style.fontWeight = sel === m.id ? "700" : "600";
        }
      };

      // GPM satellite: live position from its orbit elements, the real NASA model on
      // desktop, a simple shape on phones. Size is exaggerated so it can be seen at all.
      const sat = new THREE.Group();
      scene.add(sat);
      const simple = new THREE.Group();
      const white = own(new THREE.MeshLambertMaterial({ color: 0xffffff }));
      const panelMat = own(new THREE.MeshLambertMaterial({ color: 0x2b3a67 }));
      simple.add(
        new THREE.Mesh(own(new THREE.BoxGeometry(0.02, 0.02, 0.035)), white),
      );
      const wing = own(new THREE.BoxGeometry(0.05, 0.001, 0.018));
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(wing, panelMat);
        w.position.x = side * 0.037;
        simple.add(w);
      }
      sat.add(simple);
      if (!lite) {
        Promise.all([
          import("three/examples/jsm/loaders/GLTFLoader.js"),
          import("three/examples/jsm/loaders/DRACOLoader.js"),
        ])
          .then(([{ GLTFLoader }, { DRACOLoader }]) => {
            const draco = new DRACOLoader().setDecoderPath("/draco/");
            owned.push(draco);
            new GLTFLoader().setDRACOLoader(draco).load(GPM_MODEL, (gltf) => {
              if (cancelled) return;
              const m = gltf.scene;
              const box = new THREE.Box3().setFromObject(m);
              const size = box.getSize(new THREE.Vector3()).length();
              m.scale.setScalar(0.07 / size);
              m.position.sub(
                box.getCenter(new THREE.Vector3()).multiplyScalar(0.07 / size),
              );
              sat.remove(simple);
              sat.add(m);
            });
          })
          .catch(() => {}); // the simple shape stays
      }
      const nadirGeo = own(new THREE.BufferGeometry());
      nadirGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(6), 3),
      );
      scene.add(
        new THREE.Line(
          nadirGeo,
          own(
            new THREE.LineBasicMaterial({
              color: 0x0b6fa8,
              transparent: true,
              opacity: 0.55,
            }),
          ),
        ),
      );
      const orbitGeo = own(new THREE.BufferGeometry());
      scene.add(
        new THREE.Line(
          orbitGeo,
          own(
            new THREE.LineBasicMaterial({
              color: 0xffffff,
              transparent: true,
              opacity: 0.75,
            }),
          ),
        ),
      );
      const orbit = await gpmOrbit();
      if (cancelled) return;
      let orbitAt = 0;
      const placeSatellite = (now: number) => {
        const p = gpmAt(orbit, new Date(now));
        if (!p) {
          sat.visible = false;
          return;
        }
        sat.visible = true;
        const r = 1 + p.altKm / EARTH_KM;
        sat.position.set(...latLonToXyz(p.lat, p.lon, r));
        sat.lookAt(0, 0, 0);
        const n = nadirGeo.attributes.position as InstanceType<
          typeof THREE.BufferAttribute
        >;
        n.setXYZ(0, ...latLonToXyz(p.lat, p.lon, r));
        n.setXYZ(1, ...latLonToXyz(p.lat, p.lon, 1.002));
        n.needsUpdate = true;
        if (now - orbitAt > 20_000) {
          // One orbit (~93 min) either side, in Earth-fixed coordinates: the ground track.
          orbitAt = now;
          const pts: number[] = [];
          for (let m = -47; m <= 47; m += 0.5) {
            const q = gpmAt(orbit, new Date(now + m * 60_000));
            if (q)
              pts.push(...latLonToXyz(q.lat, q.lon, 1 + q.altKm / EARTH_KM));
          }
          orbitGeo.setAttribute(
            "position",
            new THREE.BufferAttribute(new Float32Array(pts), 3),
          );
        }
      };

      // Camera: looks at the centre from (lat, lon, dist); eases toward the wanted view.
      const camAt = { ...VIEWS.earth };
      const camTo = { ...VIEWS.earth };
      let spin = 0;
      const syncView = () => {
        const v = live.current.view;
        if (v === "earth" || v === "region") Object.assign(camTo, VIEWS[v]);
        else {
          const s = live.current.sites.find((x) => x.id === v.site);
          if (s)
            Object.assign(camTo, {
              lat: s.lat - 2,
              lon: s.lon,
              dist: VIEWS.site,
            });
        }
        spin = 0;
        if (reduce) Object.assign(camAt, camTo);
      };
      const placeCamera = () => {
        cam.position.set(
          ...latLonToXyz(camAt.lat, camAt.lon + spin, camAt.dist),
        );
        cam.lookAt(0, 0, 0);
        // Sun from over the viewer's left shoulder: daylight, never a dark side.
        sun.position.set(
          ...latLonToXyz(camAt.lat + 25, camAt.lon + spin - 35, 5),
        );
      };

      // Drag to turn, arrow keys too (interactive only). Click a site to select it.
      let drag: { x: number; y: number; moved: number } | null = null;
      const ray = new THREE.Raycaster();
      const onDown = (e: PointerEvent) => {
        if (!interactive) return;
        drag = { x: e.clientX, y: e.clientY, moved: 0 };
      };
      const onMove = (e: PointerEvent) => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag = {
          x: e.clientX,
          y: e.clientY,
          moved: drag.moved + Math.abs(dx) + Math.abs(dy),
        };
        const k = (camTo.dist - 1) * 0.12;
        camTo.lon -= dx * k;
        camTo.lat = Math.max(-60, Math.min(70, camTo.lat + dy * k));
        Object.assign(camAt, { lat: camTo.lat, lon: camTo.lon });
      };
      const onUp = (e: PointerEvent) => {
        const click = drag && drag.moved < 6;
        drag = null;
        if (!click || !live.current.onSelect) return;
        const r = gl.domElement.getBoundingClientRect();
        ray.setFromCamera(
          new THREE.Vector2(
            ((e.clientX - r.left) / r.width) * 2 - 1,
            -((e.clientY - r.top) / r.height) * 2 + 1,
          ),
          cam,
        );
        ray.params.Mesh = { threshold: 0.02 } as never;
        const hit = ray
          .intersectObjects(markers.map((m) => m.dot))
          .find((h) => h.object.userData.site);
        if (hit) live.current.onSelect(hit.object.userData.site as SiteId);
      };
      const onKey = (e: KeyboardEvent) => {
        const step = {
          ArrowLeft: [0, -4],
          ArrowRight: [0, 4],
          ArrowUp: [3, 0],
          ArrowDown: [-3, 0],
        }[e.key];
        if (!step) return;
        e.preventDefault();
        camTo.lat = Math.max(-60, Math.min(70, camTo.lat + (step[0] ?? 0)));
        camTo.lon += step[1] ?? 0;
      };
      gl.domElement.addEventListener("pointerdown", onDown);
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      el.addEventListener("keydown", onKey);

      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        gl.setSize(w, h, false);
        css.setSize(w, h);
        cam.aspect = w / h;
        // Keep the whole globe inside narrow (phone) frames.
        cam.fov = w < h ? 32 * Math.min(1.6, h / w) : 32;
        cam.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      // Draw only while on screen and the tab is visible.
      let onScreen = true;
      const io = new IntersectionObserver(([e]) => {
        onScreen = !!e?.isIntersecting;
      });
      io.observe(el);
      const camDir = new THREE.Vector3();
      const wp = new THREE.Vector3();
      let last = performance.now();
      gl.setAnimationLoop((t) => {
        if (!onScreen || document.hidden) return;
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        const ease = 1 - Math.exp(-dt * 3.2);
        camAt.lat += (camTo.lat - camAt.lat) * ease;
        camAt.lon += (camTo.lon - camAt.lon) * ease;
        camAt.dist += (camTo.dist - camAt.dist) * ease;
        if (live.current.view === "earth" && !reduce && !drag) spin += dt * 4;
        placeCamera();
        placeSatellite(Date.now());
        camDir.copy(cam.position).normalize();
        for (const m of markers) {
          m.g.getWorldPosition(wp);
          // Hide labels on the far side, and when the whole Earth is in view.
          m.label.visible =
            wp.normalize().dot(camDir) > 0.2 &&
            camAt.dist < 2.6 &&
            (!lite || m.id === live.current.selected); // phones: only the chosen site, no pile-up
        }
        gl.render(scene, cam);
        css.render(scene, cam);
      });

      sync.current = {
        rain: syncRain,
        divisions: syncDivisions,
        markers: syncMarkers,
        view: syncView,
      };
      syncRain();
      syncDivisions();
      syncMarkers();
      syncView();
      Object.assign(camAt, { ...camTo, dist: camTo.dist + 0.6 }); // settle in on load

      stop = () => {
        sync.current = null;
        gl.setAnimationLoop(null);
        ro.disconnect();
        io.disconnect();
        gl.domElement.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        el.removeEventListener("keydown", onKey);
        scene.traverse((o) => {
          const m = o as {
            geometry?: { dispose(): void };
            material?: { dispose(): void };
          };
          m.geometry?.dispose();
          m.material?.dispose();
        });
        for (const t of rainTex.values()) t.dispose();
        for (const x of owned) x.dispose();
        gl.dispose();
        gl.forceContextLoss(); // landing and observatory both mount a globe
        gl.domElement.remove();
        css.domElement.remove();
      };
    })().catch(() => setFailed(true));
    return () => {
      cancelled = true;
      stop();
    };
  }, [lite, interactive]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: sync reads live.current.
  useEffect(() => sync.current?.rain(), [rainDate]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: sync reads live.current.
  useEffect(() => sync.current?.divisions(), [divisions]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: sync reads live.current.
  useEffect(() => sync.current?.markers(), [sites, selected]);
  const viewKey = typeof view === "string" ? view : view.site;
  // biome-ignore lint/correctness/useExhaustiveDependencies: sync reads live.current.
  useEffect(() => sync.current?.view(), [viewKey]);

  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: arrow keys turn the globe.
    <div
      ref={stage}
      role="img"
      aria-label={ariaLabel}
      tabIndex={interactive ? 0 : -1}
      className={`relative overflow-hidden ${interactive ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""} ${className ?? ""}`}
    >
      {failed && (
        <div className="p-4">
          <p className="mb-3 text-[15px]">{noWebgl}</p>
          {fallback}
        </div>
      )}
    </div>
  );
}
