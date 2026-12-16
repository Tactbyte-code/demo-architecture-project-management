import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Download } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatINR, formatDateIN, calculateInvoiceTotals } from '../utils/formatters.js';
import { StatusText, ProgressBar, btnSecondaryClass } from '../components/common/UIPrimitives.jsx';

export default function Reports() {
  const { state, getClientById, showToast } = useApp();

  const [projectFilter, setProjectFilter] = useState('All');
  const [fromDate, setFromDate] = useState('2026-01-01');
  const [toDate, setToDate] = useState('2026-12-31');

  const filteredProjects = useMemo(
    () => state.projects.filter((p) => projectFilter === 'All' || p.id === projectFilter),
    [state.projects, projectFilter]
  );

  const filteredTasks = useMemo(
    () =>
      state.tasks.filter(
        (t) =>
          (projectFilter === 'All' || t.projectId === projectFilter) &&
          (!fromDate || t.dueDate >= fromDate) &&
          (!toDate || t.dueDate <= toDate)
      ),
    [state.tasks, projectFilter, fromDate, toDate]
  );

  const filteredTxns = useMemo(
    () =>
      state.transactions.filter(
        (t) =>
          (projectFilter === 'All' || t.projectId === projectFilter) &&
          (!fromDate || t.date >= fromDate) &&
          (!toDate || t.date <= toDate)
      ),
    [state.transactions, projectFilter, fromDate, toDate]
  );

  // 1. Project Status Breakdown
  const statusData = useMemo(() => {
    const map = {};
    filteredProjects.forEach((p) => {
      map[p.status] = (map[p.status] || 0) + 1;
    });
    return Object.entries(map).map(([status, count]) => ({ status, count }));
  }, [filteredProjects]);

  // 2. Delayed Projects
  const delayedProjects = useMemo(
    () => filteredProjects.filter((p) => p.status === 'Delayed' || p.status === 'On Hold'),
    [filteredProjects]
  );

  // 3. Task Completion Stats
  const taskStats = useMemo(() => {
    const total = filteredTasks.length;
    const completed = filteredTasks.filter((t) => t.status === 'Completed').length;
    const blocked = filteredTasks.filter((t) => t.status === 'Blocked').length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, blocked, rate };
  }, [filteredTasks]);

  // 4. Employee Workload
  const workloadRows = useMemo(() => {
    return state.employees.map((emp) => {
      const assigned = filteredTasks.filter((t) => t.assigneeId === emp.id);
      const active = assigned.filter((t) => t.status !== 'Completed').length;
      const done = assigned.filter((t) => t.status === 'Completed').length;
      return { ...emp, active, done, total: assigned.length };
    });
  }, [state.employees, filteredTasks]);

  // 5. Client Acquisition by Quarter
  const clientAcquisition = useMemo(() => {
    const totalClients = state.clients.length;
    const convertedLeads = state.leads.filter((l) => l.stage === 'Converted').length;
    const openLeads = state.leads.filter((l) => !['Converted', 'Lost'].includes(l.stage)).length;
    return { totalClients, convertedLeads, openLeads };
  }, [state.clients, state.leads]);

  // 6. Monthly Revenue vs Expenses Chart
  const monthlyFinanceData = useMemo(() => {
    const months = ['07', '08', '09', '10', '11', '12'];
    const labels = { '07': 'Jul', '08': 'Aug', '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec' };
    return months.map((m) => {
      const prefix = `2026-${m}`;
      const revenue = filteredTxns
        .filter((t) => t.type === 'Income' && t.date.startsWith(prefix))
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const expense = filteredTxns
        .filter((t) => t.type === 'Expense' && t.date.startsWith(prefix))
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      return { month: labels[m], Revenue: revenue, Expenses: expense };
    });
  }, [filteredTxns]);

  // 7. Outstanding Payments
  const outstandingInvoices = useMemo(
    () =>
      state.invoices
        .filter((inv) => projectFilter === 'All' || inv.projectId === projectFilter)
        .map((inv) => ({ ...inv, calc: calculateInvoiceTotals(inv) }))
        .filter((inv) => inv.status !== 'Draft' && inv.calc.balanceDue > 0),
    [state.invoices, projectFilter]
  );

  // 8. Project Expenses & Profitability
  const profitabilityData = useMemo(() => {
    return filteredProjects.map((p) => {
      const rev = filteredTxns.filter((t) => t.projectId === p.id && t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0);
      const exp = filteredTxns.filter((t) => t.projectId === p.id && t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0);
      return { ...p, rev, exp, profit: rev - exp };
    });
  }, [filteredProjects, filteredTxns]);

  const exportCsv = () => {
    const headers = ['Project Code', 'Project Name', 'Status', 'Progress %', 'Agreed Fees (INR)', 'Receipts (INR)', 'Expenses (INR)', 'Net Surplus (INR)'];
    const csvRows = [
      headers.join(','),
      ...profitabilityData.map((p) =>
        [p.code, `"${p.name}"`, p.status, p.progress, p.agreedFees, p.rev, p.exp, p.profit].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `AabhaNir_Studio_Report_${toDate}.csv`;
    a.click();
    showToast('Exported Studio Report CSV', 'info');
  };

  return (
    <div className="divide-y divide-[#E7EAE7]">
      {/* Filter Header */}
      <section className="px-4 lg:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div className="flex flex-wrap items-center gap-2">
          <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} aria-label="Filter report by project" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
            <option value="All">All Studio Projects</option>
            {state.projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
          </select>
          <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} aria-label="Report start date" className="px-2.5 py-1 text-[12px] bg-white border border-[#DCE1DC] rounded" />
          <span className="text-[11.5px] text-[#777F79]">to</span>
          <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} aria-label="Report end date" className="px-2.5 py-1 text-[12px] bg-white border border-[#DCE1DC] rounded" />
        </div>

        <button type="button" onClick={exportCsv} className={btnSecondaryClass}>
          <Download className="w-3.5 h-3.5 text-[#315C3F]" /> Export CSV
        </button>
      </section>

      {/* Executive Report Metrics */}
      <section className="px-4 lg:px-6 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4 lg:divide-x divide-[#E7EAE7]">
        <div>
          <div className="text-[11px] text-[#777F79] uppercase">Task Completion Rate</div>
          <div className="text-[19px] font-semibold font-mono text-[#315C3F] mt-0.5">{taskStats.rate}%</div>
          <div className="text-[11px] text-[#777F79]">{taskStats.completed} of {taskStats.total} tasks ({taskStats.blocked} blocked)</div>
        </div>
        <div className="lg:pl-4">
          <div className="text-[11px] text-[#777F79] uppercase">Client Acquisition</div>
          <div className="text-[19px] font-semibold font-mono text-[#202522] mt-0.5">{clientAcquisition.totalClients} Clients</div>
          <div className="text-[11px] text-[#777F79]">{clientAcquisition.openLeads} open enquiries · {clientAcquisition.convertedLeads} converted</div>
        </div>
        <div className="lg:pl-4">
          <div className="text-[11px] text-[#777F79] uppercase">Delayed / On Hold</div>
          <div className="text-[19px] font-semibold font-mono text-[#A63A3A] mt-0.5">{delayedProjects.length} Projects</div>
          <div className="text-[11px] text-[#777F79]">Require schedule intervention</div>
        </div>
        <div className="lg:pl-4">
          <div className="text-[11px] text-[#777F79] uppercase">Outstanding Receivables</div>
          <div className="text-[19px] font-semibold font-mono text-[#A63A3A] mt-0.5">
            {formatINR(outstandingInvoices.reduce((s, i) => s + i.calc.balanceDue, 0))}
          </div>
          <div className="text-[11px] text-[#777F79]">{outstandingInvoices.length} unpaid/partial invoices</div>
        </div>
      </section>

      {/* Charts: Monthly Revenue vs Expenses & Project Status Distribution */}
      <section className="px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-[14px] font-semibold text-[#202522] mb-2.5">Monthly Revenue &amp; Project Expenses (₹)</h2>
          <div className="h-[210px] border border-[#E7EAE7] rounded p-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyFinanceData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EAE7" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#777F79' }} axisLine={{ stroke: '#E7EAE7' }} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#777F79' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${Math.round(v / 100000)}L`} />
                <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ fontSize: '12px', borderColor: '#E7EAE7' }} />
                <Bar dataKey="Revenue" fill="#315C3F" radius={[2, 2, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Expenses" fill="#C6DEC0" radius={[2, 2, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div>
          <h2 className="text-[14px] font-semibold text-[#202522] mb-2.5">Project Status Report</h2>
          <div className="h-[210px] border border-[#E7EAE7] rounded p-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} layout="vertical" margin={{ top: 8, right: 16, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EAE7" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#777F79' }} axisLine={{ stroke: '#E7EAE7' }} tickLine={false} />
                <YAxis type="category" dataKey="status" width={85} tick={{ fontSize: 11, fill: '#202522' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: '12px', borderColor: '#E7EAE7' }} />
                <Bar dataKey="count" name="Projects" fill="#315C3F" radius={[0, 2, 2, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Project Progress, Expenses & Profitability Report */}
      <section className="px-4 lg:px-6 py-5">
        <h2 className="text-[14px] font-semibold text-[#202522] mb-2.5">Project Progress, Expenses &amp; Profitability</h2>
        <div className="overflow-x-auto border border-[#E7EAE7] rounded">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                <th className="py-2 px-3">Project</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3 w-[125px]">Progress</th>
                <th className="py-2 px-3 text-right">Agreed Fees</th>
                <th className="py-2 px-3 text-right">Receipts</th>
                <th className="py-2 px-3 text-right">Expenses</th>
                <th className="py-2 px-3 text-right">Net Surplus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE7]">
              {profitabilityData.map((p) => (
                <tr key={p.id} className="hover:bg-[#F5FBF1]">
                  <td className="py-2 px-3 font-medium text-[#202522]">{p.name}</td>
                  <td className="py-2 px-3"><StatusText status={p.status} /></td>
                  <td className="py-2 px-3"><ProgressBar value={p.progress} /></td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{formatINR(p.agreedFees)}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-[#2B613C]">{formatINR(p.rev)}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-[#9A6312]">{formatINR(p.exp)}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums">{formatINR(p.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Employee Workload & Outstanding Payments Report */}
      <section className="px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 className="text-[14px] font-semibold text-[#202522] mb-2.5">Employee Workload Report</h2>
          <div className="overflow-x-auto border border-[#E7EAE7] rounded">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[10.5px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3">Team Member</th>
                  <th className="py-2 px-3">Role</th>
                  <th className="py-2 px-3 text-right">Active Tasks</th>
                  <th className="py-2 px-3 text-right">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {workloadRows.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[#F5FBF1]">
                    <td className="py-1.5 px-3 font-medium text-[#202522]">{emp.name}</td>
                    <td className="py-1.5 px-3 text-[#777F79]">{emp.role}</td>
                    <td className="py-1.5 px-3 text-right font-mono text-[#202522]">{emp.active}</td>
                    <td className="py-1.5 px-3 text-right font-mono text-[#2B613C]">{emp.done}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h2 className="text-[14px] font-semibold text-[#202522] mb-2.5">Outstanding Payments &amp; Delayed Projects</h2>
          <div className="overflow-x-auto border border-[#E7EAE7] rounded mb-5">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[10.5px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3">Invoice</th>
                  <th className="py-2 px-3">Client</th>
                  <th className="py-2 px-3">Due Date</th>
                  <th className="py-2 px-3 text-right">Balance Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {outstandingInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-1.5 px-3 font-mono font-medium">{inv.invoiceNumber}</td>
                    <td className="py-1.5 px-3 text-[#525B54]">{getClientById(inv.clientId)?.name}</td>
                    <td className="py-1.5 px-3 font-mono text-[#777F79]">{formatDateIN(inv.dueDate)}</td>
                    <td className="py-1.5 px-3 text-right font-mono font-semibold text-[#A63A3A]">{formatINR(inv.calc.balanceDue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="text-[13px] font-semibold text-[#202522] mb-2">Delayed / On-Hold Projects</h3>
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12px]">
            {delayedProjects.length === 0 ? (
              <p className="py-3 text-[#777F79]">No delayed projects in selection.</p>
            ) : (
              delayedProjects.map((p) => (
                <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                  <span className="font-medium text-[#202522]">{p.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-[#777F79]">{p.stage}</span>
                    <StatusText status={p.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
