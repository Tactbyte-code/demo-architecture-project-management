import React, { useState, useMemo, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatDateIN, filterAndSort, validateEntity } from '../utils/formatters.js';
import {
  StatusText,
  Modal,
  Field,
  EmptyState,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed', 'Blocked'];
const PRIORITIES = ['High', 'Medium', 'Low'];

const EMPTY_TASK = {
  title: '',
  projectId: '',
  assigneeId: 'emp-1',
  priority: 'Medium',
  startDate: '2026-12-15',
  dueDate: '2026-12-25',
  status: 'To Do',
  description: '',
};

export default function TaskList() {
  const { state, addItem, updateItem, deleteItem, requestConfirm, getProjectById, getEmployeeById } = useApp();
  const location = useLocation();

  const [viewMode, setViewMode] = useState('list'); // list | kanban | calendar
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [projectFilter, setProjectFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_TASK);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (location.state?.openNew) openAdd();
  }, [location.state]);

  const tasks = useMemo(() => {
    const enriched = state.tasks.map((t) => ({
      ...t,
      projectName: getProjectById(t.projectId)?.name || '—',
      projectCode: getProjectById(t.projectId)?.code || '',
      assigneeName: getEmployeeById(t.assigneeId)?.name || 'Unassigned',
    }));
    return filterAndSort(enriched, {
      query,
      searchFields: ['title', 'description', 'projectName', 'assigneeName'],
      filters: { status: statusFilter, priority: priorityFilter, projectId: projectFilter },
      sortKey: 'dueDate',
      sortDir: 'asc',
    });
  }, [state.tasks, query, statusFilter, priorityFilter, projectFilter, getProjectById, getEmployeeById]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_TASK, projectId: state.projects[0]?.id || '', assigneeId: state.employees[0]?.id || 'emp-1' });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (task) => {
    setEditingId(task.id);
    setForm({ ...EMPTY_TASK, ...task });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = validateEntity('task', form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    if (editingId) {
      updateItem('tasks', editingId, form, `Updated task "${form.title}"`);
    } else {
      addItem('tasks', form, 'tsk', `Created task "${form.title}"`);
    }
    setModalOpen(false);
  };

  const handleDelete = (task) => {
    requestConfirm({
      title: 'Delete Task',
      message: `Delete task "${task.title}"?`,
      onConfirm: () => deleteItem('tasks', task.id, 'Task deleted'),
    });
  };

  // December 2026 calendar grid (Dec 1, 2026 = Tuesday)
  const decDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 2; i++) days.push(null); // Mon, Tue offset (Sun=0, Mon=1, Tue=2)
    for (let d = 1; d <= 31; d++) {
      const iso = `2026-12-${String(d).padStart(2, '0')}`;
      days.push({ day: d, iso, items: tasks.filter((t) => t.dueDate === iso) });
    }
    return days;
  }, [tasks]);

  return (
    <div className="px-4 lg:px-6 py-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#E7EAE7]">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#777F79] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tasks, employee, project..."
              aria-label="Search tasks"
              className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded focus:outline-none focus:bg-white focus:border-[#315C3F]"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
            <option value="All">All Statuses</option>
            {TASK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} aria-label="Filter by priority" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
            <option value="All">All Priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} aria-label="Filter by project" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded max-w-[210px]">
            <option value="All">All Projects</option>
            {state.projects.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#DCE1DC] rounded overflow-hidden text-[12px]">
            {[
              { id: 'list', label: 'List' },
              { id: 'kanban', label: 'Kanban' },
              { id: 'calendar', label: 'Calendar' },
            ].map((v, idx) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setViewMode(v.id)}
                className={`px-2.5 py-1 ${idx > 0 ? 'border-l border-[#DCE1DC]' : ''} ${
                  viewMode === v.id ? 'bg-[#DDF2CF] text-[#202522] font-medium' : 'bg-white text-[#525B54]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={openAdd} className={btnPrimaryClass}>
            <Plus className="w-3.5 h-3.5" /> Add Task
          </button>
        </div>
      </div>

      <div className="py-2 text-[11.5px] text-[#777F79]">
        Showing {tasks.length} of {state.tasks.length} studio tasks
      </div>

      {/* VIEW 1: COMPACT LIST TABLE */}
      {viewMode === 'list' && (
        <div className="overflow-x-auto border border-[#E7EAE7] rounded">
          {tasks.length === 0 ? (
            <EmptyState title="No tasks match your filters" actionLabel="Add Task" onAction={openAdd} />
          ) : (
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3">Task Name</th>
                  <th className="py-2 px-3">Project</th>
                  <th className="py-2 px-3">Assigned Employee</th>
                  <th className="py-2 px-3">Priority</th>
                  <th className="py-2 px-3">Start</th>
                  <th className="py-2 px-3">Due Date</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-[#F5FBF1] transition-colors">
                    <td className="py-2 px-3">
                      <div className="font-medium text-[#202522]">{task.title}</div>
                      {task.description && <div className="text-[11px] text-[#777F79] line-clamp-1">{task.description}</div>}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <Link to={`/projects/${task.projectId}`} className="text-[#315C3F] hover:underline text-[12px]">
                        {task.projectCode}
                      </Link>
                      <div className="text-[11px] text-[#777F79] max-w-[180px] truncate">{task.projectName}</div>
                    </td>
                    <td className="py-2 px-3 text-[#444A46] whitespace-nowrap">{task.assigneeName}</td>
                    <td className="py-2 px-3"><StatusText status={task.priority} /></td>
                    <td className="py-2 px-3 font-mono text-[11.5px] text-[#777F79] whitespace-nowrap">{formatDateIN(task.startDate)}</td>
                    <td className="py-2 px-3 font-mono text-[12px] text-[#202522] whitespace-nowrap">{formatDateIN(task.dueDate)}</td>
                    <td className="py-2 px-3">
                      <select
                        value={task.status}
                        onChange={(e) => updateItem('tasks', task.id, { status: e.target.value }, `Task marked ${e.target.value}`)}
                        aria-label={`Status for ${task.title}`}
                        className="px-2 py-0.5 text-[11.5px] bg-white border border-[#DCE1DC] rounded"
                      >
                        {TASK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => openEdit(task)} aria-label={`Edit ${task.title}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDelete(task)} aria-label={`Delete ${task.title}`} className="p-1 text-[#525B54] hover:text-[#A63A3A] rounded">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* VIEW 2: KANBAN */}
      {viewMode === 'kanban' && (
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-5 gap-3 min-w-[960px]">
            {TASK_STATUSES.map((st) => {
              const colTasks = tasks.filter((t) => t.status === st);
              return (
                <div key={st} className="border border-[#E7EAE7] rounded bg-[#FAFBFA] flex flex-col">
                  <div className="px-3 py-2 border-b border-[#E7EAE7] bg-[#F5F7F5] flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[#202522]">{st}</span>
                    <span className="text-[11px] font-mono text-[#777F79]">{colTasks.length}</span>
                  </div>
                  <div className="p-2 space-y-2 flex-1">
                    {colTasks.map((task) => (
                      <div key={task.id} className="bg-white border border-[#E7EAE7] rounded p-2.5 text-[12px] space-y-1.5">
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-medium text-[#202522] leading-snug">{task.title}</span>
                          <StatusText status={task.priority} className="text-[10.5px]" />
                        </div>
                        <div className="text-[11px] text-[#777F79] truncate">{task.projectCode} · {task.assigneeName}</div>
                        <div className="flex items-center justify-between pt-1 border-t border-[#E7EAE7]">
                          <span className="font-mono text-[10.5px] text-[#777F79]">{formatDateIN(task.dueDate)}</span>
                          <select
                            value={task.status}
                            onChange={(e) => updateItem('tasks', task.id, { status: e.target.value }, `Moved task to ${e.target.value}`)}
                            aria-label={`Move ${task.title}`}
                            className="text-[10.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded px-1 py-0.5"
                          >
                            {TASK_STATUSES.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: CALENDAR (December 2026) */}
      {viewMode === 'calendar' && (
        <div className="border border-[#E7EAE7] rounded overflow-hidden">
          <div className="px-3 py-2 bg-[#F5F7F5] border-b border-[#E7EAE7] flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[#202522]">December 2026 — Task Deadlines</span>
            <span className="text-[11.5px] text-[#777F79]">Click any task to edit</span>
          </div>
          <div className="grid grid-cols-7 border-b border-[#E7EAE7] bg-[#FAFBFA] text-[11px] font-semibold text-[#525B54] uppercase">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="px-2 py-1.5 border-r last:border-r-0 border-[#E7EAE7]">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {decDays.map((cell, idx) => (
              <div key={idx} className="min-h-[92px] p-1.5 border-r border-b border-[#E7EAE7] bg-white">
                {cell && (
                  <>
                    <div className={`text-[11px] font-mono mb-1 ${cell.day === 15 ? 'inline-block px-1.5 py-0.5 rounded bg-[#DDF2CF] font-semibold text-[#202522]' : 'text-[#777F79]'}`}>
                      {cell.day}
                    </div>
                    <div className="space-y-1">
                      {cell.items.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => openEdit(t)}
                          className="w-full text-left px-1.5 py-0.5 text-[10.5px] rounded bg-[#F5FBF1] border border-[#DDF2CF] text-[#202522] hover:bg-[#DDF2CF] truncate"
                          title={t.title}
                        >
                          {t.title}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add / Edit Task Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Task' : 'Add Studio Task'}
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="task-list-form" className={btnPrimaryClass}>
              {editingId ? 'Save Task' : 'Create Task'}
            </button>
          </>
        }
      >
        <form id="task-list-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Task Name" required error={errors.title} className="sm:col-span-2">
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Issue Staircase Structural Sheet" className={inputClass} />
          </Field>
          <Field label="Project" required error={errors.projectId} className="sm:col-span-2">
            <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className={inputClass}>
              <option value="">Select project</option>
              {state.projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Assigned Employee">
            <select value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })} className={inputClass}>
              {state.employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.role})</option>)}
            </select>
          </Field>
          <Field label="Priority">
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className={inputClass}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="Start Date">
            <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Due Date" required error={errors.dueDate}>
            <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Status" className="sm:col-span-2">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputClass}>
              {TASK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
