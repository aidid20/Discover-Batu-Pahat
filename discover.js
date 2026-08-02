const PLACE_DATA = window.BP_PLACES_DATA || {};
const SAVED_PLACE_CATALOG = PLACE_DATA.catalog || [];
const TRIP_PLAN_KEY = PLACE_DATA.tripPlanKey || 'bp_trip_plan';
const TRIP_TIME_SLOTS = PLACE_DATA.tripTimeSlots || {};
const STARTER_PLAN_NAMES = PLACE_DATA.starterPlanNames || {};
const TRIP_CATEGORY_NOTES = PLACE_DATA.tripCategoryNotes || {};
const IMAGE_FALLBACK = PLACE_DATA.imageFallback || 'fd.jpg';

function getSavedList(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch (error) {
    return [];
  }
}

function setSavedList(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizeText(value) {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function setupImageFallbacks() {
  document.querySelectorAll('img').forEach(image => {
    image.dataset.fallback = image.dataset.fallback || IMAGE_FALLBACK;
    image.addEventListener('error', () => {
      if (image.src.endsWith(image.dataset.fallback)) return;
      image.src = image.dataset.fallback;
    }, { once: true });
  });
}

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

setupImageFallbacks();

const fadeObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          fadeObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 })
  : null;

document.querySelectorAll('.fade-in').forEach(element => {
  if (fadeObserver) {
    fadeObserver.observe(element);
  } else {
    element.classList.add('visible');
  }
});

const primaryNav = document.getElementById('primaryNav');

const filterCards = Array.from(document.querySelectorAll(
  '#hiking .card-large, #hiking .card, #restaurants .card, #cafes .card, #hotels .hotel-card, #shopping .shop-card, #family .card'
));

function getCardCategory(card) {
  const section = card.closest('section[id]');
  return section ? section.id : '';
}

function getCardSearchText(card) {
  return normalizeText(card.textContent || '');
}

filterCards.forEach(card => {
  card.dataset.category = getCardCategory(card);
  card.dataset.searchText = getCardSearchText(card);
});

let filterRevealTimer;
let filterFocusTimer;

function clearSearchFocus() {
  window.clearTimeout(filterFocusTimer);
  filterCards.forEach(card => card.classList.remove('search-focus'));
}

function revealFirstFilterResult(visibleCards, shouldReveal) {
  window.clearTimeout(filterRevealTimer);

  if (!shouldReveal || !visibleCards.length) {
    clearSearchFocus();
    return;
  }

  filterRevealTimer = window.setTimeout(() => {
    const firstCard = visibleCards[0];
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    clearSearchFocus();
    firstCard.classList.add('search-focus');
    firstCard.scrollIntoView({
      block: 'start',
      behavior: prefersReducedMotion ? 'auto' : 'smooth'
    });

    filterFocusTimer = window.setTimeout(() => {
      firstCard.classList.remove('search-focus');
    }, 3200);
  }, 180);
}

function applyDiscoverFilters(options = {}) {
  const searchInput = document.getElementById('placeSearch');
  const categoryFilter = document.getElementById('categoryFilter');
  const status = document.getElementById('filterStatus');
  const empty = document.getElementById('filterEmpty');
  if (!searchInput || !categoryFilter || !status) return;

  const query = searchInput.disabled ? '' : normalizeText(searchInput.value);
  const category = categoryFilter.value;
  const hasActiveFilter = Boolean(query || category !== 'all');
  let visibleCount = 0;
  const visibleCards = [];

  filterCards.forEach(card => {
    const matchesSearch = !query || card.dataset.searchText.includes(query);
    const matchesCategory = category === 'all' || card.dataset.category === category;
    const isVisible = matchesSearch && matchesCategory;
    card.classList.toggle('is-hidden', !isVisible);
    if (isVisible) {
      visibleCount += 1;
      visibleCards.push(card);
    }
  });

  const categoryLabel = category === 'all' ? 'all categories' : category;
  status.textContent = `Showing ${visibleCount} place${visibleCount === 1 ? '' : 's'} in ${categoryLabel}.`;
  if (empty) empty.hidden = visibleCount !== 0;
  revealFirstFilterResult(visibleCards, options.revealResults && hasActiveFilter);
}

const placeSearch = document.getElementById('placeSearch');
const categoryFilter = document.getElementById('categoryFilter');

if (placeSearch && categoryFilter) {
  if (!placeSearch.disabled) {
    placeSearch.addEventListener('input', () => applyDiscoverFilters({ revealResults: true }));
  }
  categoryFilter.addEventListener('change', () => applyDiscoverFilters({ revealResults: true }));
  applyDiscoverFilters();
}

function updateActiveNav(activeId) {
  if (!primaryNav) return;
  primaryNav.querySelectorAll('a[href^="#"]').forEach(link => {
    const isActive = link.getAttribute('href') === `#${activeId}`;
    link.classList.toggle('active', isActive);
    if (isActive) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

const navSections = Array.from(document.querySelectorAll('main > section[id]'))
  .filter(section => primaryNav && primaryNav.querySelector(`a[href="#${section.id}"]`));

function getCurrentSectionId() {
  const marker = window.innerHeight * 0.35;
  const visibleSections = navSections
    .map(section => {
      const rect = section.getBoundingClientRect();
      return { id: section.id, rect, distance: Math.abs(rect.top) };
    })
    .filter(section => section.rect.bottom > 0 && section.rect.top < window.innerHeight)
    .sort((a, b) => a.distance - b.distance);

  const markerSection = visibleSections.find(section => section.rect.top <= marker && section.rect.bottom >= marker);
  const current = markerSection || visibleSections[0];

  return current ? current.id : (navSections[0] ? navSections[0].id : '');
}

let navScrollQueued = false;

function syncActiveNav() {
  const current = getCurrentSectionId();
  if (current) updateActiveNav(current);
}

function queueActiveNavSync() {
  if (navScrollQueued) return;
  navScrollQueued = true;
  window.requestAnimationFrame(() => {
    syncActiveNav();
    navScrollQueued = false;
  });
}

if (navSections.length) {
  syncActiveNav();
  window.addEventListener('scroll', queueActiveNavSync, { passive: true });
  window.addEventListener('resize', queueActiveNavSync);

  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(queueActiveNavSync, {
      rootMargin: '-35% 0px -55% 0px',
      threshold: [0.1, 0.25, 0.5]
    });
    navSections.forEach(section => navObserver.observe(section));
  }
}

function createSavedCard(item) {
  const card = document.createElement('article');
  card.className = 'saved-card';

  const category = document.createElement('p');
  category.className = 'card-category';
  category.textContent = item.category || 'Place';

  const title = document.createElement('h3');
  title.textContent = item.name;

  const description = document.createElement('p');
  description.textContent = item.locationNote || `Saved from ${item.category || 'Batu Pahat'} recommendations.`;

  const details = document.createElement('dl');
  details.className = 'place-details';
  [
    ['Hours', item.hours],
    ['Best time', item.bestTime],
    ['Duration', item.duration]
  ].forEach(([label, value]) => {
    if (!value) return;
    const term = document.createElement('dt');
    term.textContent = label;
    const detail = document.createElement('dd');
    detail.textContent = value;
    details.append(term, detail);
  });

  const tagList = document.createElement('div');
  tagList.className = 'place-tags';
  (item.tags || []).slice(0, 3).forEach(tag => {
    const chip = document.createElement('span');
    chip.textContent = tag;
    tagList.appendChild(chip);
  });

  const actions = document.createElement('div');
  actions.className = 'saved-actions';

  const explore = document.createElement('a');
  explore.href = item.href || 'discoverBP.html';
  explore.className = 'card-link';
  explore.textContent = 'Explore';

  const map = document.createElement('a');
  map.href = item.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.name + ' Batu Pahat')}`;
  map.className = 'saved-map';
  map.target = '_blank';
  map.rel = 'noopener';
  map.textContent = 'Open Map';

  const addPlan = document.createElement('button');
  addPlan.type = 'button';
  addPlan.className = 'add-plan';
  addPlan.textContent = 'Add to Plan';
  addPlan.addEventListener('click', () => addToTripPlan(item.name));

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'saved-remove';
  remove.textContent = 'Remove';
  remove.addEventListener('click', () => {
    const current = getSavedList(item.key).filter(name => name !== item.name);
    setSavedList(item.key, current);
    renderSavedPlaces();
    showToast(`Removed ${item.name}.`);
  });

  actions.append(explore, map, addPlan, remove);
  card.append(category, title, description);
  if (details.children.length) card.appendChild(details);
  if (tagList.children.length) card.appendChild(tagList);
  card.appendChild(actions);
  return card;
}

function renderSavedPlaces() {
  const grid = document.getElementById('savedPlacesGrid');
  const empty = document.getElementById('savedPlacesEmpty');
  const count = document.getElementById('savedPlacesCount');
  if (!grid) return;

  const savedNames = [
    ...getSavedList('fav_hiking').map(name => ({ name, key: 'fav_hiking' })),
    ...getSavedList('fav_places').map(name => ({ name, key: 'fav_places' }))
  ];

  const savedItems = savedNames.map(saved => {
    const catalogItem = SAVED_PLACE_CATALOG.find(item => item.name === saved.name);
    return catalogItem || { name: saved.name, href: 'discoverBP.html', category: 'Place', key: saved.key };
  });

  grid.replaceChildren();
  savedItems.forEach(item => grid.appendChild(createSavedCard(item)));

  if (empty) empty.hidden = savedItems.length !== 0;
  if (count) count.textContent = `${savedItems.length} saved place${savedItems.length === 1 ? '' : 's'}`;
}

renderSavedPlaces();

const tripLength = document.getElementById('tripLength');
const tripFocus = document.getElementById('tripFocus');
const buildTripBtn = document.getElementById('buildTripBtn');
const clearTripBtn = document.getElementById('clearTripBtn');
const tripTimeline = document.getElementById('tripTimeline');
const tripEmpty = document.getElementById('tripEmpty');
const tripPlannerStatus = document.getElementById('tripPlannerStatus');
const tripSavedCount = document.getElementById('tripSavedCount');

function getTripPlan() {
  try {
    return JSON.parse(localStorage.getItem(TRIP_PLAN_KEY) || '[]');
  } catch (error) {
    return [];
  }
}

function setTripPlan(plan) {
  localStorage.setItem(TRIP_PLAN_KEY, JSON.stringify(plan));
}

function getCatalogItemsByName(names) {
  return names
    .map(name => SAVED_PLACE_CATALOG.find(item => item.name === name))
    .filter(Boolean);
}

function getSavedCatalogItems() {
  const savedNames = new Set([
    ...getSavedList('fav_hiking'),
    ...getSavedList('fav_places')
  ]);

  return SAVED_PLACE_CATALOG.filter(item => savedNames.has(item.name));
}

function getUniquePlanItems(items) {
  const seen = new Set();
  return items.filter(item => {
    if (!item || seen.has(item.name)) return false;
    seen.add(item.name);
    return true;
  });
}

function getStarterItems(focus) {
  return getCatalogItemsByName(STARTER_PLAN_NAMES[focus] || STARTER_PLAN_NAMES.balanced);
}

function getFocusedPlanItems(focus) {
  const savedItems = getSavedCatalogItems();
  const categoryMap = {
    nature: ['Hiking', 'Family'],
    food: ['Restaurant', 'Cafe', 'Shopping'],
    family: ['Family', 'Shopping', 'Cafe']
  };

  if (focus === 'saved') {
    return getUniquePlanItems([...savedItems, ...getStarterItems('balanced')]);
  }

  const categories = categoryMap[focus] || [];
  const savedMatches = savedItems.filter(item => categories.includes(item.category));
  return getUniquePlanItems([
    ...savedMatches,
    ...getStarterItems(focus),
    ...savedItems,
    ...getStarterItems('balanced')
  ]);
}

function getTripNote(item) {
  return TRIP_CATEGORY_NOTES[item.category] || 'Add this stop where it best fits your pace for the day.';
}

function createPlanStop(item, time) {
  return {
    name: item.name,
    href: item.href,
    category: item.category,
    time,
    note: getTripNote(item),
    duration: item.duration || '',
    bestTime: item.bestTime || '',
    mapUrl: item.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.name + ' Batu Pahat')}`
  };
}

function addToTripPlan(placeName) {
  const item = SAVED_PLACE_CATALOG.find(place => place.name === placeName);
  if (!item) return;

  const currentPlan = getTripPlan();
  if (currentPlan.some(stop => stop.name === item.name)) {
    showToast(`${item.name} is already in your trip plan.`);
    return;
  }

  const slots = TRIP_TIME_SLOTS.full || [];
  const time = slots[currentPlan.length] || 'Flexible stop';
  const nextPlan = [...currentPlan, createPlanStop(item, time)];
  setTripPlan(nextPlan);
  renderTripPlan(nextPlan, `Added ${item.name} to your itinerary.`);
  showToast(`Added ${item.name} to Plan My Trip.`);
}

function updateTripSavedCount() {
  if (!tripSavedCount) return;
  const savedCount = getSavedCatalogItems().length;
  tripSavedCount.textContent = `${savedCount} saved place${savedCount === 1 ? '' : 's'} available.`;
}

function createTripStop(stop, index) {
  const item = document.createElement('li');
  item.className = 'trip-stop';

  const time = document.createElement('div');
  time.className = 'trip-time';
  time.textContent = stop.time;

  const details = document.createElement('div');
  details.className = 'trip-details';

  const category = document.createElement('p');
  category.className = 'card-category';
  category.textContent = stop.category;

  const title = document.createElement('h3');
  title.textContent = stop.name;

  const note = document.createElement('p');
  note.textContent = stop.note;

  const meta = document.createElement('p');
  meta.className = 'trip-meta';
  meta.textContent = [stop.duration, stop.bestTime].filter(Boolean).join(' | ');

  const explore = document.createElement('a');
  explore.className = 'card-link';
  explore.href = stop.href;
  explore.textContent = 'Explore';

  const map = document.createElement('a');
  map.className = 'trip-map';
  map.href = stop.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.name + ' Batu Pahat')}`;
  map.target = '_blank';
  map.rel = 'noopener';
  map.textContent = 'Open Map';

  details.append(category, title, note);
  if (meta.textContent) details.appendChild(meta);
  details.append(explore, map);

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'trip-remove';
  remove.textContent = 'Remove';
  remove.addEventListener('click', () => {
    const nextPlan = getTripPlan().filter((_, planIndex) => planIndex !== index);
    setTripPlan(nextPlan);
    renderTripPlan(nextPlan, `Removed ${stop.name} from your itinerary.`);
  });

  item.append(time, details, remove);
  return item;
}

function renderTripPlan(plan = getTripPlan(), statusMessage = '') {
  if (!tripTimeline) return;

  tripTimeline.replaceChildren();
  plan.forEach((stop, index) => tripTimeline.appendChild(createTripStop(stop, index)));

  if (tripEmpty) tripEmpty.hidden = plan.length !== 0;
  if (clearTripBtn) clearTripBtn.disabled = plan.length === 0;
  if (tripPlannerStatus) {
    tripPlannerStatus.textContent = statusMessage || (plan.length
      ? `Showing ${plan.length} planned stop${plan.length === 1 ? '' : 's'}.`
      : 'Choose a length and focus, then build your route.');
  }

  updateTripSavedCount();
}

function buildTripPlan() {
  if (!tripLength || !tripFocus) return;

  const slots = TRIP_TIME_SLOTS[tripLength.value] || TRIP_TIME_SLOTS.full;
  const selectedItems = getFocusedPlanItems(tripFocus.value).slice(0, slots.length);
  const plan = selectedItems.map((item, index) => createPlanStop(item, slots[index]));

  setTripPlan(plan);
  const savedCount = getSavedCatalogItems().length;
  const source = savedCount ? 'your saved places and curated fill-ins' : 'starter Batu Pahat highlights';
  renderTripPlan(plan, `Built ${plan.length} stop${plan.length === 1 ? '' : 's'} from ${source}.`);
}

function clearTripPlan() {
  localStorage.removeItem(TRIP_PLAN_KEY);
  renderTripPlan([], 'Itinerary cleared.');
}

if (buildTripBtn && tripTimeline) {
  buildTripBtn.addEventListener('click', buildTripPlan);
  if (clearTripBtn) clearTripBtn.addEventListener('click', clearTripPlan);
  renderTripPlan();
}
