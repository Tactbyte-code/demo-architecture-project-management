import React, { useState, useMemo } from 'react';
import { Plus, Search, Trash2, Calculator } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatINR, formatDateIN, calculateInvoiceTotals, filterAndSort, validateEntity } from '../utils/formatters.js';
import {
  StatusText,
  Modal,
  Field,
  EmptyState,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const PAYMENT_MODES = ['UPI', 'NEFT', 'RTGS', 'IMPS', 'Bank Transfer', 'Cheque', 'Cash'];

export default function Finance() {
  const { state, addItem, deleteItem, requestConfirm, getProjectById, getClientById } = useApp();

  const [tab, setTab] = useState('ledger'); // ledger | profitability | gst
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    date: '2026-12-15',
    projectId: state.projects[0]?.id || '',
    type: 'Income',
    category: 'Stage-wise Payment',
    amount: '',
    mode: 'NEFT',
    reference: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  // Interactive Indian GST calculator state
  const [gstBase, setGstBase] = useState(500000);
  const [gstRate, setGstRate] = useState(state.settings.defaultGstRate || 18);

  const metrics = useMemo(() => {
    const revenue = state.transactions.filter((t) => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
    const expenses = state.transactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0);
    const outstanding = state.invoices
      .filter((i) => i.status !== 'Draft')
      .reduce((s, i) => s + calculateInvoiceTotals(i).balanceDue, 0);
    const netSurplus = revenue - expenses;
    return { revenue, expenses, outstanding, netSurplus };
  }, [state.transactions, state.invoices]);

  const rows = useMemo(() => {
    const enriched = state.transactions.map((t) => ({
      ...t,
      projectName: getProjectById(t.projectId)?.name || '—',
      clientName: getClientById(t.clientId)?.name || '—',
    }));
    return filterAndSort(enriched, {
      query,
      searchFields: ['projectName', 'clientName', 'category', 'reference', 'notes', 'mode'],
      filters: { type: typeFilter, mode: modeFilter },
      sortKey: 'date',
      sortDir: 'desc',
    });
  }, [state.transactions, query, typeFilter, modeFilter, getProjectById, getClientById]);

  const profitabilityRows = useMemo(() => {
    return state.projects.map((prj) => {
      const received = state.transactions
        .filter((t) => t.projectId === prj.id && t.type === 'Income')
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const expense = state.transactions
        .filter((t) => t.projectId === prj.id && t.type === 'Expense')
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const outstanding = state.invoices
        .filter((i) => i.projectId === prj.id && i.status !== 'Draft')
        .reduce((s, i) => s + calculateInvoiceTotals(i).balanceDue, 0);
      const net = received - expense;
      const margin = received > 0 ? Math.round((net / received) * 100) : 0;
      return { ...prj, clientName: getClientById(prj.clientId)?.name || '—', received, expense, outstanding, net, margin };
    });
  }, [state.projects, state.transactions, state.invoices, getClientById]);

  const handleAddTxn = (e) => {
    e.preventDefault();
    const errs = validateEntity('transaction', form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const prj = getProjectById(form.projectId);
    addItem(
      'transactions',
      {
        ...form,
        amount: Number(form.amount),
        clientId: prj?.clientId || '',
      },
      'txn',
      `Recorded ${form.type.toLowerCase()} of ${formatINR(form.amount)}`
    );
    setModalOpen(false);
    setForm({
      date: '2026-12-15',
      projectId: state.projects[0]?.id || '',
      type: 'Income',
      category: 'Stage-wise Payment',
      amount: '',
      mode: 'NEFT',
      reference: '',
      notes: '',
    });
    setErrors({});
  };

  const gstAmt = Math.round((Number(gstBase) * Number(gstRate)) / 100);

  return (
    <div className="divide-y divide-[#E7EAE7]">
      {/* Compact Financial Summary Strip */}
      <section className="px-4 lg:px-6 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4 lg:divide-x divide-[#E7EAE7]">
        <div>
          <div className="text-[11px] text-[#777F79] uppercase">Payments Received</div>
          <div className="text-[19px] font-semibold font-mono tabular-nums text-[#2B613C] mt-0.5">{formatINR(metrics.revenue)}</div>
        </div>
        <div className="lg:pl-4">
          <div className="text-[11px] text-[#777F79] uppercase">Outstanding Receivables</div>
          <div className="text-[19px] font-semibold font-mono tabular-nums text-[#A63A3A] mt-0.5">{formatINR(metrics.outstanding)}</div>
        </div>
        <div className="lg:pl-4">
          <div className="text-[11px] text-[#777F79] uppercase">Project Expenses</div>
          <div className="text-[19px] font-semibold font-mono tabular-nums text-[#9A6312] mt-0.5">{formatINR(metrics.expenses)}</div>
        </div>
        <div className="lg:pl-4">
          <div className="text-[11px] text-[#777F79] uppercase">Net Cash Surplus</div>
          <div className="text-[19px] font-semibold font-mono tabular-nums text-[#202522] mt-0.5">{formatINR(metrics.netSurplus)}</div>
        </div>
      </section>

      {/* Tabs + Action */}
      <section className="px-4 lg:px-6 pt-3 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7EAE7] pb-2.5 mb-3.5">
          <div className="flex items-center gap-2 text-[12.5px]">
            {[
              { id: 'ledger', label: 'Transactions Ledger' },
              { id: 'profitability', label: 'Project-wise Profitability' },
              { id: 'gst', label: 'Indian GST Calculator' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded text-[12px] transition-colors ${
                  tab === t.id ? 'bg-[#DDF2CF] text-[#202522] font-semibold' : 'text-[#525B54] hover:bg-[#F5F7F5]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimaryClass}>
            <Plus className="w-3.5 h-3.5" /> Record Transaction
          </button>
        </div>

        {/* TAB 1: LEDGER */}
        {tab === 'ledger' && (
          <>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-[#777F79] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search project, UTR, category..."
                  aria-label="Search transactions"
                  className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded focus:outline-none focus:bg-white focus:border-[#315C3F]"
                />
              </div>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter by transaction type" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
                <option value="All">Income &amp; Expenses</option>
                <option value="Income">Income Only</option>
                <option value="Expense">Expenses Only</option>
              </select>
              <select value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} aria-label="Filter by payment mode" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
                <option value="All">All Payment Modes</option>
                {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>

            <div className="overflow-x-auto border border-[#E7EAE7] rounded">
              {rows.length === 0 ? (
                <EmptyState title="No financial transactions found" actionLabel="Record Transaction" onAction={() => setModalOpen(true)} />
              ) : (
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead>
                    <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Project &amp; Client</th>
                      <th className="py-2 px-3">Type</th>
                      <th className="py-2 px-3">Category</th>
                      <th className="py-2 px-3">Payment Mode</th>
                      <th className="py-2 px-3">Reference / Notes</th>
                      <th className="py-2 px-3 text-right">Amount (₹)</th>
                      <th className="py-2 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EAE7]">
                    {rows.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F5FBF1]">
                        <td className="py-2 px-3 font-mono text-[12px] whitespace-nowrap">{formatDateIN(tx.date)}</td>
                        <td className="py-2 px-3">
                          <div className="font-medium text-[#202522] max-w-[220px] truncate">{tx.projectName}</div>
                          <div className="text-[11px] text-[#777F79]">{tx.clientName}</div>
                        </td>
                        <td className="py-2 px-3"><StatusText status={tx.type} /></td>
                        <td className="py-2 px-3 text-[#525B54]">{tx.category}</td>
                        <td className="py-2 px-3 text-[#525B54] whitespace-nowrap">{tx.mode}</td>
                        <td className="py-2 px-3 text-[#777F79] text-[12px]">
                          <span className="font-mono text-[#202522]">{tx.reference}</span>
                          {tx.notes && <div className="text-[11px]">{tx.notes}</div>}
                        </td>
                        <td className={`py-2 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${tx.type === 'Income' ? 'text-[#2B613C]' : 'text-[#A63A3A]'}`}>
                          {tx.type === 'Income' ? '+' : '-'}{formatINR(tx.amount)}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              requestConfirm({
                                title: 'Delete Transaction',
                                message: `Delete ${tx.type.toLowerCase()} record of ${formatINR(tx.amount)}?`,
                                onConfirm: () => deleteItem('transactions', tx.id, 'Transaction deleted'),
                              })
                            }
                            aria-label={`Delete transaction ${tx.id}`}
                            className="p-1 text-[#525B54] hover:text-[#A63A3A] rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* TAB 2: PROJECT-WISE PROFITABILITY */}
        {tab === 'profitability' && (
          <div className="overflow-x-auto border border-[#E7EAE7] rounded">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3">Project</th>
                  <th className="py-2 px-3 text-right">Agreed Fees</th>
                  <th className="py-2 px-3 text-right">Received</th>
                  <th className="py-2 px-3 text-right">Outstanding</th>
                  <th className="py-2 px-3 text-right">Expenses</th>
                  <th className="py-2 px-3 text-right">Net Surplus</th>
                  <th className="py-2 px-3 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {profitabilityRows.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F5FBF1]">
                    <td className="py-2 px-3">
                      <div className="font-medium text-[#202522]">{p.name}</div>
                      <div className="text-[11px] text-[#777F79]">{p.clientName}</div>
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{formatINR(p.agreedFees)}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-[#2B613C]">{formatINR(p.received)}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-[#A63A3A]">{formatINR(p.outstanding)}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-[#9A6312]">{formatINR(p.expense)}</td>
                    <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums">{formatINR(p.net)}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-[#315C3F]">{p.margin}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: INDIAN GST CALCULATOR */}
        {tab === 'gst' && (
          <div className="max-w-xl border border-[#E7EAE7] rounded p-4 space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#202522]">
              <Calculator className="w-4 h-4 text-[#315C3F]" />
              Indian Consultancy GST Calculator (SAC 998321)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Taxable Consultancy Fee (₹)">
                <input type="number" min="0" value={gstBase} onChange={(e) => setGstBase(Number(e.target.value) || 0)} className={inputClass} />
              </Field>
              <Field label="Applicable GST Slab (%)">
                <select value={gstRate} onChange={(e) => setGstRate(Number(e.target.value))} className={inputClass}>
                  <option value={0}>0% (Exempt)</option>
                  <option value={5}>5%</option>
                  <option value={12}>12%</option>
                  <option value={18}>18% (Architecture &amp; Interior Consultancy)</option>
                  <option value={28}>28%</option>
                </select>
              </Field>
            </div>
            <div className="border-t border-[#E7EAE7] pt-3 space-y-1.5 text-[12.5px]">
              <div className="flex justify-between"><span className="text-[#777F79]">Taxable Base</span><span className="font-mono">{formatINR(gstBase)}</span></div>
              <div className="flex justify-between"><span className="text-[#777F79]">CGST ({gstRate / 2}%) — Intra-State Assam</span><span className="font-mono">{formatINR(Math.round(gstAmt / 2))}</span></div>
              <div className="flex justify-between"><span className="text-[#777F79]">SGST ({gstRate / 2}%) — Intra-State Assam</span><span className="font-mono">{formatINR(gstAmt - Math.round(gstAmt / 2))}</span></div>
              <div className="flex justify-between"><span className="text-[#777F79]">Total IGST ({gstRate}%) — Inter-State (Meghalaya / WB)</span><span className="font-mono">{formatINR(gstAmt)}</span></div>
              <div className="flex justify-between pt-2 border-t border-[#E7EAE7] text-[14px] font-semibold">
                <span>Invoice Grand Total</span>
                <span className="font-mono text-[#315C3F]">{formatINR(Number(gstBase) + gstAmt)}</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Record Transaction Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record Financial Transaction"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="txn-form" className={btnPrimaryClass}>Save Transaction</button>
          </>
        }
      >
        <form id="txn-form" onSubmit={handleAddTxn} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Transaction Type">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={inputClass}>
              <option value="Income">Income (Payment Received)</option>
              <option value="Expense">Expense (Project Cost)</option>
            </select>
          </Field>
          <Field label="Date" required error={errors.date}>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Project" required error={errors.projectId} className="sm:col-span-2">
            <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className={inputClass}>
              {state.projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Amount (₹)" required error={errors.amount}>
            <input type="number" min="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="50000" className={inputClass} />
          </Field>
          <Field label="Payment Mode">
            <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className={inputClass}>
              {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Category">
            <input type="text" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Stage-wise Payment / Plotting / Travel" className={inputClass} />
          </Field>
          <Field label="UTR / Cheque / Reference">
            <input type="text" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="NEFT261215..." className={inputClass} />
          </Field>
          <Field label="Notes" className="sm:col-span-2">
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
