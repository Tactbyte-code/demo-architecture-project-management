import { useState, useMemo, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plus, Search, Pencil, Archive, Trash2, ArrowUpDown, FolderOpen } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatDateIN, formatINR, filterAndSort, validateEntity } from '../utils/formatters.js';
import {
  StatusText,
  ProgressBar,
  Modal,
  Field,
  EmptyState,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const PROJECT_STATUSES = ['Planning', 'In Progress', 'On Hold', 'Delayed', 'Completed', 'Cancelled'];

const EMPTY_PROJECT = {
  name: '',
  clientId: '',
  type: 'Residential',
  location: '',
  managerId: 'emp-1',
  plotArea: '',
  builtUpArea: '',
  carpetArea: '',
  startDate: '2026-12-15',
  expectedCompletion: '2027-12-15',
  stage: 'Concept & Site Survey',
  status: 'Planning',
  progress: 10,
  agreedFees: '',
  estimatedBudget: '',
};

export default function Projects() {
  const { state, addItem, updateItem, deleteItem, requestConfirm, getClientById, getEmployeeById } = useApp();
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showArchived, setShowArchived] = useState(false);
  const [sortKey, setSortKey] = useState('startDate');
  const [sortDir, setSortDir] = useState('desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (location.state?.openNew) openAdd();
  }, [location.state]);

  const rows = useMemo(() => {
    const visible = state.projects
      .filter((p) => (showArchived ? Boolean(p.archived) : !p.archived))
      .map((p) => ({
        ...p,
        clientName: getClientById(p.clientId)?.name || '—',
        managerName: getEmployeeById(p.managerId)?.name || '—',
      }));

    return filterAndSort(visible, {
      query,
      searchFields: ['name', 'code', 'clientName', 'location', 'type', 'managerName', 'stage'],
      filters: { type: categoryFilter, status: statusFilter },
      sortKey,
      sortDir,
    });
  }, [state.projects, showArchived, query, categoryFilter, statusFilter, sortKey, sortDir, getClientById, getEmployeeById]);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_PROJECT,
      clientId: state.clients[0]?.id || '',
      managerId: state.employees[0]?.id || 'emp-1',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (prj) => {
    setEditingId(prj.id);
    setForm({
      ...EMPTY_PROJECT,
      ...prj,
      agreedFees: prj.agreedFees ?? '',
      estimatedBudget: prj.estimatedBudget ?? '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = validateEntity('project', form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const payload = {
      ...form,
      progress: Math.min(100, Math.max(0, Number(form.progress) || 0)),
      agreedFees: Number(form.agreedFees) || 0,
      estimatedBudget: Number(form.estimatedBudget) || 0,
    };

    if (editingId) {
      updateItem('projects', editingId, payload, `Updated project "${form.name}"`);
    } else {
      const code = `ANS-26-${String(state.projects.length + 1).padStart(3, '0')}`;
      addItem(
        'projects',
        {
          ...payload,
          code,
          teamIds: [form.managerId],
          archived: false,
          milestones: [
            { id: `ms-${Date.now()}`, name: 'Site Survey & Concept Design', plannedDate: form.startDate, actualDate: '', status: 'In Progress', dependency: 'None' },
          ],
        },
        'prj',
        `Created project "${form.name}"`
      );
    }
    setModalOpen(false);
  };

  const handleArchiveToggle = (prj) => {
    updateItem(
      'projects',
      prj.id,
      { archived: !prj.archived },
      prj.archived ? `Restored "${prj.name}"` : `Archived "${prj.name}"`
    );
  };

  const handleDelete = (prj) => {
    requestConfirm({
      title: 'Delete Project',
      message: `Permanently delete "${prj.name}" (${prj.code})? This cannot be undone.`,
      confirmLabel: 'Delete Project',
      onConfirm: () => deleteItem('projects', prj.id, `Deleted project "${prj.name}"`),
    });
  };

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
              placeholder="Search project, client, city..."
              aria-label="Search projects"
              className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded focus:outline-none focus:bg-white focus:border-[#315C3F]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded"
          >
            <option value="All">All Categories</option>
            {state.settings.projectCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded"
          >
            <option value="All">All Statuses</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`px-2.5 py-1.5 text-[12px] border rounded ${
              showArchived ? 'bg-[#DDF2CF] border-[#315C3F]/30 text-[#202522] font-medium' : 'bg-white border-[#DCE1DC] text-[#525B54]'
            }`}
          >
            {showArchived ? 'Showing Archived' : 'View Archived'}
          </button>
        </div>

        <button type="button" onClick={openAdd} className={btnPrimaryClass}>
          <Plus className="w-3.5 h-3.5" /> Add Project
        </button>
      </div>

      {/* Summary Meta */}
      <div className="py-2 text-[11.5px] text-[#777F79] flex flex-wrap items-center justify-between gap-2">
        <span>Showing {rows.length} project{rows.length === 1 ? '' : 's'}</span>
        <span>
          Total Consultancy Fees:{' '}
          <strong className="text-[#202522] font-mono tabular-nums">
            {formatINR(rows.reduce((s, p) => s + Number(p.agreedFees || 0), 0))}
          </strong>
        </span>
      </div>

      {/* Compact Project Table */}
      <div className="overflow-x-auto border border-[#E7EAE7] rounded">
        {rows.length === 0 ? (
          <EmptyState
            title={showArchived ? 'No archived projects' : 'No projects found'}
            description="Adjust filters or create a new architectural commission."
            actionLabel={!showArchived ? 'Add Project' : undefined}
            onAction={!showArchived ? openAdd : undefined}
          />
        ) : (
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase tracking-[0.03em]">
                <th className="py-2 px-3">
                  <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-[#202522]">
                    Project Name <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2 px-3">Client</th>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Location</th>
                <th className="py-2 px-3">Project Manager</th>
                <th className="py-2 px-3">Start Date</th>
                <th className="py-2 px-3">
                  <button type="button" onClick={() => toggleSort('expectedCompletion')} className="inline-flex items-center gap-1 hover:text-[#202522]">
                    Expected Completion <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2 px-3 w-[125px]">
                  <button type="button" onClick={() => toggleSort('progress')} className="inline-flex items-center gap-1 hover:text-[#202522]">
                    Progress <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE7]">
              {rows.map((prj) => (
                <tr key={prj.id} className="hover:bg-[#F5FBF1] transition-colors">
                  <td className="py-2 px-3">
                    <Link to={`/projects/${prj.id}`} className="font-medium text-[#202522] hover:text-[#315C3F] hover:underline block">
                      {prj.name}
                    </Link>
                    <span className="text-[10.5px] font-mono text-[#777F79]">{prj.code}</span>
                  </td>
                  <td className="py-2 px-3 text-[#444A46] whitespace-nowrap">{prj.clientName}</td>
                  <td className="py-2 px-3 text-[#525B54] whitespace-nowrap">{prj.type}</td>
                  <td className="py-2 px-3 text-[#777F79] whitespace-nowrap">{prj.location.split(',')[0]}</td>
                  <td className="py-2 px-3 text-[#525B54] whitespace-nowrap">{prj.managerName}</td>
                  <td className="py-2 px-3 font-mono tabular-nums text-[12px] text-[#777F79] whitespace-nowrap">
                    {formatDateIN(prj.startDate)}
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-[12px] text-[#525B54] whitespace-nowrap">
                    {formatDateIN(prj.expectedCompletion)}
                  </td>
                  <td className="py-2 px-3">
                    <ProgressBar value={prj.progress} />
                  </td>
                  <td className="py-2 px-3">
                    <StatusText status={prj.status} />
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Link to={`/projects/${prj.id}`} aria-label={`Open ${prj.name}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded" title="Open Workspace">
                        <FolderOpen className="w-3.5 h-3.5" />
                      </Link>
                      <button type="button" onClick={() => openEdit(prj)} aria-label={`Edit ${prj.name}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded" title="Edit Project">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleArchiveToggle(prj)} aria-label={`Archive ${prj.name}`} className="p-1 text-[#525B54] hover:text-[#9A6312] rounded" title={prj.archived ? 'Restore' : 'Archive'}>
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleDelete(prj)} aria-label={`Delete ${prj.name}`} className="p-1 text-[#525B54] hover:text-[#A63A3A] rounded" title="Delete Project">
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

      {/* Add / Edit Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Project' : 'Create New Project'}
        widthClass="max-w-2xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="project-form" className={btnPrimaryClass}>
              {editingId ? 'Save Project' : 'Create Project'}
            </button>
          </>
        }
      >
        <form id="project-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Project Name" required error={errors.name} className="sm:col-span-2">
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Modern Residential House – Beltola, Guwahati" className={inputClass} />
          </Field>
          <Field label="Client" required error={errors.clientId}>
            <select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className={inputClass}>
              <option value="">Select client</option>
              {state.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Project Category" required error={errors.type}>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={inputClass}>
              {state.settings.projectCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Project Location" required error={errors.location}>
            <input type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Beltola, Guwahati, Assam – 781028" className={inputClass} />
          </Field>
          <Field label="Project Manager">
            <select value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })} className={inputClass}>
              {state.employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
            </select>
          </Field>
          <Field label="Plot Area">
            <input type="text" value={form.plotArea} onChange={(e) => setForm({ ...form, plotArea: e.target.value })} placeholder="3,600 sq. ft." className={inputClass} />
          </Field>
          <Field label="Built-up Area">
            <input type="text" value={form.builtUpArea} onChange={(e) => setForm({ ...form, builtUpArea: e.target.value })} placeholder="3,120 sq. ft." className={inputClass} />
          </Field>
          <Field label="Start Date" required error={errors.startDate}>
            <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Expected Completion">
            <input type="date" value={form.expectedCompletion} onChange={(e) => setForm({ ...form, expectedCompletion: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Agreed Consultancy Fees (₹)">
            <input type="number" min="0" value={form.agreedFees} onChange={(e) => setForm({ ...form, agreedFees: e.target.value })} placeholder="550000" className={inputClass} />
          </Field>
          <Field label="Estimated Construction Budget (₹)">
            <input type="number" min="0" value={form.estimatedBudget} onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })} placeholder="6800000" className={inputClass} />
          </Field>
          <Field label="Current Stage">
            <input type="text" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} placeholder="Superstructure & Brickwork" className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputClass}>
                {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Progress (%)">
              <input type="number" min="0" max="100" value={form.progress} onChange={(e) => setForm({ ...form, progress: e.target.value })} className={inputClass} />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
};