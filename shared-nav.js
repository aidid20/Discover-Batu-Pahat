(function () {
  const siteNav = document.querySelector('.site-nav');
  if (!siteNav) return;

  const navToggle = siteNav.querySelector('.nav-toggle');
  const primaryNav = siteNav.querySelector('#primaryNav');
  if (!navToggle || !primaryNav) return;

  function closeMobileNav() {
    primaryNav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation menu');
  }

  navToggle.addEventListener('click', () => {
    const isOpen = primaryNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
  });

  primaryNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMobileNav);
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMobileNav();
  });
}());
