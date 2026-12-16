import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Plus, Search, Trash2, Eye } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatINR, formatDateIN, calculateEstimateTotals, filterAndSort, validateEntity } from '../utils/formatters.js';
import {
  StatusText,
  Modal,
  Field,
  EmptyState,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const ESTIMATE_STATUSES = ['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'];

export default function Estimates() {
  const { state, addItem, deleteItem, requestConfirm, getClientById, getProjectById } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    clientId: '',
    projectId: '',
    estimateDate: '2026-12-15',
    expiryDate: '2027-01-15',
    status: 'Draft',
    gstRate: state.settings.defaultGstRate || 18,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (location.state?.openNew) {
      openAdd(location.state.clientId);
    }
  }, [location.state]);

  const rows = useMemo(() => {
    const enriched = state.estimates.map((est) => {
      const totals = calculateEstimateTotals(est);
      return {
        ...est,
        clientName: getClientById(est.clientId)?.name || '—',
        projectName: getProjectById(est.projectId)?.name || '—',
        grandTotal: totals.grandTotal,
        taxableSubtotal: totals.taxableSubtotal,
        marginPercent: totals.marginPercent,
      };
    });
    return filterAndSort(enriched, {
      query,
      searchFields: ['estimateNumber', 'clientName', 'projectName'],
      filters: { status: statusFilter },
      sortKey: 'estimateDate',
      sortDir: 'desc',
    });
  }, [state.estimates, query, statusFilter, getClientById, getProjectById]);

  const openAdd = (preselectedClientId = '') => {
    const defaultClient = preselectedClientId || state.clients[0]?.id || '';
    const matchingProject = state.projects.find((p) => p.clientId === defaultClient) || state.projects[0];
    setForm({
      clientId: defaultClient,
      projectId: matchingProject?.id || '',
      estimateDate: '2026-12-15',
      expiryDate: '2027-01-15',
      status: 'Draft',
      gstRate: state.settings.defaultGstRate || 18,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    const errs = validateEntity('estimate', form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const client = getClientById(form.clientId);
    const project = getProjectById(form.projectId);
    const num = `ANS-EST-26-${String(state.estimates.length + 14).padStart(3, '0')}`;
    const created = addItem(
      'estimates',
      {
        estimateNumber: num,
        clientId: form.clientId,
        projectId: form.projectId,
        estimateDate: form.estimateDate,
        expiryDate: form.expiryDate,
        status: form.status,
        gstRate: Number(form.gstRate) || 18,
        introduction: `Dear ${client?.name || 'Client'},\n\nThank you for inviting AabhaNir Studio to submit an architectural and design consultancy estimate for ${project?.name || 'your project'}.`,
        lineItems: [
          {
            id: `li-${Date.now()}`,
            description: 'Architectural Consultancy & Concept Design',
            quantity: 1,
            unit: 'Lumpsum',
            rate: 150000,
            costType: 'professional',
            internalCost: 60000,
            costings: [],
          },
        ],
      },
      'est',
      `Created Estimate ${num}`
    );
    setModalOpen(false);
    navigate(`/estimates/${created.id}`);
  };

  return (
    <div className="px-4 lg:px-6 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#E7EAE7]">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#777F79] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search estimate #, client, project..."
              aria-label="Search estimates"
              className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded focus:outline-none focus:bg-white focus:border-[#315C3F]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter estimates by status"
            className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded"
          >
            <option value="All">All Statuses</option>
            {ESTIMATE_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <button type="button" onClick={() => openAdd()} className={btnPrimaryClass}>
          <Plus className="w-3.5 h-3.5" /> New Estimate
        </button>
      </div>

      <div className="py-2 text-[11.5px] text-[#777F79] flex items-center justify-between">
        <span>Click any estimate to open the structured pricing &amp; GST worksheet</span>
        <span>
          Pipeline Value:{' '}
          <strong className="text-[#202522] font-mono tabular-nums">
            {formatINR(rows.reduce((s, r) => s + r.grandTotal, 0))}
          </strong>
        </span>
      </div>

      <div className="overflow-x-auto border border-[#E7EAE7] rounded">
        {rows.length === 0 ? (
          <EmptyState title="No estimates found" description="Create an architectural consultancy quotation for a client." actionLabel="New Estimate" onAction={() => openAdd()} />
        ) : (
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                <th className="py-2 px-3">Estimate #</th>
                <th className="py-2 px-3">Client</th>
                <th className="py-2 px-3">Project</th>
                <th className="py-2 px-3">Estimate Date</th>
                <th className="py-2 px-3">Expiry Date</th>
                <th className="py-2 px-3 text-right">Grand Total (incl. GST)</th>
                <th className="py-2 px-3 text-right">Margin</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE7]">
              {rows.map((est) => (
                <tr key={est.id} className="hover:bg-[#F5FBF1] transition-colors">
                  <td className="py-2 px-3 font-mono font-medium">
                    <Link to={`/estimates/${est.id}`} className="text-[#315C3F] hover:underline">
                      {est.estimateNumber}
                    </Link>
                  </td>
                  <td className="py-2 px-3 font-medium text-[#202522] whitespace-nowrap">{est.clientName}</td>
                  <td className="py-2 px-3 text-[#525B54]">{est.projectName}</td>
                  <td className="py-2 px-3 font-mono text-[12px] text-[#777F79] whitespace-nowrap">{formatDateIN(est.estimateDate)}</td>
                  <td className="py-2 px-3 font-mono text-[12px] text-[#777F79] whitespace-nowrap">{formatDateIN(est.expiryDate)}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-[#202522]">
                    {formatINR(est.grandTotal)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-[12px] text-[#2B613C] tabular-nums">
                    {est.marginPercent}%
                  </td>
                  <td className="py-2 px-3"><StatusText status={est.status} /></td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Link to={`/estimates/${est.id}`} aria-label={`Open ${est.estimateNumber}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded" title="Open Estimate Worksheet">
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          requestConfirm({
                            title: 'Delete Estimate',
                            message: `Delete ${est.estimateNumber}?`,
                            onConfirm: () => deleteItem('estimates', est.id, `Deleted ${est.estimateNumber}`),
                          })
                        }
                        aria-label={`Delete ${est.estimateNumber}`}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create New Estimate"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="new-est-form" className={btnPrimaryClass}>Create &amp; Edit Line Items</button>
          </>
        }
      >
        <form id="new-est-form" onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Client" required error={errors.clientId} className="sm:col-span-2">
            <select
              value={form.clientId}
              onChange={(e) => {
                const cid = e.target.value;
                const match = state.projects.find((p) => p.clientId === cid);
                setForm({ ...form, clientId: cid, projectId: match?.id || form.projectId });
              }}
              className={inputClass}
            >
              <option value="">Select client</option>
              {state.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Project" required error={errors.projectId} className="sm:col-span-2">
            <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className={inputClass}>
              <option value="">Select project</option>
              {state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Estimate Date" required error={errors.estimateDate}>
            <input type="date" value={form.estimateDate} onChange={(e) => setForm({ ...form, estimateDate: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Expiry Date">
            <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputClass}>
              {ESTIMATE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Applicable GST (%)">
            <input type="number" min="0" max="28" value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
