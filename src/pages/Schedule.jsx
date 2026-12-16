import React, { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Pencil, Trash2, CheckSquare, Square, Clock, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatDateIN, formatTime12h, validateEntity, generateId } from '../utils/formatters.js';
import {
  Modal,
  Field,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const MEETING_TYPES = [
  'Client Consultation',
  'Design Review',
  'Internal Meeting',
  'Site Visit',
  'Contractor Meeting',
];

const EMPTY_MEETING = {
  title: '',
  type: 'Client Consultation',
  projectId: '',
  clientId: '',
  date: '2026-12-16',
  time: '11:00',
  duration: '60 min',
  location: 'AabhaNir Studio, Beltola',
  attendeesText: 'Ar. Anupam Das',
  agenda: '',
  notes: '',
};

export default function Schedule() {
  const { state, addItem, updateItem, deleteItem, requestConfirm, getProjectById } = useApp();
  const location = useLocation();

  const [viewMode, setViewMode] = useState('monthly'); // monthly | weekly | daily
  const [selectedDate, setSelectedDate] = useState('2026-12-16');
  const [typeFilter, setTypeFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_MEETING);
  const [errors, setErrors] = useState({});

  const [activeMeetingId, setActiveMeetingId] = useState(state.meetings[0]?.id || null);
  const [newActionItem, setNewActionItem] = useState('');

  useEffect(() => {
    if (location.state?.openNew) openAdd();
  }, [location.state]);

  const filteredMeetings = useMemo(
    () =>
      state.meetings
        .filter((m) => typeFilter === 'All' || m.type === typeFilter)
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [state.meetings, typeFilter]
  );

  const activeMeeting = useMemo(
    () => state.meetings.find((m) => m.id === activeMeetingId) || filteredMeetings[0] || null,
    [state.meetings, activeMeetingId, filteredMeetings]
  );

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_MEETING, projectId: state.projects[0]?.id || '', clientId: state.clients[0]?.id || '' });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (m) => {
    setEditingId(m.id);
    setForm({
      ...EMPTY_MEETING,
      ...m,
      attendeesText: (m.attendees || []).join(', '),
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const errs = validateEntity('meeting', form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const payload = {
      title: form.title,
      type: form.type,
      projectId: form.projectId,
      clientId: form.clientId,
      date: form.date,
      time: form.time,
      duration: form.duration,
      location: form.location,
      attendees: form.attendeesText.split(',').map((s) => s.trim()).filter(Boolean),
      agenda: form.agenda,
      notes: form.notes,
    };
    if (editingId) {
      updateItem('meetings', editingId, payload, 'Meeting updated');
    } else {
      const created = addItem('meetings', { ...payload, actionItems: [] }, 'mtg', 'Meeting scheduled');
      setActiveMeetingId(created.id);
    }
    setModalOpen(false);
  };

  const toggleActionItem = (meeting, itemId) => {
    const next = (meeting.actionItems || []).map((a) => (a.id === itemId ? { ...a, done: !a.done } : a));
    updateItem('meetings', meeting.id, { actionItems: next });
  };

  const addActionItem = (e) => {
    e.preventDefault();
    if (!activeMeeting || !newActionItem.trim()) return;
    const next = [...(activeMeeting.actionItems || []), { id: generateId('ai'), text: newActionItem.trim(), done: false }];
    updateItem('meetings', activeMeeting.id, { actionItems: next }, 'Action item added');
    setNewActionItem('');
  };

  // Monthly calendar days for Dec 2026
  const decDays = useMemo(() => {
    const cells = [null, null]; // Dec 1 2026 is Tuesday
    for (let d = 1; d <= 31; d++) {
      const iso = `2026-12-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso, items: filteredMeetings.filter((m) => m.date === iso) });
    }
    return cells;
  }, [filteredMeetings]);

  // Weekly view (14 Dec – 20 Dec 2026)
  const weekDays = useMemo(() => {
    return ['14', '15', '16', '17', '18', '19', '20'].map((d) => {
      const iso = `2026-12-${d}`;
      return { iso, items: filteredMeetings.filter((m) => m.date === iso) };
    });
  }, [filteredMeetings]);

  const dailyItems = useMemo(
    () => filteredMeetings.filter((m) => m.date === selectedDate),
    [filteredMeetings, selectedDate]
  );

  return (
    <div className="px-4 lg:px-6 py-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#E7EAE7]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#DCE1DC] rounded overflow-hidden text-[12px]">
            {[
              { id: 'monthly', label: 'Monthly' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'daily', label: 'Daily' },
            ].map((v, i) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setViewMode(v.id)}
                className={`px-3 py-1.5 ${i > 0 ? 'border-l border-[#DCE1DC]' : ''} ${
                  viewMode === v.id ? 'bg-[#DDF2CF] text-[#202522] font-medium' : 'bg-white text-[#525B54]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter by meeting type" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
            <option value="All">All Meeting Types</option>
            {MEETING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>

          {viewMode === 'daily' && (
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} aria-label="Select schedule date" className="px-2.5 py-1 text-[12px] bg-white border border-[#DCE1DC] rounded" />
          )}
        </div>

        <button type="button" onClick={openAdd} className={btnPrimaryClass}>
          <Plus className="w-3.5 h-3.5" /> Schedule Meeting
        </button>
      </div>

      {/* Main Split: Calendar View + Selected Meeting Notes & Action Items */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 pt-4">
        <div>
          {viewMode === 'monthly' && (
            <div className="border border-[#E7EAE7] rounded overflow-hidden">
              <div className="px-3 py-2 bg-[#F5F7F5] border-b border-[#E7EAE7] text-[13px] font-semibold text-[#202522]">
                December 2026
              </div>
              <div className="grid grid-cols-7 border-b border-[#E7EAE7] bg-[#FAFBFA] text-[11px] font-semibold text-[#525B54] uppercase">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="px-2 py-1.5 border-r last:border-r-0 border-[#E7EAE7]">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {decDays.map((cell, idx) => (
                  <div key={idx} className="min-h-[90px] p-1.5 border-r border-b border-[#E7EAE7] bg-white">
                    {cell && (
                      <>
                        <div className={`text-[11px] font-mono mb-1 ${cell.day === 15 ? 'inline-block px-1.5 py-0.5 rounded bg-[#DDF2CF] font-semibold text-[#202522]' : 'text-[#777F79]'}`}>
                          {cell.day}
                        </div>
                        <div className="space-y-1">
                          {cell.items.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setActiveMeetingId(m.id)}
                              className={`w-full text-left px-1.5 py-0.5 text-[10.5px] rounded border truncate ${
                                activeMeeting?.id === m.id
                                  ? 'bg-[#DDF2CF] border-[#315C3F]/40 text-[#202522] font-medium'
                                  : 'bg-[#FAFBFA] border-[#E7EAE7] text-[#444A46] hover:bg-[#F5FBF1]'
                              }`}
                            >
                              {formatTime12h(m.time).replace(':00 ', '')} {m.title}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {viewMode === 'weekly' && (
            <div className="border border-[#E7EAE7] rounded divide-y divide-[#E7EAE7]">
              {weekDays.map((wd) => (
                <div key={wd.iso} className="p-3 flex flex-col sm:flex-row sm:items-start gap-3">
                  <div className="w-32 shrink-0 font-mono text-[12px] font-semibold text-[#202522]">
                    {formatDateIN(wd.iso)}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    {wd.items.length === 0 ? (
                      <span className="text-[12px] text-[#8A928C]">No meetings scheduled</span>
                    ) : (
                      wd.items.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setActiveMeetingId(m.id)}
                          className={`w-full text-left px-3 py-2 rounded border flex items-center justify-between gap-2 ${
                            activeMeeting?.id === m.id ? 'bg-[#DDF2CF]/60 border-[#315C3F]/30' : 'bg-white border-[#E7EAE7] hover:bg-[#F5FBF1]'
                          }`}
                        >
                          <div>
                            <div className="text-[12.5px] font-medium text-[#202522]">{m.title}</div>
                            <div className="text-[11px] text-[#777F79]">{m.type} · {m.location}</div>
                          </div>
                          <span className="font-mono text-[11.5px] text-[#315C3F] shrink-0">{formatTime12h(m.time)}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {viewMode === 'daily' && (
            <div className="border border-[#E7EAE7] rounded">
              <div className="px-3.5 py-2.5 bg-[#F5F7F5] border-b border-[#E7EAE7] font-semibold text-[13px]">
                Schedule for {formatDateIN(selectedDate)}
              </div>
              <div className="divide-y divide-[#E7EAE7]">
                {dailyItems.length === 0 ? (
                  <div className="p-6 text-center text-[12.5px] text-[#777F79]">No meetings scheduled on {formatDateIN(selectedDate)}.</div>
                ) : (
                  dailyItems.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActiveMeetingId(m.id)}
                      className="w-full text-left p-3.5 hover:bg-[#F5FBF1] flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-semibold text-[13px] text-[#202522]">{m.title}</div>
                        <div className="text-[11.5px] text-[#777F79]">{m.type} · {m.location} · {m.duration}</div>
                      </div>
                      <span className="font-mono text-[12px] text-[#315C3F] font-medium">{formatTime12h(m.time)}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Detail Panel: Meeting Notes & Action Items */}
        <div className="border border-[#E7EAE7] rounded p-4 bg-[#FAFBFA] h-fit space-y-4">
          {activeMeeting ? (
            <>
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E7EAE7]">
                <div>
                  <div className="text-[11px] font-medium text-[#315C3F] uppercase">{activeMeeting.type}</div>
                  <h3 className="text-[14px] font-semibold text-[#202522] mt-0.5">{activeMeeting.title}</h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => openEdit(activeMeeting)} aria-label="Edit meeting" className="p-1 text-[#525B54] hover:text-[#315C3F] rounded">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      requestConfirm({
                        title: 'Delete Meeting',
                        message: `Cancel and delete "${activeMeeting.title}"?`,
                        onConfirm: () => deleteItem('meetings', activeMeeting.id, 'Meeting removed'),
                      })
                    }
                    aria-label="Delete meeting"
                    className="p-1 text-[#525B54] hover:text-[#A63A3A] rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 text-[12px] text-[#444A46]">
                <div className="flex items-center gap-2 font-mono">
                  <Clock className="w-3.5 h-3.5 text-[#315C3F]" />
                  {formatDateIN(activeMeeting.date)} · {formatTime12h(activeMeeting.time)} ({activeMeeting.duration})
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#315C3F]" />
                  {activeMeeting.location}
                </div>
                <div>
                  <span className="text-[#777F79]">Project: </span>
                  <span className="font-medium text-[#202522]">{getProjectById(activeMeeting.projectId)?.name || '—'}</span>
                </div>
                <div>
                  <span className="text-[#777F79]">Attendees: </span>
                  <span>{(activeMeeting.attendees || []).join(', ')}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E7EAE7] text-[12px]">
                <div className="font-semibold text-[#202522] mb-1">Agenda &amp; Notes</div>
                <p className="text-[#444A46]">{activeMeeting.agenda || '—'}</p>
                {activeMeeting.notes && <p className="text-[#777F79] mt-1.5">{activeMeeting.notes}</p>}
              </div>

              <div className="pt-3 border-t border-[#E7EAE7]">
                <div className="font-semibold text-[12px] text-[#202522] mb-2">Action Items</div>
                <div className="space-y-1.5 mb-2.5">
                  {(activeMeeting.actionItems || []).map((ai) => (
                    <button
                      key={ai.id}
                      type="button"
                      onClick={() => toggleActionItem(activeMeeting, ai.id)}
                      className="w-full text-left flex items-start gap-2 text-[12px] hover:bg-white p-1 rounded"
                    >
                      {ai.done ? (
                        <CheckSquare className="w-3.5 h-3.5 text-[#315C3F] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-[#777F79] shrink-0 mt-0.5" />
                      )}
                      <span className={ai.done ? 'line-through text-[#777F79]' : 'text-[#202522]'}>{ai.text}</span>
                    </button>
                  ))}
                </div>
                <form onSubmit={addActionItem} className="flex gap-1.5">
                  <input
                    type="text"
                    value={newActionItem}
                    onChange={(e) => setNewActionItem(e.target.value)}
                    placeholder="Add action item..."
                    className={inputClass}
                  />
                  <button type="submit" className={btnSecondaryClass}>Add</button>
                </form>
              </div>
            </>
          ) : (
            <p className="text-[12px] text-[#777F79]">Select a meeting from the schedule to view agenda and action items.</p>
          )}
        </div>
      </div>

      {/* Schedule Meeting Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Meeting' : 'Schedule Meeting'}
        widthClass="max-w-xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="mtg-form" className={btnPrimaryClass}>
              {editingId ? 'Save Meeting' : 'Schedule Meeting'}
            </button>
          </>
        }
      >
        <form id="mtg-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Meeting Title" required error={errors.title} className="sm:col-span-2">
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Beltola Elevation Review" className={inputClass} />
          </Field>
          <Field label="Meeting Type">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={inputClass}>
              {MEETING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Project">
            <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className={inputClass}>
              {state.projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Date" required error={errors.date}>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Time" required error={errors.time}>
            <input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Duration">
            <input type="text" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="60 min" className={inputClass} />
          </Field>
          <Field label="Location">
            <input type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Attendees (comma-separated)" className="sm:col-span-2">
            <input type="text" value={form.attendeesText} onChange={(e) => setForm({ ...form, attendeesText: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Agenda" className="sm:col-span-2">
            <textarea rows={2} value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Notes" className="sm:col-span-2">
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inputClass} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
