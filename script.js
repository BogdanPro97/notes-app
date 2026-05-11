// ===== CONSTANTS =====
const STORAGE_KEY = 'notes_app_data';

// ===== STATE =====
let notes = loadData();
let editingId = null;
let searchQuery = '';

// ===== DOM ELEMENTS =====
const notesGrid   = document.getElementById('notesGrid');
const emptyState  = document.getElementById('emptyState');
const notesCount  = document.getElementById('notesCount');
const searchInput = document.getElementById('searchInput');
const noteTitle   = document.getElementById('noteTitle');
const noteText    = document.getElementById('noteText');
const charCount   = document.getElementById('charCount');
const addBtn      = document.getElementById('addBtn');
const modalOverlay= document.getElementById('modalOverlay');
const modalClose  = document.getElementById('modalClose');
const cancelEdit  = document.getElementById('cancelEdit');
const saveEdit    = document.getElementById('saveEdit');
const editTitle   = document.getElementById('editTitle');
const editText    = document.getElementById('editText');
const quoteText   = document.getElementById('quoteText');
const refreshQuote= document.getElementById('refreshQuote');

// ===== LOCAL STORAGE =====
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

// ===== RENDER =====
function render() {
  const filtered = notes.filter(n => {
    const q = searchQuery.toLowerCase();
    return n.title.toLowerCase().includes(q) || n.text.toLowerCase().includes(q);
  });

  notesGrid.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.add('visible');
    notesCount.textContent = searchQuery
      ? `Нічого не знайдено за "${searchQuery}"`
      : '0 нотаток';
    return;
  }

  emptyState.classList.remove('visible');
  notesCount.textContent = `${filtered.length} ${pluralNotes(filtered.length)}`;

  filtered.forEach(note => {
    const card = document.createElement('article');
    card.className = 'note-card';
    card.innerHTML = `
      <h3 class="note-title">${escapeHtml(note.title) || 'Без заголовка'}</h3>
      <p class="note-body">${escapeHtml(note.text)}</p>
      <div class="note-date">${formatDate(note.updatedAt)}</div>
      <div class="note-actions">
        <button class="btn-edit" onclick="openEdit('${note.id}')">✎ Редагувати</button>
        <button class="btn-delete" onclick="deleteNote('${note.id}')">✕ Видалити</button>
      </div>
    `;
    notesGrid.appendChild(card);
  });
}

// ===== ADD NOTE =====
function addNote() {
  const title = noteTitle.value.trim();
  const text  = noteText.value.trim();

  if (!title && !text) {
    noteTitle.focus();
    noteTitle.style.borderBottomColor = '#c1440e';
    setTimeout(() => noteTitle.style.borderBottomColor = '', 1500);
    return;
  }

  const note = {
    id: Date.now().toString(),
    title,
    text,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  notes.unshift(note);
  saveData();

  noteTitle.value = '';
  noteText.value  = '';
  charCount.textContent = '0 / 500';

  render();
}

// ===== DELETE =====
function deleteNote(id) {
  if (!confirm('Видалити цю нотатку?')) return;
  notes = notes.filter(n => n.id !== id);
  saveData();
  render();
}

// ===== EDIT =====
function openEdit(id) {
  const note = notes.find(n => n.id === id);
  if (!note) return;
  editingId = id;
  editTitle.value = note.title;
  editText.value  = note.text;
  modalOverlay.classList.add('open');
  editTitle.focus();
}

function closeModal() {
  modalOverlay.classList.remove('open');
  editingId = null;
}

function saveEditedNote() {
  if (!editingId) return;
  const note = notes.find(n => n.id === editingId);
  if (!note) return;
  note.title     = editTitle.value.trim();
  note.text      = editText.value.trim();
  note.updatedAt = new Date().toISOString();
  saveData();
  closeModal();
  render();
}

// ===== QUOTE API =====
async function fetchQuote() {
  quoteText.style.opacity = '0.5';
  try {
    const res  = await fetch('https://api.quotable.io/random?maxLength=120');
    const data = await res.json();
    quoteText.textContent = `"${data.content}" — ${data.author}`;
  } catch {
    // fallback quotes if API unavailable
    const fallback = [
      '"Натхнення існує, але воно повинно застати тебе за роботою." — Пікассо',
      '"Єдиний спосіб робити велику роботу — любити те, що робиш." — Стів Джобс',
      '"Кожен день — це нова можливість." — невідомий автор',
      '"Маленькі кроки щодня ведуть до великих змін." — невідомий автор',
    ];
    quoteText.textContent = fallback[Math.floor(Math.random() * fallback.length)];
  }
  quoteText.style.opacity = '1';
}

// ===== HELPERS =====
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function pluralNotes(n) {
  if (n % 10 === 1 && n % 100 !== 11) return 'нотатка';
  if ([2,3,4].includes(n % 10) && ![12,13,14].includes(n % 100)) return 'нотатки';
  return 'нотаток';
}

// ===== EVENT LISTENERS =====
addBtn.addEventListener('click', addNote);

noteText.addEventListener('input', () => {
  const len = noteText.value.length;
  charCount.textContent = `${len} / 500`;
  if (len > 500) noteText.value = noteText.value.slice(0, 500);
});

noteTitle.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); noteText.focus(); }
});

noteText.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.ctrlKey) addNote();
});

searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value;
  render();
});

modalClose.addEventListener('click', closeModal);
cancelEdit.addEventListener('click', closeModal);
saveEdit.addEventListener('click', saveEditedNote);
refreshQuote.addEventListener('click', fetchQuote);

modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) closeModal();
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

// ===== INIT =====
render();
fetchQuote();
