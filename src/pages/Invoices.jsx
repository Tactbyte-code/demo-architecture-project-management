import { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Search, IndianRupee, Printer, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatINR, formatDateIN, calculateInvoiceTotals, filterAndSort, validateEntity } from '../utils/formatters.js';
import {
  LogoMark,
  StatusText,
  Modal,
  Field,
  EmptyState,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
  btnSoftGreenClass,
} from '../components/common/UIPrimitives.jsx';

const INVOICE_STATUSES = ['Draft', 'Unpaid', 'Partially Paid', 'Paid', 'Overdue'];
const PAYMENT_MODES = ['UPI', 'NEFT', 'RTGS', 'IMPS', 'Bank Transfer', 'Cheque', 'Cash'];

export default function Invoices() {
  const {
    state,
    addItem,
    updateItem,
    deleteItem,
    recordInvoicePayment,
    requestConfirm,
    getClientById,
    getProjectById,
  } = useApp();
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    clientId: '',
    projectId: '',
    invoiceDate: '2026-12-15',
    dueDate: '2027-01-15',
    stage: 'Stage-wise Consultancy Fee',
    gstRate: 18,
    status: 'Unpaid',
    itemDescription: 'Architectural Consultancy Milestone Fee',
    itemAmount: '',
  });
  const [errors, setErrors] = useState({});

  const [paymentModalInv, setPaymentModalInv] = useState(null);
  const [paymentForm, setPaymentForm] = useState({ amount: '', date: '2026-12-15', mode: 'NEFT', reference: '' });

  const [printInvoice, setPrintInvoice] = useState(null);

  useEffect(() => {
    if (location.state?.openNew) openAdd();
  }, [location.state]);

  const rows = useMemo(() => {
    const enriched = state.invoices.map((inv) => {
      const calc = calculateInvoiceTotals(inv);
      return {
        ...inv,
        clientName: getClientById(inv.clientId)?.name || '—',
        projectName: getProjectById(inv.projectId)?.name || '—',
        derivedStatus: calc.derivedStatus,
        calc,
      };
    });
    return filterAndSort(enriched, {
      query,
      searchFields: ['invoiceNumber', 'clientName', 'projectName', 'stage'],
      filters: { derivedStatus: statusFilter },
      sortKey: 'invoiceDate',
      sortDir: 'desc',
    });
  }, [state.invoices, query, statusFilter, getClientById, getProjectById]);

  const summary = useMemo(() => {
    const billed = rows.filter((r) => r.derivedStatus !== 'Draft').reduce((s, r) => s + r.calc.total, 0);
    const collected = rows.reduce((s, r) => s + r.calc.paidAmount, 0);
    const outstanding = rows.filter((r) => r.derivedStatus !== 'Draft').reduce((s, r) => s + r.calc.balanceDue, 0);
    return { billed, collected, outstanding };
  }, [rows]);

  const openAdd = () => {
    const defaultClient = state.clients[0]?.id || '';
    const defaultPrj = state.projects.find((p) => p.clientId === defaultClient)?.id || state.projects[0]?.id || '';
    setEditingId(null);
    setForm({
      clientId: defaultClient,
      projectId: defaultPrj,
      invoiceDate: '2026-12-15',
      dueDate: '2027-01-15',
      stage: 'Stage-wise Payment',
      gstRate: state.settings.defaultGstRate || 18,
      status: 'Unpaid',
      itemDescription: 'Architectural Consultancy Milestone Fee',
      itemAmount: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (inv) => {
    setEditingId(inv.id);
    const firstItem = inv.items?.[0] || { description: '', rate: 0 };
    setForm({
      clientId: inv.clientId,
      projectId: inv.projectId,
      invoiceDate: inv.invoiceDate,
      dueDate: inv.dueDate,
      stage: inv.stage || '',
      gstRate: inv.gstRate ?? 18,
      status: inv.status,
      itemDescription: firstItem.description,
      itemAmount: firstItem.rate,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = validateEntity('invoice', form);
    if (!form.itemAmount || Number(form.itemAmount) <= 0) {
      errs.itemAmount = 'Enter taxable amount greater than ₹0';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const items = [{ description: form.itemDescription || form.stage, quantity: 1, rate: Number(form.itemAmount) }];
    if (editingId) {
      updateItem(
        'invoices',
        editingId,
        {
          clientId: form.clientId,
          projectId: form.projectId,
          invoiceDate: form.invoiceDate,
          dueDate: form.dueDate,
          stage: form.stage,
          gstRate: Number(form.gstRate) || 0,
          status: form.status,
          items,
        },
        'Invoice updated'
      );
    } else {
      const num = `ANS/26-27/${String(state.invoices.length + 41).padStart(3, '0')}`;
      addItem(
        'invoices',
        {
          invoiceNumber: num,
          clientId: form.clientId,
          projectId: form.projectId,
          invoiceDate: form.invoiceDate,
          dueDate: form.dueDate,
          stage: form.stage,
          gstRate: Number(form.gstRate) || 0,
          status: form.status,
          items,
          payments: [],
        },
        'inv',
        `Generated Invoice ${num}`
      );
    }
    setModalOpen(false);
  };

  const openPayment = (inv) => {
    setPaymentModalInv(inv);
    setPaymentForm({
      amount: String(inv.calc.balanceDue),
      date: '2026-12-15',
      mode: 'NEFT',
      reference: `UTR${Date.now().toString().slice(-8)}`,
    });
  };

  const handlePaymentSubmit = (e) => {
    e.preventDefault();
    if (!paymentModalInv || Number(paymentForm.amount) <= 0) return;
    recordInvoicePayment(paymentModalInv.id, paymentForm);
    setPaymentModalInv(null);
  };

  return (
    <div className="px-4 lg:px-6 py-4">
      {/* Compact Billing Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-[#E7EAE7]">
        <div>
          <div className="text-[11px] text-[#777F79] uppercase">Total Billed (incl. GST)</div>
          <div className="text-[18px] font-semibold font-mono tabular-nums text-[#202522] mt-0.5">{formatINR(summary.billed)}</div>
        </div>
        <div className="sm:border-l sm:border-[#E7EAE7] sm:pl-4">
          <div className="text-[11px] text-[#777F79] uppercase">Payments Collected</div>
          <div className="text-[18px] font-semibold font-mono tabular-nums text-[#2B613C] mt-0.5">{formatINR(summary.collected)}</div>
        </div>
        <div className="sm:border-l sm:border-[#E7EAE7] sm:pl-4">
          <div className="text-[11px] text-[#777F79] uppercase">Outstanding Receivables</div>
          <div className="text-[18px] font-semibold font-mono tabular-nums text-[#A63A3A] mt-0.5">{formatINR(summary.outstanding)}</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#777F79] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search invoice #, client, project..."
              aria-label="Search invoices"
              className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded focus:outline-none focus:bg-white focus:border-[#315C3F]"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by payment status" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
            <option value="All">All Payment Statuses</option>
            {INVOICE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <button type="button" onClick={openAdd} className={btnPrimaryClass}>
          <Plus className="w-3.5 h-3.5" /> Create Invoice
        </button>
      </div>

      {/* Compact Invoice Table */}
      <div className="overflow-x-auto border border-[#E7EAE7] rounded">
        {rows.length === 0 ? (
          <EmptyState title="No invoices match your filter" actionLabel="Create Invoice" onAction={openAdd} />
        ) : (
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                <th className="py-2 px-3">Invoice #</th>
                <th className="py-2 px-3">Client &amp; Stage</th>
                <th className="py-2 px-3">Project</th>
                <th className="py-2 px-3">Invoice Date</th>
                <th className="py-2 px-3">Due Date</th>
                <th className="py-2 px-3 text-right">Total (incl. GST)</th>
                <th className="py-2 px-3 text-right">Balance Due</th>
                <th className="py-2 px-3">Payment Status</th>
                <th className="py-2 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE7]">
              {rows.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#F5FBF1] transition-colors">
                  <td className="py-2 px-3 font-mono font-medium text-[#202522] whitespace-nowrap">{inv.invoiceNumber}</td>
                  <td className="py-2 px-3">
                    <div className="font-medium text-[#202522]">{inv.clientName}</div>
                    <div className="text-[11px] text-[#777F79]">{inv.stage}</div>
                  </td>
                  <td className="py-2 px-3 text-[#525B54] max-w-[200px] truncate">{inv.projectName}</td>
                  <td className="py-2 px-3 font-mono text-[12px] text-[#777F79] whitespace-nowrap">{formatDateIN(inv.invoiceDate)}</td>
                  <td className="py-2 px-3 font-mono text-[12px] text-[#525B54] whitespace-nowrap">{formatDateIN(inv.dueDate)}</td>
                  <td className="py-2 px-3 text-right font-mono font-medium tabular-nums">{formatINR(inv.calc.total)}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-[#202522]">
                    {formatINR(inv.calc.balanceDue)}
                  </td>
                  <td className="py-2 px-3"><StatusText status={inv.derivedStatus} /></td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {inv.calc.balanceDue > 0 && inv.derivedStatus !== 'Draft' && (
                        <button
                          type="button"
                          onClick={() => openPayment(inv)}
                          className={btnSoftGreenClass}
                          title="Record Payment"
                        >
                          <IndianRupee className="w-3 h-3" /> Record Payment
                        </button>
                      )}
                      <button type="button" onClick={() => setPrintInvoice(inv)} aria-label={`Print ${inv.invoiceNumber}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded" title="View / Print Tax Invoice">
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => openEdit(inv)} aria-label={`Edit ${inv.invoiceNumber}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestConfirm({
                            title: 'Delete Invoice',
                            message: `Delete invoice ${inv.invoiceNumber}?`,
                            onConfirm: () => deleteItem('invoices', inv.id, `Deleted ${inv.invoiceNumber}`),
                          })
                        }
                        aria-label={`Delete ${inv.invoiceNumber}`}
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

      {/* Create / Edit Invoice Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Tax Invoice' : 'Create Tax Invoice'}
        widthClass="max-w-xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="invoice-form" className={btnPrimaryClass}>
              {editingId ? 'Save Invoice' : 'Generate Invoice'}
            </button>
          </>
        }
      >
        <form id="invoice-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          <Field label="Billing Stage / Milestone" className="sm:col-span-2">
            <input type="text" value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} placeholder="Stage 2 – Floor Plans & Municipal Submission" className={inputClass} />
          </Field>
          <Field label="Line Item Description" className="sm:col-span-2">
            <input type="text" value={form.itemDescription} onChange={(e) => setForm({ ...form, itemDescription: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Taxable Amount (₹)" required error={errors.itemAmount}>
            <input type="number" min="1" value={form.itemAmount} onChange={(e) => setForm({ ...form, itemAmount: e.target.value })} placeholder="150000" className={inputClass} />
          </Field>
          <Field label="GST Rate (%)">
            <select value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })} className={inputClass}>
              <option value={0}>0%</option>
              <option value={5}>5%</option>
              <option value={12}>12%</option>
              <option value={18}>18% (Standard GST)</option>
            </select>
          </Field>
          <Field label="Invoice Date" required error={errors.invoiceDate}>
            <input type="date" value={form.invoiceDate} onChange={(e) => setForm({ ...form, invoiceDate: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Due Date" required error={errors.dueDate}>
            <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Initial Status">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputClass}>
              <option value="Draft">Draft</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </Field>
          <div className="flex flex-col justify-end text-right bg-[#F5F7F5] px-3 py-2 rounded border border-[#E7EAE7]">
            <span className="text-[10.5px] uppercase text-[#777F79]">Invoice Total (incl. GST)</span>
            <span className="text-[15px] font-semibold font-mono text-[#202522]">
              {formatINR(Math.round((Number(form.itemAmount) || 0) * (1 + (Number(form.gstRate) || 0) / 100)))}
            </span>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(paymentModalInv)}
        onClose={() => setPaymentModalInv(null)}
        title={`Record Payment — ${paymentModalInv?.invoiceNumber || ''}`}
        subtitle={paymentModalInv ? `Balance Due: ${formatINR(paymentModalInv.calc.balanceDue)}` : ''}
        footer={
          <>
            <button type="button" onClick={() => setPaymentModalInv(null)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="pay-form" className={btnPrimaryClass}>Confirm Payment</button>
          </>
        }
      >
        <form id="pay-form" onSubmit={handlePaymentSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Amount Received (₹)" required>
            <input type="number" min="1" required value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Payment Date" required>
            <input type="date" required value={paymentForm.date} onChange={(e) => setPaymentForm({ ...paymentForm, date: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Payment Mode">
            <select value={paymentForm.mode} onChange={(e) => setPaymentForm({ ...paymentForm, mode: e.target.value })} className={inputClass}>
              {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="UTR / Reference / Cheque No.">
            <input type="text" value={paymentForm.reference} onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>

      {/* Printable GST Tax Invoice Modal */}
      <Modal
        open={Boolean(printInvoice)}
        onClose={() => setPrintInvoice(null)}
        title={`Tax Invoice — ${printInvoice?.invoiceNumber || ''}`}
        widthClass="max-w-2xl"
        footer={
          <>
            <button type="button" onClick={() => setPrintInvoice(null)} className={btnSecondaryClass}>Close</button>
            <button type="button" onClick={() => window.print()} className={btnPrimaryClass}>
              <Printer className="w-3.5 h-3.5" /> Print / Download PDF
            </button>
          </>
        }
      >
        {printInvoice && (
          <div className="space-y-4 text-[12.5px]">
            <div className="flex justify-between items-start border-b border-[#E7EAE7] pb-3.5">
              <div>
                <LogoMark firmName={state.settings.firmName} />
                <div className="text-[11px] text-[#777F79] mt-1">{state.settings.address}</div>
                <div className="text-[11px] text-[#777F79]">GSTIN: {state.settings.gstin} · {state.settings.phone}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] uppercase tracking-wider text-[#777F79]">Tax Invoice</div>
                <div className="text-[16px] font-semibold font-mono">{printInvoice.invoiceNumber}</div>
                <div className="text-[11.5px] text-[#777F79]">Issued: {formatDateIN(printInvoice.invoiceDate)}</div>
                <div className="text-[11.5px] text-[#777F79]">Due: {formatDateIN(printInvoice.dueDate)}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-[10.5px] uppercase text-[#777F79]">Bill To</div>
                <div className="font-semibold text-[#202522]">{printInvoice.clientName}</div>
                <div className="text-[#525B54]">{getClientById(printInvoice.clientId)?.billingAddress}</div>
              </div>
              <div>
                <div className="text-[10.5px] uppercase text-[#777F79]">Project &amp; Stage</div>
                <div className="font-semibold text-[#202522]">{printInvoice.projectName}</div>
                <div className="text-[#525B54]">{printInvoice.stage}</div>
              </div>
            </div>
            <table className="w-full text-left border-collapse border border-[#E7EAE7]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] uppercase">
                  <th className="py-2 px-3">Description (SAC 998321)</th>
                  <th className="py-2 px-3 text-right">Qty</th>
                  <th className="py-2 px-3 text-right">Rate</th>
                  <th className="py-2 px-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {(printInvoice.items || []).map((it, i) => (
                  <tr key={i}>
                    <td className="py-2 px-3">{it.description}</td>
                    <td className="py-2 px-3 text-right font-mono">{it.quantity}</td>
                    <td className="py-2 px-3 text-right font-mono">{formatINR(it.rate)}</td>
                    <td className="py-2 px-3 text-right font-mono font-medium">{formatINR(it.quantity * it.rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end">
              <div className="w-64 space-y-1">
                <div className="flex justify-between"><span className="text-[#777F79]">Taxable Value</span><span className="font-mono">{formatINR(printInvoice.calc.subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-[#777F79]">CGST ({printInvoice.calc.gstRate / 2}%)</span><span className="font-mono">{formatINR(Math.round(printInvoice.calc.gstAmount / 2))}</span></div>
                <div className="flex justify-between"><span className="text-[#777F79]">SGST ({printInvoice.calc.gstRate / 2}%)</span><span className="font-mono">{formatINR(printInvoice.calc.gstAmount - Math.round(printInvoice.calc.gstAmount / 2))}</span></div>
                <div className="flex justify-between font-semibold text-[14px] pt-1 border-t border-[#E7EAE7]"><span>Total Payable</span><span className="font-mono">{formatINR(printInvoice.calc.total)}</span></div>
                <div className="flex justify-between text-[#2B613C]"><span>Paid to Date</span><span className="font-mono">{formatINR(printInvoice.calc.paidAmount)}</span></div>
                <div className="flex justify-between font-semibold text-[#A63A3A]"><span>Balance Due</span><span className="font-mono">{formatINR(printInvoice.calc.balanceDue)}</span></div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};