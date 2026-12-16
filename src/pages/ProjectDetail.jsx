import React, { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Pencil, Plus, Trash2, CheckSquare, Phone, Mail, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import {
  formatINR,
  formatDateIN,
  formatTime12h,
  calculateEstimateTotals,
  calculateInvoiceTotals,
  generateId,
  validateEntity,
} from '../utils/formatters.js';
import {
  StatusText,
  ProgressBar,
  SectionHeader,
  Modal,
  Field,
  ArchitecturalPreview,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const TABS = [
  'Overview',
  'Tasks',
  'Timeline',
  'Designs & Drawings',
  'Documents',
  'Meetings',
  'Site Updates',
  'Finance',
];

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    state,
    addItem,
    updateItem,
    deleteItem,
    requestConfirm,
    getClientById,
    getEmployeeById,
  } = useApp();

  const project = state.projects.find((p) => p.id === id);
  const [activeTab, setActiveTab] = useState('Overview');

  // Edit project modal
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [projectForm, setProjectForm] = useState(project || {});

  // Add Task modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    assigneeId: 'emp-1',
    priority: 'Medium',
    startDate: '2026-12-15',
    dueDate: '2026-12-28',
    status: 'To Do',
    description: '',
  });
  const [taskErrors, setTaskErrors] = useState({});

  // Add Milestone modal
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [milestoneForm, setMilestoneForm] = useState({
    name: '',
    plannedDate: '2027-01-30',
    actualDate: '',
    status: 'Upcoming',
    dependency: 'None',
  });

  // Design preview modal
  const [selectedDesign, setSelectedDesign] = useState(null);

  const client = project ? getClientById(project.clientId) : null;
  const manager = project ? getEmployeeById(project.managerId) : null;
  const teamMembers = useMemo(
    () => (project?.teamIds || []).map((eid) => getEmployeeById(eid)).filter(Boolean),
    [project, getEmployeeById]
  );

  const projectTasks = useMemo(() => state.tasks.filter((t) => t.projectId === id), [state.tasks, id]);
  const projectDesigns = useMemo(() => state.designs.filter((d) => d.projectId === id), [state.designs, id]);
  const projectDocs = useMemo(() => state.files.filter((f) => f.projectId === id), [state.files, id]);
  const projectMeetings = useMemo(() => state.meetings.filter((m) => m.projectId === id), [state.meetings, id]);
  const projectSiteUpdates = useMemo(() => state.siteUpdates.filter((s) => s.projectId === id), [state.siteUpdates, id]);
  const projectEstimates = useMemo(() => state.estimates.filter((e) => e.projectId === id), [state.estimates, id]);
  const projectInvoices = useMemo(() => state.invoices.filter((i) => i.projectId === id), [state.invoices, id]);
  const projectTxns = useMemo(() => state.transactions.filter((t) => t.projectId === id), [state.transactions, id]);

  const financialSummary = useMemo(() => {
    const paymentsReceived = projectTxns
      .filter((t) => t.type === 'Income')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const expenses = projectTxns
      .filter((t) => t.type === 'Expense')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const invoicedTotal = projectInvoices
      .filter((i) => i.status !== 'Draft')
      .reduce((s, i) => s + calculateInvoiceTotals(i).total, 0);
    const outstanding = projectInvoices
      .filter((i) => i.status !== 'Draft')
      .reduce((s, i) => s + calculateInvoiceTotals(i).balanceDue, 0);
    return { paymentsReceived, expenses, invoicedTotal, outstanding };
  }, [projectTxns, projectInvoices]);

  if (!project) {
    return (
      <div className="p-6">
        <p className="text-[13px] text-[#777F79]">Project not found.</p>
        <button type="button" onClick={() => navigate('/projects')} className={`${btnSecondaryClass} mt-3`}>
          Back to Projects
        </button>
      </div>
    );
  }

  const handleSaveProject = (e) => {
    e.preventDefault();
    updateItem(
      'projects',
      project.id,
      {
        name: projectForm.name,
        type: projectForm.type,
        location: projectForm.location,
        stage: projectForm.stage,
        status: projectForm.status,
        progress: Math.min(100, Math.max(0, Number(projectForm.progress) || 0)),
        expectedCompletion: projectForm.expectedCompletion,
        agreedFees: Number(projectForm.agreedFees) || 0,
        estimatedBudget: Number(projectForm.estimatedBudget) || 0,
      },
      'Project updated'
    );
    setEditProjectOpen(false);
  };

  const handleAddTask = (e) => {
    e.preventDefault();
    const errs = validateEntity('task', { ...taskForm, projectId: project.id });
    if (Object.keys(errs).length > 0) {
      setTaskErrors(errs);
      return;
    }
    addItem('tasks', { ...taskForm, projectId: project.id }, 'tsk', `Task "${taskForm.title}" added`);
    setTaskForm({
      title: '',
      assigneeId: 'emp-1',
      priority: 'Medium',
      startDate: '2026-12-15',
      dueDate: '2026-12-28',
      status: 'To Do',
      description: '',
    });
    setTaskErrors({});
    setTaskModalOpen(false);
  };

  const handleAddMilestone = (e) => {
    e.preventDefault();
    if (!milestoneForm.name.trim()) return;
    const updatedMilestones = [
      ...(project.milestones || []),
      { id: generateId('ms'), ...milestoneForm },
    ];
    updateItem('projects', project.id, { milestones: updatedMilestones }, 'Milestone added to timeline');
    setMilestoneForm({ name: '', plannedDate: '2027-01-30', actualDate: '', status: 'Upcoming', dependency: 'None' });
    setMilestoneModalOpen(false);
  };

  return (
    <div className="bg-white">
      {/* Compact Project Header */}
      <div className="px-4 lg:px-6 pt-3.5 pb-3 border-b border-[#E7EAE7]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Link to="/projects" className="p-1.5 mt-0.5 rounded text-[#525B54] hover:bg-[#F5F7F5]" aria-label="Back to projects">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[19px] font-semibold text-[#202522] tracking-[-0.01em]">{project.name}</h1>
                <span className="text-[11.5px] font-mono text-[#777F79]">{project.code}</span>
                <StatusText status={project.status} />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#777F79] mt-0.5">
                <span>
                  Client:{' '}
                  {client ? (
                    <Link to={`/clients/${client.id}`} className="text-[#202522] font-medium hover:text-[#315C3F] hover:underline">
                      {client.name}
                    </Link>
                  ) : (
                    '—'
                  )}
                </span>
                <span>·</span>
                <span>Stage: <strong className="font-medium text-[#202522]">{project.stage}</strong></span>
                <span>·</span>
                <span className="inline-flex items-center gap-2">
                  Progress: <ProgressBar value={project.progress} />
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setProjectForm(project);
              setEditProjectOpen(true);
            }}
            className={btnSecondaryClass}
          >
            <Pencil className="w-3.5 h-3.5 text-[#315C3F]" /> Edit Project
          </button>
        </div>

        {/* Horizontal Tab Bar */}
        <div role="tablist" aria-label="Project sections" className="flex items-center gap-1 mt-3.5 -mb-3 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-2 text-[12.5px] border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab
                  ? 'border-[#315C3F] text-[#202522] font-semibold bg-[#F5FBF1]/60'
                  : 'border-transparent text-[#777F79] hover:text-[#202522]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'Overview' && (
        <div className="divide-y divide-[#E7EAE7]">
          {/* Two-Column Project Info & Client Info */}
          <section className="px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <SectionHeader
                title="Project Information"
                onEdit={() => {
                  setProjectForm(project);
                  setEditProjectOpen(true);
                }}
              />
              <dl className="space-y-2 text-[12.5px]">
                <div className="grid grid-cols-[135px_1fr] gap-2">
                  <dt className="text-[#777F79]">Project Type</dt>
                  <dd className="text-[#202522] font-medium">{project.type}</dd>
                </div>
                <div className="grid grid-cols-[135px_1fr] gap-2">
                  <dt className="text-[#777F79]">Project Location</dt>
                  <dd className="text-[#202522]">{project.location}</dd>
                </div>
                <div className="grid grid-cols-[135px_1fr] gap-2">
                  <dt className="text-[#777F79]">Plot Area</dt>
                  <dd className="text-[#202522]">{project.plotArea || '—'}</dd>
                </div>
                <div className="grid grid-cols-[135px_1fr] gap-2">
                  <dt className="text-[#777F79]">Built-up / Carpet</dt>
                  <dd className="text-[#202522]">
                    {project.builtUpArea || '—'} / {project.carpetArea || '—'}
                  </dd>
                </div>
                <div className="grid grid-cols-[135px_1fr] gap-2">
                  <dt className="text-[#777F79]">Start Date</dt>
                  <dd className="text-[#202522] font-mono tabular-nums">{formatDateIN(project.startDate)}</dd>
                </div>
                <div className="grid grid-cols-[135px_1fr] gap-2">
                  <dt className="text-[#777F79]">Expected Completion</dt>
                  <dd className="text-[#202522] font-mono tabular-nums">{formatDateIN(project.expectedCompletion)}</dd>
                </div>
              </dl>
            </div>

            <div>
              <SectionHeader title="Client Information" />
              {client ? (
                <>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] border border-[#E7EAE7] rounded text-[#315C3F] font-mono">
                      <Phone className="w-3 h-3" /> {client.phone}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] border border-[#E7EAE7] rounded text-[#315C3F]">
                      <Mail className="w-3 h-3" /> {client.email}
                    </span>
                  </div>
                  <dl className="space-y-2 text-[12.5px]">
                    <div className="grid grid-cols-[130px_1fr] gap-2">
                      <dt className="text-[#777F79]">Client Name</dt>
                      <dd className="font-medium text-[#202522]">
                        <Link to={`/clients/${client.id}`} className="hover:text-[#315C3F] hover:underline">
                          {client.name}
                        </Link>
                      </dd>
                    </div>
                    <div className="grid grid-cols-[130px_1fr] gap-2">
                      <dt className="text-[#777F79]">Billing Address</dt>
                      <dd className="text-[#202522]">{client.billingAddress || client.location}</dd>
                    </div>
                    <div className="grid grid-cols-[130px_1fr] gap-2">
                      <dt className="text-[#777F79]">Property Address</dt>
                      <dd className="text-[#202522] inline-flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#315C3F] shrink-0 mt-0.5" />
                        <span>{client.propertyLocation || project.location}</span>
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <p className="text-[12.5px] text-[#777F79]">No linked client record.</p>
              )}
            </div>
          </section>

          {/* Project Team & Financial Overview */}
          <section className="px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <SectionHeader title="Project Team" />
              <div className="text-[12.5px] mb-2">
                <span className="text-[#777F79]">Project Manager: </span>
                <span className="font-semibold text-[#202522]">{manager?.name || '—'}</span>
                <span className="text-[#777F79]"> ({manager?.role})</span>
              </div>
              <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7]">
                {teamMembers.map((emp) => (
                  <div key={emp.id} className="py-1.5 flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[#202522]">{emp.name}</span>
                    <span className="text-[#777F79]">{emp.role}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <SectionHeader title="Financial Overview" />
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-[12.5px]">
                <div className="pb-2 border-b border-[#E7EAE7]">
                  <div className="text-[11px] text-[#777F79] uppercase">Agreed Consultancy Fees</div>
                  <div className="text-[16px] font-semibold font-mono tabular-nums text-[#202522] mt-0.5">
                    {formatINR(project.agreedFees)}
                  </div>
                </div>
                <div className="pb-2 border-b border-[#E7EAE7]">
                  <div className="text-[11px] text-[#777F79] uppercase">Est. Construction Budget</div>
                  <div className="text-[16px] font-semibold font-mono tabular-nums text-[#202522] mt-0.5">
                    {formatINR(project.estimatedBudget)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#777F79] uppercase">Payments Received</div>
                  <div className="text-[16px] font-semibold font-mono tabular-nums text-[#2B613C] mt-0.5">
                    {formatINR(financialSummary.paymentsReceived)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#777F79] uppercase">Outstanding Balance</div>
                  <div className="text-[16px] font-semibold font-mono tabular-nums text-[#A63A3A] mt-0.5">
                    {formatINR(financialSummary.outstanding)}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Project Progress & Recent Activity */}
          <section className="px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <SectionHeader title="Upcoming Milestones" />
              <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12.5px]">
                {(project.milestones || []).map((ms) => (
                  <div key={ms.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-[#202522]">{ms.name}</div>
                      <div className="text-[11px] text-[#777F79]">Planned: {formatDateIN(ms.plannedDate)}</div>
                    </div>
                    <StatusText status={ms.status} />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <SectionHeader title="Recent Project Activity" />
              <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12px]">
                {projectTasks.slice(0, 3).map((t) => (
                  <div key={t.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="text-[#202522] truncate">Task: {t.title}</span>
                    <StatusText status={t.status} />
                  </div>
                ))}
                {projectDesigns.slice(0, 2).map((d) => (
                  <div key={d.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="text-[#202522] truncate">Design: {d.name} ({d.version})</span>
                    <StatusText status={d.approvalStatus} />
                  </div>
                ))}
                {projectSiteUpdates.slice(0, 1).map((s) => (
                  <div key={s.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="text-[#202522] truncate">Site Visit: {s.stage} ({formatDateIN(s.visitDate)})</span>
                    <StatusText status={s.inspectionStatus} />
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: TASKS */}
      {activeTab === 'Tasks' && (
        <div className="px-4 lg:px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[14px] font-semibold text-[#202522]">Project Tasks ({projectTasks.length})</h3>
            <button type="button" onClick={() => setTaskModalOpen(true)} className={btnPrimaryClass}>
              <Plus className="w-3.5 h-3.5" /> Add Task
            </button>
          </div>
          <div className="overflow-x-auto border border-[#E7EAE7] rounded">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3">Task</th>
                  <th className="py-2 px-3">Assigned To</th>
                  <th className="py-2 px-3">Priority</th>
                  <th className="py-2 px-3">Due Date</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {projectTasks.length === 0 ? (
                  <tr><td colSpan={6} className="py-6 text-center text-[#777F79]">No tasks logged for this project yet.</td></tr>
                ) : (
                  projectTasks.map((task) => {
                    const emp = getEmployeeById(task.assigneeId);
                    return (
                      <tr key={task.id} className="hover:bg-[#F5FBF1]">
                        <td className="py-2 px-3">
                          <div className="font-medium text-[#202522]">{task.title}</div>
                          {task.description && <div className="text-[11px] text-[#777F79]">{task.description}</div>}
                        </td>
                        <td className="py-2 px-3 text-[#525B54] whitespace-nowrap">{emp?.name || 'Unassigned'}</td>
                        <td className="py-2 px-3"><StatusText status={task.priority} /></td>
                        <td className="py-2 px-3 font-mono tabular-nums text-[12px] text-[#525B54] whitespace-nowrap">
                          {formatDateIN(task.dueDate)}
                        </td>
                        <td className="py-2 px-3">
                          <select
                            value={task.status}
                            onChange={(e) => updateItem('tasks', task.id, { status: e.target.value }, `Task marked ${e.target.value}`)}
                            aria-label={`Status for ${task.title}`}
                            className="px-2 py-1 text-[11.5px] bg-white border border-[#DCE1DC] rounded"
                          >
                            {['To Do', 'In Progress', 'In Review', 'Completed', 'Blocked'].map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              requestConfirm({
                                title: 'Delete Task',
                                message: `Delete "${task.title}"?`,
                                onConfirm: () => deleteItem('tasks', task.id, 'Task deleted'),
                              })
                            }
                            aria-label={`Delete ${task.title}`}
                            className="p-1 text-[#525B54] hover:text-[#A63A3A] rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: TIMELINE (Compact Gantt-style view) */}
      {activeTab === 'Timeline' && (
        <div className="px-4 lg:px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[14px] font-semibold text-[#202522]">Project Timeline & Milestones</h3>
              <p className="text-[11.5px] text-[#777F79]">
                {formatDateIN(project.startDate)} → {formatDateIN(project.expectedCompletion)}
              </p>
            </div>
            <button type="button" onClick={() => setMilestoneModalOpen(true)} className={btnPrimaryClass}>
              <Plus className="w-3.5 h-3.5" /> Add Milestone
            </button>
          </div>
          <div className="overflow-x-auto border border-[#E7EAE7] rounded">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3">Milestone Name</th>
                  <th className="py-2 px-3">Planned Date</th>
                  <th className="py-2 px-3">Actual Date</th>
                  <th className="py-2 px-3">Dependency</th>
                  <th className="py-2 px-3 w-[220px]">Schedule Track</th>
                  <th className="py-2 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {(project.milestones || []).map((ms, idx, arr) => {
                  const pctStart = Math.round((idx / Math.max(arr.length, 1)) * 75);
                  const barWidth = Math.max(18, Math.round(100 / Math.max(arr.length, 1)));
                  const barColor =
                    ms.status === 'Completed'
                      ? 'bg-[#315C3F]'
                      : ms.status === 'Delayed'
                      ? 'bg-[#A63A3A]'
                      : ms.status === 'In Progress'
                      ? 'bg-[#7BB661]'
                      : 'bg-[#CBD4CC]';

                  return (
                    <tr key={ms.id} className="hover:bg-[#F5FBF1]">
                      <td className="py-2.5 px-3 font-medium text-[#202522]">{ms.name}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-[12px]">{formatDateIN(ms.plannedDate)}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-[12px] text-[#777F79]">
                        {ms.actualDate ? formatDateIN(ms.actualDate) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-[#525B54]">{ms.dependency || 'None'}</td>
                      <td className="py-2.5 px-3">
                        <div className="h-3 bg-[#F2F4F2] rounded relative overflow-hidden">
                          <div
                            className={`absolute top-0 bottom-0 rounded ${barColor}`}
                            style={{ left: `${pctStart}%`, width: `${barWidth}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={ms.status}
                          onChange={(e) => {
                            const updated = project.milestones.map((m) =>
                              m.id === ms.id
                                ? { ...m, status: e.target.value, actualDate: e.target.value === 'Completed' ? '2026-12-15' : m.actualDate }
                                : m
                            );
                            updateItem('projects', project.id, { milestones: updated }, `Milestone marked ${e.target.value}`);
                          }}
                          className="px-2 py-0.5 text-[11.5px] bg-white border border-[#DCE1DC] rounded"
                        >
                          {['Upcoming', 'In Progress', 'Completed', 'Delayed', 'On Hold'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: DESIGNS & DRAWINGS */}
      {activeTab === 'Designs & Drawings' && (
        <div className="px-4 lg:px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[14px] font-semibold text-[#202522]">Designs & Drawings ({projectDesigns.length})</h3>
            <Link to="/designs" className={btnSecondaryClass}>Open Designs Module</Link>
          </div>
          <div className="overflow-x-auto border border-[#E7EAE7] rounded">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3 w-[80px]">Preview</th>
                  <th className="py-2 px-3">Design Name</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3">Version</th>
                  <th className="py-2 px-3">Submitted</th>
                  <th className="py-2 px-3">Approval Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {projectDesigns.length === 0 ? (
                  <tr><td colSpan={6} className="py-6 text-center text-[#777F79]">No drawings uploaded for this project yet.</td></tr>
                ) : (
                  projectDesigns.map((d) => (
                    <tr key={d.id} className="hover:bg-[#F5FBF1]">
                      <td className="py-2 px-3">
                        <button type="button" onClick={() => setSelectedDesign(d)} className="block" aria-label={`Preview ${d.name}`}>
                          <ArchitecturalPreview type={d.previewType} fileUrl={d.fileUrl} title={d.name} compact />
                        </button>
                      </td>
                      <td className="py-2 px-3">
                        <button type="button" onClick={() => setSelectedDesign(d)} className="font-medium text-[#202522] hover:text-[#315C3F] hover:underline text-left">
                          {d.name}
                        </button>
                        <div className="text-[11px] text-[#777F79]">{d.feedback}</div>
                      </td>
                      <td className="py-2 px-3 text-[#525B54]">{d.category}</td>
                      <td className="py-2 px-3 font-mono text-[12px]">{d.version}</td>
                      <td className="py-2 px-3 font-mono text-[12px] text-[#777F79]">{formatDateIN(d.submissionDate)}</td>
                      <td className="py-2 px-3"><StatusText status={d.approvalStatus} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: DOCUMENTS */}
      {activeTab === 'Documents' && (
        <div className="px-4 lg:px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[14px] font-semibold text-[#202522]">Project Documents ({projectDocs.length})</h3>
            <Link to="/files" className={btnSecondaryClass}>Upload in Photos & Files</Link>
          </div>
          <div className="overflow-x-auto border border-[#E7EAE7] rounded">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3">File Name</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3">Format</th>
                  <th className="py-2 px-3">Size</th>
                  <th className="py-2 px-3">Upload Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {projectDocs.length === 0 ? (
                  <tr><td colSpan={5} className="py-6 text-center text-[#777F79]">No documents linked yet.</td></tr>
                ) : (
                  projectDocs.map((doc) => (
                    <tr key={doc.id} className="hover:bg-[#F5FBF1]">
                      <td className="py-2 px-3 font-medium text-[#202522]">{doc.name}</td>
                      <td className="py-2 px-3 text-[#525B54]">{doc.category}</td>
                      <td className="py-2 px-3 text-[#777F79]">{doc.fileType}</td>
                      <td className="py-2 px-3 font-mono text-[12px] text-[#777F79]">{doc.size}</td>
                      <td className="py-2 px-3 font-mono text-[12px] text-[#777F79]">{formatDateIN(doc.uploadDate)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: MEETINGS */}
      {activeTab === 'Meetings' && (
        <div className="px-4 lg:px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[14px] font-semibold text-[#202522]">Meetings ({projectMeetings.length})</h3>
            <Link to="/schedule" className={btnSecondaryClass}>Schedule Meeting</Link>
          </div>
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7]">
            {projectMeetings.length === 0 ? (
              <p className="py-6 text-center text-[12.5px] text-[#777F79]">No meetings scheduled for this project.</p>
            ) : (
              projectMeetings.map((m) => (
                <div key={m.id} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium text-[13px] text-[#202522]">{m.title}</div>
                    <div className="font-mono text-[12px] text-[#525B54]">
                      {formatDateIN(m.date)} · {formatTime12h(m.time)} ({m.duration})
                    </div>
                  </div>
                  <div className="text-[11.5px] text-[#777F79]">
                    {m.type} · {m.location} · Attendees: {(m.attendees || []).join(', ')}
                  </div>
                  <p className="text-[12px] text-[#444A46]">{m.agenda}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 7: SITE UPDATES */}
      {activeTab === 'Site Updates' && (
        <div className="px-4 lg:px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[14px] font-semibold text-[#202522]">Site Inspection Reports ({projectSiteUpdates.length})</h3>
            <Link to="/site-management" className={btnSecondaryClass}>Log Site Visit</Link>
          </div>
          <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7]">
            {projectSiteUpdates.length === 0 ? (
              <p className="py-6 text-center text-[12.5px] text-[#777F79]">No site inspections logged yet.</p>
            ) : (
              projectSiteUpdates.map((su) => (
                <div key={su.id} className="py-3.5 grid grid-cols-1 md:grid-cols-[180px_1fr] gap-4">
                  <ArchitecturalPreview type={su.previewType || 'site'} fileUrl={su.fileUrl} title={su.stage} />
                  <div className="space-y-1.5 text-[12.5px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#202522]">
                        {formatDateIN(su.visitDate)} — {su.stage}
                      </span>
                      <StatusText status={su.inspectionStatus} />
                    </div>
                    <div className="text-[11.5px] text-[#777F79]">
                      Supervisor: {su.supervisor} · Progress: <span className="font-mono text-[#202522]">{su.progress}%</span>
                    </div>
                    <p className="text-[#444A46]"><strong>Notes:</strong> {su.notes}</p>
                    <p className="text-[#A63A3A]"><strong>Issues:</strong> {su.issues}</p>
                    <p className="text-[#2B613C]"><strong>Corrective Action:</strong> {su.correctiveAction}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 8: FINANCE */}
      {activeTab === 'Finance' && (
        <div className="px-4 lg:px-6 py-4 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pb-4 border-b border-[#E7EAE7]">
            <div>
              <div className="text-[11px] text-[#777F79] uppercase">Professional Fees</div>
              <div className="text-[15px] font-semibold font-mono tabular-nums mt-0.5">{formatINR(project.agreedFees)}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#777F79] uppercase">Project Budget</div>
              <div className="text-[15px] font-semibold font-mono tabular-nums mt-0.5">{formatINR(project.estimatedBudget)}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#777F79] uppercase">Payments Received</div>
              <div className="text-[15px] font-semibold font-mono tabular-nums text-[#2B613C] mt-0.5">{formatINR(financialSummary.paymentsReceived)}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#777F79] uppercase">Project Expenses</div>
              <div className="text-[15px] font-semibold font-mono tabular-nums text-[#9A6312] mt-0.5">{formatINR(financialSummary.expenses)}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#777F79] uppercase">Outstanding Balance</div>
              <div className="text-[15px] font-semibold font-mono tabular-nums text-[#A63A3A] mt-0.5">{formatINR(financialSummary.outstanding)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <SectionHeader title={`Estimates (${projectEstimates.length})`} />
              <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12.5px]">
                {projectEstimates.map((e) => (
                  <Link key={e.id} to={`/estimates/${e.id}`} className="py-2 flex items-center justify-between hover:bg-[#F5FBF1] px-1">
                    <span className="font-mono font-medium text-[#315C3F]">{e.estimateNumber}</span>
                    <StatusText status={e.status} />
                    <span className="font-mono tabular-nums">{formatINR(calculateEstimateTotals(e).grandTotal)}</span>
                  </Link>
                ))}
                {projectEstimates.length === 0 && <p className="py-3 text-[#777F79]">No estimates linked.</p>}
              </div>
            </div>

            <div>
              <SectionHeader title={`Invoices (${projectInvoices.length})`} />
              <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12.5px]">
                {projectInvoices.map((inv) => {
                  const t = calculateInvoiceTotals(inv);
                  return (
                    <div key={inv.id} className="py-2 flex items-center justify-between">
                      <span className="font-mono font-medium">{inv.invoiceNumber}</span>
                      <StatusText status={t.derivedStatus} />
                      <span className="font-mono tabular-nums">{formatINR(t.total)}</span>
                    </div>
                  );
                })}
                {projectInvoices.length === 0 && <p className="py-3 text-[#777F79]">No invoices linked.</p>}
              </div>
            </div>
          </div>

          <div>
            <SectionHeader title={`Payments & Expenses Ledger (${projectTxns.length})`} />
            <div className="overflow-x-auto border border-[#E7EAE7] rounded">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Category</th>
                    <th className="py-2 px-3">Mode & Ref</th>
                    <th className="py-2 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EAE7]">
                  {projectTxns.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2 px-3 font-mono text-[12px]">{formatDateIN(tx.date)}</td>
                      <td className="py-2 px-3"><StatusText status={tx.type} /></td>
                      <td className="py-2 px-3">{tx.category}</td>
                      <td className="py-2 px-3 text-[#777F79]">{tx.mode} · {tx.reference}</td>
                      <td className="py-2 px-3 text-right font-mono font-medium tabular-nums">{formatINR(tx.amount)}</td>
                    </tr>
                  ))}
                  {projectTxns.length === 0 && (
                    <tr><td colSpan={5} className="py-4 text-center text-[#777F79]">No financial transactions recorded.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        title="Edit Project Details"
        footer={
          <>
            <button type="button" onClick={() => setEditProjectOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="edit-prj-form" className={btnPrimaryClass}>Save Changes</button>
          </>
        }
      >
        <form id="edit-prj-form" onSubmit={handleSaveProject} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Project Name" className="sm:col-span-2">
            <input type="text" value={projectForm.name || ''} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Stage">
            <input type="text" value={projectForm.stage || ''} onChange={(e) => setProjectForm({ ...projectForm, stage: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Status">
            <select value={projectForm.status || 'In Progress'} onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })} className={inputClass}>
              {['Planning', 'In Progress', 'On Hold', 'Delayed', 'Completed', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Progress (%)">
            <input type="number" min="0" max="100" value={projectForm.progress ?? 0} onChange={(e) => setProjectForm({ ...projectForm, progress: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Expected Completion">
            <input type="date" value={projectForm.expectedCompletion || ''} onChange={(e) => setProjectForm({ ...projectForm, expectedCompletion: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Agreed Fees (₹)">
            <input type="number" value={projectForm.agreedFees ?? 0} onChange={(e) => setProjectForm({ ...projectForm, agreedFees: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Est. Budget (₹)">
            <input type="number" value={projectForm.estimatedBudget ?? 0} onChange={(e) => setProjectForm({ ...projectForm, estimatedBudget: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>

      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title="Add Project Task"
        footer={
          <>
            <button type="button" onClick={() => setTaskModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="prj-task-form" className={btnPrimaryClass}>Add Task</button>
          </>
        }
      >
        <form id="prj-task-form" onSubmit={handleAddTask} className="space-y-3">
          <Field label="Task Name" required error={taskErrors.title}>
            <input type="text" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} placeholder="e.g. Review Staircase Structural Sheet" className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Assigned To">
              <select value={taskForm.assigneeId} onChange={(e) => setTaskForm({ ...taskForm, assigneeId: e.target.value })} className={inputClass}>
                {state.employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
              </select>
            </Field>
            <Field label="Priority">
              <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })} className={inputClass}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </Field>
            <Field label="Due Date" required error={taskErrors.dueDate}>
              <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Status">
              <select value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })} className={inputClass}>
                {['To Do', 'In Progress', 'In Review', 'Completed', 'Blocked'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Description">
            <textarea rows={2} value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>

      <Modal
        open={milestoneModalOpen}
        onClose={() => setMilestoneModalOpen(false)}
        title="Add Timeline Milestone"
        footer={
          <>
            <button type="button" onClick={() => setMilestoneModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="ms-form" className={btnPrimaryClass}>Add Milestone</button>
          </>
        }
      >
        <form id="ms-form" onSubmit={handleAddMilestone} className="space-y-3">
          <Field label="Milestone Name" required>
            <input type="text" required value={milestoneForm.name} onChange={(e) => setMilestoneForm({ ...milestoneForm, name: e.target.value })} placeholder="e.g. Terrace Waterproofing" className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Planned Date">
              <input type="date" value={milestoneForm.plannedDate} onChange={(e) => setMilestoneForm({ ...milestoneForm, plannedDate: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Dependency">
              <input type="text" value={milestoneForm.dependency} onChange={(e) => setMilestoneForm({ ...milestoneForm, dependency: e.target.value })} className={inputClass} />
            </Field>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(selectedDesign)}
        onClose={() => setSelectedDesign(null)}
        title={selectedDesign?.name || 'Drawing Preview'}
        subtitle={selectedDesign ? `${selectedDesign.category} · ${selectedDesign.version} · ${selectedDesign.approvalStatus}` : ''}
        widthClass="max-w-2xl"
      >
        {selectedDesign && (
          <div className="space-y-4">
            <ArchitecturalPreview type={selectedDesign.previewType} fileUrl={selectedDesign.fileUrl} title={selectedDesign.name} />
            <div className="text-[12.5px]">
              <div className="font-semibold text-[#202522]">Feedback & Notes</div>
              <p className="text-[#525B54] mt-1">{selectedDesign.feedback}</p>
            </div>
            <div>
              <div className="font-semibold text-[12.5px] text-[#202522] mb-1.5">Revision History</div>
              <div className="divide-y divide-[#E7EAE7] border-t border-b border-[#E7EAE7] text-[12px]">
                {(selectedDesign.revisions || []).map((r, i) => (
                  <div key={i} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="font-mono font-medium text-[#315C3F]">{r.version}</span>
                    <span className="flex-1 text-[#444A46] px-2">{r.note}</span>
                    <span className="font-mono text-[11px] text-[#777F79]">{formatDateIN(r.date)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
