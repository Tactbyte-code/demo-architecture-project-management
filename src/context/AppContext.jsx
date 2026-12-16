import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { INITIAL_STATE } from '../data/seedData.js';
import { generateId, calculateInvoiceTotals } from '../utils/formatters.js';

const STORAGE_KEY = 'aabhanir_studio_state_v1';

const AppContext = createContext(null);

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL_STATE,
      ...parsed,
      settings: {
        ...INITIAL_STATE.settings,
        ...(parsed.settings || {}),
        notifications: {
          ...INITIAL_STATE.settings.notifications,
          ...(parsed.settings?.notifications || {}),
        },
      },
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function AppProvider({ children }) {
  const [state, setState] = useState(loadState);
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota exceeded on large base64 file uploads
    }
  }, [state]);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const requestConfirm = useCallback(({ title, message, confirmLabel = 'Delete', danger = true, onConfirm }) => {
    setConfirmState({ title, message, confirmLabel, danger, onConfirm });
  }, []);

  const closeConfirm = useCallback(() => setConfirmState(null), []);

  // Generic collection CRUD helpers
  const addItem = useCallback((collection, item, prefix = 'item', toastMsg) => {
    const newItem = { id: item.id || generateId(prefix), ...item };
    setState((prev) => ({
      ...prev,
      [collection]: [newItem, ...prev[collection]],
    }));
    if (toastMsg) showToast(toastMsg);
    return newItem;
  }, [showToast]);

  const updateItem = useCallback((collection, id, patch, toastMsg) => {
    setState((prev) => ({
      ...prev,
      [collection]: prev[collection].map((row) => (row.id === id ? { ...row, ...patch } : row)),
    }));
    if (toastMsg) showToast(toastMsg);
  }, [showToast]);

  const deleteItem = useCallback((collection, id, toastMsg) => {
    setState((prev) => ({
      ...prev,
      [collection]: prev[collection].filter((row) => row.id !== id),
    }));
    if (toastMsg) showToast(toastMsg, 'info');
  }, [showToast]);

  // Convert Lead into Client + Project atomically
  const convertLeadToClientProject = useCallback((leadId, projectDetails) => {
    const lead = state.leads.find((l) => l.id === leadId);
    if (!lead) return null;

    const newClientId = generateId('cli');
    const newProjectId = generateId('prj');
    const today = '2026-12-15';

    const newClient = {
      id: newClientId,
      name: lead.name,
      phone: lead.phone,
      email: lead.email || 'client@aabhanir.in',
      location: lead.location,
      billingAddress: lead.location,
      propertyLocation: lead.location,
      plotArea: lead.plotArea || '3,000 sq. ft.',
      propertyType: lead.projectType || 'Residential',
      estimatedBudget: Number(lead.estimatedBudget) || 5000000,
      designPreferences: lead.notes || 'Contemporary Assamese architectural detailing.',
      status: 'Active',
      dateAdded: today,
      notes: `Converted from Lead Pipeline (${lead.source || 'Direct Enquiry'}).`,
    };

    const projectCount = state.projects.length + 1;
    const newProject = {
      id: newProjectId,
      code: `ANS-26-${String(projectCount).padStart(3, '0')}`,
      name: projectDetails?.projectName || `${lead.projectType} Project – ${lead.location.split(',')[0]}`,
      clientId: newClientId,
      type: projectDetails?.type || lead.projectType || 'Residential',
      location: lead.location,
      managerId: projectDetails?.managerId || 'emp-1',
      teamIds: [projectDetails?.managerId || 'emp-1', 'emp-4'],
      plotArea: lead.plotArea || '3,000 sq. ft.',
      builtUpArea: projectDetails?.builtUpArea || '2,600 sq. ft.',
      carpetArea: projectDetails?.carpetArea || '2,100 sq. ft.',
      startDate: projectDetails?.startDate || today,
      expectedCompletion: projectDetails?.expectedCompletion || '2027-12-15',
      progress: 5,
      stage: 'Concept & Site Survey',
      status: 'Planning',
      agreedFees: Number(projectDetails?.agreedFees) || Math.round((Number(lead.estimatedBudget) || 5000000) * 0.08),
      estimatedBudget: Number(lead.estimatedBudget) || 5000000,
      archived: false,
      milestones: [
        { id: generateId('ms'), name: 'Site Survey & Concept Design', plannedDate: '2027-01-30', actualDate: '', status: 'In Progress', dependency: 'None' },
        { id: generateId('ms'), name: 'Municipal Approval Submission', plannedDate: '2027-03-15', actualDate: '', status: 'Upcoming', dependency: 'Concept Design' },
      ],
    };

    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, stage: 'Converted' } : l)),
      clients: [newClient, ...prev.clients],
      projects: [newProject, ...prev.projects],
      notifications: [
        {
          id: generateId('ntf'),
          title: 'Lead Converted to Client & Project',
          message: `${lead.name} converted into active project "${newProject.name}".`,
          time: 'Just now',
          read: false,
          link: `/projects/${newProjectId}`,
          type: 'success',
        },
        ...prev.notifications,
      ],
    }));

    showToast(`Converted ${lead.name} into Client & Project`);
    return { client: newClient, project: newProject };
  }, [state.leads, state.projects.length, showToast]);

  // Record payment on invoice & also log matching financial transaction
  const recordInvoicePayment = useCallback((invoiceId, payment) => {
    setState((prev) => {
      const target = prev.invoices.find((inv) => inv.id === invoiceId);
      if (!target) return prev;

      const newPayment = {
        id: generateId('pay'),
        date: payment.date || '2026-12-15',
        amount: Number(payment.amount) || 0,
        mode: payment.mode || 'NEFT',
        reference: payment.reference || `REF-${Date.now().toString().slice(-6)}`,
      };

      const updatedInvoice = {
        ...target,
        payments: [...(target.payments || []), newPayment],
      };
      const totals = calculateInvoiceTotals(updatedInvoice);
      updatedInvoice.status = totals.derivedStatus;

      const newTxn = {
        id: generateId('txn'),
        date: newPayment.date,
        projectId: target.projectId,
        clientId: target.clientId,
        type: 'Income',
        category: target.stage || 'Invoice Payment',
        amount: newPayment.amount,
        mode: newPayment.mode,
        reference: newPayment.reference,
        notes: `Payment recorded against ${target.invoiceNumber}`,
      };

      return {
        ...prev,
        invoices: prev.invoices.map((inv) => (inv.id === invoiceId ? updatedInvoice : inv)),
        transactions: [newTxn, ...prev.transactions],
      };
    });
    showToast('Payment recorded and synced to Finance');
  }, [showToast]);

  const updateSettings = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    showToast('Studio settings saved');
  }, [showToast]);

  const markNotificationRead = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    showToast('All notifications marked as read', 'info');
  }, [showToast]);

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    showToast('Demo data restored to defaults', 'info');
  }, [showToast]);

  // Lookup helpers
  const getClientById = useCallback((id) => state.clients.find((c) => c.id === id), [state.clients]);
  const getProjectById = useCallback((id) => state.projects.find((p) => p.id === id), [state.projects]);
  const getEmployeeById = useCallback((id) => state.employees.find((e) => e.id === id), [state.employees]);

  const value = {
    state,
    toast,
    showToast,
    confirmState,
    requestConfirm,
    closeConfirm,
    addItem,
    updateItem,
    deleteItem,
    convertLeadToClientProject,
    recordInvoicePayment,
    updateSettings,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
    getClientById,
    getProjectById,
    getEmployeeById,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
