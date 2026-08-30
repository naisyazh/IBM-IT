/* ============================================================
   script.js — Task List App
   Vanilla JavaScript murni, tanpa library eksternal.
   ============================================================ */

/* ──────────────────────────────────────────────────────────
   1. STATE APLIKASI
────────────────────────────────────────────────────────── */

/**
 * Array utama penyimpan semua tugas.
 * Setiap task: { id: number, text: string, completed: boolean }
 */
let tasks = [];

/** Filter aktif: 'all' | 'active' | 'completed' */
let currentFilter = 'all';

/** Counter ID unik untuk setiap tugas baru */
let nextId = 1;

/* ──────────────────────────────────────────────────────────
   2. PERSISTENSI — localStorage
────────────────────────────────────────────────────────── */

/** Simpan array tasks ke localStorage */
function saveTasks() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
  localStorage.setItem('nextId', String(nextId));
}

/** Muat tasks dari localStorage (dipanggil saat halaman dibuka) */
function loadTasks() {
  const saved   = localStorage.getItem('tasks');
  const savedId = localStorage.getItem('nextId');
  if (saved)   tasks  = JSON.parse(saved);
  if (savedId) nextId = parseInt(savedId, 10);
}

/* ──────────────────────────────────────────────────────────
   3. MENGHITUNG JUMLAH TUGAS
   — Logika terpusat; digunakan oleh filter tabs & bulk actions
────────────────────────────────────────────────────────── */

/**
 * Kembalikan objek jumlah tugas berdasarkan status.
 * @returns {{ all: number, active: number, completed: number }}
 */
function getTaskCounts() {
  const completed = tasks.filter(t => t.completed).length;
  return {
    all      : tasks.length,
    active   : tasks.length - completed,
    completed: completed,
  };
}

/* ──────────────────────────────────────────────────────────
   4. UPDATE FILTER TABS
   — Jumlah tugas ditampilkan di dalam label tab (bukan stats chip)
────────────────────────────────────────────────────────── */

/** Perbarui angka di setiap badge tab sesuai jumlah tugas terkini */
function updateTabCounts() {
  const counts = getTaskCounts();

  document.getElementById('count-all').textContent       = counts.all;
  document.getElementById('count-active').textContent    = counts.active;
  document.getElementById('count-completed').textContent = counts.completed;
}

/**
 * Tandai tab yang aktif dan simpan filter ke state.
 * @param {'all'|'active'|'completed'} filter
 */
function setFilter(filter) {
  currentFilter = filter;

  /* Update aria-selected & class aktif pada tab */
  ['all', 'active', 'completed'].forEach(f => {
    const btn = document.getElementById(`tab-${f}`);
    const isActive = f === filter;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  renderTasks();
}

/* ──────────────────────────────────────────────────────────
   5. RENDER DAFTAR TUGAS
────────────────────────────────────────────────────────── */

/** Filter tasks sesuai currentFilter lalu tampilkan ke DOM */
function renderTasks() {
  const listEl      = document.getElementById('task-list');
  const emptyEl     = document.getElementById('empty-state');
  const emptyTextEl = document.getElementById('empty-text');

  /* Tentukan subset tasks berdasarkan filter aktif */
  const filtered = tasks.filter(task => {
    if (currentFilter === 'active')    return !task.completed;
    if (currentFilter === 'completed') return  task.completed;
    return true; // 'all'
  });

  /* Tampilkan empty state jika tidak ada item */
  const isEmpty = filtered.length === 0;
  listEl.style.display    = isEmpty ? 'none'  : 'block';
  emptyEl.style.display   = isEmpty ? 'flex'  : 'none';

  /* Pesan kosong disesuaikan dengan filter */
  const emptyMessages = {
    all      : 'Belum ada tugas. Tambahkan tugas pertama kamu!',
    active   : 'Tidak ada tugas yang aktif.',
    completed: 'Belum ada tugas yang diselesaikan.',
  };
  emptyTextEl.textContent = emptyMessages[currentFilter];

  /* Render setiap item */
  listEl.innerHTML = filtered.map(task => createTaskHTML(task)).join('');

  updateTabCounts();
  updateBulkActions();
}

/**
 * Buat markup HTML untuk satu item tugas.
 * @param {{ id: number, text: string, completed: boolean }} task
 * @returns {string} HTML string
 */
function createTaskHTML(task) {
  const completedClass = task.completed ? ' completed' : '';
  return `
    <li class="task-item${completedClass}" data-id="${task.id}">
      <button
        class="task-checkbox"
        onclick="toggleTask(${task.id})"
        aria-label="${task.completed ? 'Tandai belum selesai' : 'Tandai selesai'}"
        title="${task.completed ? 'Batalkan selesai' : 'Tandai selesai'}"
      ></button>
      <span class="task-text">${escapeHTML(task.text)}</span>
      <button
        class="btn-delete"
        onclick="deleteTask(${task.id})"
        aria-label="Hapus tugas"
        title="Hapus"
      >
        <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </li>
  `;
}

/* ──────────────────────────────────────────────────────────
   6. AKSI TUGAS
────────────────────────────────────────────────────────── */

/**
 * Tambah tugas baru ke array dan render ulang.
 * Dipanggil oleh form onsubmit.
 * @param {SubmitEvent} event
 */
function handleAddTask(event) {
  event.preventDefault();

  const input = document.getElementById('input-task');
  const text  = input.value.trim();

  if (!text) {
    showToast('Tulis dulu nama tugasnya 😊');
    input.focus();
    return;
  }

  /* Buat objek tugas baru */
  tasks.unshift({ id: nextId++, text, completed: false });

  input.value = '';
  input.focus();
  saveTasks();
  renderTasks();
  showToast('Tugas berhasil ditambahkan ✔');
}

/**
 * Toggle status completed tugas berdasarkan id.
 * @param {number} id
 */
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  task.completed = !task.completed;
  saveTasks();
  renderTasks();
}

/**
 * Hapus tugas berdasarkan id.
 * @param {number} id
 */
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
  showToast('Tugas dihapus');
}

/** Hapus semua tugas yang sudah selesai */
function clearCompleted() {
  const count = tasks.filter(t => t.completed).length;
  if (count === 0) return;

  tasks = tasks.filter(t => !t.completed);
  saveTasks();
  renderTasks();
  showToast(`${count} tugas selesai dihapus`);
}

/* ──────────────────────────────────────────────────────────
   7. BULK ACTIONS BAR (info & tombol hapus selesai)
────────────────────────────────────────────────────────── */

/** Tampilkan/perbarui bar aksi massal di bawah daftar tugas */
function updateBulkActions() {
  const bulkEl     = document.getElementById('bulk-actions');
  const remaining  = document.getElementById('remaining-text');
  const counts     = getTaskCounts();

  /* Tampilkan hanya jika ada minimal 1 tugas */
  bulkEl.style.display = tasks.length > 0 ? 'flex' : 'none';

  const activeWord = counts.active === 1 ? 'tugas' : 'tugas';
  remaining.textContent = `${counts.active} ${activeWord} tersisa`;
}

/* ──────────────────────────────────────────────────────────
   8. DARK MODE
────────────────────────────────────────────────────────── */

/** Toggle dark/light mode dan simpan ke localStorage */
function toggleDarkMode() {
  const isDark = document.body.classList.toggle('dark');

  document.getElementById('icon-moon').style.display = isDark ? 'none'  : 'block';
  document.getElementById('icon-sun').style.display  = isDark ? 'block' : 'none';

  localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

/** Terapkan tema tersimpan atau preferensi sistem saat halaman dimuat */
function applyStoredTheme() {
  const stored      = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const useDark     = stored === 'dark' || (!stored && prefersDark);

  if (useDark) {
    document.body.classList.add('dark');
    document.getElementById('icon-moon').style.display = 'none';
    document.getElementById('icon-sun').style.display  = 'block';
  }
}

/* ──────────────────────────────────────────────────────────
   9. TOAST NOTIFIKASI
────────────────────────────────────────────────────────── */

/** Timer auto-sembunyikan toast */
let toastTimer = null;

/**
 * Tampilkan pesan toast singkat di bagian bawah layar.
 * @param {string} message
 */
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2500);
}

/* ──────────────────────────────────────────────────────────
   10. UTILITAS
────────────────────────────────────────────────────────── */

/**
 * Escape karakter HTML untuk mencegah XSS saat merender teks tugas.
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ──────────────────────────────────────────────────────────
   11. INISIALISASI
────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', function () {
  applyStoredTheme(); // terapkan tema tersimpan
  loadTasks();        // muat data dari localStorage
  renderTasks();      // tampilkan daftar tugas & hitung tab counts
});
