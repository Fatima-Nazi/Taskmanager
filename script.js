// Elements
const form = document.getElementById('taskForm');
const taskList = document.getElementById('taskList');

const totalTasks = document.getElementById('totalTasks');
const completedTasks = document.getElementById('completedTasks');
const pendingTasks = document.getElementById('pendingTasks');
const overdueTasks = document.getElementById('overdueTasks');

// State
let tasks = [];

// Helpers
const prioritiesOrder = { High: 1, Medium: 2, Low: 3 };

function saveTasks() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}
function loadTasks() {
  tasks = JSON.parse(localStorage.getItem('tasks') || '[]');
  displayTasks();
  updateCounters();
}
function isOverdue(task) {
  return !task.done && new Date(task.dueDateTime) <= new Date();
}
function isPending(task) {
  return !task.done && new Date(task.dueDateTime) > new Date();
}

function updateCounters() {
  const now = new Date();
  totalTasks.textContent = tasks.length;
  completedTasks.textContent = tasks.filter(t => t.done).length;
  pendingTasks.textContent = tasks.filter(t => !t.done && new Date(t.dueDateTime) > now).length;    // pending = uncompleted & due in future
  overdueTasks.textContent = tasks.filter(t => !t.done && new Date(t.dueDateTime) <= now).length;   // overdue = uncompleted & past due
}

function badgeClass(priority) {
  if (priority === 'High') return 'badge badge-high';
  if (priority === 'Medium') return 'badge badge-medium';
  return 'badge badge-low';
}

// Render
function displayTasks() {
  taskList.innerHTML = '';
  const categoryFilter = document.getElementById('filterCategory')?.value || '';
  const priorityFilter = document.getElementById('filterPriority')?.value || '';

  tasks
    .filter(t => !categoryFilter || t.category === categoryFilter)
    .filter(t => !priorityFilter || t.priority === priorityFilter)
    .sort((a, b) => {
      const p = prioritiesOrder[a.priority] - prioritiesOrder[b.priority];
      if (p !== 0) return p;
      return new Date(a.dueDateTime) - new Date(b.dueDateTime);
    })
    .forEach(task => {
      const li = document.createElement('li');
      li.className = 'task-card p-4';

      const statusText = task.done ? 'Completed' : (isOverdue(task) ? 'Overdue' : 'Pending');
      const statusColor =
        task.done ? 'text-emerald-600' : isOverdue(task) ? 'text-rose-600' : 'text-amber-600';

      li.innerHTML = `
        <div class="flex items-start justify-between gap-4">
          <div class="flex items-start gap-3">
            <input type="checkbox" ${task.done ? 'checked' : ''} aria-label="toggle done"
              class="mt-1 h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-400"
              onclick="toggleDone(${task.id})"/>

            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="${task.done ? 'task-title-done' : 'font-semibold'}">${escapeHTML(task.title)}</span>
                <span class="${badgeClass(task.priority)}">${task.priority}</span>
                <span class="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">${escapeHTML(task.category)}</span>
                <span class="text-xs ${statusColor} font-semibold">${statusText}</span>
              </div>
              ${task.description ? `<p class="text-sm text-gray-600 mt-1">${escapeHTML(task.description)}</p>` : ''}
              <p class="text-xs text-gray-500 mt-1">Due: ${new Date(task.dueDateTime).toLocaleString()}</p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <button class="icon-btn text-blue-600 hover:text-blue-700" title="Edit" onclick="editTask(${task.id})" aria-label="Edit task">
              ${iconEdit}
            </button>
            <button class="icon-btn text-rose-600 hover:text-rose-700" title="Delete" onclick="deleteTask(${task.id})" aria-label="Delete task">
              ${iconTrash}
            </button>
          </div>
        </div>
      `;

      // subtle add animation
      li.style.animation = 'fadeSlide .25s ease';
      taskList.appendChild(li);
    });
}

// Actions
function toggleDone(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  saveTasks();
  displayTasks();
  updateCounters();
}

function deleteTask(id) {
  tasks = tasks.filter(x => x.id !== id);
  saveTasks();
  displayTasks();
  updateCounters();
}

function editTask(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  // preload form
  document.getElementById('taskTitle').value = t.title || '';
  document.getElementById('taskDescription').value = t.description || '';
  document.getElementById('category').value = t.category || 'Work';
  document.getElementById('priority').value = t.priority || 'Medium';

  const due = new Date(t.dueDateTime);
  document.getElementById('dueDate').value = due.toISOString().split('T')[0];
  document.getElementById('dueTime').value = due.toTimeString().slice(0,5);

  // remove existing; re-adding on submit acts as update
  deleteTask(id);
}

// Form submit
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('taskTitle').value.trim();
  const description = document.getElementById('taskDescription').value.trim();
  const category = document.getElementById('category').value;
  const priority = document.getElementById('priority').value;
  const date = document.getElementById('dueDate').value;
  const time = document.getElementById('dueTime').value;

  if (!title || !category || !priority || !date || !time) return;

  const dueDateTime = new Date(`${date}T${time}`);
  const id = Date.now();

  tasks.push({ id, title, description, category, priority, dueDateTime, done: false });
  saveTasks();
  displayTasks();
  updateCounters();
  form.reset();
});

// Simple HTML escape to prevent injection inside template strings
function escapeHTML(str) {
  return String(str)
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;')
    .replaceAll("'",'&#039;');
}

// Inline SVG icons
const iconEdit = `
<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
    d="M11 5h2m2 0h.01M4 21v-4a2 2 0 012-2h4M17 7l-9 9-3 1 1-3 9-9 2 2z"/>
</svg>`;

const iconTrash = `
<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7h6m-1-3H10a1 1 0 00-1 1v2h8V5a1 1 0 00-1-1z"/>
</svg>`;

// Tiny animation
const style = document.createElement('style');
style.textContent = `
@keyframes fadeSlide {
  from { opacity:.0; transform: translateY(6px); }
  to { opacity:1; transform: translateY(0); }
}
.icon-btn { padding: .35rem; border-radius: .5rem; transition: background .15s; }
.icon-btn:hover { background: rgba(59,130,246,.08); }
`;
document.head.appendChild(style);

// Init
loadTasks();

// Re-render on filter change
document.getElementById('filterCategory').addEventListener('change', () => displayTasks());
document.getElementById('filterPriority').addEventListener('change', () => displayTasks());
