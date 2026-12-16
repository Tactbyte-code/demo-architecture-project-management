import React from 'react';
import { X, Pencil, AlertTriangle, FileText } from 'lucide-react';

/**
 * Minimal architectural geometric logo mark + wordmark for AabhaNir Studio
 */
export function LogoMark({ compact = false, firmName = 'AabhaNir' }) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <path
          d="M4 20V5.5L12 3V20"
          stroke="#202522"
          strokeWidth="2.1"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M12 10.5L20 13V20"
          stroke="#315C3F"
          strokeWidth="2.1"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path d="M2.5 20H21.5" stroke="#202522" strokeWidth="1.8" />
        <rect x="7.5" y="13" width="2" height="3.5" fill="#315C3F" />
      </svg>
      {!compact && (
        <span className="font-bold text-[15px] tracking-[-0.02em] text-[#202522] truncate whitespace-nowrap">
          {firmName}
        </span>
      )}
    </div>
  );
}

/**
 * Clean unboxed status indicator — muted green, amber, red, or neutral text.
 * Follows the zero-pill restraint of the reference screenshot.
 */
const STATUS_STYLES = {
  // Positive / green
  Active: 'text-[#2B613C]',
  Completed: 'text-[#2B613C]',
  Approved: 'text-[#2B613C]',
  Accepted: 'text-[#2B613C]',
  Paid: 'text-[#2B613C]',
  Converted: 'text-[#2B613C]',
  Satisfactory: 'text-[#2B613C]',
  Income: 'text-[#2B613C]',
  // Active / informational
  'In Progress': 'text-[#315C3F]',
  'In Review': 'text-[#4B6B55]',
  'Under Review': 'text-[#4B6B55]',
  Submitted: 'text-[#4B6B55]',
  Sent: 'text-[#4B6B55]',
  'Proposal Sent': 'text-[#4B6B55]',
  'Consultation Scheduled': 'text-[#315C3F]',
  Contacted: 'text-[#525B54]',
  'New Enquiry': 'text-[#315C3F]',
  Planning: 'text-[#525B54]',
  Upcoming: 'text-[#525B54]',
  // Warning / amber
  'Partially Paid': 'text-[#9A6312]',
  'On Hold': 'text-[#9A6312]',
  'Changes Requested': 'text-[#9A6312]',
  'Action Required': 'text-[#9A6312]',
  Negotiation: 'text-[#9A6312]',
  Unpaid: 'text-[#9A6312]',
  Medium: 'text-[#9A6312]',
  // Danger / muted crimson
  Delayed: 'text-[#A63A3A]',
  Overdue: 'text-[#A63A3A]',
  Blocked: 'text-[#A63A3A]',
  Critical: 'text-[#A63A3A]',
  Rejected: 'text-[#A63A3A]',
  Lost: 'text-[#A63A3A]',
  Cancelled: 'text-[#A63A3A]',
  High: 'text-[#A63A3A]',
  Expense: 'text-[#A63A3A]',
  // Neutral
  Draft: 'text-[#777F79]',
  Expired: 'text-[#777F79]',
  'To Do': 'text-[#525B54]',
  Low: 'text-[#777F79]',
};

export function StatusText({ status, className = '' }) {
  const tone = STATUS_STYLES[status] || 'text-[#525B54]';
  return (
    <span className={`inline-flex items-center font-medium text-[12px] whitespace-nowrap ${tone} ${className}`}>
      {status}
    </span>
  );
}

/**
 * Compact progress bar with tabular percentage
 */
export function ProgressBar({ value = 0 }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className="flex items-center gap-2 min-w-[84px]">
      <div className="flex-1 h-[5px] bg-[#E7EAE7] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#315C3F] rounded-full transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[11.5px] font-mono tabular-nums text-[#525B54] w-[32px] text-right">
        {pct}%
      </span>
    </div>
  );
}

/**
 * Section heading matching reference screenshot ("Company Information ✎")
 */
export function SectionHeader({ title, onEdit, editLabel, rightContent }) {
  return (
    <div className="flex items-center justify-between gap-4 mb-3">
      <div className="flex items-center gap-2">
        <h2 className="text-[14px] font-semibold text-[#202522] tracking-[-0.01em]">{title}</h2>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            aria-label={editLabel || `Edit ${title}`}
            className="p-1 rounded text-[#315C3F] hover:bg-[#DDF2CF]/60 transition-colors"
            title={editLabel || `Edit ${title}`}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {rightContent && <div className="flex items-center gap-2">{rightContent}</div>}
    </div>
  );
}

/**
 * Reusable accessible Modal dialog
 */
export function Modal({ open, onClose, title, subtitle, children, widthClass = 'max-w-xl', footer }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`w-full ${widthClass} bg-white border border-[#E7EAE7] rounded-lg shadow-lg max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E7EAE7] shrink-0">
          <div>
            <h3 className="text-[15px] font-semibold text-[#202522]">{title}</h3>
            {subtitle && <p className="text-[12px] text-[#777F79] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded text-[#777F79] hover:text-[#202522] hover:bg-[#F5F7F5] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="px-5 py-3 border-t border-[#E7EAE7] bg-[#FAFBFA] flex items-center justify-end gap-2 shrink-0 rounded-b-lg">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Confirmation dialog for destructive or major state transitions
 */
export function ConfirmDialog({ confirmState, onClose }) {
  if (!confirmState) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/35 p-4"
      role="alertdialog"
      aria-modal="true"
      aria-label={confirmState.title}
    >
      <div className="w-full max-w-sm bg-white border border-[#E7EAE7] rounded-lg shadow-lg p-5">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded bg-[#F5F7F5] text-[#A63A3A] shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-[#202522]">{confirmState.title}</h3>
            <p className="text-[12.5px] text-[#777F79] mt-1 leading-relaxed">{confirmState.message}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-[#E7EAE7]">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-[12px] font-medium text-[#202522] bg-white border border-[#E7EAE7] rounded hover:bg-[#F5F7F5]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              confirmState.onConfirm?.();
              onClose();
            }}
            className={`px-3 py-1.5 text-[12px] font-medium text-white rounded ${
              confirmState.danger
                ? 'bg-[#A63A3A] hover:bg-[#8E2F2F]'
                : 'bg-[#315C3F] hover:bg-[#254830]'
            }`}
          >
            {confirmState.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Empty state row / panel
 */
export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="py-10 px-4 text-center border-t border-[#E7EAE7]">
      <p className="text-[13.5px] font-medium text-[#202522]">{title}</p>
      {description && <p className="text-[12px] text-[#777F79] mt-1 max-w-md mx-auto">{description}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3 px-3 py-1.5 text-[12px] font-medium text-white bg-[#315C3F] rounded hover:bg-[#254830] transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/**
 * Clean form field wrapper with inline error
 */
export function Field({ label, required, error, children, className = '' }) {
  return (
    <div className={className}>
      <label className="block text-[11.5px] font-medium text-[#525B54] mb-1">
        {label}
        {required && <span className="text-[#A63A3A] ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-[11px] text-[#A63A3A] mt-1">{error}</p>}
    </div>
  );
}

export const inputClass =
  'w-full px-2.5 py-1.5 text-[12.5px] text-[#202522] bg-white border border-[#DCE1DC] rounded focus:outline-none focus:border-[#315C3F] focus:ring-1 focus:ring-[#315C3F]/20';

export const btnPrimaryClass =
  'inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-white bg-[#315C3F] hover:bg-[#254830] rounded transition-colors whitespace-nowrap shrink-0';

export const btnSecondaryClass =
  'inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#202522] bg-white border border-[#DCE1DC] hover:bg-[#F5F7F5] rounded transition-colors whitespace-nowrap shrink-0';

export const btnSoftGreenClass =
  'inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-medium text-[#254830] bg-[#DDF2CF] hover:bg-[#CEE9BC] rounded transition-colors whitespace-nowrap shrink-0';

/**
 * Crisp CAD / Architectural blueprint & site diagram preview renderer
 * Also renders real uploaded local image URLs (dataUrl / objectUrl)
 */
export function ArchitecturalPreview({ type = 'floorplan', fileUrl, title = 'Drawing Sheet', compact = false }) {
  if (fileUrl) {
    if (fileUrl.startsWith('data:application/pdf')) {
      return (
        <div className={`w-full ${compact ? 'h-16' : 'h-56'} bg-[#F5F7F5] border border-[#E7EAE7] rounded flex flex-col items-center justify-center text-[#525B54] gap-1.5`}>
          <FileText className="w-6 h-6 text-[#315C3F]" />
          <span className="text-[11px] font-medium truncate max-w-[90%]">{title}</span>
        </div>
      );
    }
    return (
      <img
        src={fileUrl}
        alt={title}
        className={`w-full ${compact ? 'h-16' : 'h-56'} object-cover rounded border border-[#E7EAE7] bg-[#F5F7F5]`}
      />
    );
  }

  const heightClass = compact ? 'h-12 w-16' : 'h-48 w-full';

  if (type === 'elevation') {
    return (
      <svg viewBox="0 0 320 180" className={`${heightClass} bg-[#FAFBFA] border border-[#E7EAE7] rounded shrink-0`} aria-label={title}>
        <line x1="20" y1="150" x2="300" y2="150" stroke="#315C3F" strokeWidth="1.5" />
        <polygon points="50,72 160,30 270,72" fill="#DDF2CF" fillOpacity="0.45" stroke="#202522" strokeWidth="1.4" />
        <rect x="65" y="72" width="190" height="78" fill="#FFFFFF" stroke="#202522" strokeWidth="1.4" />
        <line x1="65" y1="112" x2="255" y2="112" stroke="#777F79" strokeWidth="1" strokeDasharray="3 2" />
        <rect x="85" y="82" width="42" height="22" fill="#F5F7F5" stroke="#315C3F" strokeWidth="1.1" />
        <rect x="192" y="82" width="42" height="22" fill="#F5F7F5" stroke="#315C3F" strokeWidth="1.1" />
        <rect x="144" y="118" width="32" height="32" fill="#DDF2CF" stroke="#315C3F" strokeWidth="1.1" />
        <rect x="85" y="120" width="36" height="18" fill="#F5F7F5" stroke="#202522" strokeWidth="1" />
        <rect x="198" y="120" width="36" height="18" fill="#F5F7F5" stroke="#202522" strokeWidth="1" />
        {!compact && <text x="24" y="168" fontSize="9" fill="#777F79" fontFamily="monospace">ELEVATION · SCALE 1:100 · AABHANIR STUDIO</text>}
      </svg>
    );
  }

  if (type === 'render' || type === 'interior') {
    return (
      <svg viewBox="0 0 320 180" className={`${heightClass} bg-[#F5F7F5] border border-[#E7EAE7] rounded shrink-0`} aria-label={title}>
        <polygon points="40,145 140,105 280,145" fill="#E7EAE7" />
        <polygon points="70,130 70,58 170,38 170,115" fill="#FFFFFF" stroke="#202522" strokeWidth="1.2" />
        <polygon points="170,38 255,62 255,134 170,115" fill="#DDF2CF" fillOpacity="0.55" stroke="#315C3F" strokeWidth="1.2" />
        <polygon points="62,58 170,32 264,58 170,44" fill="#315C3F" fillOpacity="0.85" />
        <rect x="92" y="72" width="24" height="36" fill="#F5F7F5" stroke="#315C3F" strokeWidth="1" />
        <rect x="128" y="66" width="24" height="36" fill="#F5F7F5" stroke="#315C3F" strokeWidth="1" />
        <line x1="190" y1="60" x2="190" y2="118" stroke="#315C3F" strokeWidth="1" />
        <line x1="210" y1="65" x2="210" y2="122" stroke="#315C3F" strokeWidth="1" />
        <line x1="230" y1="70" x2="230" y2="126" stroke="#315C3F" strokeWidth="1" />
        {!compact && <text x="20" y="168" fontSize="9" fill="#777F79" fontFamily="monospace">3D PERSPECTIVE · NORTH-EAST AXONOMETRIC</text>}
      </svg>
    );
  }

  if (type === 'structural' || type === 'mep') {
    return (
      <svg viewBox="0 0 320 180" className={`${heightClass} bg-[#FAFBFA] border border-[#E7EAE7] rounded shrink-0`} aria-label={title}>
        {[50, 120, 190, 260].map((x) => (
          <line key={x} x1={x} y1="22" x2={x} y2="148" stroke="#D5DBD5" strokeWidth="1" strokeDasharray="4 3" />
        ))}
        {[35, 85, 135].map((y) => (
          <line key={y} x1="30" y1={y} x2="290" y2={y} stroke="#D5DBD5" strokeWidth="1" strokeDasharray="4 3" />
        ))}
        {[50, 120, 190, 260].map((x) =>
          [35, 85, 135].map((y) => (
            <rect key={`${x}-${y}`} x={x - 5} y={y - 5} width="10" height="10" fill={type === 'mep' ? '#DDF2CF' : '#315C3F'} stroke="#202522" strokeWidth="1" />
          ))
        )}
        <path d="M50 35 H260 V135 H120 V85 H190" fill="none" stroke="#315C3F" strokeWidth="1.6" />
        {!compact && <text x="20" y="168" fontSize="9" fill="#777F79" fontFamily="monospace">{type === 'mep' ? 'MEP COORDINATION · SEISMIC ZONE-V' : 'STRUCTURAL COLUMN GRID · FE-550D'}</text>}
      </svg>
    );
  }

  if (type === 'siteplan' || type === 'site') {
    return (
      <svg viewBox="0 0 320 180" className={`${heightClass} bg-[#FAFBFA] border border-[#E7EAE7] rounded shrink-0`} aria-label={title}>
        <path d="M20 45 Q110 25 200 50 T300 40" fill="none" stroke="#C5D4C8" strokeWidth="1.2" />
        <path d="M20 85 Q120 65 210 92 T300 80" fill="none" stroke="#C5D4C8" strokeWidth="1.2" />
        <path d="M20 125 Q130 105 220 130 T300 122" fill="none" stroke="#C5D4C8" strokeWidth="1.2" />
        <rect x="85" y="48" width="140" height="74" fill="#DDF2CF" fillOpacity="0.55" stroke="#315C3F" strokeWidth="1.5" />
        <rect x="108" y="64" width="64" height="42" fill="#FFFFFF" stroke="#202522" strokeWidth="1.2" />
        <circle cx="248" cy="54" r="10" fill="#315C3F" fillOpacity="0.2" stroke="#315C3F" strokeWidth="1" />
        <circle cx="58" cy="112" r="12" fill="#315C3F" fillOpacity="0.2" stroke="#315C3F" strokeWidth="1" />
        {!compact && <text x="20" y="168" fontSize="9" fill="#777F79" fontFamily="monospace">SITE PLAN & CONTOUR LOG · ASSAM</text>}
      </svg>
    );
  }

  // Default Floor Plan / Document CAD blueprint
  return (
    <svg viewBox="0 0 320 180" className={`${heightClass} bg-[#FAFBFA] border border-[#E7EAE7] rounded shrink-0`} aria-label={title}>
      <rect x="44" y="24" width="232" height="122" fill="#FFFFFF" stroke="#202522" strokeWidth="1.8" />
      <line x1="148" y1="24" x2="148" y2="146" stroke="#202522" strokeWidth="1.4" />
      <line x1="44" y1="88" x2="148" y2="88" stroke="#202522" strokeWidth="1.4" />
      <line x1="148" y1="74" x2="276" y2="74" stroke="#202522" strokeWidth="1.4" />
      <line x1="214" y1="74" x2="214" y2="146" stroke="#202522" strokeWidth="1.2" />
      <rect x="152" y="28" width="120" height="42" fill="#DDF2CF" fillOpacity="0.4" />
      <path d="M148 104 A16 16 0 0 1 164 88" fill="none" stroke="#315C3F" strokeWidth="1" />
      <path d="M92 88 A14 14 0 0 1 106 74" fill="none" stroke="#315C3F" strokeWidth="1" />
      {!compact && (
        <>
          <text x="64" y="58" fontSize="8" fill="#525B54" fontFamily="monospace">LIVING</text>
          <text x="182" y="52" fontSize="8" fill="#315C3F" fontFamily="monospace">COURTYARD</text>
          <text x="64" y="120" fontSize="8" fill="#525B54" fontFamily="monospace">MASTER</text>
          <text x="164" y="114" fontSize="8" fill="#525B54" fontFamily="monospace">DINING</text>
          <text x="224" y="114" fontSize="8" fill="#525B54" fontFamily="monospace">KITCHEN</text>
          <text x="20" y="168" fontSize="9" fill="#777F79" fontFamily="monospace">FLOOR PLAN · DIMENSIONS IN MM</text>
        </>
      )}
    </svg>
  );
}
