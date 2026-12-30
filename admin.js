import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
} from 'firebase/firestore';
import { firebaseConfig, isAdminEmail } from './config.js';
import { escapeHtml, safeUrl } from './lib.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

let projectsCache = [];

const authView = document.getElementById('auth-view');
const deniedView = document.getElementById('denied-view');
const adminView = document.getElementById('admin-view');
const userPanel = document.getElementById('user-panel');
const authError = document.getElementById('auth-error');

function show(el, visible, display = 'block') {
  el.hidden = !visible;
  el.style.display = visible ? display : 'none';
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

function setAuthError(message) {
  authError.hidden = !message;
  authError.textContent = message || '';
}

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    show(authView, true, 'flex');
    show(deniedView, false, 'flex');
    show(adminView, false);
    show(userPanel, false, 'flex');
    return;
  }

  const allowed = user.emailVerified && isAdminEmail(user.email);
  document.getElementById('user-photo').src = user.photoURL || '/favicon.svg';
  document.getElementById('user-photo').alt = user.displayName ? `${user.displayName} profile photo` : 'Signed-in profile photo';
  document.getElementById('user-name').textContent = user.displayName || user.email;
  show(userPanel, true, 'flex');
  show(authView, false, 'flex');

  if (!allowed) {
    show(deniedView, true, 'flex');
    show(adminView, false);
    return;
  }

  show(deniedView, false, 'flex');
  show(adminView, true);
  await loadProjects();
});

document.getElementById('google-login-btn').addEventListener('click', async () => {
  setAuthError('');
  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    console.error('Login error:', err);
    setAuthError(err.message);
  }
});

document.getElementById('logout-btn').addEventListener('click', () => signOut(auth));
document.getElementById('denied-logout-btn').addEventListener('click', () => signOut(auth));

async function loadProjects() {
  const container = document.getElementById('projects-list');
  try {
    const querySnapshot = await getDocs(collection(db, 'projects'));
    projectsCache = [];
    querySnapshot.forEach((docSnap) => {
      projectsCache.push({ id: docSnap.id, ...docSnap.data() });
    });
    projectsCache.sort((a, b) => (a.order || 99) - (b.order || 99));

    if (!projectsCache.length) {
      container.innerHTML = '<p class="muted pad">No projects found in database.</p>';
      return;
    }
    renderProjectsTable();
  } catch (err) {
    console.error('Error loading projects:', err);
    container.innerHTML = `<p class="auth-error pad">Failed to load projects: ${escapeHtml(err.message)}</p>`;
  }
}

function renderProjectsTable() {
  const container = document.getElementById('projects-list');
  container.innerHTML = projectsCache.map((proj) => {
    const isVisible = proj.visible !== false;
    const liveUrl = safeUrl(proj.liveUrl);
    const githubUrl = safeUrl(proj.githubUrl);
    const liveBadge = liveUrl
      ? `<a href="${escapeHtml(liveUrl)}" target="_blank" rel="noopener noreferrer" class="link-badge">Live app</a>`
      : '<span class="muted">None</span>';
    const gitBadge = githubUrl
      ? `<a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer" class="link-badge">GitHub</a>`
      : '<span class="muted">None</span>';

    return `
      <div class="project-row" data-id="${escapeHtml(proj.id)}">
        <div>
          <label>
            <input type="checkbox" class="vis-toggle" data-id="${escapeHtml(proj.id)}" ${isVisible ? 'checked' : ''} />
            <span class="sr-only">Visible</span>
          </label>
        </div>
        <div class="project-title-cell">
          <strong>${escapeHtml(proj.title || proj.id)}</strong>
          <span>${escapeHtml(proj.category || 'General')}</span>
        </div>
        <div>${escapeHtml(proj.duration || '—')}</div>
        <div>${liveBadge}</div>
        <div>${gitBadge}</div>
        <div class="actions-group">
          <button class="btn btn-secondary edit-btn" data-id="${escapeHtml(proj.id)}" type="button">Edit</button>
          <button class="btn btn-danger del-btn" data-id="${escapeHtml(proj.id)}" type="button">Delete</button>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.vis-toggle').forEach((chk) => {
    chk.addEventListener('change', async (event) => {
      const docId = event.target.getAttribute('data-id');
      const isVis = event.target.checked;
      try {
        await updateDoc(doc(db, 'projects', docId), { visible: isVis });
        showToast(`Visibility updated for ${docId}`);
      } catch (err) {
        alert(`Error updating visibility: ${err.message}`);
        event.target.checked = !isVis;
      }
    });
  });

  container.querySelectorAll('.edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const proj = projectsCache.find((item) => item.id === btn.getAttribute('data-id'));
      if (proj) openEditModal(proj);
    });
  });

  container.querySelectorAll('.del-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const docId = btn.getAttribute('data-id');
      if (!confirm(`Delete project "${docId}"?`)) return;
      try {
        await deleteDoc(doc(db, 'projects', docId));
        showToast('Project deleted');
        loadProjects();
      } catch (err) {
        alert(`Error deleting: ${err.message}`);
      }
    });
  });
}

const modal = document.getElementById('edit-modal');
const form = document.getElementById('project-form');

function openEditModal(proj = null) {
  if (proj) {
    document.getElementById('modal-title').textContent = 'Edit project';
    document.getElementById('project-id').value = proj.id;
    document.getElementById('form-title').value = proj.title || '';
    document.getElementById('form-category').value = proj.category || '';
    document.getElementById('form-duration').value = proj.duration || '';
    document.getElementById('form-live-url').value = proj.liveUrl || '';
    document.getElementById('form-github-url').value = proj.githubUrl || '';
    document.getElementById('form-tech-stack').value = Array.isArray(proj.techStack) ? proj.techStack.join(', ') : (proj.techStack || '');
    document.getElementById('form-description').value = proj.description || proj.tagline || '';
    document.getElementById('form-ai-analysis').value = proj.aiAnalysis || '';
    document.getElementById('form-visible').checked = proj.visible !== false;
  } else {
    document.getElementById('modal-title').textContent = 'Add project';
    form.reset();
    document.getElementById('project-id').value = '';
    document.getElementById('form-visible').checked = true;
  }
  modal.hidden = false;
  modal.style.display = 'flex';
}

function closeModal() {
  modal.hidden = true;
  modal.style.display = 'none';
}

document.getElementById('add-project-btn').addEventListener('click', () => openEditModal());
document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  let docId = document.getElementById('project-id').value;
  const title = document.getElementById('form-title').value.trim();
  if (!docId) {
    docId = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  const liveUrl = document.getElementById('form-live-url').value.trim();
  const githubUrl = document.getElementById('form-github-url').value.trim();
  if ((liveUrl && !safeUrl(liveUrl)) || (githubUrl && !safeUrl(githubUrl))) {
    alert('Live and GitHub URLs must start with http:// or https://');
    return;
  }

  const projectData = {
    title,
    category: document.getElementById('form-category').value.trim(),
    duration: document.getElementById('form-duration').value.trim(),
    liveUrl,
    githubUrl,
    techStack: document.getElementById('form-tech-stack').value.split(',').map((item) => item.trim()).filter(Boolean),
    description: document.getElementById('form-description').value.trim(),
    aiAnalysis: document.getElementById('form-ai-analysis').value.trim(),
    visible: document.getElementById('form-visible').checked,
    order: 99,
  };

  try {
    await setDoc(doc(db, 'projects', docId), projectData, { merge: true });
    closeModal();
    showToast('Project saved.');
    loadProjects();
  } catch (err) {
    console.error('Save error:', err);
    alert(`Failed to save project: ${err.message}`);
  }
});
