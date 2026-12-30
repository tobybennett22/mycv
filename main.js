import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Setup Scene & Camera

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector('#bg'),
  antialias: true,
});

renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
camera.position.setZ(30);
camera.position.setX(-3);

renderer.render(scene, camera);

// Torus

const geometry = new THREE.TorusGeometry(10, 3, 16, 100);
const material = new THREE.MeshStandardMaterial({ color: 0xff6347 });
const torus = new THREE.Mesh(geometry, material);

scene.add(torus);

// Lights

const pointLight = new THREE.PointLight(0xffffff, 1.2);
pointLight.position.set(5, 5, 5);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
scene.add(pointLight, ambientLight);

// Helpers

const lightHelper = new THREE.PointLightHelper(pointLight);
const gridHelper = new THREE.GridHelper(200, 50);
scene.add(lightHelper, gridHelper);

const controls = new OrbitControls(camera, renderer.domElement);

function addStar() {
  const starGeometry = new THREE.SphereGeometry(0.25, 24, 24);
  const starMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const star = new THREE.Mesh(starGeometry, starMaterial);

  const [x, y, z] = Array(3)
    .fill()
    .map(() => THREE.MathUtils.randFloatSpread(100));

  star.position.set(x, y, z);
  scene.add(star);
}

Array(200).fill().forEach(addStar);

// Texture Loader
const textureLoader = new THREE.TextureLoader();
textureLoader.setCrossOrigin('anonymous');

// Verified fallback URLs
const defaultUrls = {
  space: 'https://firebasestorage.googleapis.com/v0/b/my-business-1350.appspot.com/o/space.jpg?alt=media&token=24924541-6add-4f01-9f9f-c085d75ff6ca',
  jeff: 'https://firebasestorage.googleapis.com/v0/b/my-business-1350.appspot.com/o/image.png?alt=media&token=4b8e3c33-f666-40b1-9af3-e46e88a521cb',
  moon: 'https://firebasestorage.googleapis.com/v0/b/my-business-1350.appspot.com/o/moon.jpg?alt=media&token=0562c626-4680-49b7-99ec-e546e742d0de',
  normal: 'https://firebasestorage.googleapis.com/v0/b/my-business-1350.appspot.com/o/normal.jpg?alt=media&token=7d5cabcc-f432-425a-915d-867bfba90dde',
};

// Avatar
const jeffMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
const jeff = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), jeffMaterial);
scene.add(jeff);

// Moon
const moonMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
const moon = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 32), moonMaterial);
scene.add(moon);

moon.position.z = 30;
moon.position.setX(-10);

jeff.position.z = -5;
jeff.position.x = 2;

function applyTexture(url, onLoaded, onError) {
  textureLoader.load(
    url,
    (tex) => {
      tex.needsUpdate = true;
      if (onLoaded) onLoaded(tex);
    },
    undefined,
    (err) => {
      console.error(`[Texture Error] URL: ${url}`, err);
      if (onError) onError(err);
    }
  );
}

// Initial default apply
applyTexture(defaultUrls.space, (tex) => { scene.background = tex; });
applyTexture(defaultUrls.jeff, (tex) => {
  jeffMaterial.map = tex;
  jeffMaterial.needsUpdate = true;
});
applyTexture(defaultUrls.moon, (tex) => {
  moonMaterial.map = tex;
  moonMaterial.needsUpdate = true;
});
applyTexture(defaultUrls.normal, (tex) => {
  moonMaterial.normalMap = tex;
  moonMaterial.needsUpdate = true;
});

// Dynamic Query to Firestore assets collection
const FIRESTORE_API_URL = 'https://firestore.googleapis.com/v1/projects/my-business-1350/databases/(default)/documents/assets';

async function fetchAndApplyFirestoreTextures() {
  try {
    console.log('[Firestore] Fetching asset records from Firestore REST API...');
    const response = await fetch(FIRESTORE_API_URL);
    if (!response.ok) {
      throw new Error(`Firestore response not ok: ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    console.log('[Firestore] Retrieved collection documents:', data);

    if (data.documents && Array.isArray(data.documents)) {
      data.documents.forEach((doc) => {
        const id = doc.name.split('/').pop();
        const url = doc.fields && doc.fields.url && doc.fields.url.stringValue;
        if (url) {
          console.log(`[Firestore] Applying texture for "${id}":`, url);
          if (id === 'space') {
            applyTexture(url, (tex) => { scene.background = tex; });
          } else if (id === 'jeff') {
            applyTexture(url, (tex) => {
              jeffMaterial.map = tex;
              jeffMaterial.needsUpdate = true;
            });
          } else if (id === 'moon') {
            applyTexture(url, (tex) => {
              moonMaterial.map = tex;
              moonMaterial.needsUpdate = true;
            });
          } else if (id === 'normal') {
            applyTexture(url, (tex) => {
              moonMaterial.normalMap = tex;
              moonMaterial.needsUpdate = true;
            });
          }
        }
      });
    }
  } catch (err) {
    console.warn('[Firestore] Error retrieving collection, using defaults:', err);
  }
}

fetchAndApplyFirestoreTextures();

// Dynamic Query to Firestore projects collection
const FIRESTORE_PROJECTS_URL = 'https://firestore.googleapis.com/v1/projects/my-business-1350/databases/(default)/documents/projects';

function parseFirestoreDoc(doc) {
  const fields = doc.fields || {};
  const parseVal = (val) => {
    if (!val) return null;
    if (val.stringValue !== undefined) return val.stringValue;
    if (val.integerValue !== undefined) return parseInt(val.integerValue, 10);
    if (val.doubleValue !== undefined) return parseFloat(val.doubleValue);
    if (val.booleanValue !== undefined) return val.booleanValue;
    if (val.arrayValue && val.arrayValue.values) {
      return val.arrayValue.values.map(parseVal);
    }
    return null;
  };

  const res = { id: doc.name.split('/').pop() };
  for (const [k, v] of Object.entries(fields)) {
    res[k] = parseVal(v);
  }
  return res;
}

async function fetchAndRenderProjects() {
  const container = document.getElementById('projects-container');
  if (!container) return;

  try {
    const response = await fetch(FIRESTORE_PROJECTS_URL);
    if (!response.ok) throw new Error(`Firestore response: ${response.status} ${response.statusText}`);
    const data = await response.json();

    if (!data.documents || !data.documents.length) {
      container.innerHTML = '<p style="color: #b0bec5;">No projects found in database.</p>';
      return;
    }

    const projects = data.documents
      .map(parseFirestoreDoc)
      .filter(p => p.visible !== false);

    projects.sort((a, b) => (a.order || 99) - (b.order || 99));

    if (projects.length === 0) {
      container.innerHTML = '<p style="color: #b0bec5;">No active projects are currently published.</p>';
      return;
    }

    container.innerHTML = projects.map(proj => {
      const isAppHosting = (proj.liveUrl && proj.liveUrl.includes('.hosted.app')) || Boolean(proj.appHostedUrl);
      const isWebHosting = (proj.liveUrl && proj.liveUrl.includes('.web.app')) || Boolean(proj.customDomain);
      const hasBoth = Boolean(proj.liveUrl && proj.appHostedUrl);

      let hostingBadge = '';
      if (hasBoth) {
        hostingBadge = `
          <span class="hosting-badge web-hosting" title="Served via Firebase Web Hosting">🌐 Web Hosting</span>
          <span class="hosting-badge app-hosting" title="Built with Firebase App Hosting">⚡ App Hosting</span>
        `;
      } else if (isAppHosting) {
        hostingBadge = `<span class="hosting-badge app-hosting" title="Built with Firebase App Hosting">⚡ App Hosting</span>`;
      } else if (isWebHosting) {
        hostingBadge = `<span class="hosting-badge web-hosting" title="Served via Firebase Web Hosting">🌐 Web Hosting</span>`;
      }

      const techStackHtml = Array.isArray(proj.techStack) ? proj.techStack.map(tech => `<span class="tech-tag">${tech}</span>`).join('') : '';
      
      let actionButtons = '';
      if (hasBoth) {
        actionButtons += `<a href="${proj.liveUrl}" target="_blank" rel="noopener noreferrer" class="btn-link btn-primary">🌐 Web App (.web.app)</a>`;
        actionButtons += `<a href="${proj.appHostedUrl}" target="_blank" rel="noopener noreferrer" class="btn-link btn-purple">⚡ App Hosted Tool</a>`;
      } else if (proj.liveUrl) {
        const btnText = isAppHosting ? '⚡ App Hosted' : (isWebHosting ? '🌐 Web App' : '🚀 Live Demo');
        actionButtons += `<a href="${proj.liveUrl}" target="_blank" rel="noopener noreferrer" class="btn-link btn-primary">${btnText}</a>`;
      }

      if (proj.customDomain) {
        actionButtons += `<a href="${proj.customDomain}" target="_blank" rel="noopener noreferrer" class="btn-link btn-teal">✨ Production Domain</a>`;
      }

      if (proj.githubUrl) {
        actionButtons += `<a href="${proj.githubUrl}" target="_blank" rel="noopener noreferrer" class="btn-link btn-secondary">📂 GitHub</a>`;
      }
      
      const aiBoxHtml = proj.aiAnalysis ? `
        <div class="ai-insight-box">
          <strong>🧠 AI Architecture &amp; Impact Analysis:</strong>
          ${proj.aiAnalysis}
        </div>
      ` : '';

      return `
        <article class="project-card">
          <div>
            <div class="project-meta-row">
              <span class="project-category">${proj.category || 'Project'}</span>
              <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
                ${hostingBadge}
                <span class="project-duration">⏱️ ${proj.duration || 'Ongoing'}</span>
              </div>
            </div>
            <h3 class="project-title">${proj.title}</h3>
            <p class="project-tagline">${proj.description || proj.tagline || ''}</p>
            ${aiBoxHtml}
            <div class="tech-tags">
              ${techStackHtml}
            </div>
          </div>
          <div class="project-actions">
            ${actionButtons}
          </div>
        </article>
      `;
    }).join('');
  } catch (err) {
    console.warn('[Firestore] Could not load projects dynamically:', err);
    container.innerHTML = '<p style="color: #ef5350;">Failed to load live project data from Firestore.</p>';
  }
}

fetchAndRenderProjects();

// Secret Admin Access (Ctrl+Shift+A or Cmd+Shift+A)
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
    window.location.href = '/admin.html';
  }
});



// Scroll Animation

function moveCamera() {
  const t = document.body.getBoundingClientRect().top;
  moon.rotation.x += 0.05;
  moon.rotation.y += 0.075;
  moon.rotation.z += 0.05;

  jeff.rotation.y += 0.01;
  jeff.rotation.z += 0.01;

  camera.position.z = t * -0.01;
  camera.position.x = t * -0.0002;
  camera.rotation.y = t * -0.0002;
}

document.body.onscroll = moveCamera;
moveCamera();

// Animation Loop

function animate() {
  requestAnimationFrame(animate);

  torus.rotation.x += 0.01;
  torus.rotation.y += 0.005;
  torus.rotation.z += 0.01;

  moon.rotation.x += 0.005;

  renderer.render(scene, camera);
}

animate();

// Window Resize Handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
});

