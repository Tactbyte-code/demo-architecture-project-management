import React, { useState, useMemo } from 'react';
import { Upload, Search, Eye, Download, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatDateIN, filterAndSort } from '../utils/formatters.js';
import {
  Modal,
  Field,
  EmptyState,
  ArchitecturalPreview,
  inputClass,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/common/UIPrimitives.jsx';

const FILE_CATEGORIES = [
  'Agreements',
  'Quotations',
  'Architectural Drawings',
  'Structural Drawings',
  'MEP Documents',
  'Municipal Approvals',
  'BOQ',
  'Site Reports',
];

export default function PhotosFiles() {
  const { state, addItem, deleteItem, requestConfirm, getProjectById, getClientById, showToast } = useApp();

  const [viewMode, setViewMode] = useState('table'); // table | gallery
  const [query, setQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState('All');
  const [clientFilter, setClientFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    projectId: state.projects[0]?.id || '',
    category: 'Architectural Drawings',
    fileType: 'PDF',
    size: '1.2 MB',
    fileUrl: '',
  });
  const [previewFile, setPreviewFile] = useState(null);

  const rows = useMemo(() => {
    const enriched = state.files.map((f) => ({
      ...f,
      projectName: getProjectById(f.projectId)?.name || '—',
      clientName: getClientById(f.clientId)?.name || '—',
    }));
    return filterAndSort(enriched, {
      query,
      searchFields: ['name', 'projectName', 'clientName', 'category', 'fileType'],
      filters: { projectId: projectFilter, clientId: clientFilter, category: categoryFilter },
      sortKey: 'uploadDate',
      sortDir: 'desc',
    });
  }, [state.files, query, projectFilter, clientFilter, categoryFilter, getProjectById, getClientById]);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';
    const sizeLabel = file.size > 1048576 ? `${(file.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        name: file.name,
        fileType: isImage ? 'Image' : isPdf ? 'PDF' : 'Document',
        size: sizeLabel,
        fileUrl: typeof reader.result === 'string' ? reader.result : '',
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const prj = getProjectById(form.projectId);
    addItem(
      'files',
      {
        name: form.name.trim(),
        projectId: form.projectId,
        clientId: prj?.clientId || state.clients[0]?.id || '',
        category: form.category,
        fileType: form.fileType,
        size: form.size,
        uploadDate: '2026-12-15',
        previewType: form.fileType === 'Image' ? 'site' : 'document',
        fileUrl: form.fileUrl,
      },
      'doc',
      `Uploaded "${form.name}"`
    );
    setUploadOpen(false);
    setForm({ name: '', projectId: state.projects[0]?.id || '', category: 'Architectural Drawings', fileType: 'PDF', size: '1.2 MB', fileUrl: '' });
  };

  const handleDownload = (file) => {
    const a = document.createElement('a');
    if (file.fileUrl) {
      a.href = file.fileUrl;
    } else {
      const content = `AabhaNir Studio Document Archive\nFile: ${file.name}\nProject: ${file.projectName}\nClient: ${file.clientName}\nCategory: ${file.category}\nUploaded: ${formatDateIN(file.uploadDate)}\n`;
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      a.href = URL.createObjectURL(blob);
    }
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast(`Downloaded ${file.name}`, 'info');
  };

  return (
    <div className="px-4 lg:px-6 py-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#E7EAE7]">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#777F79] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search files, drawings, PDFs..."
              aria-label="Search files"
              className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#F5F7F5] border border-[#E7EAE7] rounded focus:outline-none focus:bg-white focus:border-[#315C3F]"
            />
          </div>
          <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} aria-label="Filter by project" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded max-w-[180px]">
            <option value="All">All Projects</option>
            {state.projects.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
          </select>
          <select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} aria-label="Filter by client" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded max-w-[160px]">
            <option value="All">All Clients</option>
            {state.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filter by category" className="px-2.5 py-1.5 text-[12px] bg-white border border-[#DCE1DC] rounded">
            <option value="All">All Categories</option>
            {FILE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[#DCE1DC] rounded overflow-hidden text-[12px]">
            <button type="button" onClick={() => setViewMode('table')} className={`px-2.5 py-1 ${viewMode === 'table' ? 'bg-[#DDF2CF] text-[#202522] font-medium' : 'bg-white text-[#525B54]'}`}>Table</button>
            <button type="button" onClick={() => setViewMode('gallery')} className={`px-2.5 py-1 border-l border-[#DCE1DC] ${viewMode === 'gallery' ? 'bg-[#DDF2CF] text-[#202522] font-medium' : 'bg-white text-[#525B54]'}`}>Gallery</button>
          </div>
          <button type="button" onClick={() => setUploadOpen(true)} className={btnPrimaryClass}>
            <Upload className="w-3.5 h-3.5" /> Upload File
          </button>
        </div>
      </div>

      <div className="py-2 text-[11.5px] text-[#777F79]">
        Showing {rows.length} files &amp; documents
      </div>

      {viewMode === 'table' ? (
        <div className="overflow-x-auto border border-[#E7EAE7] rounded">
          {rows.length === 0 ? (
            <EmptyState title="No files found" actionLabel="Upload File" onAction={() => setUploadOpen(true)} />
          ) : (
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F5F7F5] border-b border-[#E7EAE7] text-[11px] font-semibold text-[#525B54] uppercase">
                  <th className="py-2 px-3">File Name</th>
                  <th className="py-2 px-3">Project</th>
                  <th className="py-2 px-3">Client</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3">Type / Size</th>
                  <th className="py-2 px-3">Upload Date</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE7]">
                {rows.map((f) => (
                  <tr key={f.id} className="hover:bg-[#F5FBF1] transition-colors">
                    <td className="py-2 px-3 font-medium text-[#202522]">
                      <button type="button" onClick={() => setPreviewFile(f)} className="hover:text-[#315C3F] hover:underline text-left">
                        {f.name}
                      </button>
                    </td>
                    <td className="py-2 px-3 text-[#525B54] max-w-[190px] truncate">{f.projectName}</td>
                    <td className="py-2 px-3 text-[#525B54] whitespace-nowrap">{f.clientName}</td>
                    <td className="py-2 px-3 text-[#525B54] whitespace-nowrap">{f.category}</td>
                    <td className="py-2 px-3 font-mono text-[11.5px] text-[#777F79] whitespace-nowrap">{f.fileType} · {f.size}</td>
                    <td className="py-2 px-3 font-mono text-[12px] text-[#777F79] whitespace-nowrap">{formatDateIN(f.uploadDate)}</td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => setPreviewFile(f)} aria-label={`Preview ${f.name}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDownload(f)} aria-label={`Download ${f.name}`} className="p-1 text-[#525B54] hover:text-[#315C3F] rounded">
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestConfirm({
                              title: 'Delete File',
                              message: `Delete "${f.name}" from repository?`,
                              onConfirm: () => deleteItem('files', f.id, 'File deleted'),
                            })
                          }
                          aria-label={`Delete ${f.name}`}
                          className="p-1 text-[#525B54] hover:text-[#A63A3A] rounded"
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
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {rows.map((f) => (
            <div key={f.id} className="border border-[#E7EAE7] rounded p-2.5 bg-white hover:border-[#315C3F]/50 transition-colors">
              <button type="button" onClick={() => setPreviewFile(f)} className="w-full block mb-2">
                <ArchitecturalPreview type={f.previewType} fileUrl={f.fileUrl} title={f.name} />
              </button>
              <div className="text-[12px] font-medium text-[#202522] truncate">{f.name}</div>
              <div className="text-[11px] text-[#777F79] truncate">{f.projectName}</div>
              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-[#E7EAE7] text-[11px] text-[#777F79]">
                <span>{f.category}</span>
                <button type="button" onClick={() => handleDownload(f)} className="text-[#315C3F] hover:underline font-medium">
                  Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Photo or Document"
        footer={
          <>
            <button type="button" onClick={() => setUploadOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" form="file-upload-form" className={btnPrimaryClass}>Upload to Repository</button>
          </>
        }
      >
        <form id="file-upload-form" onSubmit={handleUpload} className="space-y-3">
          <Field label="Choose Local File (Image, PDF, CAD, Spreadsheet)">
            <input type="file" onChange={handleFileSelect} className={inputClass} />
          </Field>
          <Field label="File Name" required>
            <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Beltola_Elevation_Final.pdf" className={inputClass} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Project">
              <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className={inputClass}>
                {state.projects.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
              </select>
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass}>
                {FILE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
          </div>
        </form>
      </Modal>

      {/* File Preview Modal */}
      <Modal
        open={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        title={previewFile?.name || 'File Preview'}
        subtitle={previewFile ? `${previewFile.category} · ${previewFile.projectName} · ${previewFile.size}` : ''}
        widthClass="max-w-2xl"
        footer={
          previewFile && (
            <>
              <button type="button" onClick={() => setPreviewFile(null)} className={btnSecondaryClass}>Close</button>
              <button type="button" onClick={() => handleDownload(previewFile)} className={btnPrimaryClass}>
                <Download className="w-3.5 h-3.5" /> Download File
              </button>
            </>
          )
        }
      >
        {previewFile && (
          <div className="space-y-3">
            <ArchitecturalPreview type={previewFile.previewType} fileUrl={previewFile.fileUrl} title={previewFile.name} />
            <div className="grid grid-cols-2 gap-2 text-[12px] pt-2 border-t border-[#E7EAE7]">
              <div><span className="text-[#777F79]">Client:</span> {previewFile.clientName}</div>
              <div><span className="text-[#777F79]">Uploaded:</span> {formatDateIN(previewFile.uploadDate)}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
