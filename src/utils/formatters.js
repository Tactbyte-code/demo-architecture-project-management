// Pure formatting, financial calculation, filtering and validation utilities
// Strict Indian localization (₹ Indian numbering, DD MMM YYYY, 12-hour time)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Formats a numeric value using the Indian numbering system with ₹ prefix.
 * Examples:
 *  15000 -> "₹15,000"
 *  125000 -> "₹1,25,000"
 *  12500000 -> "₹1,25,00,000"
 */
export function formatINR(value, options = {}) {
  const { decimals = 0, compact = false } = options;
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';

  const isNegative = num < 0;
  const absVal = Math.abs(num);

  if (compact) {
    if (absVal >= 10000000) {
      return `${isNegative ? '-' : ''}₹${(absVal / 10000000).toFixed(2)} Cr`;
    }
    if (absVal >= 100000) {
      return `${isNegative ? '-' : ''}₹${(absVal / 100000).toFixed(2)} L`;
    }
  }

  const fixed = absVal.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');

  let formattedInt = intPart;
  if (intPart.length > 3) {
    const lastThree = intPart.slice(-3);
    const rest = intPart.slice(0, -3);
    const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    formattedInt = `${groupedRest},${lastThree}`;
  }

  return `${isNegative ? '-' : ''}₹${formattedInt}${decPart ? `.${decPart}` : ''}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD or Date) into DD MMM YYYY (e.g. 15 Dec 2026)
 */
export function formatDateIN(dateInput) {
  if (!dateInput) return '—';
  let date;
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split('-').map(Number);
    date = new Date(y, m - 1, d);
  } else {
    date = new Date(dateInput);
  }
  if (Number.isNaN(date.getTime())) return String(dateInput);

  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Formats a 24h time string ("14:30") into 12-hour format ("02:30 PM")
 */
export function formatTime12h(timeStr) {
  if (!timeStr) return '—';
  if (/(AM|PM)$/i.test(timeStr.trim())) return timeStr.trim().toUpperCase();
  const parts = String(timeStr).split(':');
  if (parts.length < 2) return timeStr;
  let hours = parseInt(parts[0], 10);
  const mins = String(parseInt(parts[1], 10)).padStart(2, '0');
  if (Number.isNaN(hours)) return timeStr;
  const period = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, '0')}:${mins} ${period}`;
}

/**
 * Calculates complete line item, cost breakdown, GST, profit, markup & margin for an estimate.
 */
export function calculateEstimateTotals(estimate) {
  if (!estimate || !Array.isArray(estimate.lineItems)) {
    return {
      professionalFees: 0,
      additionalCosts: 0,
      internalCostTotal: 0,
      taxableSubtotal: 0,
      gstRate: 18,
      gstAmount: 0,
      grandTotal: 0,
      estimatedProfit: 0,
      markupPercent: 0,
      marginPercent: 0,
    };
  }

  let professionalFees = 0;
  let additionalCosts = 0;
  let internalCostTotal = 0;

  for (const item of estimate.lineItems) {
    const qty = Number(item.quantity) || 0;
    const rate = Number(item.rate) || 0;
    const baseAmount = qty * rate;

    const subCostingsTotal = Array.isArray(item.costings)
      ? item.costings.reduce((acc, c) => acc + (Number(c.amount) || 0), 0)
      : 0;

    const itemTotal = baseAmount + subCostingsTotal;
    if (item.costType === 'additional') {
      additionalCosts += itemTotal;
    } else {
      professionalFees += itemTotal;
    }

    // Internal studio execution cost (defaults to 42% of line amount if not explicitly set)
    const internalCost =
      item.internalCost !== undefined && item.internalCost !== null
        ? Number(item.internalCost) || 0
        : Math.round(itemTotal * 0.42);
    internalCostTotal += internalCost;
  }

  const taxableSubtotal = Math.round(professionalFees + additionalCosts);
  const gstRate = Number(estimate.gstRate ?? 18);
  const gstAmount = Math.round((taxableSubtotal * gstRate) / 100);
  const grandTotal = taxableSubtotal + gstAmount;
  const estimatedProfit = taxableSubtotal - internalCostTotal;
  const markupPercent =
    internalCostTotal > 0 ? Math.round((estimatedProfit / internalCostTotal) * 100) : 0;
  const marginPercent =
    taxableSubtotal > 0 ? Math.round((estimatedProfit / taxableSubtotal) * 100) : 0;

  return {
    professionalFees: Math.round(professionalFees),
    additionalCosts: Math.round(additionalCosts),
    internalCostTotal: Math.round(internalCostTotal),
    taxableSubtotal,
    gstRate,
    gstAmount,
    grandTotal,
    estimatedProfit: Math.round(estimatedProfit),
    markupPercent,
    marginPercent,
  };
}

/**
 * Calculates totals, balance due, and payment status for an invoice.
 */
export function calculateInvoiceTotals(invoice, todayIso = '2026-12-15') {
  if (!invoice) {
    return { subtotal: 0, gstRate: 18, gstAmount: 0, total: 0, paidAmount: 0, balanceDue: 0, derivedStatus: 'Draft' };
  }

  const subtotal = Array.isArray(invoice.items) && invoice.items.length > 0
    ? invoice.items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.rate) || 0), 0)
    : Number(invoice.subtotal) || 0;

  const gstRate = Number(invoice.gstRate ?? 18);
  const gstAmount = Math.round((subtotal * gstRate) / 100);
  const total = Math.round(subtotal + gstAmount);

  const paidAmount = Array.isArray(invoice.payments)
    ? invoice.payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    : Number(invoice.paidAmount) || 0;

  const balanceDue = Math.max(0, total - paidAmount);

  let derivedStatus = invoice.status || 'Unpaid';
  if (invoice.status !== 'Draft') {
    if (balanceDue === 0 && total > 0) {
      derivedStatus = 'Paid';
    } else if (paidAmount > 0 && balanceDue > 0) {
      derivedStatus = 'Partially Paid';
    } else if (invoice.dueDate && invoice.dueDate < todayIso && balanceDue > 0) {
      derivedStatus = 'Overdue';
    } else {
      derivedStatus = 'Unpaid';
    }
  }

  return {
    subtotal: Math.round(subtotal),
    gstRate,
    gstAmount,
    total,
    paidAmount: Math.round(paidAmount),
    balanceDue: Math.round(balanceDue),
    derivedStatus,
  };
}

/**
 * Computes progress percentage from tasks if present, falling back to stored project progress.
 */
export function calculateProjectProgress(projectTasks = [], fallbackProgress = 0) {
  if (!Array.isArray(projectTasks) || projectTasks.length === 0) {
    return Math.min(100, Math.max(0, Number(fallbackProgress) || 0));
  }
  const completed = projectTasks.filter((t) => t.status === 'Completed').length;
  const inReview = projectTasks.filter((t) => t.status === 'In Review').length;
  const inProgress = projectTasks.filter((t) => t.status === 'In Progress').length;
  const weighted = completed + inReview * 0.75 + inProgress * 0.4;
  return Math.min(100, Math.round((weighted / projectTasks.length) * 100));
}

/**
 * Generic client-side search, filter, and sort helper.
 */
export function filterAndSort(items = [], { query = '', searchFields = [], filters = {}, sortKey = '', sortDir = 'asc' } = {}) {
  const normalizedQuery = String(query || '').trim().toLowerCase();

  const filtered = items.filter((item) => {
    // Check explicit equality filters
    for (const [key, val] of Object.entries(filters)) {
      if (val && val !== 'All' && item[key] !== val) {
        return false;
      }
    }
    // Check text search
    if (normalizedQuery) {
      const fields = searchFields.length > 0 ? searchFields : Object.keys(item);
      const matched = fields.some((field) => {
        const value = item[field];
        return value !== null && value !== undefined && String(value).toLowerCase().includes(normalizedQuery);
      });
      if (!matched) return false;
    }
    return true;
  });

  if (!sortKey) return filtered;

  return [...filtered].sort((a, b) => {
    const valA = a[sortKey];
    const valB = b[sortKey];
    if (valA === valB) return 0;
    if (valA === null || valA === undefined) return 1;
    if (valB === null || valB === undefined) return -1;

    let comparison = 0;
    if (typeof valA === 'number' && typeof valB === 'number') {
      comparison = valA - valB;
    } else {
      comparison = String(valA).localeCompare(String(valB), 'en-IN', { numeric: true });
    }
    return sortDir === 'desc' ? -comparison : comparison;
  });
}

/**
 * Validates required fields for entity creation/editing forms.
 * Returns an object of { fieldName: errorMessage }. Empty object means valid.
 */
export function validateEntity(entityType, data = {}) {
  const errors = {};
  const req = (field, label) => {
    if (!data[field] || String(data[field]).trim() === '') {
      errors[field] = `${label} is required`;
    }
  };

  if (entityType === 'client') {
    req('name', 'Client name');
    req('phone', 'Phone number');
    req('email', 'Email address');
    req('location', 'Location');
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.email = 'Enter a valid email address';
    }
  } else if (entityType === 'lead') {
    req('name', 'Enquiry name');
    req('phone', 'Contact number');
    req('projectType', 'Project type');
    req('location', 'Property location');
  } else if (entityType === 'project') {
    req('name', 'Project name');
    req('clientId', 'Client');
    req('type', 'Project category');
    req('location', 'Project location');
    req('startDate', 'Start date');
  } else if (entityType === 'task') {
    req('title', 'Task name');
    req('projectId', 'Project');
    req('dueDate', 'Due date');
  } else if (entityType === 'estimate') {
    req('clientId', 'Client');
    req('projectId', 'Project');
    req('estimateDate', 'Estimate date');
  } else if (entityType === 'invoice') {
    req('clientId', 'Client');
    req('projectId', 'Project');
    req('invoiceDate', 'Invoice date');
    req('dueDate', 'Due date');
  } else if (entityType === 'meeting') {
    req('title', 'Meeting title');
    req('date', 'Meeting date');
    req('time', 'Meeting time');
  } else if (entityType === 'siteUpdate') {
    req('projectId', 'Project');
    req('visitDate', 'Visit date');
    req('supervisor', 'Site supervisor');
    req('notes', 'Inspection notes');
  } else if (entityType === 'transaction') {
    req('projectId', 'Project');
    req('date', 'Transaction date');
    if (!data.amount || Number(data.amount) <= 0) {
      errors.amount = 'Enter an amount greater than ₹0';
    }
  }

  return errors;
}

export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
