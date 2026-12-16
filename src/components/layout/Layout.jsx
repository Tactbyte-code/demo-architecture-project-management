import React, { useState, useMemo } from 'react';
import { NavLink, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  CheckSquare,
  Filter,
  FileSpreadsheet,
  Receipt,
  Calendar,
  Compass,
  Image,
  HardHat,
  IndianRupee,
  BarChart3,
  Settings,
  Search,
  Bell,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { LogoMark, ConfirmDialog } from '../common/UIPrimitives.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/clients', label: 'Clients', icon: Users },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'Task List', icon: CheckSquare },
  { to: '/leads', label: 'Lead Pipeline', icon: Filter },
  { to: '/estimates', label: 'Estimates', icon: FileSpreadsheet },
  { to: '/invoices', label: 'Invoices', icon: Receipt },
  { to: '/schedule', label: 'Schedule', icon: Calendar },
  { to: '/designs', label: 'Designs & Drawings', icon: Compass },
  { to: '/files', label: 'Photos & Files', icon: Image },
  { to: '/site-management', label: 'Site Management', icon: HardHat },
  { to: '/finance', label: 'Finance', icon: IndianRupee },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
];

const ROUTE_TITLES = {
  '/': { title: 'Dashboard', section: 'Studio Overview' },
  '/clients': { title: 'Clients', section: 'Client Directory' },
  '/projects': { title: 'Projects', section: 'Project Portfolio' },
  '/tasks': { title: 'Task List', section: 'Deliverables & Tasks' },
  '/leads': { title: 'Lead Pipeline', section: 'Business Enquiries' },
  '/estimates': { title: 'Estimates', section: 'Quotations & Pricing' },
  '/invoices': { title: 'Invoices', section: 'Billing & Collections' },
  '/schedule': { title: 'Schedule', section: 'Meetings & Site Calendar' },
  '/designs': { title: 'Designs & Drawings', section: 'Submissions & Approvals' },
  '/files': { title: 'Photos & Files', section: 'Studio Repository' },
  '/site-management': { title: 'Site Management', section: 'Inspections & Field Logs' },
  '/finance': { title: 'Finance', section: 'Ledger & GST Summary' },
  '/reports': { title: 'Reports', section: 'Practice Analytics' },
  '/settings': { title: 'Settings', section: 'Firm Configuration' },
};

export function Layout({ children }) {
  const {
    state,
    toast,
    confirmState,
    closeConfirm,
    markNotificationRead,
    markAllNotificationsRead,
  } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  // Derive breadcrumb & title for current route (supports detail pages)
  const routeMeta = useMemo(() => {
    const path = location.pathname;
    if (path.startsWith('/clients/')) {
      const id = path.split('/')[2];
      const client = state.clients.find((c) => c.id === id);
      return {
        isDetail: true,
        title: client ? client.name : 'Client Details',
        breadcrumb: [{ label: 'Clients', to: '/clients' }, { label: client ? client.name : 'Details', highlight: true }],
      };
    }
    if (path.startsWith('/projects/')) {
      const id = path.split('/')[2];
      const project = state.projects.find((p) => p.id === id);
      return {
        isDetail: true,
        title: project ? project.name : 'Project Workspace',
        breadcrumb: [{ label: 'Projects', to: '/projects' }, { label: project ? project.code : 'Workspace', highlight: true }],
      };
    }
    if (path.startsWith('/estimates/')) {
      const id = path.split('/')[2];
      const est = state.estimates.find((e) => e.id === id);
      const client = est ? state.clients.find((c) => c.id === est.clientId) : null;
      return {
        isDetail: true,
        title: est ? `Estimate ${est.estimateNumber}` : 'Estimate Details',
        breadcrumb: [
          { label: 'Estimates', to: '/estimates' },
          { label: client ? `Estimate for ${client.name}` : est?.estimateNumber || 'Details', highlight: true },
        ],
      };
    }
    const base = ROUTE_TITLES[path] || { title: 'AabhaNir Studio', section: 'Workspace' };
    return { isDetail: false, title: base.title, breadcrumb: [{ label: 'AabhaNir Studio', to: '/' }, { label: base.section }] };
  }, [location.pathname, state.clients, state.projects, state.estimates]);

  // Global quick search results across clients, projects, estimates, tasks
  const searchResults = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    state.projects.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q) || p.location.toLowerCase().includes(q)) {
        results.push({ type: 'Project', label: p.name, sub: p.location, to: `/projects/${p.id}` });
      }
    });
    state.clients.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.location.toLowerCase().includes(q)) {
        results.push({ type: 'Client', label: c.name, sub: c.location, to: `/clients/${c.id}` });
      }
    });
    state.estimates.forEach((e) => {
      if (e.estimateNumber.toLowerCase().includes(q)) {
        results.push({ type: 'Estimate', label: e.estimateNumber, sub: e.status, to: `/estimates/${e.id}` });
      }
    });
    state.tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q)) {
        results.push({ type: 'Task', label: t.title, sub: t.status, to: `/tasks` });
      }
    });
    return results.slice(0, 8);
  }, [sidebarSearch, state.projects, state.clients, state.estimates, state.tasks]);

  const handleQuickAdd = (path) => {
    setQuickAddOpen(false);
    navigate(path, { state: { openNew: true } });
  };

  const sidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[#f2f4f2] border-r border-[#E7EAE7] select-none">
      {/* Brand + Collapse Toggle */}
      <div className="h-[52px] px-3.5 flex items-center justify-between border-b border-[#E7EAE7]/70 shrink-0">
        <Link to="/" onClick={() => setMobileOpen(false)} className="min-w-0">
          <LogoMark compact={collapsed && !isMobile} firmName={state.settings.firmName} />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1 text-[#777F79] hover:text-[#202522] rounded"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1 text-[#777F79] hover:text-[#202522] rounded hover:bg-[#EFEFEF] transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Quick Search Box matching screenshot */}
      {(!collapsed || isMobile) && (
        <div className="px-3 pt-3 pb-2 relative shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#777F79] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => {
                setSidebarSearch(e.target.value);
                setGlobalSearchOpen(true);
              }}
              onFocus={() => setGlobalSearchOpen(true)}
              placeholder="Quick search"
              aria-label="Quick search across studio"
              className="w-full pl-8 pr-2.5 py-2 text-[12px] bg-[#e4e9e4] text-[#191d1b] placeholder-[#777F79] rounded focus:outline-none focus:ring-1 focus:ring-[#437f57]/40 focus:bg-white border border-transparent focus:border-[#315C3F]/40 transition-colors"
            />
          </div>
          {globalSearchOpen && sidebarSearch.trim().length > 0 && (
            <div className="absolute left-3 right-3 top-full mt-1 bg-white border border-[#E7EAE7] rounded shadow-md z-40 max-h-64 overflow-y-auto">
              {searchResults.length === 0 ? (
                <div className="px-3 py-2.5 text-[11.5px] text-[#777F79]">No matching records</div>
              ) : (
                searchResults.map((res, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      navigate(res.to);
                      setSidebarSearch('');
                      setGlobalSearchOpen(false);
                      setMobileOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#F5FBF1] border-b border-[#E7EAE7] last:border-b-0 flex flex-col"
                  >
                    <span className="text-[11.5px] font-medium text-[#202522] truncate">{res.label}</span>
                    <span className="text-[10.5px] text-[#777F79] truncate">
                      {res.type} · {res.sub}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Menu Navigation */}
      <nav aria-label="Main Menu" className="flex-1 overflow-y-auto px-2.5 py-1.5 space-y-0.5">
        {(!collapsed || isMobile) && (
          <div className="px-2 pt-1 pb-1.5 text-[10px] font-semibold tracking-[0.06em] text-[#8A928C] uppercase">
            Main Menu
          </div>
        )}
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            title={collapsed && !isMobile ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-2.5 py-[7px] rounded-md text-[12.5px] transition-colors whitespace-nowrap ${isActive
                ? 'bg-[#DDF2CF] text-[#202522] font-medium'
                : 'text-[#2c302d] hover:bg-[#EFF2EF] hover:text-[#202522] font-normal'
              }`
            }
          >
            <Icon className="w-[15px] h-[15px] shrink-0 stroke-[1.75]" />
            {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Settings + Admin Profile matching reference screenshot */}
      <div className="border-t border-[#E7EAE7] px-2.5 py-2 shrink-0 space-y-1.5">
        <NavLink
          to="/settings"
          onClick={() => setMobileOpen(false)}
          title={collapsed && !isMobile ? 'Settings' : undefined}
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-2.5 py-[6px] rounded-md text-[12.5px] transition-colors whitespace-nowrap ${isActive
              ? 'bg-[#DDF2CF] text-[#202522] font-medium'
              : 'text-[#444A46] hover:bg-[#EFF2EF] hover:text-[#202522]'
            }`
          }
        >
          <Settings className="w-[15px] h-[15px] shrink-0 stroke-[1.75]" />
          {(!collapsed || isMobile) && <span>Settings</span>}
        </NavLink>

        <Link
          to="/settings"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-[#EFF2EF] transition-colors"
        >
          <div className="w-7 h-7 rounded-full bg-[#315C3F] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
            AD
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-semibold text-[#202522] truncate leading-tight">
                {state.settings.adminName}
              </div>
              <div className="text-[10.5px] text-[#777F79] truncate leading-tight mt-0.5 tabular-nums">
                15 Dec 2026 · Guwahati
              </div>
            </div>
          )}
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-[#202522] flex">
      {/* Desktop Fixed Left Sidebar */}
      <aside
        className={`hidden lg:block fixed top-0 left-0 bottom-0 z-30 transition-all duration-150 no-print ${collapsed ? 'w-[60px]' : 'w-[210px]'
          }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[225px] max-w-[82vw] h-full shadow-xl">{sidebarContent(true)}</div>
          <div className="flex-1 bg-black/25" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-150 ${collapsed ? 'lg:pl-[60px]' : 'lg:pl-[210px]'
          }`}
      >
        {/* Simple Compact Top Header */}
        <header
          className={`sticky top-0 z-20 bg-white border-b border-[#E7EAE7] px-4 lg:px-6 ${routeMeta.isDetail ? 'h-[44px]' : 'h-[52px]'
            } flex items-center justify-between gap-4 no-print`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1 text-[#202522] hover:bg-[#F5F7F5] rounded"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div
                className={`flex items-center gap-1.5 truncate ${routeMeta.isDetail ? 'text-[12.5px] text-[#525B54]' : 'text-[11px] text-[#777F79]'
                  }`}
              >
                {routeMeta.breadcrumb.map((crumb, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <ChevronRight className="w-3 h-3 text-[#B5BFB6] shrink-0" />}
                    {crumb.to ? (
                      <Link to={crumb.to} className="hover:text-[#315C3F] transition-colors truncate">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className={`truncate ${crumb.highlight
                            ? 'text-[#202522] font-medium border-b-2 border-[#A8DE81] pb-[1px]'
                            : 'text-[#777F79]'
                          }`}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
              {!routeMeta.isDetail && (
                <h1 className="text-[16px] lg:text-[18px] font-semibold text-[#202522] leading-tight truncate tracking-[-0.01em]">
                  {routeMeta.title}
                </h1>
              )}
            </div>
          </div>

          {/* Right Utility Actions: Quick Add, Notifications, Admin */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Add Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setQuickAddOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Quick Add"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[12px] font-medium text-[#254830] bg-[#DDF2CF] hover:bg-[#CEE9BC] rounded transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Add</span>
              </button>
              {quickAddOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setQuickAddOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-48 bg-white border border-[#E7EAE7] rounded-md shadow-md py-1 z-40">
                    {[
                      { label: 'New Client', path: '/clients' },
                      { label: 'New Project', path: '/projects' },
                      { label: 'New Task', path: '/tasks' },
                      { label: 'New Enquiry (Lead)', path: '/leads' },
                      { label: 'New Estimate', path: '/estimates' },
                      { label: 'New Invoice', path: '/invoices' },
                      { label: 'Schedule Meeting', path: '/schedule' },
                      { label: 'Log Site Visit', path: '/site-management' },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => handleQuickAdd(opt.path)}
                        className="w-full text-left px-3 py-1.5 text-[12px] text-[#202522] hover:bg-[#F5FBF1] transition-colors"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setQuickAddOpen(false);
                }}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative p-1.5 rounded text-[#525B54] hover:text-[#202522] hover:bg-[#F5F7F5] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#315C3F] text-white text-[9.5px] font-semibold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-1.5 w-80 sm:w-96 bg-white border border-[#E7EAE7] rounded-md shadow-lg z-40 max-h-[70vh] flex flex-col">
                    <div className="px-3.5 py-2.5 border-b border-[#E7EAE7] flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-[#202522]">
                        Notifications ({unreadCount} unread)
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-[11px] font-medium text-[#315C3F] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="overflow-y-auto divide-y divide-[#E7EAE7]">
                      {state.notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={`w-full text-left px-3.5 py-2.5 hover:bg-[#F5FBF1] transition-colors ${n.read ? 'bg-white' : 'bg-[#FAFDFA]'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-[12px] ${n.read ? 'font-normal text-[#525B54]' : 'font-semibold text-[#202522]'}`}>
                              {n.title}
                            </span>
                            <span className="text-[10.5px] text-[#777F79] whitespace-nowrap">{n.time}</span>
                          </div>
                          <p className="text-[11.5px] text-[#777F79] mt-0.5 line-clamp-2">{n.message}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Admin Profile Compact Indicator */}
            <Link
              to="/settings"
              className="hidden md:flex items-center gap-2 pl-2 border-l border-[#E7EAE7] text-[12px] text-[#202522] hover:text-[#315C3F] transition-colors whitespace-nowrap"
            >
              <span className="font-medium">{state.settings.adminName}</span>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 min-w-0 bg-white">{children}</main>
      </div>

      {/* Global Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[70] flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#202522] text-white text-[12px] shadow-lg no-print"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-[#A8DE81] shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Global Confirmation Dialog */}
      <ConfirmDialog confirmState={confirmState} onClose={closeConfirm} />
    </div>
  );
}
