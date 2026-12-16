import React, { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, MapPin, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatINR, formatDateIN, formatTime12h, calculateEstimateTotals, calculateInvoiceTotals } from '../utils/formatters.js';
import {
  StatusText,
  ProgressBar,
  SectionHeader,
  Modal,
  Field,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, updateItem } = useApp();

  const client = state.clients.find((c) => c.id === id);

  const [editNotesOpen, setEditNotesOpen] = useState(false);
  const [notesDraft, setNotesDraft] = useState(client?.notes || '');
  const [editInfoOpen, setEditInfoOpen] = useState(false);
  const [infoForm, setInfoForm] = useState(client || {});

  const clientProjects = useMemo(() => state.projects.filter((p) => p.clientId === id), [state.projects, id]);
  const clientMeetings = useMemo(() => state.meetings.filter((m) => m.clientId === id), [state.meetings, id]);
  const clientDocs = useMemo(() => state.files.filter((f) => f.clientId === id), [state.files, id]);
  const clientEstimates = useMemo(() => state.estimates.filter((e) => e.clientId === id), [state.estimates, id]);
  const clientInvoices = useMemo(() => state.invoices.filter((i) => i.clientId === id), [state.invoices, id]);
  const clientPayments = useMemo(
    () => state.transactions.filter((t) => t.clientId === id && t.type === 'Income'),
    [state.transactions, id]
  );

  if (!client) {
    return (
      <div className="p-6">
        <p className="text-[13px] text-[#777F79]">Client record not found.</p>
        <button type="button" onClick={() => navigate('/clients')} className={`${btnSecondaryClass} mt-3`}>
          Back to Clients
        </button>
      </div>
    );
  }

  const saveNotes = (e) => {
    e.preventDefault();
    updateItem('clients', client.id, { notes: notesDraft }, 'Client notes updated');
    setEditNotesOpen(false);
  };

  const saveInfo = (e) => {
    e.preventDefault();
    updateItem(
      'clients',
      client.id,
      {
        name: infoForm.name,
        phone: infoForm.phone,
        email: infoForm.email,
        billingAddress: infoForm.billingAddress,
        propertyLocation: infoForm.propertyLocation,
        plotArea: infoForm.plotArea,
        propertyType: infoForm.propertyType,
        estimatedBudget: Number(infoForm.estimatedBudget) || 0,
        designPreferences: infoForm.designPreferences,
      },
      'Client information updated'
    );
    setEditInfoOpen(false);
  };

  return (
    <div className="divide-y divide-[#E7EAE7]">
      {/* Compact Entity Top Bar */}
      <div className="px-4 lg:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-3">
          <Link to="/clients" className="p-1.5 rounded text-[#525B54] hover:bg-[#F5F7F5]" aria-label="Back to clients">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-[20px] font-semibold text-[#202522] tracking-[-0.01em]">{client.name}</h1>
              <StatusText status={client.status} />
            </div>
            <div className="text-[11.5px] text-[#777F79] mt-0.5">
              Client since {formatDateIN(client.dateAdded)} · {clientProjects.length} associated project{clientProjects.length === 1 ? '' : 's'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] border border-[#E7EAE7] rounded text-[#315C3F] tabular-nums">
            <Phone className="w-3.5 h-3.5" /> {client.phone}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] border border-[#E7EAE7] rounded text-[#315C3F]">
            <Mail className="w-3.5 h-3.5" /> {client.email}
          </span>
          <Link to="/estimates" state={{ openNew: true, clientId: client.id }} className={btnPrimaryClass}>
            <Plus className="w-3.5 h-3.5" /> New Estimate
          </Link>
        </div>
      </div>

      {/* Personal Information & Property Information (Reference Two-Column Layout) */}
      <section className="px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <SectionHeader
            title="Personal Information"
            onEdit={() => {
              setInfoForm(client);
              setEditInfoOpen(true);
            }}
          />
          <dl className="space-y-2 text-[12.5px]">
            <div className="grid grid-cols-[120px_1fr] gap-2">
              <dt className="text-[#777F79]">Full Name</dt>
              <dd className="text-[#202522] font-medium">{client.name}</dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-2">
              <dt className="text-[#777F79]">Phone</dt>
              <dd className="text-[#202522] font-mono tabular-nums">{client.phone}</dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-2">
              <dt className="text-[#777F79]">Email</dt>
              <dd className="text-[#202522]">{client.email}</dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-2">
              <dt className="text-[#777F79]">Billing Address</dt>
              <dd className="text-[#202522]">{client.billingAddress || client.location}</dd>
            </div>
          </dl>
        </div>

        <div>
          <SectionHeader
            title="Property Information"
            onEdit={() => {
              setInfoForm(client);
              setEditInfoOpen(true);
            }}
          />
          <dl className="space-y-2 text-[12.5px]">
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <dt className="text-[#777F79]">Property Location</dt>
              <dd className="text-[#202522] inline-flex items-start gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#315C3F] shrink-0 mt-0.5" />
                <span>{client.propertyLocation || client.location}</span>
              </dd>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <dt className="text-[#777F79]">Plot Area</dt>
              <dd className="text-[#202522] font-medium">{client.plotArea || '—'}</dd>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <dt className="text-[#777F79]">Property Type</dt>
              <dd className="text-[#202522]">{client.propertyType}</dd>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <dt className="text-[#777F79]">Estimated Budget</dt>
              <dd className="text-[#202522] font-mono font-semibold tabular-nums">{formatINR(client.estimatedBudget)}</dd>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-2">
              <dt className="text-[#777F79]">Design Preferences</dt>
              <dd className="text-[#444A46]">{client.designPreferences || '—'}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Project History */}
      <section className="px-4 lg:px-6 py-5">
        <SectionHeader title={`Project History (${clientProjects.length})`} />
        {clientProjects.length === 0 ? (
          <p className="text-[12.5px] text-[#777F79]">No projects associated yet.</p>
        ) : (
          <div className="overflow-x-auto border border-[#E7EAE7] rounded">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3">Project Name</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3 text-right">Project Budget</th>
                  <th className="py-2 px-3 text-right">Agreed Fees</th>
                  <th className="py-2 px-3 w-[135px]">Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {clientProjects.map((prj) => (
                  <tr key={prj.id} className="hover:bg-[#F5FBF1]">
                    <td className="py-2 px-3 font-medium">
                      <Link to={`/projects/${prj.id}`} className="text-[#202522] hover:text-[#315C3F] hover:underline">
                        {prj.name}
                      </Link>
                    </td>
                    <td className="py-2 px-3 text-[#525B54]">{prj.type}</td>
                    <td className="py-2 px-3"><StatusText status={prj.status} /></td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{formatINR(prj.estimatedBudget)}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{formatINR(prj.agreedFees)}</td>
                    <td className="py-2 px-3"><ProgressBar value={prj.progress} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Notes & Meetings */}
      <section className="px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <SectionHeader
            title="Client Notes"
            onEdit={() => {
              setNotesDraft(client.notes || '');
              setEditNotesOpen(true);
            }}
          />
          <p className="text-[12.5px] text-[#444A46] leading-relaxed whitespace-pre-line">
            {client.notes || 'No studio notes recorded for this client yet.'}
          </p>
        </div>

        <div>
          <SectionHeader title={`Meetings (${clientMeetings.length})`} />
          {clientMeetings.length === 0 ? (
            <p className="text-[12px] text-[#777F79]">No meetings scheduled.</p>
          ) : (
            <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7]">
              {clientMeetings.map((m) => (
                <div key={m.id} className="py-2 flex items-center justify-between gap-2 text-[12px]">
                  <div>
                    <div className="font-medium text-[#202522]">{m.title}</div>
                    <div className="text-[11px] text-[#777F79]">{m.type} · {m.location}</div>
                  </div>
                  <div className="text-right font-mono tabular-nums text-[11.5px] text-[#525B54] shrink-0">
                    <div>{formatDateIN(m.date)}</div>
                    <div className="text-[#777F79]">{formatTime12h(m.time)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Quotations, Invoices & Documents */}
      <section className="px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <SectionHeader title={`Quotations & Estimates (${clientEstimates.length})`} />
          {clientEstimates.length === 0 ? (
            <p className="text-[12px] text-[#777F79]">No estimates created for this client.</p>
          ) : (
            <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12.5px]">
              {clientEstimates.map((est) => {
                const totals = calculateEstimateTotals(est);
                return (
                  <Link
                    key={est.id}
                    to={`/estimates/${est.id}`}
                    className="py-2 flex items-center justify-between hover:bg-[#F5FBF1] px-1.5"
                  >
                    <div>
                      <span className="font-mono font-medium text-[#315C3F]">{est.estimateNumber}</span>
                      <span className="ml-2 text-[11.5px] text-[#777F79]">{formatDateIN(est.estimateDate)}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusText status={est.status} />
                      <span className="font-mono tabular-nums font-medium">{formatINR(totals.grandTotal)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="mt-6">
            <SectionHeader title={`Documents (${clientDocs.length})`} />
            {clientDocs.length === 0 ? (
              <p className="text-[12px] text-[#777F79]">No files uploaded.</p>
            ) : (
              <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12px]">
                {clientDocs.map((doc) => (
                  <div key={doc.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="text-[#202522] truncate">{doc.name}</span>
                    <span className="text-[11px] text-[#777F79] whitespace-nowrap">
                      {doc.category} · {formatDateIN(doc.uploadDate)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <SectionHeader title={`Invoices (${clientInvoices.length})`} />
          {clientInvoices.length === 0 ? (
            <p className="text-[12px] text-[#777F79]">No invoices generated yet.</p>
          ) : (
            <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12.5px]">
              {clientInvoices.map((inv) => {
                const t = calculateInvoiceTotals(inv);
                return (
                  <div key={inv.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-mono font-medium text-[#202522]">{inv.invoiceNumber}</div>
                      <div className="text-[11px] text-[#777F79]">Due {formatDateIN(inv.dueDate)}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusText status={t.derivedStatus} />
                      <span className="font-mono tabular-nums font-medium">{formatINR(t.total)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6">
            <SectionHeader title={`Payment History (${clientPayments.length})`} />
            {clientPayments.length === 0 ? (
              <p className="text-[12px] text-[#777F79]">No payments recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12px]">
                {clientPayments.map((pay) => (
                  <div key={pay.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[#202522] font-medium">{pay.category}</span>
                      <span className="ml-2 text-[#777F79]">{pay.mode} · {pay.reference}</span>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <span className="text-[#2B613C] font-semibold">{formatINR(pay.amount)}</span>
                      <span className="ml-2 text-[11px] text-[#777F79]">{formatDateIN(pay.date)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Edit Notes Modal */}
      <Modal
        open={editNotesOpen}
        onClose={() => setEditNotesOpen(false)}
        title="Edit Client Notes"
        footer={
          <>
            <button type="button" onClick={() => setEditNotesOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="client-notes-form" className={btnPrimaryClass}>Save Notes</button>
          </>
        }
      >
        <form id="client-notes-form" onSubmit={saveNotes}>
          <textarea
            rows={5}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            className={inputClass}
          />
        </form>
      </Modal>

      {/* Edit Info Modal */}
      <Modal
        open={editInfoOpen}
        onClose={() => setEditInfoOpen(false)}
        title="Edit Client & Property Details"
        widthClass="max-w-xl"
        footer={
          <>
            <button type="button" onClick={() => setEditInfoOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="client-info-form" className={btnPrimaryClass}>Save Changes</button>
          </>
        }
      >
        <form id="client-info-form" onSubmit={saveInfo} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Client Name">
            <input type="text" value={infoForm.name || ''} onChange={(e) => setInfoForm({ ...infoForm, name: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Phone">
            <input type="text" value={infoForm.phone || ''} onChange={(e) => setInfoForm({ ...infoForm, phone: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Email">
            <input type="email" value={infoForm.email || ''} onChange={(e) => setInfoForm({ ...infoForm, email: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Plot Area">
            <input type="text" value={infoForm.plotArea || ''} onChange={(e) => setInfoForm({ ...infoForm, plotArea: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Billing Address" className="sm:col-span-2">
            <input type="text" value={infoForm.billingAddress || ''} onChange={(e) => setInfoForm({ ...infoForm, billingAddress: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Property Location" className="sm:col-span-2">
            <input type="text" value={infoForm.propertyLocation || ''} onChange={(e) => setInfoForm({ ...infoForm, propertyLocation: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Estimated Budget (₹)">
            <input type="number" value={infoForm.estimatedBudget || 0} onChange={(e) => setInfoForm({ ...infoForm, estimatedBudget: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Property Type">
            <select value={infoForm.propertyType || 'Residential'} onChange={(e) => setInfoForm({ ...infoForm, propertyType: e.target.value })} className={inputClass}>
              {state.settings.projectCategories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Design Preferences" className="sm:col-span-2">
            <textarea rows={2} value={infoForm.designPreferences || ''} onChange={(e) => setInfoForm({ ...infoForm, designPreferences: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
