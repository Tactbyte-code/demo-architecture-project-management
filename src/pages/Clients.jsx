import React, { useState, useMemo, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Eye, ArrowUpDown } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatDateIN, formatINR, filterAndSort, validateEntity } from '../utils/formatters.js';
import {
  StatusText,
  Modal,
  Field,
  EmptyState,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const EMPTY_CLIENT = {
  name: '',
  phone: '+91 ',
  email: '',
  location: '',
  billingAddress: '',
  propertyLocation: '',
  plotArea: '',
  propertyType: 'Residential',
  estimatedBudget: '',
  designPreferences: '',
  status: 'Active',
  notes: '',
};

export default function Clients() {
  const { state, addItem, updateItem, deleteItem, requestConfirm } = useApp();
  const location = useLocation();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortKey, setSortKey] = useState('dateAdded');
  const [sortDir, setSortDir] = useState('desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CLIENT);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (location.state?.openNew) {
      openAdd();
    }
  }, [location.state]);

  const rows = useMemo(() => {
    const enriched = state.clients.map((c) => ({
      ...c,
      projectCount: state.projects.filter((p) => p.clientId === c.id).length,
    }));
    return filterAndSort(enriched, {
      query,
      searchFields: ['name', 'phone', 'email', 'location', 'propertyType'],
      filters: { status: statusFilter, propertyType: typeFilter },
      sortKey,
      sortDir,
    });
  }, [state.clients, state.projects, query, statusFilter, typeFilter, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_CLIENT);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (client) => {
    setEditingId(client.id);
    setForm({
      ...EMPTY_CLIENT,
      ...client,
      estimatedBudget: client.estimatedBudget ?? '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = validateEntity('client', form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const payload = {
      ...form,
      estimatedBudget: Number(form.estimatedBudget) || 0,
      billingAddress: form.billingAddress || form.location,
      propertyLocation: form.propertyLocation || form.location,
    };

    if (editingId) {
      updateItem('clients', editingId, payload, `Updated client ${form.name}`);
    } else {
      addItem(
        'clients',
        { ...payload, dateAdded: '2026-12-15' },
        'cli',
        `Added client ${form.name}`
      );
    }
    setModalOpen(false);
  };

  const handleDelete = (client) => {
    requestConfirm({
      title: 'Delete Client Record',
      message: `Are you sure you want to remove ${client.name}? Associated projects will remain archived unless deleted separately.`,
      confirmLabel: 'Delete Client',
      onConfirm: () => deleteItem('clients', client.id, `Deleted client ${client.name}`),
    });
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
              placeholder="Search clients, phone, city..."
              aria-label="Search clients"
              className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded focus:outline-none focus:bg-white focus:border-[#315C3F]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded text-[#202522]"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="On Hold">On Hold</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by property type"
            className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded text-[#202522]"
          >
            <option value="All">All Property Types</option>
            {state.settings.projectCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <button type="button" onClick={openAdd} className={btnPrimaryClass}>
          <Plus className="w-3.5 h-3.5" />
          Add Client
        </button>
      </div>

      {/* Count Meta */}
      <div className="py-2 text-[11.5px] text-[#777F79] flex items-center justify-between">
        <span>Showing {rows.length} of {state.clients.length} clients</span>
        <span>Total Est. Portfolio Budget: <strong className="text-[#202522] font-mono tabular-nums">{formatINR(rows.reduce((s, c) => s + Number(c.estimatedBudget || 0), 0))}</strong></span>
      </div>

      {/* Compact Client Listing Table */}
      <div className="overflow-x-auto border border-[#E7EAE7] rounded">
        {rows.length === 0 ? (
          <EmptyState
            title="No clients match your filter"
            description="Try adjusting your search or add a new client to AabhaNir Studio."
            actionLabel="Add Client"
            onAction={openAdd}
          />
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase tracking-[0.03em]">
                <th className="py-2 px-3">
                  <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-[#202522]">
                    Client Name <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2 px-3">Contact Number</th>
                <th className="py-2 px-3">Email</th>
                <th className="py-2 px-3">Location</th>
                <th className="py-2 px-3 text-center">Projects</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">
                  <button type="button" onClick={() => toggleSort('dateAdded')} className="inline-flex items-center gap-1 hover:text-[#202522]">
                    Date Added <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE7] text-[12.5px]">
              {rows.map((client) => (
                <tr key={client.id} className="hover:bg-[#F5FBF1] transition-colors">
                  <td className="py-2 px-3 font-medium text-[#202522]">
                    <Link to={`/clients/${client.id}`} className="hover:text-[#315C3F] hover:underline">
                      {client.name}
                    </Link>
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-[12px] text-[#444A46] whitespace-nowrap">
                    {client.phone}
                  </td>
                  <td className="py-2 px-3 text-[#525B54]">{client.email}</td>
                  <td className="py-2 px-3 text-[#525B54]">{client.location}</td>
                  <td className="py-2 px-3 text-center font-mono tabular-nums text-[#202522]">
                    {client.projectCount}
                  </td>
                  <td className="py-2 px-3">
                    <StatusText status={client.status} />
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-[12px] text-[#777F79] whitespace-nowrap">
                    {formatDateIN(client.dateAdded)}
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        to={`/clients/${client.id}`}
                        aria-label={`View details for ${client.name}`}
                        className="p-1 text-[#525B54] hover:text-[#315C3F] hover:bg-[#DDF2CF]/60 rounded"
                        title="View Details"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEdit(client)}
                        aria-label={`Edit ${client.name}`}
                        className="p-1 text-[#525B54] hover:text-[#315C3F] hover:bg-[#DDF2CF]/60 rounded"
                        title="Edit Client"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(client)}
                        aria-label={`Delete ${client.name}`}
                        className="p-1 text-[#525B54] hover:text-[#A63A3A] hover:bg-red-50 rounded"
                        title="Delete Client"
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

      {/* Add / Edit Client Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Client' : 'Add New Client'}
        subtitle="Personal and property details for AabhaNir Studio records"
        widthClass="max-w-2xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" form="client-form" className={btnPrimaryClass}>
              {editingId ? 'Save Changes' : 'Create Client'}
            </button>
          </>
        }
      >
        <form id="client-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Client Name" required error={errors.name}>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Rishav Saikia"
              className={inputClass}
            />
          </Field>
          <Field label="Contact Number (+91)" required error={errors.phone}>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98640 00000"
              className={inputClass}
            />
          </Field>
          <Field label="Email Address" required error={errors.email}>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="client@example.in"
              className={inputClass}
            />
          </Field>
          <Field label="City / Primary Location" required error={errors.location}>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Beltola, Guwahati, Assam – 781028"
              className={inputClass}
            />
          </Field>
          <Field label="Billing Address">
            <input
              type="text"
              value={form.billingAddress}
              onChange={(e) => setForm({ ...form, billingAddress: e.target.value })}
              placeholder="Full billing address"
              className={inputClass}
            />
          </Field>
          <Field label="Property Location">
            <input
              type="text"
              value={form.propertyLocation}
              onChange={(e) => setForm({ ...form, propertyLocation: e.target.value })}
              placeholder="Site plot address"
              className={inputClass}
            />
          </Field>
          <Field label="Plot Area">
            <input
              type="text"
              value={form.plotArea}
              onChange={(e) => setForm({ ...form, plotArea: e.target.value })}
              placeholder="e.g. 3,600 sq. ft."
              className={inputClass}
            />
          </Field>
          <Field label="Property Type">
            <select
              value={form.propertyType}
              onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
              className={inputClass}
            >
              {state.settings.projectCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Estimated Budget (₹)">
            <input
              type="number"
              min="0"
              value={form.estimatedBudget}
              onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })}
              placeholder="6500000"
              className={inputClass}
            />
          </Field>
          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className={inputClass}
            >
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="On Hold">On Hold</option>
            </select>
          </Field>
          <Field label="Design Preferences" className="sm:col-span-2">
            <textarea
              rows={2}
              value={form.designPreferences}
              onChange={(e) => setForm({ ...form, designPreferences: e.target.value })}
              placeholder="Architectural style, Vaastu preferences, materials..."
              className={inputClass}
            />
          </Field>
          <Field label="Internal Notes" className="sm:col-span-2">
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Key client notes, decision timelines..."
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
