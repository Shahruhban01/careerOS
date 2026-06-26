import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getResumes } from '../api/resumeApi.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import DataTable from '../components/DataTable.jsx';
import EmptyState from '../components/EmptyState.jsx';
import {
  getJobs,
  getJobStats,
  createJob,
  updateJob,
  updateJobStatus,
  deleteJob,
  PIPELINE_STAGES,
  PRIORITY_LEVELS,
  COMPANY_TYPES,
  LOCATION_TYPES,
  PLATFORMS,
} from '../api/jobApi.js';

// ─── Constants ────────────────────────────────────────────────────────────────
const STAGE_COLORS = {
  Wishlist:  { bg: 'bg-secondary-subtle',  border: 'border-secondary-subtle',  text: 'text-secondary-emphasis' },
  Saved:     { bg: 'bg-secondary-subtle',  border: 'border-secondary-subtle',  text: 'text-secondary-emphasis' },
  Applied:   { bg: 'bg-primary-subtle', border: 'border-primary-subtle', text: 'text-primary-emphasis' },
  Viewed:    { bg: 'bg-info-subtle',    border: 'border-info-subtle',    text: 'text-info-emphasis' },
  Callback:  { bg: 'bg-info-subtle',    border: 'border-info-subtle',    text: 'text-info-emphasis' },
  OA:        { bg: 'bg-warning-subtle', border: 'border-warning-subtle', text: 'text-warning-emphasis' },
  HR:        { bg: 'bg-warning-subtle', border: 'border-warning-subtle', text: 'text-warning-emphasis' },
  Technical: { bg: 'bg-danger-subtle',  border: 'border-danger-subtle',  text: 'text-danger-emphasis' },
  Manager:   { bg: 'bg-danger-subtle',  border: 'border-danger-subtle',  text: 'text-danger-emphasis' },
  Offer:     { bg: 'bg-success-subtle', border: 'border-success-subtle', text: 'text-success-emphasis' },
  Joined:    { bg: 'bg-success-subtle', border: 'border-success-subtle', text: 'text-success-emphasis' },
  Rejected:  { bg: 'bg-body-secondary',   border: 'border-theme',          text: 'text-muted' },
};

const PRIORITY_CONFIG = {
  Low:    { color: '#6b7280', icon: 'bi-arrow-down-circle-fill'  },
  Medium: { color: '#f59e0b', icon: 'bi-dash-circle-fill'        },
  High:   { color: '#ef4444', icon: 'bi-arrow-up-circle-fill'    },
  Dream:  { color: '#a855f7', icon: 'bi-star-fill'               },
};

const KANBAN_GROUPS = [
  { label: 'Tracking',   stages: ['Wishlist', 'Saved'] },
  { label: 'Applied',    stages: ['Applied', 'Viewed', 'Callback'] },
  { label: 'Interviews', stages: ['OA', 'HR', 'Technical', 'Manager'] },
  { label: 'Decision',   stages: ['Offer', 'Joined', 'Rejected'] },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const fmtSalary = (min, max, cur = 'USD') => {
  if (!min && !max) return null;
  const fmt = (n) => n >= 100000 ? `${(n/100000).toFixed(1)}L` : n >= 1000 ? `${(n/1000).toFixed(0)}k` : n;
  if (min && max) return `${cur} ${fmt(min)}–${fmt(max)}`;
  if (min) return `${cur} ${fmt(min)}+`;
  return `${cur} up to ${fmt(max)}`;
};

// ─── Job Form Modal ───────────────────────────────────────────────────────────
const JobFormModal = ({ job, onClose, onSave }) => {
  const isEdit = !!job?._id;
  const [form, setForm] = useState({
    company: '',
    jobTitle: '',
    description: '',
    location: '',
    locationType: '',
    platform: '',
    jobUrl: '',
    industry: '',
    companyType: '',
    salaryMin: '',
    salaryMax: '',
    salaryCurrency: 'USD',
    experienceRequired: '',
    coverLetter: '',
    status: 'Wishlist',
    priority: 'Medium',
    appliedDate: '',
    deadline: '',
    notes: '',
    tags: '',
    resumeUsed: '',
    ...( job ? {
      ...job,
      resumeUsed: job.resumeUsed?._id || job.resumeUsed || '',
      appliedDate: job.appliedDate ? new Date(job.appliedDate).toISOString().split('T')[0] : '',
      deadline: job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : '',
      tags: (job.tags || []).join(', '),
      salaryMin: job.salaryMin || '',
      salaryMax: job.salaryMax || '',
    } : {} ),
  });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [resumeList, setResumeList] = useState([]);

  useEffect(() => {
    getResumes().then((d) => setResumeList(d.data?.resumes || [])).catch(() => {});
  }, []);

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.jobTitle.trim()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        salaryMin: form.salaryMin ? Number(form.salaryMin) : null,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : null,
        appliedDate: form.appliedDate || null,
        deadline: form.deadline || null,
      };
      await onSave(payload);
    } finally {
      setSaving(false);
    }
  };

  const inputCls = 'form-control form-glass';
  const selectCls = 'form-select form-glass';
  const labelCls = 'form-label text-color-secondary small fw-semibold mb-1';

  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: 'bi-briefcase' },
    { id: 'details', label: 'Details', icon: 'bi-building' },
    { id: 'pipeline', label: 'Pipeline', icon: 'bi-kanban' },
    { id: 'notes', label: 'Notes', icon: 'bi-sticky' },
  ];

  return (
    <div
      className="modal fade show d-block"
      tabIndex="-1"
      role="dialog"
      style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1060 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg" role="document">
        <div className="modal-content border border-theme bg-surface shadow-lg" style={{ borderRadius: '6px' }}>
          {/* Header */}
          <div className="modal-header border-bottom border-theme p-3 align-items-center">
            <div className="d-flex align-items-center gap-2">
              <div 
                className="d-flex align-items-center justify-content-center rounded-3 bg-primary-subtle text-primary"
                style={{ width: '36px', height: '36px' }}
              >
                <i className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-plus-lg'} fs-5`}></i>
              </div>
              <div>
                <h5 className="modal-title fw-bold text-color-primary" style={{ fontSize: '1rem' }}>
                  {isEdit ? 'Edit Application' : 'Add Application'}
                </h5>
                <p className="text-color-muted small mb-0" style={{ fontSize: '0.75rem' }}>
                  {isEdit ? `${job.company} — ${job.jobTitle}` : 'Track a new job opportunity'}
                </p>
              </div>
            </div>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose}></button>
          </div>

          {/* Navigation Tabs */}
          <div className="px-3 pt-3">
            <div className="nav nav-pills gap-1 p-1 bg-body-tertiary rounded-3 border border-theme">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`nav-link btn btn-sm py-1.5 flex-grow-1 d-flex align-items-center justify-content-center gap-1 border-0 ${activeTab === tab.id ? 'active bg-primary text-white' : 'text-color-secondary bg-transparent'}`}
                  style={{ fontSize: '0.78rem', borderRadius: '6px' }}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <i className={`bi ${tab.icon}`}></i>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit}>
            <div className="modal-body p-3 overflow-y-auto" style={{ maxHeight: '60vh' }}>
              {/* Tab: Basic */}
              {activeTab === 'basic' && (
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className={labelCls}>Company *</label>
                    <input className={inputCls} placeholder="e.g. Google, Stripe" value={form.company} onChange={(e) => set('company', e.target.value)} required />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className={labelCls}>Job Title *</label>
                    <input className={inputCls} placeholder="e.g. Frontend Engineer" value={form.jobTitle} onChange={(e) => set('jobTitle', e.target.value)} required />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className={labelCls}>Location</label>
                    <input className={inputCls} placeholder="e.g. London, Remote" value={form.location} onChange={(e) => set('location', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className={labelCls}>Work Type</label>
                    <select className={selectCls} value={form.locationType} onChange={(e) => set('locationType', e.target.value)}>
                      {LOCATION_TYPES.map((t) => <option key={t} value={t}>{t || 'Select...'}</option>)}
                    </select>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className={labelCls}>Platform</label>
                    <input className={inputCls} list="platforms-list" placeholder="e.g. LinkedIn" value={form.platform} onChange={(e) => set('platform', e.target.value)} />
                    <datalist id="platforms-list">{PLATFORMS.map((p) => <option key={p} value={p} />)}</datalist>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className={labelCls}>Job URL</label>
                    <input type="url" className={inputCls} placeholder="https://..." value={form.jobUrl} onChange={(e) => set('jobUrl', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className={labelCls}>Job Description</label>
                    <textarea className={inputCls} rows="4" placeholder="Paste the description details..." value={form.description} onChange={(e) => set('description', e.target.value)} style={{ resize: 'vertical' }} />
                  </div>
                </div>
              )}

              {/* Tab: Details */}
              {activeTab === 'details' && (
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className={labelCls}>Industry</label>
                    <input className={inputCls} placeholder="e.g. SaaS, Finance" value={form.industry} onChange={(e) => set('industry', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className={labelCls}>Company Type</label>
                    <select className={selectCls} value={form.companyType} onChange={(e) => set('companyType', e.target.value)}>
                      {COMPANY_TYPES.map((t) => <option key={t} value={t}>{t || 'Select...'}</option>)}
                    </select>
                  </div>
                  <div className="col-12">
                    <label className={labelCls}>Salary Range</label>
                    <div className="row g-2">
                      <div className="col-3">
                        <select className={selectCls} value={form.salaryCurrency} onChange={(e) => set('salaryCurrency', e.target.value)}>
                          {['USD', 'INR', 'EUR', 'GBP', 'SGD', 'AED'].map((c) => <option key={c}>{c}</option>)}
                        </select>
                      </div>
                      <div className="col-4">
                        <input type="number" className={inputCls} placeholder="Min" value={form.salaryMin} onChange={(e) => set('salaryMin', e.target.value)} />
                      </div>
                      <div className="col-1 d-flex align-items-center justify-content-center text-color-muted">–</div>
                      <div className="col-4">
                        <input type="number" className={inputCls} placeholder="Max" value={form.salaryMax} onChange={(e) => set('salaryMax', e.target.value)} />
                      </div>
                    </div>
                  </div>
                  <div className="col-12">
                    <label className={labelCls}>Experience Required</label>
                    <input className={inputCls} placeholder="e.g. 2+ years" value={form.experienceRequired} onChange={(e) => set('experienceRequired', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className={labelCls}>Resume Used</label>
                    <select className={selectCls} value={form.resumeUsed} onChange={(e) => set('resumeUsed', e.target.value)}>
                      <option value="">— None selected —</option>
                      {resumeList.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.name}{r.isDefault ? ' ★ Default' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12">
                    <label className={labelCls}>Tags (comma-separated)</label>
                    <input className={inputCls} placeholder="e.g. react, remote" value={form.tags} onChange={(e) => set('tags', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className={labelCls}>Cover Letter</label>
                    <textarea className={inputCls} rows="3" placeholder="Cover letter notes..." value={form.coverLetter} onChange={(e) => set('coverLetter', e.target.value)} style={{ resize: 'vertical' }} />
                  </div>
                </div>
              )}

              {/* Tab: Pipeline */}
              {activeTab === 'pipeline' && (
                <div className="row g-3">
                  <div className="col-12">
                    <label className={labelCls}>Pipeline Stage</label>
                    <div className="d-flex flex-wrap gap-2 mt-1">
                      {PIPELINE_STAGES.map((s) => {
                        const active = form.status === s;
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => set('status', s)}
                            className={`btn btn-sm rounded-pill ${active ? 'btn-primary' : 'btn-outline-secondary'}`}
                            style={{ fontSize: '0.78rem' }}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="col-12">
                    <label className={labelCls}>Priority</label>
                    <div className="d-flex gap-2 mt-1">
                      {PRIORITY_LEVELS.map((p) => {
                        const cfg = PRIORITY_CONFIG[p];
                        const active = form.priority === p;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => set('priority', p)}
                            className={`btn btn-sm flex-grow-1 rounded-2 ${active ? 'btn-primary' : 'btn-outline-secondary'}`}
                            style={{ fontSize: '0.78rem' }}
                          >
                            <i className={`bi ${cfg.icon} me-1`}></i>{p}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className={labelCls}>Applied Date</label>
                    <input type="date" className={inputCls} value={form.appliedDate} onChange={(e) => set('appliedDate', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className={labelCls}>Deadline</label>
                    <input type="date" className={inputCls} value={form.deadline} onChange={(e) => set('deadline', e.target.value)} />
                  </div>
                </div>
              )}

              {/* Tab: Notes */}
              {activeTab === 'notes' && (
                <div>
                  <label className={labelCls}>Notes</label>
                  <textarea
                    className={inputCls}
                    rows="8"
                    placeholder="Add interview logs, recruiter contacts..."
                    value={form.notes}
                    onChange={(e) => set('notes', e.target.value)}
                    style={{ resize: 'vertical' }}
                  />
                  <p className="text-color-muted small mt-2">
                    <i className="bi bi-lightbulb me-1"></i>
                    Tip: Track contact details and dates of recent communications here.
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="modal-footer border-top border-theme p-3">
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-primary px-4"
                disabled={saving || !form.company.trim() || !form.jobTitle.trim()}
              >
                {saving ? (
                  <span className="spinner-border spinner-border-sm" role="status"></span>
                ) : (
                  <>
                    <i className="bi bi-check-lg me-1"></i>
                    <span>{isEdit ? 'Save Changes' : 'Add Application'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// ─── Status Badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const c = STAGE_COLORS[status] || STAGE_COLORS.Wishlist;
  return (
    <span className={`badge ${c.bg} ${c.text} border ${c.border} rounded-pill py-1 px-2.5`} style={{ fontSize: '0.7rem' }}>
      {status}
    </span>
  );
};

const PRIORITY_CLASSES = {
  Low:    'text-secondary',
  Medium: 'text-warning',
  High:   'text-danger',
  Dream:  'text-primary',
};

// ─── Priority Badge ───────────────────────────────────────────────────────────
const PriorityBadge = ({ priority }) => {
  const c = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.Medium;
  const colorClass = PRIORITY_CLASSES[priority] || 'text-secondary';
  return (
    <span className={`${colorClass} d-inline-flex align-items-center gap-1`} style={{ fontSize: '0.75rem', fontWeight: 500 }}>
      <i className={`bi ${c.icon}`}></i>
      <span>{priority}</span>
    </span>
  );
};

// ─── Job Card (Kanban) ────────────────────────────────────────────────────────
const KanbanCard = ({ job, onEdit, onDelete, onStatusChange, stages }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const clickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', clickOutside);
    return () => document.removeEventListener('mousedown', clickOutside);
  }, []);

  const salary = fmtSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const currentIdx = stages.indexOf(job.status);

  return (
    <div
      className="card p-3 mb-2 border border-theme bg-surface shadow-sm"
      style={{ transition: 'border-color 0.15s ease-in-out' }}
      onMouseEnter={(e) => e.currentTarget.classList.add('border-primary')}
      onMouseLeave={(e) => e.currentTarget.classList.remove('border-primary')}
    >
      {/* Card Header & Controls */}
      <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
        <div className="pe-3">
          <div className="fw-semibold text-color-primary lh-sm cursor-pointer" onClick={() => onEdit(job)} style={{ fontSize: '0.85rem' }}>
            {job.jobTitle}
          </div>
          <div className="text-color-secondary mt-0.5" style={{ fontSize: '0.78rem' }}>
            <span>{job.company}</span>
            {job.location && (
              <span className="text-color-muted ms-1.5">
                <i className="bi bi-geo-alt me-0.5"></i>{job.location}
              </span>
            )}
          </div>
        </div>

        {/* Dropdown Options */}
        <div className="dropdown" ref={menuRef}>
          <button
            className="btn btn-sm text-color-muted p-0 border-0"
            style={{ width: '22px', height: '22px' }}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <i className="bi bi-three-dots-vertical"></i>
          </button>
          {menuOpen && (
            <ul className="dropdown-menu show dropdown-menu-end border border-theme shadow p-1 mt-1 position-absolute" style={{ right: 0, top: '100%', zIndex: 1020, fontSize: '0.8rem' }}>
              <li>
                <button className="dropdown-item rounded py-1.5" onClick={() => { onEdit(job); setMenuOpen(false); }}>
                  <i className="bi bi-pencil me-2"></i> Edit Details
                </button>
              </li>
              {currentIdx > 0 && (
                <li>
                  <button className="dropdown-item rounded py-1.5" onClick={() => { onStatusChange(job._id, stages[currentIdx - 1]); setMenuOpen(false); }}>
                    <i className="bi bi-arrow-left me-2"></i> Move Back
                  </button>
                </li>
              )}
              {currentIdx < stages.length - 1 && (
                <li>
                  <button className="dropdown-item rounded py-1.5" onClick={() => { onStatusChange(job._id, stages[currentIdx + 1]); setMenuOpen(false); }}>
                    <i className="bi bi-arrow-right me-2"></i> Move Forward
                  </button>
                </li>
              )}
              <li>
                <hr className="dropdown-divider border-theme my-1" />
              </li>
              <li>
                <button className="dropdown-item text-danger rounded py-1.5" onClick={() => { onDelete(job._id); setMenuOpen(false); }}>
                  <i className="bi bi-trash me-2"></i> Delete
                </button>
              </li>
            </ul>
          )}
        </div>
      </div>

      {/* Salary Details */}
      {salary && (
        <div className="text-color-muted mb-2 small d-flex align-items-center gap-1" style={{ fontSize: '0.74rem' }}>
          <i className="bi bi-cash"></i>
          <span>{salary}</span>
        </div>
      )}

      {/* Tags */}
      {job.tags?.length > 0 && (
        <div className="d-flex flex-wrap gap-1 mb-2">
          {job.tags.slice(0, 2).map((t, idx) => (
            <span key={idx} className="badge bg-body-secondary text-color-secondary border border-theme" style={{ fontSize: '0.68rem', padding: '2px 6px' }}>
              #{t}
            </span>
          ))}
        </div>
      )}

      {/* Footer Info */}
      <div className="d-flex justify-content-between align-items-center pt-2 border-top border-theme mt-1" style={{ fontSize: '0.75rem' }}>
        <PriorityBadge priority={job.priority} />
        {job.appliedDate && (
          <span className="text-color-muted">
            {fmtDate(job.appliedDate)}
          </span>
        )}
      </div>
    </div>
  );
};

// ─── Kanban Column ────────────────────────────────────────────────────────────
const KanbanColumn = ({ stage, jobs, onEdit, onDelete, onStatusChange, stages }) => {
  const c = STAGE_COLORS[stage];
  return (
    <div className="flex-shrink-0" style={{ width: '260px' }}>
      {/* Column Title */}
      <div className="d-flex align-items-center justify-content-between mb-3 px-1">
        <div className="d-flex align-items-center gap-2">
          <span className={`badge rounded-circle p-1 ${c.bg}`} style={{ width: '6px', height: '6px' }} />
          <span className="fw-bold text-color-primary" style={{ fontSize: '0.82rem' }}>{stage}</span>
        </div>
        <span className="badge rounded-pill bg-body-secondary text-color-secondary border border-theme" style={{ fontSize: '0.68rem' }}>
          {jobs.length}
        </span>
      </div>

      {/* Column Cards */}
      <div className="d-flex flex-column" style={{ minHeight: '120px' }}>
        {jobs.length === 0 ? (
          <div className="rounded-3 d-flex align-items-center justify-content-center py-4 border border-dashed text-color-muted" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
            <span className="small text-color-muted">No applications</span>
          </div>
        ) : (
          jobs.map((job) => (
            <KanbanCard key={job._id} job={job} onEdit={onEdit} onDelete={onDelete} onStatusChange={onStatusChange} stages={stages} />
          ))
        )}
      </div>
    </div>
  );
};

// ─── Main Jobs Page Component ──────────────────────────────────────────────────
const Jobs = () => {
  const [jobs, setJobs] = useState([]);
  const [pipeline, setPipeline] = useState({});
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('kanban'); // 'kanban' | 'list'
  const [showModal, setShowModal] = useState(false);
  const [editJob, setEditJob] = useState(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  const { addToast } = useToast();

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [jobsData, statsData] = await Promise.all([getJobs(), getJobStats()]);
      setJobs(jobsData.data.jobs || []);
      setPipeline(jobsData.data.pipeline || {});
      setStats(statsData.data);
    } catch {
      addToast('Failed to load applications', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleSave = async (data) => {
    try {
      if (editJob?._id) {
        const res = await updateJob(editJob._id, data);
        setJobs((prev) => prev.map((j) => j._id === editJob._id ? res.data.job : j));
        addToast('Application details updated successfully!');
      } else {
        const res = await createJob(data);
        setJobs((prev) => [res.data.job, ...prev]);
        addToast(`Successfully added: ${res.data.job.company}`);
      }
      setShowModal(false);
      setEditJob(null);
      fetchAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save application', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await deleteJob(id);
      setJobs((prev) => prev.filter((j) => j._id !== id));
      fetchAll();
      addToast('Application deleted successfully.');
    } catch {
      addToast('Failed to delete application', 'error');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await updateJobStatus(id, status);
      setJobs((prev) => prev.map((j) => j._id === id ? res.data.job : j));
      fetchAll();
      addToast(`Application moved to ${status}`);
    } catch {
      addToast('Failed to update pipeline stage', 'error');
    }
  };

  const openAdd = () => { setEditJob(null); setShowModal(true); };
  const openEdit = (job) => { setEditJob(job); setShowModal(true); };

  // Filtered jobs for list view
  const filteredJobs = jobs.filter((j) => {
    const matchSearch = !search || j.company.toLowerCase().includes(search.toLowerCase()) || j.jobTitle.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !filterStatus || j.status === filterStatus;
    const matchPriority = !filterPriority || j.priority === filterPriority;
    return matchSearch && matchStatus && matchPriority;
  });

  // Filtered pipeline for kanban columns
  const filteredPipeline = {};
  PIPELINE_STAGES.forEach((s) => {
    filteredPipeline[s] = (pipeline[s] || []).filter((j) => {
      const matchSearch = !search || j.company.toLowerCase().includes(search.toLowerCase()) || j.jobTitle.toLowerCase().includes(search.toLowerCase());
      const matchPriority = !filterPriority || j.priority === filterPriority;
      return matchSearch && matchPriority;
    });
  });

  // Setup list view columns configuration for DataTable
  const dataTableColumns = [
    {
      key: 'company',
      label: 'Company',
      sortable: true,
      render: (row) => (
        <div>
          <span className="fw-semibold text-color-primary">{row.company}</span>
          {row.industry && <span className="d-block text-color-muted small" style={{ fontSize: '0.72rem' }}>{row.industry}</span>}
        </div>
      )
    },
    {
      key: 'jobTitle',
      label: 'Job Title',
      sortable: true,
      render: (row) => (
        <div>
          <span className="text-color-primary">{row.jobTitle}</span>
          {row.location && <span className="d-block text-color-muted small" style={{ fontSize: '0.72rem' }}><i className="bi bi-geo-alt me-0.5"></i>{row.location}</span>}
        </div>
      )
    },
    {
      key: 'status',
      label: 'Stage',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      render: (row) => <PriorityBadge priority={row.priority} />
    },
    {
      key: 'salary',
      label: 'Salary',
      render: (row) => <span className="text-color-secondary small">{fmtSalary(row.salaryMin, row.salaryMax, row.salaryCurrency) || '—'}</span>
    },
    {
      key: 'platform',
      label: 'Platform',
      sortable: true,
      render: (row) => <span className="text-color-muted small">{row.platform || '—'}</span>
    },
    {
      key: 'appliedDate',
      label: 'Applied',
      sortable: true,
      render: (row) => <span className="text-color-muted small">{fmtDate(row.appliedDate)}</span>
    },
    {
      key: 'actions',
      label: 'Actions',
      headerStyle: { textAlign: 'right' },
      style: { textAlign: 'right' },
      render: (row) => (
        <div className="d-flex gap-1 justify-content-end align-items-center">
          <button className="btn btn-sm btn-outline-secondary p-1 border-0" title="Edit" onClick={() => openEdit(row)}>
            <i className="bi bi-pencil" style={{ fontSize: '0.8rem' }}></i>
          </button>
          
          <select
            className="form-select form-select-sm border-theme text-color-secondary p-1.5"
            value={row.status}
            onChange={(e) => handleStatusChange(row._id, e.target.value)}
            style={{ width: '100px', fontSize: '0.72rem', height: '28px' }}
          >
            {PIPELINE_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          
          <button className="btn btn-sm btn-outline-danger p-1 border-0" title="Delete" onClick={() => handleDelete(row._id)}>
            <i className="bi bi-trash" style={{ fontSize: '0.8rem' }}></i>
          </button>
        </div>
      )
    }
  ];

  // Header quick actions button nodes
  const headerActions = (
    <>
      <div className="btn-group border border-theme rounded-3 overflow-hidden p-0.5 bg-body-tertiary" style={{ height: '34px' }}>
        {[
          { v: 'kanban', icon: 'bi-kanban' },
          { v: 'list', icon: 'bi-list-ul' }
        ].map((btn) => (
          <button
            key={btn.v}
            type="button"
            className={`btn btn-sm px-2.5 py-0.5 border-0 d-flex align-items-center gap-1.5 ${view === btn.v ? 'bg-body border border-theme shadow-sm text-primary fw-semibold' : 'text-color-muted bg-transparent'}`}
            style={{ fontSize: '0.75rem', borderRadius: '4px' }}
            onClick={() => setView(btn.v)}
          >
            <i className={`bi ${btn.icon}`}></i>
            <span className="d-none d-sm-inline text-capitalize">{btn.v}</span>
          </button>
        ))}
      </div>
      
      <button 
        className="btn btn-sm btn-primary d-flex align-items-center gap-2" 
        onClick={openAdd}
      >
        <i className="bi bi-plus-lg"></i>
        <span>Add Application</span>
      </button>
    </>
  );

  return (
    <div>
      {/* Page Header */}
      <PageHeader 
        title="Job Tracker" 
        subtitle="Track every application through your hiring pipeline" 
        actions={headerActions}
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Job Tracker' }]}
      />

      {/* Stats Bar */}
      {stats && (
        <div className="row g-3 mb-4">
          {[
            { label: 'Total Tracked', value: stats.total, icon: 'bi-briefcase', color: 'var(--accent-color)' },
            { label: 'Interviews Scheduled', value: stats.interviews, icon: 'bi-people', color: '#a855f7' },
            { label: 'Offers Received', value: stats.offers, icon: 'bi-award', color: 'var(--bs-success)' },
            { label: 'Rejections Logged', value: stats.rejected, icon: 'bi-x-circle', color: '#6b7280' },
          ].map((item, i) => (
            <div key={i} className="col-6 col-md-3">
              <StatCard {...item} />
            </div>
          ))}
        </div>
      )}

      {/* Filters bar */}
      <div className="d-flex gap-2 mb-4 flex-wrap align-items-center">
        <div className="input-group input-group-sm flex-grow-1" style={{ maxWidth: '300px' }}>
          <span className="input-group-text bg-transparent border-theme text-color-muted">
            <i className="bi bi-search" style={{ fontSize: '0.8rem' }}></i>
          </span>
          <input
            type="text"
            className="form-control form-glass"
            placeholder="Search company or title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        
        <select
          className="form-select form-select-sm form-glass"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{ width: '130px', height: '31px' }}
        >
          <option value="">All Stages</option>
          {PIPELINE_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        
        <select
          className="form-select form-select-sm form-glass"
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          style={{ width: '120px', height: '31px' }}
        >
          <option value="">All Priorities</option>
          {PRIORITY_LEVELS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="d-flex flex-column align-items-center justify-content-center spinner-container py-5">
          <div className="career-spinner mb-3" />
          <p className="text-color-muted small">Loading applications...</p>
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState 
          icon="bi-briefcase" 
          title="No applications tracked yet" 
          message="Start tracking your job search by adding your very first application." 
          actionLabel="Add Application" 
          onAction={openAdd}
        />
      ) : view === 'kanban' ? (
        /* Kanban View */
        <div className="row g-4 pb-3" style={{ overflowX: 'auto', flexWrap: 'nowrap' }}>
          {KANBAN_GROUPS.map((group) => (
            <div key={group.label} className="col-auto d-flex gap-4">
              {group.stages.map((stage) => (
                <KanbanColumn
                  key={stage}
                  stage={stage}
                  jobs={filteredPipeline[stage] || []}
                  onEdit={openEdit}
                  onDelete={handleDelete}
                  onStatusChange={handleStatusChange}
                  stages={PIPELINE_STAGES}
                />
              ))}
            </div>
          ))}
        </div>
      ) : (
        /* List View (DataTable) */
        <DataTable
          columns={dataTableColumns}
          data={filteredJobs}
          loading={loading}
          rowsPerPage={10}
          defaultSortKey="appliedDate"
          defaultSortDirection="desc"
        />
      )}

      {/* Modal Dialog Form */}
      {showModal && (
        <JobFormModal
          job={editJob}
          onClose={() => { setShowModal(false); setEditJob(null); }}
          onSave={handleSave}
        />
      )}
    </div>
  );
};

export default Jobs;
