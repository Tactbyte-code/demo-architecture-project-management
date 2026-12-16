import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { ArrowRight, AlertCircle, Calendar, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatINR, formatDateIN, formatTime12h, calculateInvoiceTotals } from '../utils/formatters.js';
import { StatusText, ProgressBar } from '../components/common/UIPrimitives.jsx';

export default function Dashboard() {
  const { state, getClientById, getProjectById, getEmployeeById } = useApp();

  const metrics = useMemo(() => {
    const activeProjects = state.projects.filter((p) => !p.archived && ['In Progress', 'Planning', 'Delayed'].includes(p.status));
    const completedProjects = state.projects.filter((p) => p.status === 'Completed');
    const pendingTasks = state.tasks.filter((t) => t.status !== 'Completed');
    const pendingApprovals = state.designs.filter((d) => ['Submitted', 'Under Review', 'Changes Requested'].includes(d.approvalStatus));
    const outstandingPayments = state.invoices.reduce((sum, inv) => {
      if (inv.status === 'Draft') return sum;
      return sum + calculateInvoiceTotals(inv).balanceDue;
    }, 0);

    return {
      totalClients: state.clients.length,
      activeProjectsCount: activeProjects.length,
      completedProjectsCount: completedProjects.length,
      pendingTasksCount: pendingTasks.length,
      pendingApprovalsCount: pendingApprovals.length,
      outstandingPayments,
    };
  }, [state.clients, state.projects, state.tasks, state.designs, state.invoices]);

  const activeProjects = useMemo(
    () => state.projects.filter((p) => !p.archived && p.status !== 'Completed' && p.status !== 'Cancelled').slice(0, 7),
    [state.projects]
  );

  const upcomingTasks = useMemo(
    () =>
      [...state.tasks]
        .filter((t) => t.status !== 'Completed')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 6),
    [state.tasks]
  );

  const pendingApprovals = useMemo(
    () => state.designs.filter((d) => ['Submitted', 'Under Review', 'Changes Requested'].includes(d.approvalStatus)).slice(0, 5),
    [state.designs]
  );

  const upcomingMeetings = useMemo(
    () =>
      [...state.meetings]
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
        .slice(0, 5),
    [state.meetings]
  );

  const outstandingInvoices = useMemo(
    () =>
      state.invoices
        .map((inv) => ({ ...inv, calc: calculateInvoiceTotals(inv) }))
        .filter((inv) => inv.status !== 'Draft' && inv.calc.balanceDue > 0)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 5),
    [state.invoices]
  );

  const attentionProjects = useMemo(
    () => state.projects.filter((p) => p.status === 'Delayed' || p.status === 'On Hold'),
    [state.projects]
  );

  // Compact 6-month revenue vs expenses summary for Recharts
  const cashflowChartData = useMemo(() => {
    const months = [
      { key: '2026-07', label: 'Jul' },
      { key: '2026-08', label: 'Aug' },
      { key: '2026-09', label: 'Sep' },
      { key: '2026-10', label: 'Oct' },
      { key: '2026-11', label: 'Nov' },
      { key: '2026-12', label: 'Dec' },
    ];
    return months.map((m) => {
      const income = state.transactions
        .filter((t) => t.type === 'Income' && t.date.startsWith(m.key))
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const expense = state.transactions
        .filter((t) => t.type === 'Expense' && t.date.startsWith(m.key))
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      return { month: m.label, Receipts: income, Expenses: expense };
    });
  }, [state.transactions]);

  return (
    <div className="divide-y divide-[#E7EAE7]">
      {/* Section 1: Compact Horizontal Summary Statistics Strip (No bulky cards) */}
      <section aria-label="Studio Summary" className="px-4 lg:px-6 py-4 bg-white">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-4 lg:gap-y-0 lg:divide-x divide-[#E7EAE7]">
          <Link to="/clients" className="pr-4 group">
            <div className="text-[11px] font-medium text-[#777F79] uppercase tracking-[0.03em]">Total Clients</div>
            <div className="mt-1 text-[20px] font-semibold text-[#202522] tabular-nums group-hover:text-[#315C3F]">
              {metrics.totalClients}
            </div>
            <div className="text-[11px] text-[#777F79]">Assam &amp; North-East</div>
          </Link>
          <Link to="/projects" className="lg:px-4 group">
            <div className="text-[11px] font-medium text-[#777F79] uppercase tracking-[0.03em]">Active Projects</div>
            <div className="mt-1 text-[20px] font-semibold text-[#315C3F] tabular-nums">
              {metrics.activeProjectsCount}
            </div>
            <div className="text-[11px] text-[#777F79]">{attentionProjects.length} needing attention</div>
          </Link>
          <Link to="/projects" className="lg:px-4 group">
            <div className="text-[11px] font-medium text-[#777F79] uppercase tracking-[0.03em]">Completed</div>
            <div className="mt-1 text-[20px] font-semibold text-[#202522] tabular-nums group-hover:text-[#315C3F]">
              {metrics.completedProjectsCount}
            </div>
            <div className="text-[11px] text-[#777F79]">Handed over FY26</div>
          </Link>
          <Link to="/tasks" className="lg:px-4 group">
            <div className="text-[11px] font-medium text-[#777F79] uppercase tracking-[0.03em]">Pending Tasks</div>
            <div className="mt-1 text-[20px] font-semibold text-[#202522] tabular-nums group-hover:text-[#315C3F]">
              {metrics.pendingTasksCount}
            </div>
            <div className="text-[11px] text-[#777F79]">Across {state.employees.length} team members</div>
          </Link>
          <Link to="/designs" className="lg:px-4 group">
            <div className="text-[11px] font-medium text-[#777F79] uppercase tracking-[0.03em]">Pending Approvals</div>
            <div className="mt-1 text-[20px] font-semibold text-[#9A6312] tabular-nums">
              {metrics.pendingApprovalsCount}
            </div>
            <div className="text-[11px] text-[#777F79]">Drawings &amp; renders</div>
          </Link>
          <Link to="/invoices" className="lg:pl-4 group">
            <div className="text-[11px] font-medium text-[#777F79] uppercase tracking-[0.03em]">Outstanding</div>
            <div className="mt-1 text-[19px] font-semibold text-[#A63A3A] tabular-nums">
              {formatINR(metrics.outstandingPayments)}
            </div>
            <div className="text-[11px] text-[#777F79]">{outstandingInvoices.length} open invoices</div>
          </Link>
        </div>
      </section>

      {/* Section 2: Active Projects Compact Table */}
      <section className="px-4 lg:px-6 py-4">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="min-w-0">
            <h2 className="text-[14px] font-semibold text-[#202522]">Active Projects</h2>
            <p className="text-[11.5px] text-[#777F79]">Ongoing architectural, interior and consultancy commissions</p>
          </div>
          <Link to="/projects" className="inline-flex items-center gap-1 text-[12px] font-medium text-[#315C3F] hover:underline whitespace-nowrap shrink-0">
            View all projects <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto border border-[#E7EAE7] rounded">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase tracking-[0.03em]">
                <th className="py-2 px-3 min-w-[230px]">Project Name</th>
                <th className="py-2 px-3">Client</th>
                <th className="py-2 px-3">Location</th>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3 min-w-[165px]">Stage</th>
                <th className="py-2 px-3 w-[125px]">Progress</th>
                <th className="py-2 px-3 whitespace-nowrap">Expected Completion</th>
                <th className="py-2 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE7] text-[12.5px]">
              {activeProjects.map((project) => {
                const client = getClientById(project.clientId);
                return (
                  <tr key={project.id} className="hover:bg-[#F5FBF1] transition-colors">
                    <td className="py-2 px-3 font-medium text-[#202522]">
                      <Link to={`/projects/${project.id}`} className="hover:text-[#315C3F] hover:underline">
                        {project.name}
                      </Link>
                      <span className="ml-1.5 text-[10.5px] font-mono text-[#777F79] whitespace-nowrap">{project.code}</span>
                    </td>
                    <td className="py-2 px-3 text-[#444A46] whitespace-nowrap">{client?.name || '—'}</td>
                    <td className="py-2 px-3 text-[#777F79] whitespace-nowrap">{project.location.split(',')[0]}</td>
                    <td className="py-2 px-3 text-[#525B54] whitespace-nowrap">{project.type}</td>
                    <td className="py-2 px-3 text-[#525B54]">{project.stage}</td>
                    <td className="py-2 px-3">
                      <ProgressBar value={project.progress} />
                    </td>
                    <td className="py-2 px-3 tabular-nums text-[12px] text-[#525B54] whitespace-nowrap">
                      {formatDateIN(project.expectedCompletion)}
                    </td>
                    <td className="py-2 px-3">
                      <StatusText status={project.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Two-column structured Upcoming Tasks & Pending Client Approvals */}
      <section className="px-4 lg:px-6 py-4 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="text-[14px] font-semibold text-[#202522]">Upcoming Tasks</h2>
            <Link to="/tasks" className="text-[12px] font-medium text-[#315C3F] hover:underline whitespace-nowrap shrink-0">
              Open task list
            </Link>
          </div>
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7]">
            {upcomingTasks.map((task) => {
              const prj = getProjectById(task.projectId);
              const emp = getEmployeeById(task.assigneeId);
              return (
                <div key={task.id} className="py-2 flex items-center justify-between gap-3 hover:bg-[#F5FBF1] px-1.5 transition-colors">
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#202522] truncate">{task.title}</div>
                    <div className="text-[11px] text-[#777F79] truncate">
                      {prj?.code} · {emp?.name || 'Unassigned'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusText status={task.priority} />
                    <span className="text-[11.5px] tabular-nums text-[#525B54] whitespace-nowrap">
                      {formatDateIN(task.dueDate)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="text-[14px] font-semibold text-[#202522]">Pending Client Approvals</h2>
            <Link to="/designs" className="text-[12px] font-medium text-[#315C3F] hover:underline whitespace-nowrap shrink-0">
              View designs
            </Link>
          </div>
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7]">
            {pendingApprovals.map((design) => {
              const prj = getProjectById(design.projectId);
              return (
                <div key={design.id} className="py-2 flex items-center justify-between gap-3 hover:bg-[#F5FBF1] px-1.5 transition-colors">
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#202522] truncate">{design.name}</div>
                    <div className="text-[11px] text-[#777F79] truncate">
                      {prj?.name} · {design.category} · {design.version}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusText status={design.approvalStatus} />
                    <span className="text-[11.5px] tabular-nums text-[#777F79] whitespace-nowrap">
                      {formatDateIN(design.submissionDate)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4: Upcoming Meetings & Outstanding Payments */}
      <section className="px-4 lg:px-6 py-4 grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[14px] font-semibold text-[#202522]">Upcoming Meetings</h2>
            <Link to="/schedule" className="text-[12px] font-medium text-[#315C3F] hover:underline">
              Full schedule
            </Link>
          </div>
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7]">
            {upcomingMeetings.map((mtg) => (
              <div key={mtg.id} className="py-2 flex items-center justify-between gap-3 hover:bg-[#F5FBF1] px-1.5 transition-colors">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-medium text-[#202522] truncate">{mtg.title}</div>
                  <div className="text-[11px] text-[#777F79] truncate">
                    {mtg.type} · {mtg.location}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11.5px] font-mono tabular-nums text-[#202522] inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#315C3F]" />
                    {formatDateIN(mtg.date)}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-[#777F79] flex items-center justify-end gap-1">
                    <Clock className="w-3 h-3" />
                    {formatTime12h(mtg.time)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[14px] font-semibold text-[#202522]">Outstanding Payments</h2>
            <Link to="/invoices" className="text-[12px] font-medium text-[#315C3F] hover:underline">
              Manage invoices
            </Link>
          </div>
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7]">
            {outstandingInvoices.map((inv) => {
              const client = getClientById(inv.clientId);
              return (
                <div key={inv.id} className="py-2 flex items-center justify-between gap-3 hover:bg-[#F5FBF1] px-1.5 transition-colors">
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#202522] truncate">
                      {inv.invoiceNumber} · {client?.name}
                    </div>
                    <div className="text-[11px] text-[#777F79] truncate">
                      Due {formatDateIN(inv.dueDate)} · <StatusText status={inv.calc.derivedStatus} />
                    </div>
                  </div>
                  <div className="text-[12.5px] font-semibold font-mono tabular-nums text-[#202522] shrink-0">
                    {formatINR(inv.calc.balanceDue)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 5: Projects Requiring Attention, Recent Activities & Compact Cashflow Chart */}
      <section className="px-4 lg:px-6 py-4 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[14px] font-semibold text-[#202522]">Projects Requiring Attention</h2>
          </div>
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7]">
            {attentionProjects.map((prj) => (
              <Link
                key={prj.id}
                to={`/projects/${prj.id}`}
                className="block py-2.5 px-1.5 hover:bg-[#F5FBF1] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-medium text-[#202522] truncate flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-[#A63A3A] shrink-0" />
                    {prj.name}
                  </span>
                  <StatusText status={prj.status} />
                </div>
                <div className="text-[11px] text-[#777F79] mt-0.5 pl-5">
                  Stage: {prj.stage} · {prj.progress}% complete
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[14px] font-semibold text-[#202522]">Recent Activities</h2>
          </div>
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7]">
            {state.notifications.slice(0, 5).map((act) => (
              <Link
                key={act.id}
                to={act.link || '/'}
                className="block py-2 px-1.5 hover:bg-[#F5FBF1] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-[#202522] truncate">{act.title}</span>
                  <span className="text-[10.5px] text-[#777F79] shrink-0">{act.time}</span>
                </div>
                <p className="text-[11px] text-[#777F79] truncate mt-0.5">{act.message}</p>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[14px] font-semibold text-[#202522]">6-Month Receipts vs Expenses</h2>
            <Link to="/finance" className="text-[11.5px] font-medium text-[#315C3F] hover:underline">
              Finance
            </Link>
          </div>
          <div className="h-[195px] border border-[#E7EAE7] rounded p-2 bg-white">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashflowChartData} margin={{ top: 8, right: 6, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EAE7" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#777F79' }} axisLine={{ stroke: '#E7EAE7' }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 10, fill: '#777F79' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v === 0 ? '₹0' : `₹${Math.round(v / 100000)}L`)}
                />
                <Tooltip
                  formatter={(value) => formatINR(value)}
                  contentStyle={{ fontSize: '12px', borderColor: '#E7EAE7', borderRadius: '4px' }}
                />
                <Bar dataKey="Receipts" fill="#315C3F" radius={[2, 2, 0, 0]} maxBarSize={20} />
                <Bar dataKey="Expenses" fill="#C6DEC0" radius={[2, 2, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
