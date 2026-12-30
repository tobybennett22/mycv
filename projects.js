import { FIRESTORE_PROJECTS_URL } from './config.js';
import { escapeHtml, parseFirestoreDoc, safeUrl } from './lib.js';

// Verified public URLs supplied for featured work. Confirm role and copy before relying on them.
export const FEATURED_FALLBACKS = [
  {
    id: 'vicocaregroup',
    title: 'VICO Care & Wellbeing',
    category: 'Healthcare web',
    description:
      'Public care and wellbeing website. TODO: confirm your role and replace this summary.',
    liveUrl: 'https://vicocaregroup.co.uk',
    customDomain: 'https://vicocaregroup.co.uk',
    featured: true,
    visible: true,
    order: 1,
  },
  {
    id: 'keep-left',
    title: 'Keep Left',
    category: 'Public awareness',
    description:
      'UK motorway lane-discipline explainer. TODO: confirm your role and replace this summary.',
    liveUrl: 'https://keep-left-6445.apps.grok.bot',
    featured: true,
    visible: true,
    order: 2,
  },
  {
    id: 'bespoke-timber-profiles',
    title: 'Bespoke Timber Profiles',
    category: 'Trade website',
    description:
      'UK timber mouldings and bespoke joinery website. TODO: confirm your role and replace this summary.',
    liveUrl: 'https://bespoketimberprofiles.web.app',
    featured: true,
    visible: true,
    order: 3,
  },
];

export function normalizeProject(proj) {
  return {
    ...proj,
    liveUrl: safeUrl(proj.customDomain) || safeUrl(proj.liveUrl),
    githubUrl: safeUrl(proj.githubUrl),
    appHostedUrl: safeUrl(proj.appHostedUrl),
    customDomain: safeUrl(proj.customDomain),
  };
}

export function mergeProjects(remoteProjects) {
  const visible = (remoteProjects || [])
    .filter((project) => project.visible !== false)
    .map(normalizeProject);

  const seen = new Set(
    visible.flatMap((project) => [project.liveUrl, project.customDomain, project.id].filter(Boolean))
  );

  const extras = FEATURED_FALLBACKS.filter((project) => {
    const url = safeUrl(project.liveUrl);
    return !seen.has(url) && !seen.has(project.id);
  }).map(normalizeProject);

  return [...visible, ...extras].sort((a, b) => (a.order || 99) - (b.order || 99));
}

export function renderProjectCard(proj) {
  const title = escapeHtml(proj.title || 'Untitled project');
  const category = escapeHtml(proj.category || 'Project');
  const description = escapeHtml(proj.description || proj.tagline || '');
  const duration = proj.duration ? `<span class="project-duration">${escapeHtml(proj.duration)}</span>` : '';
  const techStackHtml = Array.isArray(proj.techStack)
    ? proj.techStack.map((tech) => `<span class="tech-tag">${escapeHtml(tech)}</span>`).join('')
    : '';
  const liveUrl = safeUrl(proj.customDomain) || safeUrl(proj.liveUrl);
  const appHostedUrl = safeUrl(proj.appHostedUrl);
  const githubUrl = safeUrl(proj.githubUrl);

  const links = [];
  if (liveUrl) {
    links.push(
      `<a class="btn-link btn-primary" href="${escapeHtml(liveUrl)}" target="_blank" rel="noopener noreferrer">Visit site</a>`
    );
  }
  if (appHostedUrl && appHostedUrl !== liveUrl) {
    links.push(
      `<a class="btn-link btn-secondary" href="${escapeHtml(appHostedUrl)}" target="_blank" rel="noopener noreferrer">App hosted tool</a>`
    );
  }
  if (githubUrl) {
    links.push(
      `<a class="btn-link btn-secondary" href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub</a>`
    );
  }

  return `
    <article class="project-card">
      <div>
        <div class="project-meta-row">
          <span class="project-category">${category}</span>
          ${duration}
        </div>
        <h3 class="project-title">${title}</h3>
        <p class="project-tagline">${description}</p>
        ${techStackHtml ? `<div class="tech-tags">${techStackHtml}</div>` : ''}
      </div>
      <div class="project-actions">${links.join('')}</div>
    </article>
  `;
}

export async function fetchRemoteProjects() {
  const response = await fetch(FIRESTORE_PROJECTS_URL);
  if (!response.ok) {
    throw new Error(`Firestore response: ${response.status} ${response.statusText}`);
  }
  const data = await response.json();
  if (!data.documents || !data.documents.length) return [];
  return data.documents.map(parseFirestoreDoc);
}

export async function renderProjects(container) {
  if (!container) return;

  try {
    const remote = await fetchRemoteProjects();
    const projects = mergeProjects(remote);
    if (!projects.length) {
      container.innerHTML = '<p class="status-message">No projects are published yet.</p>';
      return;
    }
    container.innerHTML = projects.map(renderProjectCard).join('');
  } catch (err) {
    console.warn('[Projects] Firestore unavailable, showing featured fallbacks:', err);
    container.innerHTML = FEATURED_FALLBACKS.map((project) => renderProjectCard(normalizeProject(project))).join('');
  }
}
