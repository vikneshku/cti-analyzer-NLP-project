import { useEffect, useRef } from "react";
import * as THREE from "three";

// Full-screen animated background modelled on the reference image: a large, dark Earth cropped
// into the lower-left of the screen with glowing night-side city lights, and a field of round
// stars. Everything is generated procedurally on <canvas> (no external image to download).
// If WebGL is unavailable, the component silently renders nothing (the CSS gradients in
// Layout.tsx still provide a dark space backdrop), so it can never break the app.

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeEarthTextures() {
  const w = 2048;
  const h = 1024;
  const day = document.createElement("canvas");
  day.width = w;
  day.height = h;
  const ctx = day.getContext("2d")!;

  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  ocean.addColorStop(0, "#0a2a52");
  ocean.addColorStop(0.5, "#0d4a82");
  ocean.addColorStop(1, "#0a2a52");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry32(11);
  const land: { x: number; y: number; rx: number; ry: number; rot: number }[] = [];
  for (let i = 0; i < 70; i += 1) {
    land.push({ x: rand() * w, y: 120 + rand() * (h - 240), rx: 40 + rand() * 150, ry: 25 + rand() * 80, rot: rand() * Math.PI });
  }
  ctx.fillStyle = "#3b6b3a";
  for (const l of land) {
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, l.rx, l.ry, l.rot, 0, Math.PI * 2);
    ctx.fill();
    for (let j = 0; j < 6; j += 1) {
      ctx.beginPath();
      ctx.ellipse(l.x + (rand() - 0.5) * l.rx * 1.8, l.y + (rand() - 0.5) * l.ry * 1.8, l.rx * 0.28 * rand(), l.ry * 0.28 * rand(), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // some brown/orange desert tones like the reference image's lower-right edge
  ctx.fillStyle = "#9a5a2e";
  for (let i = 0; i < 18; i += 1) {
    const l = land[Math.floor(rand() * land.length)];
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, l.rx * 0.5, l.ry * 0.5, l.rot, 0, Math.PI * 2);
    ctx.fill();
  }
  // soft clouds
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 120; i += 1) {
    ctx.beginPath();
    ctx.ellipse(rand() * w, rand() * h, 30 + rand() * 120, 8 + rand() * 30, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // City lights: bright warm dots clustered on the land blobs (emissive map)
  const lights = document.createElement("canvas");
  lights.width = w;
  lights.height = h;
  const lctx = lights.getContext("2d")!;
  lctx.fillStyle = "#000";
  lctx.fillRect(0, 0, w, h);
  for (const l of land) {
    const count = Math.floor(30 + l.rx * 0.9);
    for (let i = 0; i < count; i += 1) {
      const ang = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand());
      const px = l.x + Math.cos(ang) * l.rx * rr;
      const py = l.y + Math.sin(ang) * l.ry * rr;
      const size = 0.8 + rand() * 2.2;
      lctx.fillStyle = rand() > 0.35 ? "rgba(255,205,110,0.95)" : "rgba(255,240,200,0.95)";
      lctx.beginPath();
      lctx.arc(px, py, size, 0, Math.PI * 2);
      lctx.fill();
    }
  }

  const dayTex = new THREE.CanvasTexture(day);
  dayTex.colorSpace = THREE.SRGBColorSpace;
  const lightTex = new THREE.CanvasTexture(lights);
  lightTex.colorSpace = THREE.SRGBColorSpace;
  return { dayTex, lightTex };
}

function makeRoundStarTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(210,235,255,0.85)");
  g.addColorStop(1, "rgba(180,220,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function makeStars(count: number, radius: number, tex: THREE.Texture) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const r = radius * (0.55 + Math.random() * 0.45);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    map: tex,
    color: 0xffffff,
    size: 1.6,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geometry, material);
}

export default function StarfieldEarth({ className }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch (e) {
      console.warn("[StarfieldEarth] WebGL unavailable, using CSS background only.", e);
      return;
    }

    const width = () => Math.max(mount.clientWidth, 1);
    const height = () => Math.max(mount.clientHeight, 1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(width(), height());
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width() / height(), 0.1, 500);
    camera.position.set(0, 0, 6);

    const starTex = makeRoundStarTexture();
    const stars = makeStars(2200, 90, starTex);
    scene.add(stars);

    const { dayTex, lightTex } = makeEarthTextures();
    const earthGeo = new THREE.SphereGeometry(3.2, 96, 96);
    const earthMat = new THREE.MeshStandardMaterial({
      map: dayTex,
      emissiveMap: lightTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 1.15,
      roughness: 0.9,
      metalness: 0.0,
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    // Cropped into the lower-left like the reference image.
    earth.position.set(-3.4, -2.3, 0);
    earth.rotation.z = 0.35;
    scene.add(earth);

    const glowGeo = new THREE.SphereGeometry(3.32, 64, 64);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x4fc3ff, transparent: true, opacity: 0.13, side: THREE.BackSide, depthWrite: false });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.copy(earth.position);
    scene.add(glow);

    scene.add(new THREE.AmbientLight(0x6070a0, 0.25));
    const sun = new THREE.DirectionalLight(0xfff0dd, 1.5);
    sun.position.set(6, 3, 4); // lights the right/upper edge of Earth; left side stays dark with city lights
    scene.add(sun);

    let frameId = 0;
    let running = true;
    const clock = new THREE.Clock();

    const animate = () => {
      if (!running) return;
      const t = clock.getElapsedTime();
      earth.rotation.y = t * 0.035;
      glow.rotation.y = earth.rotation.y;
      stars.rotation.y = t * 0.004;
      stars.rotation.x = Math.sin(t * 0.05) * 0.02;
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      camera.aspect = width() / height();
      camera.updateProjectionMatrix();
      renderer.setSize(width(), height());
    };
    const handleVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(frameId);
      } else if (!running) {
        running = true;
        animate();
      }
    };
    window.addEventListener("resize", handleResize);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      earthGeo.dispose();
      earthMat.dispose();
      dayTex.dispose();
      lightTex.dispose();
      glowGeo.dispose();
      glowMat.dispose();
      starTex.dispose();
      stars.geometry.dispose();
      (stars.material as THREE.Material).dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} className={className} />;
}
