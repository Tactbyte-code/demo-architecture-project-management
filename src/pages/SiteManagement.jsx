import React, { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Search, Eye, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatDateIN, filterAndSort, validateEntity } from '../utils/formatters.js';
import {
  StatusText,
  ProgressBar,
  Modal,
  Field,
  EmptyState,
  ArchitecturalPreview,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const INSPECTION_STATUSES = ['Satisfactory', 'Approved', 'Action Required', 'Critical'];

export default function SiteManagement() {
  const { state, addItem, updateItem, deleteItem, requestConfirm, getProjectById } = useApp();
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedUpdate, setSelectedUpdate] = useState(null);

  const [form, setForm] = useState({
    projectId: state.projects[0]?.id || '',
    visitDate: '2026-12-15',
    supervisor: 'Pritam Deka',
    stage: '',
    progress: 50,
    inspectionStatus: 'Satisfactory',
    notes: '',
    issues: '',
    correctiveAction: '',
    fileUrl: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (location.state?.openNew) openAdd();
  }, [location.state]);

  const rows = useMemo(() => {
    const enriched = state.siteUpdates.map((s) => {
      const prj = getProjectById(s.projectId);
      return {
        ...s,
        projectName: prj?.name || '—',
        siteLocation: prj?.location || '—',
      };
    });
    return filterAndSort(enriched, {
      query,
      searchFields: ['projectName', 'siteLocation', 'supervisor', 'stage', 'notes', 'issues'],
      filters: { inspectionStatus: statusFilter },
      sortKey: 'visitDate',
      sortDir: 'desc',
    });
  }, [state.siteUpdates, query, statusFilter, getProjectById]);

  const openAdd = () => {
    const prj = state.projects[0];
    setForm({
      projectId: prj?.id || '',
      visitDate: '2026-12-15',
      supervisor: 'Pritam Deka',
      stage: prj?.stage || 'Superstructure Inspection',
      progress: prj?.progress || 50,
      inspectionStatus: 'Satisfactory',
      notes: '',
      issues: 'None observed',
      correctiveAction: 'Continue as per sanctioned drawings',
      fileUrl: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, fileUrl: typeof reader.result === 'string' ? reader.result : '' }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = validateEntity('siteUpdate', form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const progressNum = Math.min(100, Math.max(0, Number(form.progress) || 0));
    addItem(
      'siteUpdates',
      { ...form, progress: progressNum, previewType: 'site' },
      'site',
      'Site inspection report logged'
    );
    // Sync project progress & stage if updated
    if (form.projectId) {
      updateItem('projects', form.projectId, { progress: progressNum, stage: form.stage || undefined });
    }
    setModalOpen(false);
  };

  return (
    <div className="px-4 lg:px-6 py-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#E7EAE7]">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#777F79] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search site visits, location, supervisor..."
              aria-label="Search site updates"
              className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded focus:outline-none focus:bg-white focus:border-[#315C3F]"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by inspection status" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
            <option value="All">All Inspection Statuses</option>
            {INSPECTION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button type="button" onClick={openAdd} className={btnPrimaryClass}>
          <Plus className="w-3.5 h-3.5" /> Record Site Visit
        </button>
      </div>

      <div className="py-2 text-[11.5px] text-[#777F79]">
        Showing {rows.length} site inspection logs across Assam &amp; North-East sites
      </div>

      {/* Site Management Table */}
      <div className="overflow-x-auto border border-[#E7EAE7] rounded">
        {rows.length === 0 ? (
          <EmptyState title="No site inspection records" actionLabel="Record Site Visit" onAction={openAdd} />
        ) : (
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                <th className="py-2 px-3">Project</th>
                <th className="py-2 px-3">Site Location</th>
                <th className="py-2 px-3">Visit Date</th>
                <th className="py-2 px-3">Site Supervisor</th>
                <th className="py-2 px-3 w-[125px]">Construction Progress</th>
                <th className="py-2 px-3">Inspection Status</th>
                <th className="py-2 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE7]">
              {rows.map((su) => (
                <tr key={su.id} className="hover:bg-[#F5FBF1] transition-colors">
                  <td className="py-2 px-3">
                    <button type="button" onClick={() => setSelectedUpdate(su)} className="font-medium text-[#202522] hover:text-[#315C3F] hover:underline text-left">
                      {su.projectName}
                    </button>
                    <div className="text-[11px] text-[#777F79]">{su.stage}</div>
                  </td>
                  <td className="py-2 px-3 text-[#525B54] whitespace-nowrap">{su.siteLocation.split(',')[0]}</td>
                  <td className="py-2 px-3 font-mono text-[12px] text-[#525B54] whitespace-nowrap">{formatDateIN(su.visitDate)}</td>
                  <td className="py-2 px-3 text-[#444A46] whitespace-nowrap">{su.supervisor}</td>
                  <td className="py-2 px-3"><ProgressBar value={su.progress} /></td>
                  <td className="py-2 px-3"><StatusText status={su.inspectionStatus} /></td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => setSelectedUpdate(su)} aria-label={`View inspection for ${su.projectName}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestConfirm({
                            title: 'Delete Site Report',
                            message: `Remove site visit record from ${formatDateIN(su.visitDate)}?`,
                            onConfirm: () => deleteItem('siteUpdates', su.id, 'Site inspection removed'),
                          })
                        }
                        aria-label={`Delete site report ${su.id}`}
                        className="p-1 text-[#525B54] hover:text-[#A63A3A] rounded"
                      >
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

      {/* Record Site Visit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Site Visit & Inspection Report"
        widthClass="max-w-2xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="site-form" className={btnPrimaryClass}>Save Inspection Report</button>
          </>
        }
      >
        <form id="site-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Project" required error={errors.projectId} className="sm:col-span-2">
            <select
              value={form.projectId}
              onChange={(e) => {
                const p = getProjectById(e.target.value);
                setForm({ ...form, projectId: e.target.value, stage: p?.stage || form.stage, progress: p?.progress ?? form.progress });
              }}
              className={inputClass}
            >
              {state.projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Site Visit Date" required error={errors.visitDate}>
            <input type="date" value={form.visitDate} onChange={(e) => setForm({ ...form, visitDate: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Site Supervisor" required error={errors.supervisor}>
            <select value={form.supervisor} onChange={(e) => setForm({ ...form, supervisor: e.target.value })} className={inputClass}>
              {state.employees.map((e) => <option key={e.id} value={e.name}>{e.name} ({e.role})</option>)}
            </select>
          </Field>
          <Field label="Construction Stage">
            <input type="text" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Progress (%)">
              <input type="number" min="0" max="100" value={form.progress} onChange={(e) => setForm({ ...form, progress: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Inspection Status">
              <select value={form.inspectionStatus} onChange={(e) => setForm({ ...form, inspectionStatus: e.target.value })} className={inputClass}>
                {INSPECTION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Site Photograph (Optional)" className="sm:col-span-2">
            <input type="file" accept="image/*" onChange={handlePhotoSelect} className={inputClass} />
          </Field>
          <Field label="Inspection Notes & Observations" required error={errors.notes} className="sm:col-span-2">
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Concrete curing, rebar checks, masonry alignment..." className={inputClass} />
          </Field>
          <Field label="Issues Identified" className="sm:col-span-2">
            <textarea rows={2} value={form.issues} onChange={(e) => setForm({ ...form, issues: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Corrective Actions" className="sm:col-span-2">
            <textarea rows={2} value={form.correctiveAction} onChange={(e) => setForm({ ...form, correctiveAction: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>

      {/* Inspection Report Details Modal */}
      <Modal
        open={Boolean(selectedUpdate)}
        onClose={() => setSelectedUpdate(null)}
        title={selectedUpdate?.projectName || 'Site Inspection Report'}
        subtitle={selectedUpdate ? `${formatDateIN(selectedUpdate.visitDate)} · Supervisor: ${selectedUpdate.supervisor}` : ''}
        widthClass="max-w-2xl"
      >
        {selectedUpdate && (
          <div className="space-y-4 text-[12.5px]">
            <ArchitecturalPreview type={selectedUpdate.previewType || 'site'} fileUrl={selectedUpdate.fileUrl} title={selectedUpdate.stage} />
            <div className="grid grid-cols-3 gap-3 py-2 border-y border-[#E7EAE7]">
              <div><div className="text-[11px] text-[#777F79]">Stage</div><div className="font-medium">{selectedUpdate.stage}</div></div>
              <div><div className="text-[11px] text-[#777F79]">Progress</div><div className="font-mono font-semibold">{selectedUpdate.progress}%</div></div>
              <div><div className="text-[11px] text-[#777F79]">Status</div><StatusText status={selectedUpdate.inspectionStatus} /></div>
            </div>
            <div><strong className="text-[#202522]">Observations:</strong> <span className="text-[#444A46]">{selectedUpdate.notes}</span></div>
            <div><strong className="text-[#A63A3A]">Issues:</strong> <span className="text-[#444A46]">{selectedUpdate.issues}</span></div>
            <div><strong className="text-[#2B613C]">Corrective Actions:</strong> <span className="text-[#444A46]">{selectedUpdate.correctiveAction}</span></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
