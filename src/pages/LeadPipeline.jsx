import React, { useState, useMemo, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, Search, ArrowRightCircle, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatINR, formatDateIN, filterAndSort, validateEntity } from '../utils/formatters.js';
import {
  StatusText,
  Modal,
  Field,
  EmptyState,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
  btnSoftGreenClass,
} from '../components/common/UIPrimitives.jsx';

const STAGES = [
  'New Enquiry',
  'Contacted',
  'Consultation Scheduled',
  'Proposal Sent',
  'Negotiation',
  'Converted',
  'Lost',
];

const EMPTY_LEAD = {
  name: '',
  phone: '+91 ',
  email: '',
  location: '',
  projectType: 'Residential',
  plotArea: '',
  estimatedBudget: '',
  source: 'Client Referral',
  stage: 'New Enquiry',
  notes: '',
};

export default function LeadPipeline() {
  const { state, addItem, updateItem, deleteItem, convertLeadToClientProject, requestConfirm } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState('table'); // table | board
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_LEAD);
  const [errors, setErrors] = useState({});

  const [convertLead, setConvertLead] = useState(null);
  const [convertForm, setConvertForm] = useState({
    projectName: '',
    managerId: 'emp-1',
    builtUpArea: '2,800 sq. ft.',
    agreedFees: '',
    expectedCompletion: '2027-12-15',
  });

  useEffect(() => {
    if (location.state?.openNew) openAdd();
  }, [location.state]);

  const filteredLeads = useMemo(
    () =>
      filterAndSort(state.leads, {
        query,
        searchFields: ['name', 'phone', 'location', 'projectType', 'source'],
        filters: { stage: stageFilter },
        sortKey: 'createdDate',
        sortDir: 'desc',
      }),
    [state.leads, query, stageFilter]
  );

  const stageCounts = useMemo(() => {
    const counts = {};
    STAGES.forEach((s) => {
      counts[s] = state.leads.filter((l) => l.stage === s).length;
    });
    return counts;
  }, [state.leads]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_LEAD);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (lead) => {
    setEditingId(lead.id);
    setForm({ ...EMPTY_LEAD, ...lead });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = validateEntity('lead', form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const payload = { ...form, estimatedBudget: Number(form.estimatedBudget) || 0 };
    if (editingId) {
      updateItem('leads', editingId, payload, `Updated enquiry ${form.name}`);
    } else {
      addItem('leads', { ...payload, createdDate: '2026-12-15' }, 'lead', `Added enquiry for ${form.name}`);
    }
    setModalOpen(false);
  };

  const openConvert = (lead) => {
    setConvertLead(lead);
    const city = (lead.location || 'Guwahati').split(',')[0].trim();
    setConvertForm({
      projectName: `${lead.projectType} Project – ${city}`,
      managerId: state.employees[0]?.id || 'emp-1',
      builtUpArea: lead.plotArea || '2,800 sq. ft.',
      agreedFees: String(Math.round((Number(lead.estimatedBudget) || 5000000) * 0.08)),
      expectedCompletion: '2027-12-15',
    });
  };

  const handleConvertSubmit = (e) => {
    e.preventDefault();
    if (!convertLead) return;
    const result = convertLeadToClientProject(convertLead.id, convertForm);
    setConvertLead(null);
    if (result?.project) {
      navigate(`/projects/${result.project.id}`);
    }
  };

  const handleDelete = (lead) => {
    requestConfirm({
      title: 'Delete Enquiry',
      message: `Remove enquiry from ${lead.name}?`,
      confirmLabel: 'Delete',
      onConfirm: () => deleteItem('leads', lead.id, `Removed enquiry ${lead.name}`),
    });
  };

  return (
    <div className="px-4 lg:px-6 py-4">
      {/* Stage Summary Strip */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pb-3.5 border-b border-[#E7EAE7] text-[12px]">
        <button
          type="button"
          onClick={() => setStageFilter('All')}
          className={`pb-1 border-b-2 transition-colors ${
            stageFilter === 'All' ? 'border-[#315C3F] text-[#202522] font-semibold' : 'border-transparent text-[#777F79] hover:text-[#202522]'
          }`}
        >
          All ({state.leads.length})
        </button>
        {STAGES.map((stage) => (
          <button
            key={stage}
            type="button"
            onClick={() => setStageFilter(stage)}
            className={`pb-1 border-b-2 transition-colors ${
              stageFilter === stage ? 'border-[#315C3F] text-[#202522] font-semibold' : 'border-transparent text-[#777F79] hover:text-[#202522]'
            }`}
          >
            {stage} <span className="font-mono text-[11px]">({stageCounts[stage] || 0})</span>
          </button>
        ))}
      </div>

      {/* Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-3.5 h-3.5 text-[#777F79] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search enquiries, location, type..."
            aria-label="Search enquiries"
            className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded focus:outline-none focus:bg-white focus:border-[#315C3F]"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#DCE1DC] rounded overflow-hidden text-[12px]">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 ${viewMode === 'table' ? 'bg-[#DDF2CF] text-[#202522] font-medium' : 'bg-white text-[#525B54]'}`}
            >
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`px-2.5 py-1 border-l border-[#DCE1DC] ${viewMode === 'board' ? 'bg-[#DDF2CF] text-[#202522] font-medium' : 'bg-white text-[#525B54]'}`}
            >
              Pipeline Board
            </button>
          </div>
          <button type="button" onClick={openAdd} className={btnPrimaryClass}>
            <Plus className="w-3.5 h-3.5" /> Add Enquiry
          </button>
        </div>
      </div>

      {/* Table View */}
      {viewMode === 'table' ? (
        <div className="overflow-x-auto border border-[#E7EAE7] rounded">
          {filteredLeads.length === 0 ? (
            <EmptyState title="No enquiries found" description="Add a prospective client enquiry to track in the pipeline." actionLabel="Add Enquiry" onAction={openAdd} />
          ) : (
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3">Prospect / Enquiry</th>
                  <th className="py-2 px-3">Location</th>
                  <th className="py-2 px-3">Type & Plot</th>
                  <th className="py-2 px-3 text-right">Est. Budget</th>
                  <th className="py-2 px-3">Stage</th>
                  <th className="py-2 px-3">Date</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[#F5FBF1] transition-colors">
                    <td className="py-2 px-3">
                      <div className="font-medium text-[#202522]">{lead.name}</div>
                      <div className="text-[11px] text-[#777F79] font-mono tabular-nums">{lead.phone} · {lead.source}</div>
                    </td>
                    <td className="py-2 px-3 text-[#525B54]">{lead.location}</td>
                    <td className="py-2 px-3 text-[#525B54]">
                      <div>{lead.projectType}</div>
                      <div className="text-[11px] text-[#777F79]">{lead.plotArea}</div>
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-[#202522]">
                      {formatINR(lead.estimatedBudget)}
                    </td>
                    <td className="py-2 px-3">
                      <select
                        value={lead.stage}
                        onChange={(e) => updateItem('leads', lead.id, { stage: e.target.value }, `Moved ${lead.name} to ${e.target.value}`)}
                        aria-label={`Stage for ${lead.name}`}
                        className="px-2 py-1 text-[11.5px] bg-white border border-[#DCE1DC] rounded text-[#202522]"
                      >
                        {STAGES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-[12px] text-[#777F79] whitespace-nowrap">
                      {formatDateIN(lead.createdDate)}
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {lead.stage !== 'Converted' && lead.stage !== 'Lost' && (
                          <button
                            type="button"
                            onClick={() => openConvert(lead)}
                            className={btnSoftGreenClass}
                            title="Convert enquiry into Client and Project"
                          >
                            <ArrowRightCircle className="w-3.5 h-3.5" /> Convert
                          </button>
                        )}
                        <button type="button" onClick={() => openEdit(lead)} aria-label={`Edit ${lead.name}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDelete(lead)} aria-label={`Delete ${lead.name}`} className="p-1 text-[#525B54] hover:text-[#A63A3A] rounded">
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
      ) : (
        /* Compact Pipeline Board View */
        <div className="overflow-x-auto pb-2">
          <div className="grid grid-cols-7 gap-3 min-w-[1120px]">
            {STAGES.map((stage) => {
              const items = filteredLeads.filter((l) => l.stage === stage);
              return (
                <div key={stage} className="border border-[#E7EAE7] rounded bg-[#FAFBFA] flex flex-col">
                  <div className="px-2.5 py-2 border-b border-[#E7EAE7] flex items-center justify-between bg-[#F5F7F5]">
                    <span className="text-[11.5px] font-semibold text-[#202522] truncate">{stage}</span>
                    <span className="text-[11px] font-mono text-[#777F79]">{items.length}</span>
                  </div>
                  <div className="p-2 space-y-2 flex-1">
                    {items.length === 0 ? (
                      <div className="text-[11px] text-[#8A928C] py-3 text-center">No enquiries</div>
                    ) : (
                      items.map((lead) => (
                        <div key={lead.id} className="bg-white border border-[#E7EAE7] rounded p-2.5 text-[12px]">
                          <div className="font-medium text-[#202522] leading-snug">{lead.name}</div>
                          <div className="text-[11px] text-[#777F79] mt-0.5">{lead.projectType} · {lead.location.split(',')[0]}</div>
                          <div className="text-[11.5px] font-mono font-medium text-[#315C3F] mt-1.5">{formatINR(lead.estimatedBudget)}</div>
                          {lead.stage !== 'Converted' && lead.stage !== 'Lost' && (
                            <button
                              type="button"
                              onClick={() => openConvert(lead)}
                              className="mt-2 w-full text-center py-1 text-[11px] font-medium bg-[#DDF2CF] text-[#254830] rounded hover:bg-[#CEE9BC]"
                            >
                              Convert to Project
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add / Edit Enquiry Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Enquiry' : 'Add New Enquiry'}
        widthClass="max-w-xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="lead-form" className={btnPrimaryClass}>
              {editingId ? 'Save Enquiry' : 'Add Enquiry'}
            </button>
          </>
        }
      >
        <form id="lead-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Client / Organization Name" required error={errors.name}>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Dr. Bhaskarjyoti Kalita" className={inputClass} />
          </Field>
          <Field label="Contact Number" required error={errors.phone}>
            <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98640 00000" className={inputClass} />
          </Field>
          <Field label="Email">
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.in" className={inputClass} />
          </Field>
          <Field label="Property Location" required error={errors.location}>
            <input type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Chandmari, Guwahati, Assam" className={inputClass} />
          </Field>
          <Field label="Project Type" required error={errors.projectType}>
            <select value={form.projectType} onChange={(e) => setForm({ ...form, projectType: e.target.value })} className={inputClass}>
              {state.settings.projectCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Plot Area">
            <input type="text" value={form.plotArea} onChange={(e) => setForm({ ...form, plotArea: e.target.value })} placeholder="3,200 sq. ft." className={inputClass} />
          </Field>
          <Field label="Estimated Budget (₹)">
            <input type="number" min="0" value={form.estimatedBudget} onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })} placeholder="5500000" className={inputClass} />
          </Field>
          <Field label="Stage">
            <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className={inputClass}>
              {STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </Field>
          <Field label="Lead Source" className="sm:col-span-2">
            <input type="text" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Client Referral / Website / Portfolio" className={inputClass} />
          </Field>
          <Field label="Enquiry Brief / Notes" className="sm:col-span-2">
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>

      {/* Convert Enquiry to Client & Project Modal */}
      <Modal
        open={Boolean(convertLead)}
        onClose={() => setConvertLead(null)}
        title="Convert Enquiry to Client & Project"
        subtitle={convertLead ? `Creates client "${convertLead.name}" and opens a new project workspace` : ''}
        footer={
          <>
            <button type="button" onClick={() => setConvertLead(null)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="convert-lead-form" className={btnPrimaryClass}>Convert & Create Project</button>
          </>
        }
      >
        <form id="convert-lead-form" onSubmit={handleConvertSubmit} className="space-y-3">
          <Field label="New Project Name" required>
            <input
              type="text"
              required
              value={convertForm.projectName}
              onChange={(e) => setConvertForm({ ...convertForm, projectName: e.target.value })}
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Project Manager">
              <select
                value={convertForm.managerId}
                onChange={(e) => setConvertForm({ ...convertForm, managerId: e.target.value })}
                className={inputClass}
              >
                {state.employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Built-up Area">
              <input
                type="text"
                value={convertForm.builtUpArea}
                onChange={(e) => setConvertForm({ ...convertForm, builtUpArea: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Agreed Consultancy Fees (₹)">
              <input
                type="number"
                value={convertForm.agreedFees}
                onChange={(e) => setConvertForm({ ...convertForm, agreedFees: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Expected Completion">
              <input
                type="date"
                value={convertForm.expectedCompletion}
                onChange={(e) => setConvertForm({ ...convertForm, expectedCompletion: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        </form>
      </Modal>
    </div>
  );
}
