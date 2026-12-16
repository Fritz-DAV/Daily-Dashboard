const stories = [
  { id: 'technology', topic: 'Technology', title: 'A more thoughtful approach to the technology we use every day', icon: '✳', time: '5 min read' },
  { id: 'culture', topic: 'Culture', title: 'Why making time for creativity matters more than ever', icon: '◒', time: '4 min read' },
  { id: 'wellbeing', topic: 'Wellbeing', title: 'The small rituals that can bring a little calm to your day', icon: '✿', time: '3 min read' },
  { id: 'science', topic: 'Science', title: 'A reminder to stay curious about the world around us', icon: '✺', time: '6 min read' }
];

const quotes = [
  { text: '“The secret of getting ahead is getting started.”', author: 'Mark Twain', role: 'Writer & humorist' },
  { text: '“Nothing in life is to be feared, it is only to be understood.”', author: 'Marie Curie', role: 'Physicist & chemist' },
  { text: '“It is not the answer that enlightens, but the question.”', author: 'Eugène Ionesco', role: 'Playwright' }
];

const defaults = { modules: ['news', 'markets', 'inbox', 'quote'], topics: ['Technology', 'Culture', 'Wellbeing'], saved: [], interests: {}, quoteIndex: 0 };
const storageKey = 'daylight-preferences-v1';
let state = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || typeof saved !== 'object') return { ...defaults };
    return {
      modules: Array.isArray(saved.modules) ? saved.modules.filter(value => defaults.modules.includes(value)) : [...defaults.modules],
      topics: Array.isArray(saved.topics) ? saved.topics.filter(value => stories.some(story => story.topic === value)) : [...defaults.topics],
      saved: Array.isArray(saved.saved) ? saved.saved.filter(value => stories.some(story => story.id === value)) : [],
      interests: saved.interests && typeof saved.interests === 'object' && !Array.isArray(saved.interests) ? saved.interests : {},
      quoteIndex: Number.isInteger(saved.quoteIndex) && saved.quoteIndex >= 0 ? saved.quoteIndex % quotes.length : 0
    };
  } catch {
    return { ...defaults };
  }
}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // The dashboard remains usable when browser storage is unavailable.
  }
}

function renderNews() {
  const list = document.querySelector('#news-list');
  list.replaceChildren();
  const ranked = [...stories].sort((a, b) => {
    const score = story => (state.topics.includes(story.topic) ? 100 : 0) + (Number(state.interests[story.topic]) || 0);
    return score(b) - score(a);
  });
  ranked.slice(0, 3).forEach(story => {
    const item = document.createElement('article');
    item.className = 'news-item';
    const thumb = document.createElement('div');
    thumb.className = `news-thumb thumb-${story.id}`;
    thumb.textContent = story.icon;
    thumb.setAttribute('aria-hidden', 'true');
    const copy = document.createElement('div');
    copy.className = 'news-copy';
    const meta = document.createElement('div');
    meta.className = 'news-meta';
    meta.textContent = story.topic;
    const time = document.createElement('span');
    time.textContent = `  ·  Sample story  ·  ${story.time}`;
    meta.append(time);
    const title = document.createElement('h4');
    title.textContent = story.title;
    copy.append(meta, title);
    const save = document.createElement('button');
    const isSaved = state.saved.includes(story.id);
    save.className = 'save-news';
    save.type = 'button';
    save.setAttribute('aria-label', `${isSaved ? 'Unsave' : 'Save'} ${story.title}`);
    save.setAttribute('aria-pressed', String(isSaved));
    save.innerHTML = '<svg aria-hidden="true"><use href="#i-bookmark"></use></svg>';
    save.addEventListener('click', () => {
      if (isSaved) {
        state.saved = state.saved.filter(id => id !== story.id);
      } else {
        state.saved.push(story.id);
        state.interests[story.topic] = Math.min((Number(state.interests[story.topic]) || 0) + 1, 99);
      }
      persist();
      renderNews();
    });
    item.append(thumb, copy, save);
    list.append(item);
  });
}

function render() {
  document.querySelectorAll('[data-module]').forEach(module => {
    module.hidden = !state.modules.includes(module.dataset.module);
  });
  document.querySelector('#empty-state').hidden = state.modules.length > 0;
  document.querySelector('#quote-text').textContent = quotes[state.quoteIndex].text;
  document.querySelector('#quote-author').textContent = quotes[state.quoteIndex].author;
  document.querySelector('#quote-role').textContent = quotes[state.quoteIndex].role;
  renderNews();
}

const now = new Date();
document.querySelector('#today-date').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now).toUpperCase();
document.querySelector('#briefing-date').textContent = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(now).toUpperCase();

const dialog = document.querySelector('#settings-dialog');
document.querySelectorAll('[data-open-settings]').forEach(button => button.addEventListener('click', () => {
  dialog.querySelectorAll('input[name="module"]').forEach(input => { input.checked = state.modules.includes(input.value); });
  dialog.querySelectorAll('input[name="topic"]').forEach(input => { input.checked = state.topics.includes(input.value); });
  dialog.returnValue = '';
  dialog.showModal();
}));

dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'save') return;
  state.modules = [...dialog.querySelectorAll('input[name="module"]:checked')].map(input => input.value);
  state.topics = [...dialog.querySelectorAll('input[name="topic"]:checked')].map(input => input.value);
  persist();
  render();
});

document.querySelector('#next-quote').addEventListener('click', () => {
  state.quoteIndex = (state.quoteIndex + 1) % quotes.length;
  persist();
  render();
});

document.querySelector('#refresh').addEventListener('click', () => {
  state.quoteIndex = (state.quoteIndex + 1) % quotes.length;
  persist();
  render();
  document.querySelector('#updated-label').textContent = 'Sample refreshed just now';
});

render();
