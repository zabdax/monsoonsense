"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { GPM_MODEL } from "@/lib/earth";
import { latLonToXyz, RAIN_BOX, sphereArgs } from "@/lib/geo";
import { rainFrame } from "@/lib/imerg";

/** A study site, labelled on the ground in the last step. */
export interface SceneSite {
  lat: number;
  lon: number;
  color: string;
  label: string;
  /** Put the tag left of the dot (a site close to another one). */
  labelLeft?: boolean;
}

const BD = { lat: 23.7, lon: 90.4 };
const SAT_R = 1.064; // GPM flies at 407 km: 1.064 Earth radii
const SAT_SIZE = 0.045;
/** Orbit: GPM's 65° inclination, the pass drawn through Bangladesh (illustrative pass). */
const INCLINATION = 65;
/** Half-width of the radar swath drawn on the ground, radians (~250 km; DPR's is 123 km). */
const SWATH = 0.04;
/** Along-track angle of the satellite: starts over the Bay, ends north-east of Bangladesh. */
const TRACK_FROM = -0.2;
const TRACK_TO = 0.08;
/** Close-detail patch of the atlas around the Bay of Bengal. Must match NEAR in scripts/make-atlas.mjs. */
const NEAR_BOX = { south: 5, north: 35, west: 72, east: 102 };
/** Day of real NASA IMERG rain revealed under the swath: the 2025 onset window. */
const RAIN_DAY = "2025-06-16"; // day after Barishal's 2025 onset (15 Jun)

/**
 * Landing scene: the real NASA GPM model over a drawn atlas Earth. `progress` (0..1, a ref,
 * so scrolling never re-renders React) drives three steps:
 *   1 the satellite close up, its two instruments labelled, radar fan sweeping;
 *   2 pull back: it flies along its orbit and the scanned strip fills with real rain;
 *   3 down to Bangladesh: the four study sites, named.
 */
export function SatelliteScene({
  progress,
  sites,
  labels,
  ariaLabel,
  noWebgl,
  lite,
  className,
}: {
  progress: RefObject<number>;
  sites: SceneSite[];
  labels: { dpr: string; gmi: string };
  ariaLabel: string;
  noWebgl: string;
  /** Phones: lighter textures and pixel ratio. */
  lite: boolean;
  className?: string;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const live = useRef({ labels, sites });
  live.current = { labels, sites };

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let stop = () => {};
    let cancelled = false;
    // Nothing (three.js, map, NASA model) loads until the gate below opens.
    const start = async () => {
      const THREE = await import("three");
      const { CSS2DRenderer, CSS2DObject } = await import(
        "three/examples/jsm/renderers/CSS2DRenderer.js"
      );
      if (cancelled) return;
      let gl: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        // No MSAA: it roughly doubled frame time on integrated GPUs (measured on Intel HD 520).
        gl = new THREE.WebGLRenderer({ antialias: false, alpha: true });
      } catch {
        setFailed(true);
        return;
      }
      type V3 = InstanceType<typeof THREE.Vector3>;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      gl.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 2));
      gl.setClearColor(0x000000, 0);
      gl.domElement.style.cssText = "display:block;width:100%;height:100%";
      el.prepend(gl.domElement);
      const css = new CSS2DRenderer();
      css.domElement.style.cssText =
        "position:absolute;inset:0;pointer-events:none";
      el.appendChild(css.domElement);

      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(30, 1, 0.001, 50);
      scene.add(new THREE.AmbientLight(0xffffff, 2.3));
      const sun = new THREE.DirectionalLight(0xffffff, 1.2);
      scene.add(sun);
      const owned: { dispose(): void }[] = [];
      const own = <T extends { dispose(): void }>(x: T) => {
        owned.push(x);
        return x;
      };
      const texOf = (c: HTMLCanvasElement) => {
        const t = own(new THREE.CanvasTexture(c));
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
        gl.initTexture(t); // upload now, not on the first frame it shows (a mid-scroll stall)
        return t;
      };

      // Start the satellite download now, in parallel with everything else.
      const modelP = Promise.all([
        import("three/examples/jsm/loaders/GLTFLoader.js"),
        import("three/examples/jsm/loaders/DRACOLoader.js"),
      ]).then(([{ GLTFLoader }, { DRACOLoader }]) => {
        const draco = own(new DRACOLoader().setDecoderPath("/draco/"));
        return new GLTFLoader().setDRACOLoader(draco).loadAsync(GPM_MODEL);
      });

      // Earth: the whole-world atlas, a sharp patch over the Bay, and a hairline limb.
      // Printed-atlas look: the Earth needs no lighting, which saves GPU work per pixel.
      const earthMat = own(new THREE.MeshBasicMaterial({ color: 0xeef2f4 }));
      scene.add(
        new THREE.Mesh(own(new THREE.SphereGeometry(1, 128, 96)), earthMat),
      );
      const nearMat = own(
        new THREE.MeshBasicMaterial({ transparent: true, visible: false }),
      );
      scene.add(
        new THREE.Mesh(
          own(
            new THREE.SphereGeometry(1.0006, 96, 96, ...sphereArgs(NEAR_BOX)),
          ),
          nearMat,
        ),
      );
      scene.add(
        new THREE.Mesh(
          own(new THREE.SphereGeometry(1.012, 96, 64)),
          own(
            new THREE.MeshBasicMaterial({
              color: 0xb9c7cf,
              side: THREE.BackSide,
              transparent: true,
              opacity: 0.55,
            }),
          ),
        ),
      );
      // Atlas images pre-drawn at build time (scripts/make-atlas.mjs): small WebPs, no map
      // data or canvas painting in the browser. (8192 px cost ~128 MB of GPU memory.)
      const loader = new THREE.TextureLoader();
      const atlas = async (url: string) => {
        const t = own(await loader.loadAsync(url));
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
        gl.initTexture(t);
        return t;
      };
      atlas(`/media/atlas-world-${lite ? 2048 : 4096}.webp`)
        .then((t) => {
          if (cancelled) return;
          earthMat.map = t;
          earthMat.color.set(0xffffff);
          earthMat.needsUpdate = true;
          return atlas(`/media/atlas-near-${lite ? 1024 : 2048}.webp`);
        })
        .then((t) => {
          if (cancelled || !t) return;
          nearMat.map = t;
          nearMat.visible = true;
          nearMat.needsUpdate = true;
        })
        .catch(() => {});

      // Orbit geometry: the pass through Bangladesh at GPM's inclination.
      const p0 = new THREE.Vector3(...latLonToXyz(BD.lat, BD.lon, 1));
      const east = new THREE.Vector3(0, 1, 0).cross(p0).normalize();
      const north = p0.clone().cross(east).normalize();
      // Azimuth from north for an inclined orbit at this latitude: cos i = cos φ · sin A.
      const az = Math.asin(
        Math.cos((INCLINATION * Math.PI) / 180) /
          Math.cos((BD.lat * Math.PI) / 180),
      );
      const along = north
        .clone()
        .multiplyScalar(Math.cos(az))
        .addScaledVector(east, Math.sin(az));
      const normal = p0.clone().cross(along).normalize(); // cross-track direction
      const trackAt = (theta: number, r = 1) =>
        p0.clone().applyAxisAngle(normal, theta).multiplyScalar(r);

      // Ground track (dashed) and the orbit itself (thin).
      const track: V3[] = [];
      for (let a = -1.2; a <= 1.2; a += 0.01) track.push(trackAt(a, 1.0025));
      const trackLine = new THREE.Line(
        own(new THREE.BufferGeometry().setFromPoints(track)),
        own(
          new THREE.LineDashedMaterial({
            color: 0x111111,
            dashSize: 0.008,
            gapSize: 0.006,
            transparent: true,
            opacity: 0.45,
          }),
        ),
      );
      trackLine.computeLineDistances();
      scene.add(trackLine);
      const orbitPts: V3[] = [];
      for (let a = -Math.PI; a <= Math.PI; a += 0.01)
        orbitPts.push(trackAt(a, SAT_R));
      scene.add(
        new THREE.Line(
          own(new THREE.BufferGeometry().setFromPoints(orbitPts)),
          own(
            new THREE.LineBasicMaterial({
              color: 0x0b6fa8,
              transparent: true,
              opacity: 0.35,
            }),
          ),
        ),
      );

      // Real NASA rain, revealed only inside the strip the radar has already scanned.
      const RAIN_HEX = 0x0b6fa8;
      const swathCanvas = document.createElement("canvas");
      const rainMat = own(
        new THREE.MeshBasicMaterial({
          transparent: true,
          depthWrite: false,
          visible: false,
        }),
      );
      scene.add(
        new THREE.Mesh(
          own(
            new THREE.SphereGeometry(1.0012, 96, 96, ...sphereArgs(RAIN_BOX)),
          ),
          rainMat,
        ),
      );
      let rainImg: HTMLCanvasElement | null = null;
      rainFrame(RAIN_DAY).then((f) => {
        if (!cancelled && f) rainImg = f.canvas;
      });
      // Mask the rain to the scanned band, in the rain image's own pixel grid.
      const box = RAIN_BOX;
      const toPx = (v: V3, w: number, h: number) => {
        const n = v.clone().normalize();
        const lat = (Math.asin(n.y) * 180) / Math.PI;
        // Inverse of latLonToXyz: phi = lon + 180 with x = -cos(phi)·sin(theta), z = sin(phi)·sin(theta).
        const lon = (Math.atan2(n.z, -n.x) * 180) / Math.PI - 180;
        const L = ((lon + 540) % 360) - 180;
        return [
          ((L - box.west) / (box.east - box.west)) * w,
          ((box.north - lat) / (box.north - box.south)) * h,
        ] as const;
      };
      let maskedTo = Number.NaN;
      const maskRain = (theta: number) => {
        if (!rainImg || Math.abs(theta - maskedTo) < 0.012) return; // repaint only on visible moves: each repaint re-uploads a texture
        maskedTo = theta;
        const { width: w, height: h } = rainImg;
        swathCanvas.width = w;
        swathCanvas.height = h;
        const ctx = swathCanvas.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, w, h);
        ctx.beginPath();
        const steps = 60;
        const from = -1.2;
        for (let i = 0; i <= steps; i++) {
          const a = from + ((theta - from) * i) / steps;
          const [x, y] = toPx(trackAt(a).addScaledVector(normal, SWATH), w, h);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        for (let i = steps; i >= 0; i--) {
          const a = from + ((theta - from) * i) / steps;
          const [x, y] = toPx(trackAt(a).addScaledVector(normal, -SWATH), w, h);
          ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = "rgb(11 111 168 / 0.14)"; // the scanned strip itself, faint
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.drawImage(rainImg, 0, 0);
        ctx.restore();
        if (!rainMat.map) rainMat.map = texOf(swathCanvas);
        rainMat.map.needsUpdate = true;
        rainMat.visible = true;
      };

      // Radar fan: from the satellite down to the swath edges, and a scan line sweeping across.
      const fanGeo = own(new THREE.BufferGeometry());
      fanGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(9), 3),
      );
      scene.add(
        new THREE.Mesh(
          fanGeo,
          own(
            new THREE.MeshBasicMaterial({
              color: RAIN_HEX,
              transparent: true,
              opacity: 0.16,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        ),
      );
      const scanGeo = own(new THREE.BufferGeometry());
      scanGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(6), 3),
      );
      scene.add(
        new THREE.Line(
          scanGeo,
          own(
            new THREE.LineBasicMaterial({
              color: RAIN_HEX,
              transparent: true,
              opacity: 0.9,
            }),
          ),
        ),
      );

      // Satellite group: +z toward Earth (lookAt), the radar turned to face down.
      const sat = new THREE.Group();
      scene.add(sat);
      const anchors = { gmi: new THREE.Object3D(), dpr: new THREE.Object3D() };
      sat.add(anchors.gmi, anchors.dpr);
      const tag = (text: string, side: 1 | -1) => {
        const d = document.createElement("div");
        d.className =
          "whitespace-nowrap border-l-2 border-fg bg-white/90 px-2.5 py-1 text-[13px] font-semibold text-fg shadow-sm";
        d.style.translate =
          side > 0 ? "calc(50% + 28px) -14px" : "calc(-50% - 28px) 14px";
        d.textContent = text;
        return d;
      };
      const gmiTag = tag(live.current.labels.gmi, 1);
      const dprTag = tag(live.current.labels.dpr, -1);
      const gmiLabel = new CSS2DObject(gmiTag);
      const dprLabel = new CSS2DObject(dprTag);
      anchors.gmi.add(gmiLabel);
      anchors.dpr.add(dprLabel);
      gmiLabel.visible = false;
      dprLabel.visible = false;
      let modelReady = false;
      modelP
        .then((gltf) => {
          if (cancelled) return;
          const m = gltf.scene;
          m.updateMatrixWorld(true);
          // Instruments by material name: GMI is the spinning dish; DPR the radar boxes underneath.
          const partCenter = (match: (name: string) => boolean) => {
            const b = new THREE.Box3();
            m.traverse((o) => {
              const mesh = o as InstanceType<typeof THREE.Mesh>;
              const mat = mesh.material as { name?: string } | undefined;
              if (mesh.isMesh && mat?.name && match(mat.name))
                b.expandByObject(mesh);
            });
            return b.isEmpty() ? null : b.getCenter(new THREE.Vector3());
          };
          const bx = new THREE.Box3().setFromObject(m);
          const c0 = bx.getCenter(new THREE.Vector3());
          const k = SAT_SIZE / bx.getSize(new THREE.Vector3()).length();
          const gmi = partCenter((n) => n === "spinningdish-top");
          const dpr = partCenter((n) => /^Silver-sm-bottombox-\d$/.test(n));
          const pivot = new THREE.Group();
          m.position.copy(c0).negate();
          pivot.add(m);
          if (dpr)
            pivot.quaternion.setFromUnitVectors(
              dpr.clone().sub(c0).normalize(),
              new THREE.Vector3(0, 0, 1),
            );
          pivot.scale.setScalar(k);
          sat.add(pivot);
          const toSat = (p: V3) =>
            p
              .clone()
              .sub(c0)
              .applyQuaternion(pivot.quaternion)
              .multiplyScalar(k);
          if (gmi) anchors.gmi.position.copy(toSat(gmi));
          if (dpr) anchors.dpr.position.copy(toSat(dpr));
          modelReady = true;
          gl.compile(scene, cam); // build every shader now, not mid-scroll
        })
        .catch(() => {
          // No model: a plain white body with two panels.
          const white = own(new THREE.MeshLambertMaterial({ color: 0xffffff }));
          const panel = own(new THREE.MeshLambertMaterial({ color: 0x2b3a67 }));
          sat.add(
            new THREE.Mesh(
              own(new THREE.BoxGeometry(0.01, 0.01, 0.016)),
              white,
            ),
          );
          for (const s of [-1, 1]) {
            const w = new THREE.Mesh(
              own(new THREE.BoxGeometry(0.026, 0.0005, 0.009)),
              panel,
            );
            w.position.x = s * 0.018;
            sat.add(w);
          }
          anchors.gmi.position.set(0, 0, -0.008);
          anchors.dpr.position.set(0, 0, 0.008);
          modelReady = true;
        });

      // Study sites: onset-coloured dots in an ink ring, with a name tag, shown in step 3.
      const ringGeo = own(new THREE.RingGeometry(0.0032, 0.0048, 40));
      const dotGeo = own(new THREE.CircleGeometry(0.0032, 32));
      const siteMarks = live.current.sites.map((s) => {
        const g = new THREE.Group();
        g.position.set(...latLonToXyz(s.lat, s.lon, 1.0018));
        g.lookAt(0, 0, 0);
        g.rotateY(Math.PI);
        const mat = own(
          new THREE.MeshBasicMaterial({
            color: s.color,
            transparent: true,
            depthWrite: false,
          }),
        );
        const ringMat = own(
          new THREE.MeshBasicMaterial({
            color: 0x111111,
            transparent: true,
            depthWrite: false,
          }),
        );
        g.add(new THREE.Mesh(dotGeo, mat), new THREE.Mesh(ringGeo, ringMat));
        const d = document.createElement("div");
        d.className =
          "whitespace-nowrap bg-white/90 px-2 py-0.5 text-[12px] font-semibold text-fg shadow-sm";
        d.style.translate = s.labelLeft
          ? "calc(-50% - 12px) 0"
          : "calc(50% + 12px) 0";
        const label = new CSS2DObject(d);
        g.add(label);
        scene.add(g);
        return { mat, ringMat, d, label };
      });

      // Camera keyframes [position, look-at].
      const satAt = (theta: number) => trackAt(theta, SAT_R);
      const sA = satAt(TRACK_FROM);
      const upA = sA.clone().normalize();
      const offset = (base: V3, e: number, n: number, u: number) =>
        base
          .clone()
          .addScaledVector(east, e)
          .addScaledVector(north, n)
          .addScaledVector(p0, u);
      const KEYS = [
        {
          pos: offset(sA, 0.07, -0.06, 0.02),
          look: offset(sA, -0.012, 0, -0.005),
        },
        { pos: offset(p0, -0.12, -0.8, 0.62), look: offset(p0, 0, 0.03, 0) },
        { pos: offset(p0, 0.02, -0.2, 0.36), look: offset(p0, 0, -0.03, 0) },
      ];
      const ease = (x: number) => x * x * (3 - 2 * x);
      const pos = new THREE.Vector3();
      const look = new THREE.Vector3();
      const satPos = new THREE.Vector3();
      const seg = (p: number, a: number, b: number) =>
        ease(Math.min(1, Math.max(0, (p - a) / (b - a))));

      const place = (p: number, now: number) => {
        const t = Math.min(1, Math.max(0, p)) * (KEYS.length - 1);
        const i = Math.min(KEYS.length - 2, Math.floor(t));
        const f = ease(t - i);
        const a = KEYS[i] as (typeof KEYS)[number];
        const b = KEYS[i + 1] as (typeof KEYS)[number];
        pos.lerpVectors(a.pos, b.pos, f);
        look.lerpVectors(a.look, b.look, f);
        cam.position.copy(pos);
        cam.up.copy(upA);
        cam.lookAt(look);
        sun.position.copy(offset(p0, -2, -1, 3));

        // The satellite flies along its track during step 2.
        const theta = TRACK_FROM + (TRACK_TO - TRACK_FROM) * seg(p, 0.3, 0.8);
        satPos.copy(satAt(theta));
        sat.position.copy(satPos);
        sat.up.copy(along);
        sat.lookAt(0, 0, 0);
        // Grow it a little as the camera pulls away so it stays readable (illustration).
        sat.scale.setScalar(
          Math.min(2.2, Math.max(1, (pos.distanceTo(satPos) / 0.1) * 0.25)),
        );

        // Radar fan and its sweeping scan line.
        const gL = trackAt(theta).addScaledVector(normal, SWATH);
        const gR = trackAt(theta).addScaledVector(normal, -SWATH);
        const fp = fanGeo.attributes.position as InstanceType<
          typeof THREE.BufferAttribute
        >;
        fp.setXYZ(0, satPos.x, satPos.y, satPos.z);
        fp.setXYZ(1, gL.x, gL.y, gL.z);
        fp.setXYZ(2, gR.x, gR.y, gR.z);
        fp.needsUpdate = true;
        fanGeo.computeBoundingSphere();
        // Radar sweep: the only motion the scene makes on its own, so reduced motion stops it.
        const s = calm ? 0 : Math.sin(now / 700);
        const gS = trackAt(theta).addScaledVector(normal, SWATH * s);
        const sp = scanGeo.attributes.position as InstanceType<
          typeof THREE.BufferAttribute
        >;
        sp.setXYZ(0, satPos.x, satPos.y, satPos.z);
        sp.setXYZ(1, gS.x, gS.y, gS.z);
        sp.needsUpdate = true;
        scanGeo.computeBoundingSphere();
        maskRain(theta);

        const labelsOn = modelReady && p < 0.25;
        gmiLabel.visible = labelsOn;
        dprLabel.visible = labelsOn;
        const sitesOn = seg(p, 0.7, 0.92);
        for (const m of siteMarks) {
          m.mat.opacity = sitesOn;
          m.ringMat.opacity = sitesOn;
          m.label.visible = sitesOn > 0.5;
        }
      };

      const resize = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        gl.setSize(w, h, false);
        css.setSize(w, h);
        cam.aspect = w / h;
        cam.fov = w < h ? 48 : 30;
        // Portrait: the text card covers the lower part, so lift the picture above it
        // and keep both instrument labels on the left, where there is room.
        if (w < h) cam.setViewOffset(w, h, 0, h * 0.16, w, h);
        else cam.clearViewOffset();
        gmiTag.style.translate =
          w < h ? "calc(-50% - 28px) -18px" : "calc(50% + 28px) -14px";
        cam.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      let onScreen = true;
      const io = new IntersectionObserver(([e]) => {
        onScreen = !!e?.isIntersecting;
      });
      io.observe(el);
      // Glide toward the scroll position instead of jumping with each wheel step.
      let shownP = progress.current ?? 0;
      let last = performance.now();
      gl.setAnimationLoop((now) => {
        if (!onScreen || document.hidden) return;
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        shownP += ((progress.current ?? 0) - shownP) * (1 - Math.exp(-dt * 7));
        const p = shownP;
        place(p, now);
        // Write label text only when it changes: a DOM write every frame forces layout.
        const { gmi, dpr } = live.current.labels;
        if (gmiTag.textContent !== gmi) gmiTag.textContent = gmi;
        if (dprTag.textContent !== dpr) dprTag.textContent = dpr;
        live.current.sites.forEach((s, i) => {
          const m = siteMarks[i];
          if (m && m.d.textContent !== s.label) m.d.textContent = s.label;
        });
        gl.render(scene, cam);
        css.render(scene, cam);
      });

      stop = () => {
        gl.setAnimationLoop(null);
        ro.disconnect();
        io.disconnect();
        scene.traverse((o) => {
          const m = o as {
            geometry?: { dispose(): void };
            material?: { dispose(): void };
          };
          m.geometry?.dispose();
          m.material?.dispose();
        });
        for (const x of owned) x.dispose();
        gl.dispose();
        gl.forceContextLoss();
        gl.domElement.remove();
        css.domElement.remove();
      };
    };
    // Start when the reader nears the scene, or ~3 s after the page has loaded, whichever is
    // first: the hero (video, fonts) loads uncontested and the scene is usually ready in time.
    let started = false;
    let timer = 0;
    const go = () => {
      if (started) return;
      started = true;
      gate.disconnect();
      clearTimeout(timer);
      start().catch(() => setFailed(true));
    };
    const gate = new IntersectionObserver(([e]) => e?.isIntersecting && go(), {
      rootMargin: "50% 0px",
    });
    gate.observe(el);
    const later = () => {
      timer = window.setTimeout(go, 3000);
    };
    if (document.readyState === "complete") later();
    else addEventListener("load", later, { once: true });
    return () => {
      gate.disconnect();
      clearTimeout(timer);
      removeEventListener("load", later);
      cancelled = true;
      stop();
    };
  }, [lite, progress]);

  return (
    <div
      ref={stage}
      role="img"
      aria-label={ariaLabel}
      className={`relative overflow-hidden ${className ?? ""}`}
    >
      {failed && <p className="p-6 text-[15px]">{noWebgl}</p>}
    </div>
  );
}
