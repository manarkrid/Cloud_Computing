const state = { stages: [], editingId: null };
const $ = (selector) => document.querySelector(selector);

function initials(name) { return name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase(); }
function dateLabel(value) { return new Date(`${value}T00:00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }); }
function statusOf(stage) {
  const now = new Date(); const start = new Date(`${stage.start_date}T00:00:00`); const end = new Date(`${stage.end_date}T23:59:59`);
  if (now < start) return ['À venir', 'upcoming']; if (now > end) return ['Terminé', 'done']; return ['En cours', 'active'];
}
function render() {
  const query = $('#search-input').value.toLowerCase();
  const filtered = state.stages.filter((stage) => [stage.student_name, stage.company, stage.title].some((value) => value.toLowerCase().includes(query)));
  $('#total-count').textContent = state.stages.length; $('#company-count').textContent = new Set(state.stages.map((stage) => stage.company)).size;
  $('#active-count').textContent = state.stages.filter((stage) => statusOf(stage)[1] === 'active').length;
  $('#upcoming-count').textContent = state.stages.filter((stage) => statusOf(stage)[1] === 'upcoming').length;
  $('#stages-body').innerHTML = filtered.map((stage) => { const [label, className] = statusOf(stage); return `<tr><td><div class="student-cell"><span class="student-avatar">${initials(stage.student_name)}</span>${stage.student_name}</div></td><td class="company">${stage.company}</td><td>${stage.title}</td><td class="period">${dateLabel(stage.start_date)}<br>${dateLabel(stage.end_date)}</td><td><span class="badge ${className}">${label}</span></td><td><button class="action-button" data-edit="${stage.id}" title="Modifier">⋯</button></td></tr>`; }).join('');
  $('#empty-state').classList.toggle('hidden', filtered.length !== 0); $('#stages-body').classList.toggle('hidden', filtered.length === 0);
  document.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => openModal(Number(button.dataset.edit))));
}
async function loadStages() { try { const response = await fetch('/stages'); state.stages = await response.json(); render(); } catch { showToast('Impossible de charger les stages.'); } }
function openModal(id = null) { state.editingId = id; const form = $('#stage-form'); form.reset(); $('#form-error').textContent = ''; $('#modal-title').textContent = id ? 'Modifier le stage' : 'Ajouter un stage'; if (id) { const stage = state.stages.find((item) => item.id === id); Object.entries(stage).forEach(([key, value]) => { if (form.elements[key]) form.elements[key].value = value; }); } $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); state.editingId = null; }
async function saveStage(event) { event.preventDefault(); const data = Object.fromEntries(new FormData(event.target)); if (data.end_date < data.start_date) { $('#form-error').textContent = 'La date de fin doit être après la date de début.'; return; } const url = state.editingId ? `/stages/${state.editingId}` : '/stages'; const response = await fetch(url, { method: state.editingId ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); if (!response.ok) { $('#form-error').textContent = 'Une erreur est survenue.'; return; } closeModal(); await loadStages(); showToast(state.editingId ? 'Stage modifié.' : 'Stage ajouté.'); }
function showToast(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.remove('hidden'); setTimeout(() => toast.classList.add('hidden'), 2500); }
$('#add-btn').addEventListener('click', () => openModal()); $('#close-modal').addEventListener('click', closeModal); $('#cancel-btn').addEventListener('click', closeModal); $('#stage-form').addEventListener('submit', saveStage); $('#search-input').addEventListener('input', render); $('#refresh-btn').addEventListener('click', loadStages); $('#modal').addEventListener('click', (event) => { if (event.target.id === 'modal') closeModal(); }); loadStages();
