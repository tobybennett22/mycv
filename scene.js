import * as THREE from 'three';

const MAX_PIXEL_RATIO = 1.75;

export function createSpaceScene(canvas) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: window.devicePixelRatio < 2,
    alpha: false,
    powerPreference: 'high-performance',
  });

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let running = true;
  let frameId = 0;
  let moon;

  renderer.outputEncoding = THREE.sRGBEncoding;
  camera.position.set(-2, 0, 28);

  const pointLight = new THREE.PointLight(0xffffff, 1.15);
  pointLight.position.set(8, 6, 10);
  const ambientLight = new THREE.AmbientLight(0x9bb4d0, 0.55);
  scene.add(pointLight, ambientLight);

  const starCount = window.innerWidth < 768 ? 400 : 900;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    starPositions[i * 3] = THREE.MathUtils.randFloatSpread(180);
    starPositions[i * 3 + 1] = THREE.MathUtils.randFloatSpread(180);
    starPositions[i * 3 + 2] = THREE.MathUtils.randFloatSpread(180);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, sizeAttenuation: true })
  );
  scene.add(stars);

  const moonMaterial = new THREE.MeshStandardMaterial({ color: 0xcfd5de, roughness: 0.95, metalness: 0.02 });
  moon = new THREE.Mesh(new THREE.SphereGeometry(4.2, 48, 48), moonMaterial);
  function placeMoon() {
    if (window.innerWidth < 768) {
      moon.position.set(0.4, 3.6, 4);
    } else {
      moon.position.set(8, 1.5, 8);
    }
  }

  placeMoon();
  scene.add(moon);

  function applyRendererSize() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  function loadTexture(url) {
    return new Promise((resolve, reject) => {
      new THREE.TextureLoader().load(url, resolve, undefined, reject);
    });
  }

  async function loadTextures() {
    const [space, moonMap, normalMap] = await Promise.allSettled([
      loadTexture('/textures/space.jpg'),
      loadTexture('/textures/moon.jpg'),
      loadTexture('/textures/normal.jpg'),
    ]);

    if (space.status === 'fulfilled') {
      space.value.encoding = THREE.sRGBEncoding;
      scene.background = space.value;
    } else {
      scene.background = new THREE.Color(0x050814);
    }

    if (moonMap.status === 'fulfilled') {
      moonMap.value.encoding = THREE.sRGBEncoding;
      moonMaterial.map = moonMap.value;
    }
    if (normalMap.status === 'fulfilled') {
      moonMaterial.normalMap = normalMap.value;
    }
    moonMaterial.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function updateCameraFromScroll() {
    const t = document.body.getBoundingClientRect().top;
    camera.position.z = 28 + t * -0.01;
    camera.position.x = -2 + t * -0.0002;
  }

  function renderFrame() {
    if (!reducedMotion.matches) {
      moon.rotation.y += 0.0018;
      stars.rotation.y += 0.00015;
    }
    updateCameraFromScroll();
    renderer.render(scene, camera);
  }

  function loop() {
    if (!running) return;
    frameId = requestAnimationFrame(loop);
    renderFrame();
  }

  function start() {
    if (running && frameId) return;
    running = true;
    if (reducedMotion.matches) {
      renderFrame();
      return;
    }
    loop();
  }

  function stop() {
    running = false;
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
  }

  applyRendererSize();
  renderer.render(scene, camera);
  loadTextures();
  start();

  window.addEventListener('resize', () => {
    applyRendererSize();
    placeMoon();
    renderer.render(scene, camera);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  reducedMotion.addEventListener('change', () => {
    stop();
    start();
  });

  window.addEventListener(
    'scroll',
    () => {
      if (reducedMotion.matches || document.hidden) {
        updateCameraFromScroll();
        renderer.render(scene, camera);
      }
    },
    { passive: true }
  );

  return { start, stop };
}
