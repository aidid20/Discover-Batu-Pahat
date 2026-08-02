(function () {
  const page = document.body;
  const placeName = page.dataset.placeName || document.title.replace(' - Discover Batu Pahat', '');
  const storageKey = page.dataset.storageKey || 'fav_places';
  const shareText = page.dataset.shareText || 'Check out this place in Batu Pahat!';
  const saveButtons = [document.getElementById('saveBtn'), document.getElementById('saveBtnMob')].filter(Boolean);
  const shareButtons = Array.from(document.querySelectorAll('.sidebar-card .btn-outline, .mobile-actions .btn-outline'))
    .filter(button => button.id !== 'saveBtn' && button.id !== 'saveBtnMob');
  const backToTop = document.getElementById('backToTop');
  const saveStatus = document.createElement('p');
  saveStatus.id = 'saveStatus';
  saveStatus.className = 'save-status';
  saveStatus.setAttribute('role', 'status');
  saveStatus.setAttribute('aria-live', 'polite');
  document.body.appendChild(saveStatus);

  function showToast(message) {
    let toast = document.getElementById('siteToast');
    if (!toast) {
      toast = document.createElement('p');
      toast.id = 'siteToast';
      toast.className = 'site-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove('is-visible'), 2400);
  }

  function getSavedPlaces() {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch (error) {
      return [];
    }
  }

  function setSavedPlaces(value) {
    localStorage.setItem(storageKey, JSON.stringify(value));
  }

  function updateSaveButtons(isSaved) {
    saveButtons.forEach(button => {
      button.innerText = isSaved ? 'Saved' : (button.id === 'saveBtnMob' ? 'Save' : 'Save to Favorites');
      button.classList.toggle('btn-saved', isSaved);
      button.setAttribute('aria-pressed', String(isSaved));
    });
  }

  function checkSaved() {
    updateSaveButtons(getSavedPlaces().includes(placeName));
  }

  function handleSave() {
    let saved = getSavedPlaces();
    const isSaved = saved.includes(placeName);

    if (isSaved) {
      saved = saved.filter(item => item !== placeName);
    } else {
      saved.push(placeName);
    }

    setSavedPlaces(saved);
    updateSaveButtons(!isSaved);
    saveStatus.textContent = isSaved ? `${placeName} removed from list.` : `${placeName} Saved to list.`;
    showToast(saveStatus.textContent);
  }

  async function handleShare() {
    const data = { title: placeName, text: shareText, url: window.location.href };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch (error) {
        // Share cancellation should not interrupt the page.
      }
      return;
    }

    if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Link copied to clipboard.');
      return;
    }

    showToast('Copy this page URL from your browser address bar.');
  }

  document.querySelectorAll('.faq-question').forEach(button => {
    button.addEventListener('click', () => {
      const faqItem = button.parentElement;
      const isOpen = faqItem.classList.toggle('active');
      button.setAttribute('aria-expanded', String(isOpen));
    });
  });

  saveButtons.forEach(button => button.addEventListener('click', handleSave));
  shareButtons.forEach(button => button.addEventListener('click', handleShare));

  if (backToTop) {
    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    window.addEventListener('scroll', () => {
      const isVisible = document.body.scrollTop > 400 || document.documentElement.scrollTop > 400;
      backToTop.style.display = isVisible ? 'flex' : 'none';
    });
  }

  window.handleSave = handleSave;
  window.handleShare = handleShare;

  checkSaved();
}());
