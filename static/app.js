const state = { stages: [], editingId: null, filter: 'all' };
const $ = (selector) => document.querySelector(selector);

function initials(name) { return name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase(); }
function dateLabel(value) { return new Date(`${value}T00:00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }); }
function statusOf(stage) {
  const now = new Date(); const start = new Date(`${stage.start_date}T00:00:00`); const end = new Date(`${stage.end_date}T23:59:59`);
  if (now < start) return ['À venir', 'upcoming']; if (now > end) return ['Terminé', 'done']; return ['En cours', 'active'];
}
function render() {
  const query = $('#search-input').value.toLowerCase();
  const filtered = state.stages.filter((stage) => {
    const matchesText = [stage.student_name, stage.company, stage.title].some((value) => value.toLowerCase().includes(query));
    return matchesText && (state.filter === 'all' || statusOf(stage)[1] === state.filter);
  });
  $('#total-count').textContent = state.stages.length;
  $('#company-count').textContent = new Set(state.stages.map((stage) => stage.company)).size;
  $('#active-count').textContent = state.stages.filter((stage) => statusOf(stage)[1] === 'active').length;
  $('#upcoming-count').textContent = state.stages.filter((stage) => statusOf(stage)[1] === 'upcoming').length;
  $('#stages-body').innerHTML = filtered.map((stage) => {
    const [label, className] = statusOf(stage);
    return `<tr><td><div class="student-cell"><span class="student-avatar">${initials(stage.student_name)}</span>${stage.student_name}</div></td><td class="company">${stage.company}</td><td>${stage.title}</td><td class="period">${dateLabel(stage.start_date)}<br>${dateLabel(stage.end_date)}</td><td><span class="badge ${className}">${label}</span></td><td><div class="row-actions"><button class="row-action edit" data-edit="${stage.id}">Modifier</button><button class="row-action delete" data-delete="${stage.id}">Supprimer</button></div></td></tr>`;
  }).join('');
  $('#empty-state').classList.toggle('hidden', filtered.length !== 0);
  $('#stages-body').classList.toggle('hidden', filtered.length === 0);
  document.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => openModal(Number(button.dataset.edit))));
  document.querySelectorAll('[data-delete]').forEach((button) => button.addEventListener('click', () => deleteStage(Number(button.dataset.delete))));
}
async function loadStages() { try { const response = await fetch('/stages'); state.stages = await response.json(); render(); } catch { showToast('Impossible de charger les stages.'); } }
function openModal(id = null) { state.editingId = id; const form = $('#stage-form'); form.reset(); $('#form-error').textContent = ''; $('#modal-title').textContent = id ? 'Modifier le stage' : 'Ajouter un stage'; if (id) { const stage = state.stages.find((item) => item.id === id); Object.entries(stage).forEach(([key, value]) => { if (form.elements[key]) form.elements[key].value = value; }); } $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); state.editingId = null; }
async function saveStage(event) { event.preventDefault(); const data = Object.fromEntries(new FormData(event.target)); if (data.end_date < data.start_date) { $('#form-error').textContent = 'La date de fin doit être après la date de début.'; return; } const id = state.editingId; const response = await fetch(id ? `/stages/${id}` : '/stages', { method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); if (!response.ok) { $('#form-error').textContent = 'Une erreur est survenue.'; return; } closeModal(); await loadStages(); showToast(id ? 'Stage modifié.' : 'Stage ajouté.'); }
async function deleteStage(id) { const stage = state.stages.find((item) => item.id === id); if (!stage || !window.confirm(`Supprimer le stage de ${stage.student_name} ?`)) return; const response = await fetch(`/stages/${id}`, { method: 'DELETE' }); if (!response.ok) { showToast('La suppression a échoué.'); return; } await loadStages(); showToast('Stage supprimé.'); }
function showToast(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.remove('hidden'); setTimeout(() => toast.classList.add('hidden'), 2500); }
function setView(view) {
  const allStages = view === 'all-stages';
  document.querySelector('.main-content').classList.toggle('list-only', allStages);
  $('#dashboard-link').classList.toggle('active', !allStages);
  $('#all-stages-link').classList.toggle('active', allStages);
  $('#list-title').textContent = allStages ? 'Tous les stages' : 'Stages récents';
  $('#list-subtitle').textContent = allStages ? 'Consultez, recherchez et gérez l’ensemble des stages.' : 'Consultez et gérez les stages enregistrés.';
  if (allStages) $('#stages').scrollIntoView({ behavior: 'smooth' }); else window.scrollTo({ top: 0, behavior: 'smooth' });
}
function setupFilters() {
  const menu = document.createElement('div'); menu.id = 'filter-menu'; menu.className = 'filter-menu hidden';
  [['all', 'Tous les statuts'], ['active', 'En cours'], ['upcoming', 'À venir'], ['done', 'Terminés']].forEach(([value, label]) => { const button = document.createElement('button'); button.textContent = label; button.dataset.filter = value; button.addEventListener('click', () => { state.filter = value; menu.classList.add('hidden'); render(); }); menu.appendChild(button); });
  $('#filter-btn').parentElement.appendChild(menu); $('#filter-btn').addEventListener('click', () => menu.classList.toggle('hidden'));
}
$('#add-btn').addEventListener('click', () => openModal()); $('#close-modal').addEventListener('click', closeModal); $('#cancel-btn').addEventListener('click', closeModal); $('#stage-form').addEventListener('submit', saveStage); $('#search-input').addEventListener('input', render); $('#refresh-btn').addEventListener('click', loadStages); $('#dashboard-link').addEventListener('click', () => setView('dashboard')); $('#all-stages-link').addEventListener('click', () => { $('#search-input').value = ''; state.filter = 'all'; render(); setView('all-stages'); }); $('#modal').addEventListener('click', (event) => { if (event.target.id === 'modal') closeModal(); }); setupFilters(); loadStages();
