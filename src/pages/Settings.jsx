import React, { useState } from 'react';
import { Plus, Trash2, RotateCcw, Save } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import {
  LogoMark,
  SectionHeader,
  Field,
  Modal,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

export default function Settings() {
  const { state, updateSettings, addItem, deleteItem, requestConfirm, resetDemoData } = useApp();

  const [firmForm, setFirmForm] = useState(state.settings);
  const [newCategory, setNewCategory] = useState('');
  const [newRole, setNewRole] = useState('');

  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [empForm, setEmpForm] = useState({
    name: '',
    role: state.settings.employeeRoles[0] || 'Project Architect',
    email: '',
    phone: '+91 ',
    status: 'Active',
  });

  const handleSaveFirm = (e) => {
    e.preventDefault();
    updateSettings({
      ...firmForm,
      defaultGstRate: Number(firmForm.defaultGstRate) || 18,
    });
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    if (firmForm.projectCategories.includes(newCategory.trim())) return;
    const next = [...firmForm.projectCategories, newCategory.trim()];
    setFirmForm({ ...firmForm, projectCategories: next });
    updateSettings({ projectCategories: next });
    setNewCategory('');
  };

  const handleRemoveCategory = (cat) => {
    const next = firmForm.projectCategories.filter((c) => c !== cat);
    setFirmForm({ ...firmForm, projectCategories: next });
    updateSettings({ projectCategories: next });
  };

  const handleAddRole = (e) => {
    e.preventDefault();
    if (!newRole.trim()) return;
    if (firmForm.employeeRoles.includes(newRole.trim())) return;
    const next = [...firmForm.employeeRoles, newRole.trim()];
    setFirmForm({ ...firmForm, employeeRoles: next });
    updateSettings({ employeeRoles: next });
    setNewRole('');
  };

  const handleAddEmployee = (e) => {
    e.preventDefault();
    if (!empForm.name.trim()) return;
    addItem(
      'employees',
      { ...empForm, joinedDate: '2026-12-15', activeProjects: 0 },
      'emp',
      `Added team member ${empForm.name}`
    );
    setEmpForm({ name: '', role: state.settings.employeeRoles[0] || 'Project Architect', email: '', phone: '+91 ', status: 'Active' });
    setEmpModalOpen(false);
  };

  const toggleNotif = (key) => {
    const nextNotifs = {
      ...firmForm.notifications,
      [key]: !firmForm.notifications[key],
    };
    setFirmForm({ ...firmForm, notifications: nextNotifs });
    updateSettings({ notifications: nextNotifs });
  };

  return (
    <div className="divide-y divide-[#E7EAE7] max-w-5xl">
      {/* Section 1: Firm Information, Contact Details & GST */}
      <section className="px-4 lg:px-6 py-5">
        <SectionHeader
          title="Firm Information & GST Configuration"
          rightContent={
            <button type="submit" form="firm-settings-form" className={btnPrimaryClass}>
              <Save className="w-3.5 h-3.5" /> Save Firm Settings
            </button>
          }
        />

        <div className="mb-4 pb-3 border-b border-[#E7EAE7] flex items-center justify-between">
          <div>
            <LogoMark firmName={firmForm.firmName} />
            <p className="text-[11.5px] text-[#777F79] mt-0.5 pl-7">{firmForm.tagline}</p>
          </div>
          <span className="text-[11.5px] font-mono text-[#525B54]">COA Reg: {firmForm.registrationNo}</span>
        </div>

        <form id="firm-settings-form" onSubmit={handleSaveFirm} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Company Name">
            <input type="text" value={firmForm.firmName} onChange={(e) => setFirmForm({ ...firmForm, firmName: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Tagline">
            <input type="text" value={firmForm.tagline} onChange={(e) => setFirmForm({ ...firmForm, tagline: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Business Description" className="sm:col-span-2">
            <input type="text" value={firmForm.businessType} onChange={(e) => setFirmForm({ ...firmForm, businessType: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Office Phone">
            <input type="text" value={firmForm.phone} onChange={(e) => setFirmForm({ ...firmForm, phone: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Studio Email">
            <input type="email" value={firmForm.email} onChange={(e) => setFirmForm({ ...firmForm, email: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Website">
            <input type="text" value={firmForm.website} onChange={(e) => setFirmForm({ ...firmForm, website: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Administrator Name (Principal)">
            <input type="text" value={firmForm.adminName} onChange={(e) => setFirmForm({ ...firmForm, adminName: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Office Address" className="sm:col-span-2">
            <input type="text" value={firmForm.address} onChange={(e) => setFirmForm({ ...firmForm, address: e.target.value })} className={inputClass} />
          </Field>
          <Field label="GSTIN (Assam State Code 18)">
            <input type="text" value={firmForm.gstin} onChange={(e) => setFirmForm({ ...firmForm, gstin: e.target.value })} className={`${inputClass} font-mono`} />
          </Field>
          <Field label="Default GST Rate (%)">
            <select value={firmForm.defaultGstRate} onChange={(e) => setFirmForm({ ...firmForm, defaultGstRate: Number(e.target.value) })} className={inputClass}>
              <option value={0}>0%</option>
              <option value={5}>5%</option>
              <option value={12}>12%</option>
              <option value={18}>18% (Standard Architecture Consultancy)</option>
            </select>
          </Field>
        </form>
      </section>

      {/* Section 2: Team Members */}
      <section className="px-4 lg:px-6 py-5">
        <SectionHeader
          title={`Studio Team Members (${state.employees.length})`}
          rightContent={
            <button type="button" onClick={() => setEmpModalOpen(true)} className={btnPrimaryClass}>
              <Plus className="w-3.5 h-3.5" /> Add Member
            </button>
          }
        />
        <div className="overflow-x-auto border border-[#E7EAE7] rounded">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                <th className="py-2 px-3">Name</th>
                <th className="py-2 px-3">Role</th>
                <th className="py-2 px-3">Email</th>
                <th className="py-2 px-3">Phone</th>
                <th className="py-2 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE7]">
              {state.employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-[#F5FBF1]">
                  <td className="py-2 px-3 font-medium text-[#202522]">{emp.name}</td>
                  <td className="py-2 px-3 text-[#525B54]">{emp.role}</td>
                  <td className="py-2 px-3 text-[#525B54]">{emp.email}</td>
                  <td className="py-2 px-3 font-mono text-[12px] text-[#777F79]">{emp.phone}</td>
                  <td className="py-2 px-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        requestConfirm({
                          title: 'Remove Team Member',
                          message: `Remove ${emp.name} from studio directory?`,
                          onConfirm: () => deleteItem('employees', emp.id, `Removed ${emp.name}`),
                        })
                      }
                      aria-label={`Remove ${emp.name}`}
                      className="p-1 text-[#525B54] hover:text-[#A63A3A] rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Project Categories & Employee Roles */}
      <section className="px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <SectionHeader title="Project Categories" />
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] mb-3 text-[12.5px]">
            {firmForm.projectCategories.map((cat) => (
              <div key={cat} className="py-1.5 flex items-center justify-between">
                <span>{cat}</span>
                <button type="button" onClick={() => handleRemoveCategory(cat)} className="text-[11px] text-[#777F79] hover:text-[#A63A3A]">
                  Remove
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input type="text" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Add category..." className={inputClass} />
            <button type="submit" className={btnSecondaryClass}>Add</button>
          </form>
        </div>

        <div>
          <SectionHeader title="Employee Roles" />
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] mb-3 text-[12.5px] max-h-56 overflow-y-auto">
            {firmForm.employeeRoles.map((role) => (
              <div key={role} className="py-1.5 text-[#202522]">{role}</div>
            ))}
          </div>
          <form onSubmit={handleAddRole} className="flex gap-2">
            <input type="text" value={newRole} onChange={(e) => setNewRole(e.target.value)} placeholder="Add employee role..." className={inputClass} />
            <button type="submit" className={btnSecondaryClass}>Add</button>
          </form>
        </div>
      </section>

      {/* Section 4: Notification Preferences & Local Data Management */}
      <section className="px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <SectionHeader title="Notification Preferences" />
          <div className="space-y-2.5 text-[12.5px]">
            {[
              { key: 'designApprovals', label: 'Design approval & client review updates' },
              { key: 'overdueInvoices', label: 'Overdue invoice & outstanding payment reminders' },
              { key: 'siteVisitAlerts', label: 'Site inspection critical issue alerts' },
              { key: 'upcomingMeetings', label: 'Upcoming meeting & site visit reminders' },
              { key: 'taskDeadlines', label: 'Approaching task deadline notifications' },
            ].map((item) => (
              <label key={item.key} className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(firmForm.notifications[item.key])}
                  onChange={() => toggleNotif(item.key)}
                  className="accent-[#315C3F] w-3.5 h-3.5"
                />
                <span className="text-[#202522]">{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <SectionHeader title="Local Workspace Storage" />
          <p className="text-[12px] text-[#777F79] leading-relaxed mb-3">
            All clients, projects, estimates, invoices, drawings, and site records are stored locally in your browser using <code className="font-mono text-[#202522]">localStorage</code>.
          </p>
          <button
            type="button"
            onClick={() =>
              requestConfirm({
                title: 'Reset Demo Workspace Data',
                message: 'Restore AabhaNir Studio to its initial Assam sample dataset? Any custom entries you added will be cleared.',
                confirmLabel: 'Reset Data',
                onConfirm: resetDemoData,
              })
            }
            className={btnSecondaryClass}
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#A63A3A]" /> Reset to Sample Data
          </button>
        </div>
      </section>

      {/* Add Team Member Modal */}
      <Modal
        open={empModalOpen}
        onClose={() => setEmpModalOpen(false)}
        title="Add Studio Team Member"
        footer={
          <>
            <button type="button" onClick={() => setEmpModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="add-emp-form" className={btnPrimaryClass}>Add Member</button>
          </>
        }
      >
        <form id="add-emp-form" onSubmit={handleAddEmployee} className="space-y-3">
          <Field label="Full Name" required>
            <input type="text" required value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} placeholder="e.g. Ar. Partha Pratim Medhi" className={inputClass} />
          </Field>
          <Field label="Role">
            <select value={empForm.role} onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })} className={inputClass}>
              {firmForm.employeeRoles.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Email">
            <input type="email" value={empForm.email} onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })} placeholder="member@aabhanir.in" className={inputClass} />
          </Field>
          <Field label="Phone">
            <input type="text" value={empForm.phone} onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
