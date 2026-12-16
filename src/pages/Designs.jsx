import React, { useState, useMemo } from 'react';
import { Plus, Search, Eye, Trash2, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatDateIN, filterAndSort } from '../utils/formatters.js';
import {
  StatusText,
  Modal,
  Field,
  EmptyState,
  ArchitecturalPreview,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const DESIGN_CATEGORIES = [
  'Floor Plans',
  'Elevations',
  'Sections',
  'Site Plans',
  '3D Renders',
  'Interior Designs',
  'Structural Drawings',
  'MEP Drawings',
];

const APPROVAL_STATUSES = ['Draft', 'Submitted', 'Under Review', 'Approved', 'Changes Requested'];

export default function Designs() {
  const { state, addItem, updateItem, deleteItem, requestConfirm, getProjectById } = useApp();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    projectId: state.projects[0]?.id || '',
    category: 'Floor Plans',
    version: 'v1.0',
    approvalStatus: 'Submitted',
    author: state.settings.adminName,
    feedback: '',
    fileUrl: '',
  });

  const [selected, setSelected] = useState(null);
  const [newRevisionNote, setNewRevisionNote] = useState('');
  const [feedbackDraft, setFeedbackDraft] = useState('');

  const rows = useMemo(() => {
    const enriched = state.designs.map((d) => ({
      ...d,
      projectName: getProjectById(d.projectId)?.name || '—',
      projectCode: getProjectById(d.projectId)?.code || '',
    }));
    return filterAndSort(enriched, {
      query,
      searchFields: ['name', 'projectName', 'category', 'author', 'version'],
      filters: { category: categoryFilter, approvalStatus: statusFilter },
      sortKey: 'submissionDate',
      sortDir: 'desc',
    });
  }, [state.designs, query, categoryFilter, statusFilter, getProjectById]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        name: prev.name || file.name.replace(/\.[^.]+$/, ''),
        fileUrl: typeof reader.result === 'string' ? reader.result : '',
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const previewMap = {
      'Floor Plans': 'floorplan',
      Elevations: 'elevation',
      Sections: 'section',
      'Site Plans': 'siteplan',
      '3D Renders': 'render',
      'Interior Designs': 'interior',
      'Structural Drawings': 'structural',
      'MEP Drawings': 'mep',
    };
    addItem(
      'designs',
      {
        ...form,
        submissionDate: '2026-12-15',
        previewType: previewMap[form.category] || 'floorplan',
        revisions: [{ version: form.version, date: '2026-12-15', note: form.feedback || 'Initial submission uploaded.' }],
      },
      'des',
      `Uploaded "${form.name}" (${form.version})`
    );
    setUploadOpen(false);
    setForm({
      name: '',
      projectId: state.projects[0]?.id || '',
      category: 'Floor Plans',
      version: 'v1.0',
      approvalStatus: 'Submitted',
      author: state.settings.adminName,
      feedback: '',
      fileUrl: '',
    });
  };

  const openInspector = (design) => {
    setSelected(design);
    setFeedbackDraft(design.feedback || '');
    setNewRevisionNote('');
  };

  const handleAddRevision = (e) => {
    e.preventDefault();
    if (!selected || !newRevisionNote.trim()) return;
    const currentNum = parseFloat(String(selected.version).replace(/[^0-9.]/g, '')) || 1;
    const nextVersion = `v${(currentNum + 0.1).toFixed(1)}`;
    const nextRevs = [...(selected.revisions || []), { version: nextVersion, date: '2026-12-15', note: newRevisionNote.trim() }];
    updateItem(
      'designs',
      selected.id,
      { version: nextVersion, feedback: feedbackDraft, revisions: nextRevs, submissionDate: '2026-12-15' },
      `Logged revision ${nextVersion}`
    );
    setSelected({ ...selected, version: nextVersion, feedback: feedbackDraft, revisions: nextRevs });
    setNewRevisionNote('');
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
              placeholder="Search drawing name, project..."
              aria-label="Search designs"
              className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded focus:outline-none focus:bg-white focus:border-[#315C3F]"
            />
          </div>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filter by category" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
            <option value="All">All Categories</option>
            {DESIGN_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by approval status" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
            <option value="All">All Approval Statuses</option>
            {APPROVAL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <button type="button" onClick={() => setUploadOpen(true)} className={btnPrimaryClass}>
          <Upload className="w-3.5 h-3.5" /> Upload Drawing
        </button>
      </div>

      <div className="py-2 text-[11.5px] text-[#777F79]">
        Showing {rows.length} design submissions across all projects
      </div>

      {/* Compact Table */}
      <div className="overflow-x-auto border border-[#E7EAE7] rounded">
        {rows.length === 0 ? (
          <EmptyState title="No design submissions found" actionLabel="Upload Drawing" onAction={() => setUploadOpen(true)} />
        ) : (
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                <th className="py-2 px-3 w-[80px]">Preview</th>
                <th className="py-2 px-3">Design Name</th>
                <th className="py-2 px-3">Project</th>
                <th className="py-2 px-3">Category</th>
                <th className="py-2 px-3">Version</th>
                <th className="py-2 px-3">Submission Date</th>
                <th className="py-2 px-3">Approval Status</th>
                <th className="py-2 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE7]">
              {rows.map((d) => (
                <tr key={d.id} className="hover:bg-[#F5FBF1] transition-colors">
                  <td className="py-2 px-3">
                    <button type="button" onClick={() => openInspector(d)} aria-label={`Inspect ${d.name}`}>
                      <ArchitecturalPreview type={d.previewType} fileUrl={d.fileUrl} title={d.name} compact />
                    </button>
                  </td>
                  <td className="py-2 px-3">
                    <button type="button" onClick={() => openInspector(d)} className="font-medium text-[#202522] hover:text-[#315C3F] hover:underline text-left">
                      {d.name}
                    </button>
                    <div className="text-[11px] text-[#777F79]">By {d.author}</div>
                  </td>
                  <td className="py-2 px-3 text-[#525B54] max-w-[200px] truncate">{d.projectName}</td>
                  <td className="py-2 px-3 text-[#525B54] whitespace-nowrap">{d.category}</td>
                  <td className="py-2 px-3 font-mono text-[12px] text-[#202522]">{d.version}</td>
                  <td className="py-2 px-3 font-mono text-[12px] text-[#777F79] whitespace-nowrap">{formatDateIN(d.submissionDate)}</td>
                  <td className="py-2 px-3">
                    <select
                      value={d.approvalStatus}
                      onChange={(e) => updateItem('designs', d.id, { approvalStatus: e.target.value }, `Marked ${d.name} as ${e.target.value}`)}
                      aria-label={`Approval status for ${d.name}`}
                      className="px-2 py-0.5 text-[11.5px] bg-white border border-[#DCE1DC] rounded"
                    >
                      {APPROVAL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => openInspector(d)} aria-label={`Preview ${d.name}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestConfirm({
                            title: 'Delete Design Submission',
                            message: `Remove "${d.name}" from drawings?`,
                            onConfirm: () => deleteItem('designs', d.id, 'Drawing removed'),
                          })
                        }
                        aria-label={`Delete ${d.name}`}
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

      {/* Upload Design Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Architectural Design / Drawing"
        widthClass="max-w-xl"
        footer={
          <>
            <button type="button" onClick={() => setUploadOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="design-upload-form" className={btnPrimaryClass}>Upload Submission</button>
          </>
        }
      >
        <form id="design-upload-form" onSubmit={handleUpload} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Select Local Image / PDF (optional)" className="sm:col-span-2">
            <input type="file" accept="image/*,.pdf" onChange={handleFileChange} className={inputClass} />
          </Field>
          <Field label="Design / Sheet Title" required className="sm:col-span-2">
            <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Ground Floor Working Plan Rev 3" className={inputClass} />
          </Field>
          <Field label="Project" className="sm:col-span-2">
            <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className={inputClass}>
              {state.projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Category">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass}>
              {DESIGN_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Version">
            <input type="text" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Approval Status">
            <select value={form.approvalStatus} onChange={(e) => setForm({ ...form, approvalStatus: e.target.value })} className={inputClass}>
              {APPROVAL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Prepared By">
            <input type="text" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Submission Notes" className="sm:col-span-2">
            <textarea rows={2} value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>

      {/* Design Preview & Revision History Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || 'Design Preview'}
        subtitle={selected ? `${selected.category} · ${selected.version} · ${selected.projectName}` : ''}
        widthClass="max-w-2xl"
      >
        {selected && (
          <div className="space-y-4">
            <ArchitecturalPreview type={selected.previewType} fileUrl={selected.fileUrl} title={selected.name} />

            <div>
              <label className="block text-[11.5px] font-semibold text-[#202522] mb-1">Client / Studio Feedback Notes</label>
              <div className="flex gap-2">
                <input type="text" value={feedbackDraft} onChange={(e) => setFeedbackDraft(e.target.value)} className={inputClass} />
                <button
                  type="button"
                  onClick={() => {
                    updateItem('designs', selected.id, { feedback: feedbackDraft }, 'Feedback notes saved');
                    setSelected({ ...selected, feedback: feedbackDraft });
                  }}
                  className={btnSecondaryClass}
                >
                  Save Note
                </button>
              </div>
            </div>

            <div>
              <div className="text-[12px] font-semibold text-[#202522] mb-1.5">Revision History</div>
              <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12px] mb-3">
                {(selected.revisions || []).map((r, i) => (
                  <div key={i} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#315C3F]">{r.version}</span>
                    <span className="flex-1 px-2 text-[#444A46]">{r.note}</span>
                    <span className="font-mono text-[11px] text-[#777F79]">{formatDateIN(r.date)}</span>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddRevision} className="flex gap-2">
                <input
                  type="text"
                  value={newRevisionNote}
                  onChange={(e) => setNewRevisionNote(e.target.value)}
                  placeholder="Log new revision summary..."
                  className={inputClass}
                />
                <button type="submit" className={btnPrimaryClass}>
                  <Plus className="w-3.5 h-3.5" /> Log Revision
                </button>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
