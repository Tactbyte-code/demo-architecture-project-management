import React, { useState, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Phone,
  Mail,
  MapPin,
  Eye,
  Pencil,
  Plus,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Trash2,
  Printer,
  X,
  Briefcase,
  Layers,
  IndianRupee,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatINR, formatDateIN, calculateEstimateTotals, generateId } from '../utils/formatters.js';
import {
  LogoMark,
  StatusText,
  SectionHeader,
  Modal,
  Field,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const SERVICE_PRESETS = [
  'Architectural Consultancy',
  'Concept Design',
  'Floor Plan Development',
  '3D Visualization',
  'Structural Coordination',
  'Interior Design',
  'Site Supervision',
  'Documentation',
];

export default function EstimateDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, updateItem, requestConfirm, getClientById, getProjectById } = useApp();

  const estimate = state.estimates.find((e) => e.id === id);
  const client = estimate ? getClientById(estimate.clientId) : null;
  const project = estimate ? getProjectById(estimate.projectId) : null;
  const settings = state.settings;

  const [expandedRowId, setExpandedRowId] = useState(null);
  const [introExpanded, setIntroExpanded] = useState(false);

  // Modals for editing sections
  const [editDetailsOpen, setEditDetailsOpen] = useState(false);
  const [detailsForm, setDetailsForm] = useState({});

  const [editIntroOpen, setEditIntroOpen] = useState(false);
  const [introDraft, setIntroDraft] = useState('');

  const [lineItemModalOpen, setLineItemModalOpen] = useState(false);
  const [editingLineId, setEditingLineId] = useState(null);
  const [lineForm, setLineForm] = useState({
    description: '',
    quantity: 1,
    unit: 'Lumpsum',
    rate: '',
    costType: 'professional',
    internalCost: '',
  });

  const [costingTargetId, setCostingTargetId] = useState(null);
  const [costingForm, setCostingForm] = useState({ type: 'Consultancy', label: '', amount: '' });

  const [gstEditOpen, setGstEditOpen] = useState(false);
  const [gstDraft, setGstDraft] = useState(estimate?.gstRate ?? 18);

  const [previewOpen, setPreviewOpen] = useState(false);

  const totals = useMemo(() => calculateEstimateTotals(estimate), [estimate]);

  if (!estimate) {
    return (
      <div className="p-6">
        <p className="text-[13px] text-[#777F79]">Estimate not found.</p>
        <button type="button" onClick={() => navigate('/estimates')} className={`${btnSecondaryClass} mt-3`}>
          Back to Estimates
        </button>
      </div>
    );
  }

  const openAddLineItem = () => {
    setEditingLineId(null);
    setLineForm({
      description: '',
      quantity: 1,
      unit: 'Lumpsum',
      rate: '',
      costType: 'professional',
      internalCost: '',
    });
    setLineItemModalOpen(true);
  };

  const openEditLineItem = (item) => {
    setEditingLineId(item.id);
    setLineForm({
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      rate: item.rate,
      costType: item.costType || 'professional',
      internalCost: item.internalCost ?? '',
    });
    setLineItemModalOpen(true);
  };

  const handleSaveLineItem = (e) => {
    e.preventDefault();
    if (!lineForm.description.trim()) return;
    const qty = Number(lineForm.quantity) || 1;
    const rate = Number(lineForm.rate) || 0;
    const internalCost =
      lineForm.internalCost !== '' ? Number(lineForm.internalCost) : Math.round(qty * rate * 0.42);

    let nextItems;
    if (editingLineId) {
      nextItems = estimate.lineItems.map((li) =>
        li.id === editingLineId
          ? { ...li, description: lineForm.description.trim(), quantity: qty, unit: lineForm.unit, rate, costType: lineForm.costType, internalCost }
          : li
      );
    } else {
      const newItem = {
        id: generateId('li'),
        description: lineForm.description.trim(),
        quantity: qty,
        unit: lineForm.unit || 'Lumpsum',
        rate,
        costType: lineForm.costType,
        internalCost,
        costings: [],
      };
      nextItems = [...estimate.lineItems, newItem];
      setExpandedRowId(newItem.id);
    }
    updateItem('estimates', estimate.id, { lineItems: nextItems }, editingLineId ? 'Line item updated' : 'Line item added');
    setLineItemModalOpen(false);
  };

  const handleDeleteLineItem = (item) => {
    requestConfirm({
      title: 'Remove Line Item',
      message: `Remove "${item.description}" from ${estimate.estimateNumber}?`,
      confirmLabel: 'Remove',
      onConfirm: () => {
        const nextItems = estimate.lineItems.filter((li) => li.id !== item.id);
        updateItem('estimates', estimate.id, { lineItems: nextItems }, 'Line item removed');
      },
    });
  };

  const handleAddSubCosting = (e) => {
    e.preventDefault();
    if (!costingTargetId || !costingForm.label.trim() || !Number(costingForm.amount)) return;
    const nextItems = estimate.lineItems.map((li) => {
      if (li.id !== costingTargetId) return li;
      return {
        ...li,
        costings: [
          ...(li.costings || []),
          { id: generateId('c'), type: costingForm.type, label: costingForm.label.trim(), amount: Number(costingForm.amount) },
        ],
      };
    });
    updateItem('estimates', estimate.id, { lineItems: nextItems }, 'Cost breakdown item added');
    setExpandedRowId(costingTargetId);
    setCostingTargetId(null);
    setCostingForm({ type: 'Consultancy', label: '', amount: '' });
  };

  const handleRemoveSubCosting = (lineId, costingId) => {
    const nextItems = estimate.lineItems.map((li) =>
      li.id === lineId ? { ...li, costings: (li.costings || []).filter((c) => c.id !== costingId) } : li
    );
    updateItem('estimates', estimate.id, { lineItems: nextItems }, 'Cost item removed');
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-52px)] bg-white">
      {/* Top Contextual Strip Matching Reference Screenshot */}
      <div className="px-4 lg:px-7 py-3 border-b border-[#E7EAE7] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[20px] font-semibold text-[#202522] tracking-[-0.015em] tabular-nums">
            Estimate {estimate.estimateNumber}
          </h1>
          <StatusText status={estimate.status} />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={estimate.id}
            onChange={(e) => navigate(`/estimates/${e.target.value}`)}
            aria-label="Switch estimate"
            className="px-2.5 py-1.5 text-[12px] text-[#202522] bg-white border border-[#E7EAE7] rounded"
          >
            {state.estimates.map((e) => {
              const c = getClientById(e.clientId);
              return (
                <option key={e.id} value={e.id}>
                  {c?.name || e.estimateNumber} ({e.estimateNumber})
                </option>
              );
            })}
          </select>
          <Link
            to="/estimates"
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#525B54] hover:text-[#202522] uppercase tracking-[0.04em]"
          >
            <X className="w-3.5 h-3.5" /> Close
          </Link>
        </div>
      </div>

      {/* Main Scrollable Estimate Worksheet */}
      <div className="flex-1 divide-y divide-[#E7EAE7] pb-24">
        {/* Section 1: Company Information & Customer/Project Information */}
        <section className="px-4 lg:px-7 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Company Information */}
          <div>
            <SectionHeader
              title="Company Information"
              onEdit={() => navigate('/settings')}
              editLabel="Edit Firm Information in Settings"
            />
            <div className="mb-3">
              <LogoMark firmName={settings.firmName} />
              <div className="text-[10px] uppercase tracking-[0.06em] text-[#777F79] mt-0.5 pl-7">
                {settings.businessType}
              </div>
            </div>
            <dl className="space-y-1.5 text-[12.5px]">
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <dt className="text-[#777F79]">Studio</dt>
                <dd className="text-[#202522] font-medium">{settings.firmName}</dd>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <dt className="text-[#777F79]">GSTIN</dt>
                <dd className="text-[#202522] font-mono text-[12px]">{settings.gstin}</dd>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <dt className="text-[#777F79]">Address</dt>
                <dd className="text-[#202522]">{settings.address}</dd>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <dt className="text-[#777F79]">Phone</dt>
                <dd className="text-[#202522] font-mono text-[12px]">{settings.phone}</dd>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <dt className="text-[#777F79]">Email</dt>
                <dd className="text-[#202522]">{settings.email}</dd>
              </div>
              <div className="grid grid-cols-[100px_1fr] gap-2">
                <dt className="text-[#777F79]">Website</dt>
                <dd className="text-[#202522]">{settings.website}</dd>
              </div>
            </dl>
          </div>

          {/* Right: Customer & Project Information */}
          <div>
            <SectionHeader
              title="Customer & Project Information"
              rightContent={
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.04em] uppercase text-[#315C3F] hover:text-[#254830]"
                >
                  <Eye className="w-3.5 h-3.5" /> Preview as a Customer
                </button>
              }
            />

            {/* Quick Contact Icon Chips matching screenshot */}
            <div className="flex flex-wrap items-center gap-2 mb-3.5">
              <a
                href={`tel:${client?.phone || ''}`}
                title={client?.phone}
                aria-label="Client phone"
                className="inline-flex items-center justify-center w-8 h-8 rounded border border-[#E7EAE7] text-[#315C3F] hover:bg-[#F5FBF1]"
              >
                <Phone className="w-3.5 h-3.5" />
              </a>
              <a
                href={`mailto:${client?.email || ''}`}
                title={client?.email}
                aria-label="Client email"
                className="inline-flex items-center justify-center w-8 h-8 rounded border border-[#E7EAE7] text-[#315C3F] hover:bg-[#F5FBF1]"
              >
                <Mail className="w-3.5 h-3.5" />
              </a>
              <span className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded border border-[#E7EAE7] text-[12px] text-[#315C3F] max-w-xs truncate">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{project?.location || client?.location || 'Guwahati, Assam'}</span>
              </span>
            </div>

            <dl className="space-y-1.5 text-[12.5px]">
              <div className="grid grid-cols-[115px_1fr] gap-2">
                <dt className="text-[#777F79]">Project Name</dt>
                <dd className="text-[#202522] font-medium">
                  {project ? (
                    <Link to={`/projects/${project.id}`} className="hover:text-[#315C3F] hover:underline">
                      {project.name}
                    </Link>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div className="grid grid-cols-[115px_1fr] gap-2">
                <dt className="text-[#777F79]">Customer Name</dt>
                <dd className="text-[#202522] font-medium">{client?.name || '—'}</dd>
              </div>
              <div className="grid grid-cols-[115px_1fr] gap-2">
                <dt className="text-[#777F79]">Billing Address</dt>
                <dd className="text-[#202522]">{client?.billingAddress || client?.location || '—'}</dd>
              </div>
              <div className="grid grid-cols-[115px_1fr] gap-2">
                <dt className="text-[#777F79]">Project Address</dt>
                <dd className="text-[#202522]">{client?.propertyLocation || project?.location || '—'}</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Section 2: Introduction & Estimate Details */}
        <section className="px-4 lg:px-7 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <SectionHeader
              title="Introduction"
              onEdit={() => {
                setIntroDraft(estimate.introduction || '');
                setEditIntroOpen(true);
              }}
            />
            <p className={`text-[12.5px] text-[#444A46] leading-relaxed whitespace-pre-line ${introExpanded ? '' : 'line-clamp-3'}`}>
              {estimate.introduction}
            </p>
            <button
              type="button"
              onClick={() => setIntroExpanded((v) => !v)}
              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#525B54] hover:text-[#315C3F]"
            >
              {introExpanded ? 'Show Less' : 'Show More'} <ChevronDown className={`w-3 h-3 transition-transform ${introExpanded ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div>
            <SectionHeader
              title="Estimate Details"
              onEdit={() => {
                setDetailsForm({
                  estimateNumber: estimate.estimateNumber,
                  status: estimate.status,
                  estimateDate: estimate.estimateDate,
                  expiryDate: estimate.expiryDate,
                });
                setEditDetailsOpen(true);
              }}
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#777F79]">Estimate Number</div>
                <div className="text-[12.5px] font-medium font-mono text-[#202522] mt-1">{estimate.estimateNumber}</div>
              </div>
              <div>
                <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#777F79]">Estimate Status</div>
                <div className="mt-1">
                  <select
                    value={estimate.status}
                    onChange={(e) => updateItem('estimates', estimate.id, { status: e.target.value }, `Estimate status updated to ${e.target.value}`)}
                    aria-label="Estimate Status"
                    className="text-[12.5px] font-medium text-[#202522] bg-transparent border-b border-dashed border-[#B5BFB6] focus:outline-none focus:border-[#315C3F]"
                  >
                    {['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#777F79]">Estimate Date</div>
                <div className="text-[12.5px] font-medium font-mono text-[#202522] mt-1">{formatDateIN(estimate.estimateDate)}</div>
              </div>
              <div>
                <div className="text-[10.5px] uppercase tracking-[0.04em] text-[#777F79]">Estimate Expires</div>
                <div className="text-[12.5px] font-medium font-mono text-[#202522] mt-1">{formatDateIN(estimate.expiryDate)}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Description & Pricing (Signature Reference Table/Rows) */}
        <section className="px-4 lg:px-7 py-5">
          <div className="flex items-center justify-between gap-4 mb-3">
            <h3 className="text-[14px] font-semibold text-[#202522]">Description &amp; Pricing</h3>
            <button type="button" onClick={openAddLineItem} className={btnPrimaryClass}>
              <Plus className="w-3.5 h-3.5" /> Add Line Item
            </button>
          </div>

          <div className="border-t border-b border-[#E7EAE7] divide-y divide-[#E7EAE7]">
            {estimate.lineItems.map((item) => {
              const isExpanded = expandedRowId === item.id;
              const baseAmt = (Number(item.quantity) || 0) * (Number(item.rate) || 0);
              const subAmt = (item.costings || []).reduce((s, c) => s + (Number(c.amount) || 0), 0);
              const rowTotal = baseAmt + subAmt;

              return (
                <div key={item.id}>
                  <div
                    className={`flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 px-2.5 py-2.5 transition-colors ${
                      isExpanded ? 'bg-[#DDF2CF]/80' : 'bg-white hover:bg-[#F5FBF1]'
                    }`}
                  >
                    {/* Left: Grip + Chevron + Description */}
                    <div className="flex items-center gap-2 min-w-[240px] flex-1">
                      <GripVertical className="w-3.5 h-3.5 text-[#8A928C] shrink-0" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setExpandedRowId(isExpanded ? null : item.id)}
                        aria-label={`Toggle details for ${item.description}`}
                        className="p-0.5 text-[#525B54] hover:text-[#202522]"
                      >
                        {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedRowId(isExpanded ? null : item.id)}
                        className="text-left text-[13px] font-semibold text-[#202522] hover:text-[#315C3F]"
                      >
                        {item.description}
                      </button>
                    </div>

                    {/* Middle: Structured Cost Breakdown Chips matching screenshot */}
                    <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#525B54]">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <Briefcase className="w-3.5 h-3.5 text-[#777F79]" />
                        <strong className="font-mono text-[#202522]">{item.quantity}</strong> {item.unit} ×{' '}
                        <span className="font-mono tabular-nums">{formatINR(item.rate)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <Layers className="w-3.5 h-3.5 text-[#777F79]" />
                        <strong className="font-mono text-[#202522]">{(item.costings || []).length}</strong> Add-on Costs
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#777F79] whitespace-nowrap">
                        <IndianRupee className="w-3 h-3" />
                        {item.costType === 'additional' ? 'Additional Cost' : 'Professional Fee'}
                      </span>
                    </div>

                    {/* Right: + ADD button, Amount, Edit/Delete */}
                    <div className="flex items-center gap-3 shrink-0 ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setCostingTargetId(item.id);
                          setCostingForm({ type: 'Consultancy', label: '', amount: '' });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold text-[#254830] bg-[#DDF2CF] hover:bg-[#CEE9BC] rounded transition-colors whitespace-nowrap"
                        title="Add sub-costing to this service"
                      >
                        <Plus className="w-3 h-3" /> ADD
                      </button>

                      <span className="w-[115px] text-right font-mono font-semibold text-[13px] text-[#202522] tabular-nums">
                        {formatINR(rowTotal)}
                      </span>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => openEditLineItem(item)}
                          aria-label={`Edit ${item.description}`}
                          className="p-1 text-[#525B54] hover:text-[#315C3F] rounded"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLineItem(item)}
                          aria-label={`Remove ${item.description}`}
                          className="p-1 text-[#525B54] hover:text-[#A63A3A] rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Sub-Costings Detail */}
                  {isExpanded && (
                    <div className="bg-[#FAFCFA] px-10 py-3 border-t border-[#E7EAE7] text-[12px] space-y-1.5">
                      <div className="flex items-center justify-between text-[#525B54]">
                        <span>Base Fee ({item.quantity} {item.unit} @ {formatINR(item.rate)})</span>
                        <span className="font-mono tabular-nums text-[#202522]">{formatINR(baseAmt)}</span>
                      </div>
                      {(item.costings || []).map((c) => (
                        <div key={c.id} className="flex items-center justify-between text-[#525B54]">
                          <span>
                            <span className="text-[#315C3F] font-medium">{c.type}:</span> {c.label}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono tabular-nums text-[#202522]">{formatINR(c.amount)}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveSubCosting(item.id, c.id)}
                              aria-label={`Remove ${c.label}`}
                              className="text-[#777F79] hover:text-[#A63A3A]"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className="pt-1.5 border-t border-[#E7EAE7] flex items-center justify-between text-[11px] text-[#777F79]">
                        <span>Estimated Internal Studio Cost: <span className="font-mono">{formatINR(item.internalCost)}</span></span>
                        <span>Line Total (Pre-GST): <strong className="font-mono text-[#202522]">{formatINR(rowTotal)}</strong></span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Fixed Bottom Cost Summary Strip — Replicating Reference Screenshot */}
      <div className="sticky bottom-0 z-10 bg-white border-t border-[#DCE1DC] px-4 lg:px-7 py-3 shadow-[0_-2px_10px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Left Equation: Professional Fees + Additional Costs = Internal Cost */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-[12px]">
            <div>
              <div className="text-[10px] uppercase tracking-[0.04em] text-[#777F79]">Professional Fees</div>
              <div className="font-semibold text-[13px] text-[#202522] tabular-nums mt-0.5">
                {formatINR(totals.professionalFees)}
              </div>
            </div>
            <span className="text-[#777F79] font-medium">+</span>
            <div>
              <div className="text-[10px] uppercase tracking-[0.04em] text-[#777F79]">Additional Costs</div>
              <div className="font-semibold text-[13px] text-[#202522] tabular-nums mt-0.5">
                {formatINR(totals.additionalCosts)}
              </div>
            </div>
            <span className="text-[#777F79] font-medium">|</span>
            <div>
              <div className="text-[10px] uppercase tracking-[0.04em] text-[#777F79]">Studio Internal Cost</div>
              <div className="font-semibold text-[13px] text-[#202522] tabular-nums mt-0.5">
                {formatINR(totals.internalCostTotal)}
              </div>
            </div>
          </div>

          {/* Center: Estimated Gross Profit + Markup & Margin */}
          <div className="flex items-center gap-5 border-l border-[#E7EAE7] pl-4">
            <div>
              <div className="text-[11px] font-medium text-[#525B54]">Estimated Gross Profit</div>
              <div className="text-[15px] font-semibold text-[#2B613C] tabular-nums">
                {formatINR(totals.estimatedProfit)}
              </div>
            </div>
            <div className="text-[11px] space-y-0.5">
              <div className="text-[#777F79]">
                MARKUP <span className="font-semibold text-[#202522] tabular-nums ml-1">{totals.markupPercent}%</span>
              </div>
              <div className="text-[#777F79]">
                MARGIN <span className="font-semibold text-[#202522] tabular-nums ml-1">{totals.marginPercent}%</span>
              </div>
            </div>
          </div>

          {/* Right: Taxable Subtotal, Editable GST %, Grand Total */}
          <div className="ml-auto min-w-[230px] space-y-1 text-[12px]">
            <div className="flex items-center justify-between gap-6">
              <span className="text-[#525B54]">Taxable subtotal</span>
              <span className="font-medium text-[#202522] tabular-nums">{formatINR(totals.taxableSubtotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <button
                type="button"
                onClick={() => {
                  setGstDraft(estimate.gstRate ?? 18);
                  setGstEditOpen(true);
                }}
                className="inline-flex items-center gap-1 text-[#525B54] hover:text-[#315C3F]"
              >
                GST {totals.gstRate}% <Pencil className="w-3 h-3 text-[#315C3F]" />
              </button>
              <span className="font-medium text-[#202522] tabular-nums">{formatINR(totals.gstAmount)}</span>
            </div>
            <div className="flex items-center justify-between gap-6 pt-1 border-t border-[#E7EAE7] text-[14px] font-semibold text-[#202522]">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatINR(totals.grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Line Item Modal */}
      <Modal
        open={lineItemModalOpen}
        onClose={() => setLineItemModalOpen(false)}
        title={editingLineId ? 'Edit Service Line Item' : 'Add Service Line Item'}
        footer={
          <>
            <button type="button" onClick={() => setLineItemModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="line-item-form" className={btnPrimaryClass}>
              {editingLineId ? 'Update Item' : 'Add Item'}
            </button>
          </>
        }
      >
        <form id="line-item-form" onSubmit={handleSaveLineItem} className="space-y-3">
          <Field label="Service Description" required>
            <input
              type="text"
              required
              list="service-presets"
              value={lineForm.description}
              onChange={(e) => setLineForm({ ...lineForm, description: e.target.value })}
              placeholder="e.g. Architectural Consultancy / 3D Visualization"
              className={inputClass}
            />
            <datalist id="service-presets">
              {SERVICE_PRESETS.map((p) => <option key={p} value={p} />)}
            </datalist>
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Quantity" required>
              <input type="number" min="1" step="any" required value={lineForm.quantity} onChange={(e) => setLineForm({ ...lineForm, quantity: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Unit">
              <input type="text" value={lineForm.unit} onChange={(e) => setLineForm({ ...lineForm, unit: e.target.value })} placeholder="Sq. Ft. / Lumpsum / Visits" className={inputClass} />
            </Field>
            <Field label="Rate (₹)" required>
              <input type="number" min="0" required value={lineForm.rate} onChange={(e) => setLineForm({ ...lineForm, rate: e.target.value })} placeholder="50000" className={inputClass} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Cost Category">
              <select value={lineForm.costType} onChange={(e) => setLineForm({ ...lineForm, costType: e.target.value })} className={inputClass}>
                <option value="professional">Professional Fees</option>
                <option value="additional">Additional Costs</option>
              </select>
            </Field>
            <Field label="Internal Studio Cost (₹)">
              <input type="number" min="0" value={lineForm.internalCost} onChange={(e) => setLineForm({ ...lineForm, internalCost: e.target.value })} placeholder="Auto-estimated if blank" className={inputClass} />
            </Field>
          </div>
        </form>
      </Modal>

      {/* Add Sub-Costing Modal */}
      <Modal
        open={Boolean(costingTargetId)}
        onClose={() => setCostingTargetId(null)}
        title="Add Costing Breakdown"
        footer={
          <>
            <button type="button" onClick={() => setCostingTargetId(null)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="sub-cost-form" className={btnPrimaryClass}>Add Costing</button>
          </>
        }
      >
        <form id="sub-cost-form" onSubmit={handleAddSubCosting} className="space-y-3">
          <Field label="Cost Type">
            <select value={costingForm.type} onChange={(e) => setCostingForm({ ...costingForm, type: e.target.value })} className={inputClass}>
              <option value="Consultancy">Consultancy</option>
              <option value="Drawings">Drawings</option>
              <option value="Rendering">Rendering</option>
              <option value="Engineering">Engineering</option>
              <option value="Documentation">Documentation</option>
              <option value="Site Visit">Site Visit</option>
            </select>
          </Field>
          <Field label="Item Description" required>
            <input type="text" required value={costingForm.label} onChange={(e) => setCostingForm({ ...costingForm, label: e.target.value })} placeholder="e.g. Blueprint Plotting & Binding" className={inputClass} />
          </Field>
          <Field label="Amount (₹)" required>
            <input type="number" min="1" required value={costingForm.amount} onChange={(e) => setCostingForm({ ...costingForm, amount: e.target.value })} placeholder="15000" className={inputClass} />
          </Field>
        </form>
      </Modal>

      {/* Edit Introduction Modal */}
      <Modal
        open={editIntroOpen}
        onClose={() => setEditIntroOpen(false)}
        title="Edit Introduction Message"
        footer={
          <>
            <button type="button" onClick={() => setEditIntroOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button
              type="button"
              onClick={() => {
                updateItem('estimates', estimate.id, { introduction: introDraft }, 'Introduction updated');
                setEditIntroOpen(false);
              }}
              className={btnPrimaryClass}
            >
              Save Introduction
            </button>
          </>
        }
      >
        <textarea rows={5} value={introDraft} onChange={(e) => setIntroDraft(e.target.value)} className={inputClass} />
      </Modal>

      {/* Edit Estimate Details Modal */}
      <Modal
        open={editDetailsOpen}
        onClose={() => setEditDetailsOpen(false)}
        title="Edit Estimate Details"
        footer={
          <>
            <button type="button" onClick={() => setEditDetailsOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button
              type="button"
              onClick={() => {
                updateItem('estimates', estimate.id, detailsForm, 'Estimate details updated');
                setEditDetailsOpen(false);
              }}
              className={btnPrimaryClass}
            >
              Save Details
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Estimate Number">
            <input type="text" value={detailsForm.estimateNumber || ''} onChange={(e) => setDetailsForm({ ...detailsForm, estimateNumber: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Status">
            <select value={detailsForm.status || 'Draft'} onChange={(e) => setDetailsForm({ ...detailsForm, status: e.target.value })} className={inputClass}>
              {['Draft', 'Sent', 'Accepted', 'Rejected', 'Expired'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Estimate Date">
            <input type="date" value={detailsForm.estimateDate || ''} onChange={(e) => setDetailsForm({ ...detailsForm, estimateDate: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Expiry Date">
            <input type="date" value={detailsForm.expiryDate || ''} onChange={(e) => setDetailsForm({ ...detailsForm, expiryDate: e.target.value })} className={inputClass} />
          </Field>
        </div>
      </Modal>

      {/* Edit GST Rate Modal */}
      <Modal
        open={gstEditOpen}
        onClose={() => setGstEditOpen(false)}
        title="Update Applicable GST Rate"
        widthClass="max-w-xs"
        footer={
          <>
            <button type="button" onClick={() => setGstEditOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button
              type="button"
              onClick={() => {
                updateItem('estimates', estimate.id, { gstRate: Number(gstDraft) || 0 }, `GST rate set to ${gstDraft}%`);
                setGstEditOpen(false);
              }}
              className={btnPrimaryClass}
            >
              Apply GST
            </button>
          </>
        }
      >
        <Field label="GST Rate (%)">
          <select value={gstDraft} onChange={(e) => setGstDraft(Number(e.target.value))} className={inputClass}>
            <option value={0}>0% (Exempt)</option>
            <option value={5}>5%</option>
            <option value={12}>12%</option>
            <option value={18}>18% (Standard Architecture Consultancy)</option>
            <option value={28}>28%</option>
          </select>
        </Field>
      </Modal>

      {/* Customer Preview & Print Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Customer Quotation Preview — ${estimate.estimateNumber}`}
        widthClass="max-w-3xl"
        footer={
          <>
            <button type="button" onClick={() => setPreviewOpen(false)} className={btnSecondaryClass}>Close</button>
            <button type="button" onClick={() => window.print()} className={btnPrimaryClass}>
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
          </>
        }
      >
        <div className="space-y-4 text-[12.5px]">
          <div className="flex justify-between items-start border-b border-[#E7EAE7] pb-4">
            <div>
              <LogoMark firmName={settings.firmName} />
              <div className="text-[11px] text-[#777F79] mt-1">{settings.address}</div>
              <div className="text-[11px] text-[#777F79]">GSTIN: {settings.gstin} · {settings.phone}</div>
            </div>
            <div className="text-right">
              <div className="text-[16px] font-semibold font-mono">{estimate.estimateNumber}</div>
              <div className="text-[11.5px] text-[#777F79]">Date: {formatDateIN(estimate.estimateDate)}</div>
              <div className="text-[11.5px] text-[#777F79]">Valid Until: {formatDateIN(estimate.expiryDate)}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-[10.5px] uppercase text-[#777F79]">Prepared For</div>
              <div className="font-semibold text-[#202522]">{client?.name}</div>
              <div className="text-[#525B54]">{client?.billingAddress || client?.location}</div>
            </div>
            <div>
              <div className="text-[10.5px] uppercase text-[#777F79]">Project</div>
              <div className="font-semibold text-[#202522]">{project?.name}</div>
              <div className="text-[#525B54]">{project?.location}</div>
            </div>
          </div>

          <p className="text-[#444A46] whitespace-pre-line">{estimate.introduction}</p>

          <table className="w-full text-left border-collapse border border-[#E7EAE7]">
            <thead>
              <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] uppercase">
                <th className="py-2 px-3">Service Description</th>
                <th className="py-2 px-3 text-right">Qty / Unit</th>
                <th className="py-2 px-3 text-right">Rate</th>
                <th className="py-2 px-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE7]">
              {estimate.lineItems.map((li) => {
                const amt =
                  (Number(li.quantity) || 0) * (Number(li.rate) || 0) +
                  (li.costings || []).reduce((s, c) => s + (Number(c.amount) || 0), 0);
                return (
                  <tr key={li.id}>
                    <td className="py-2 px-3 font-medium">{li.description}</td>
                    <td className="py-2 px-3 text-right font-mono">{li.quantity} {li.unit}</td>
                    <td className="py-2 px-3 text-right font-mono">{formatINR(li.rate)}</td>
                    <td className="py-2 px-3 text-right font-mono font-medium">{formatINR(amt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 space-y-1">
              <div className="flex justify-between">
                <span className="text-[#777F79]">Taxable Subtotal</span>
                <span className="font-mono">{formatINR(totals.taxableSubtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#777F79]">GST ({totals.gstRate}%)</span>
                <span className="font-mono">{formatINR(totals.gstAmount)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[14px] pt-1.5 border-t border-[#E7EAE7]">
                <span>Grand Total</span>
                <span className="font-mono">{formatINR(totals.grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
