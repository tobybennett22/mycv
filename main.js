import './style.css';
import { createSpaceScene } from './scene.js';
import { renderProjects } from './projects.js';

const canvas = document.querySelector('#bg');
if (canvas) {
  createSpaceScene(canvas);
}

renderProjects(document.getElementById('projects-container'));

const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.querySelector('#site-nav');
if (navToggle && siteNav) {
  navToggle.addEventListener('click', () => {
    const open = siteNav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(open));
  });

  siteNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      siteNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

window.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'a') {
    window.location.href = '/admin.html';
  }
});
