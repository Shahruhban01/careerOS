import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getResumes } from '../api/resumeApi.js';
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
  Wishlist:  { bg: 'rgba(99,102,241,0.12)',  border: 'rgba(99,102,241,0.35)',  text: '#818cf8' },
  Saved:     { bg: 'rgba(168,85,247,0.12)', border: 'rgba(168,85,247,0.35)', text: '#c084fc' },
  Applied:   { bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.35)', text: '#60a5fa' },
  Viewed:    { bg: 'rgba(14,165,233,0.12)', border: 'rgba(14,165,233,0.35)', text: '#38bdf8' },
  Callback:  { bg: 'rgba(20,184,166,0.12)', border: 'rgba(20,184,166,0.35)', text: '#2dd4bf' },
  OA:        { bg: 'rgba(234,179,8,0.12)',  border: 'rgba(234,179,8,0.35)',  text: '#facc15' },
  HR:        { bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.35)', text: '#fb923c' },
  Technical: { bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.35)',  text: '#f87171' },
  Manager:   { bg: 'rgba(236,72,153,0.12)', border: 'rgba(236,72,153,0.35)', text: '#f472b6' },
  Offer:     { bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.4)',  text: '#34d399' },
  Joined:    { bg: 'rgba(16,185,129,0.22)', border: 'rgba(16,185,129,0.5)',  text: '#10b981' },
  Rejected:  { bg: 'rgba(107,114,128,0.12)',border: 'rgba(107,114,128,0.3)', text: '#9ca3af' },
};

const PRIORITY_CONFIG = {
  Low:    { color: '#6b7280', icon: 'bi-arrow-down-circle'  },
  Medium: { color: '#f59e0b', icon: 'bi-dash-circle'        },
  High:   { color: '#ef4444', icon: 'bi-arrow-up-circle'    },
  Dream:  { color: '#a855f7', icon: 'bi-star-fill'          },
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

// ─── Toast ────────────────────────────────────────────────────────────────────
const Toast = ({ toast }) => {
  if (!toast) return null;
  const isErr = toast.type === 'error';
  return (
    <div className="position-fixed top-0 end-0 m-4" style={{ zIndex: 9999, animation: 'slideIn 0.3s ease' }}>
      <div
        className="d-flex align-items-center gap-2 px-4 py-3 rounded-3 shadow-lg"
        style={{
          background: isErr ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)',
          border: `1px solid ${isErr ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'}`,
          color: isErr ? '#fca5a5' : '#6ee7b7',
          backdropFilter: 'blur(20px)',
          minWidth: '260px',
        }}
      >
        <i className={`bi ${isErr ? 'bi-exclamation-circle' : 'bi-check-circle'} fs-5`}></i>
        <span style={{ fontSize: '0.9rem' }}>{toast.msg}</span>
      </div>
    </div>
  );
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

  const inputCls = 'form-control bg-transparent border-theme text-color-primary';
  const selectCls = 'form-select bg-transparent border-theme text-color-primary';
  const labelCls = 'form-label text-color-secondary small fw-semibold mb-1';

  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: 'bi-briefcase' },
    { id: 'details', label: 'Details', icon: 'bi-building' },
    { id: 'pipeline', label: 'Pipeline', icon: 'bi-kanban' },
    { id: 'notes', label: 'Notes', icon: 'bi-sticky' },
  ];

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
      style={{ zIndex: 1050, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="card glass-card w-100 mx-3"
        style={{ maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto', borderColor: 'rgba(99,102,241,0.3)' }}
      >
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div className="d-flex align-items-center gap-2">
            <div className="d-flex align-items-center justify-content-center rounded-3"
              style={{ width: '40px', height: '40px', background: 'rgba(99,102,241,0.15)', color: 'var(--accent-color)' }}>
              <i className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-plus-lg'} fs-5`}></i>
            </div>
            <div>
              <h5 className="fw-bold text-color-primary m-0">{isEdit ? 'Edit Application' : 'Add Application'}</h5>
              <p className="text-color-muted small m-0">{isEdit ? `${job.company} — ${job.jobTitle}` : 'Track a new job opportunity'}</p>
            </div>
          </div>
          <button className="btn text-color-muted" onClick={onClose}><i className="bi bi-x-lg"></i></button>
        </div>

        {/* Tabs */}
        <div className="d-flex gap-1 mb-4 p-1 rounded-3" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="btn btn-sm flex-grow-1 d-flex align-items-center justify-content-center gap-1"
              style={{
                borderRadius: '8px', fontSize: '0.8rem', border: 'none',
                background: activeTab === tab.id ? 'var(--accent-gradient)' : 'transparent',
                color: activeTab === tab.id ? 'white' : 'var(--text-secondary)',
                transition: 'all 0.2s',
              }}
              onClick={() => setActiveTab(tab.id)}
            >
              <i className={`bi ${tab.icon}`}></i>
              <span className="d-none d-sm-inline">{tab.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          {/* Tab: Basic */}
          {activeTab === 'basic' && (
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className={labelCls}>Company *</label>
                <input className={inputCls} placeholder="e.g. Google, Stripe, Notion" value={form.company} onChange={(e) => set('company', e.target.value)} required />
              </div>
              <div className="col-12 col-md-6">
                <label className={labelCls}>Job Title *</label>
                <input className={inputCls} placeholder="e.g. Senior Frontend Engineer" value={form.jobTitle} onChange={(e) => set('jobTitle', e.target.value)} required />
              </div>
              <div className="col-12 col-md-6">
                <label className={labelCls}>Location</label>
                <input className={inputCls} placeholder="e.g. Bangalore, Mumbai" value={form.location} onChange={(e) => set('location', e.target.value)} />
              </div>
              <div className="col-12 col-md-6">
                <label className={labelCls}>Work Type</label>
                <select className={selectCls} value={form.locationType} onChange={(e) => set('locationType', e.target.value)}>
                  {LOCATION_TYPES.map((t) => <option key={t} value={t}>{t || 'Select...'}</option>)}
                </select>
              </div>
              <div className="col-12 col-md-6">
                <label className={labelCls}>Platform</label>
                <input className={inputCls} list="platforms-list" placeholder="e.g. LinkedIn, Naukri" value={form.platform} onChange={(e) => set('platform', e.target.value)} />
                <datalist id="platforms-list">{PLATFORMS.map((p) => <option key={p} value={p} />)}</datalist>
              </div>
              <div className="col-12 col-md-6">
                <label className={labelCls}>Job URL</label>
                <input type="url" className={inputCls} placeholder="https://..." value={form.jobUrl} onChange={(e) => set('jobUrl', e.target.value)} />
              </div>
              <div className="col-12">
                <label className={labelCls}>Job Description</label>
                <textarea className={inputCls} rows="4" placeholder="Paste the job description here for reference..." value={form.description} onChange={(e) => set('description', e.target.value)} style={{ resize: 'vertical' }} />
              </div>
            </div>
          )}

          {/* Tab: Details */}
          {activeTab === 'details' && (
            <div className="row g-3">
              <div className="col-12 col-md-6">
                <label className={labelCls}>Industry</label>
                <input className={inputCls} placeholder="e.g. FinTech, EdTech, SaaS" value={form.industry} onChange={(e) => set('industry', e.target.value)} />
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
                <input className={inputCls} placeholder="e.g. 3-5 years, 2+ years" value={form.experienceRequired} onChange={(e) => set('experienceRequired', e.target.value)} />
              </div>
              <div className="col-12">
                <label className={labelCls}>Resume Used</label>
                <select className={selectCls} value={form.resumeUsed} onChange={(e) => set('resumeUsed', e.target.value)}>
                  <option value="" style={{ background: '#1a1a2e' }}>— None selected —</option>
                  {resumeList.map((r) => (
                    <option key={r._id} value={r._id} style={{ background: '#1a1a2e' }}>
                      {r.name}{r.isDefault ? ' ★ Default' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12">
                <label className={labelCls}>Tags (comma-separated)</label>
                <input className={inputCls} placeholder="e.g. react, node, remote-friendly" value={form.tags} onChange={(e) => set('tags', e.target.value)} />
              </div>
              <div className="col-12">
                <label className={labelCls}>Cover Letter</label>
                <textarea className={inputCls} rows="4" placeholder="Your cover letter text..." value={form.coverLetter} onChange={(e) => set('coverLetter', e.target.value)} style={{ resize: 'vertical' }} />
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
                    const c = STAGE_COLORS[s];
                    const active = form.status === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => set('status', s)}
                        className="btn btn-sm"
                        style={{
                          background: active ? c.bg : 'transparent',
                          border: `1px solid ${active ? c.border : 'rgba(255,255,255,0.1)'}`,
                          color: active ? c.text : 'var(--text-muted)',
                          borderRadius: '20px',
                          fontSize: '0.8rem',
                          transition: 'all 0.15s',
                        }}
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
                        className="btn btn-sm flex-grow-1"
                        style={{
                          background: active ? `${cfg.color}20` : 'transparent',
                          border: `1px solid ${active ? cfg.color : 'rgba(255,255,255,0.1)'}`,
                          color: active ? cfg.color : 'var(--text-muted)',
                          borderRadius: '10px',
                          fontSize: '0.8rem',
                          transition: 'all 0.15s',
                        }}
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
                rows="10"
                placeholder="Add any notes about this application — referral contacts, interview tips, follow-up dates..."
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
                style={{ resize: 'vertical' }}
              />
              <p className="text-color-muted small mt-2">
                <i className="bi bi-lightbulb me-1"></i>
                Tip: Note the recruiter name, their LinkedIn, and when you last contacted them.
              </p>
            </div>
          )}

          {/* Footer Actions */}
          <div className="d-flex justify-content-end gap-2 mt-4 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Cancel</button>
            <button
              type="submit"
              className="btn fw-semibold px-4"
              disabled={saving || !form.company.trim() || !form.jobTitle.trim()}
              style={{ background: 'var(--accent-gradient)', border: 'none', color: 'white', borderRadius: '10px' }}
            >
              {saving ? <span className="spinner-border spinner-border-sm me-2" /> : <i className="bi bi-check-lg me-2"></i>}
              {isEdit ? 'Save Changes' : 'Add Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Status Badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ status, sm }) => {
  const c = STAGE_COLORS[status] || STAGE_COLORS.Wishlist;
  return (
    <span style={{
      background: c.bg, border: `1px solid ${c.border}`, color: c.text,
      borderRadius: '20px', padding: sm ? '2px 8px' : '3px 10px', fontSize: sm ? '0.7rem' : '0.75rem',
      whiteSpace: 'nowrap',
    }}>
      {status}
    </span>
  );
};

// ─── Priority Badge ───────────────────────────────────────────────────────────
const PriorityBadge = ({ priority }) => {
  const c = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.Medium;
  return (
    <span style={{ color: c.color, fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
      <i className={`bi ${c.icon} me-1`}></i>{priority}
    </span>
  );
};

// ─── Job Card (Kanban) ────────────────────────────────────────────────────────
const KanbanCard = ({ job, onEdit, onDelete, onStatusChange, stages }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const salary = fmtSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const currentIdx = stages.indexOf(job.status);

  return (
    <div
      className="p-3 mb-2 rounded-3 position-relative"
      style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.07)',
        cursor: 'default',
        transition: 'border-color 0.2s',
      }}
      onMouseEnter={(e) => e.currentTarget.style.borderColor = 'rgba(99,102,241,0.3)'}
      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'}
    >
      {/* Card Menu */}
      <div className="position-absolute" style={{ top: '8px', right: '8px' }} ref={menuRef}>
        <button className="btn btn-sm text-color-muted p-0" style={{ width: '24px', height: '24px', lineHeight: 1 }}
          onClick={() => setMenuOpen(!menuOpen)}>
          <i className="bi bi-three-dots" style={{ fontSize: '0.8rem' }}></i>
        </button>
        {menuOpen && (
          <div className="position-absolute rounded-3 py-1 shadow-lg"
            style={{ right: 0, top: '28px', zIndex: 200, minWidth: '160px', background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.12)', backdropFilter: 'blur(20px)' }}>
            <button className="btn btn-sm w-100 text-start px-3 py-2 text-color-secondary d-flex gap-2 align-items-center" style={{ background: 'none', border: 'none', fontSize: '0.82rem', borderRadius: 0 }}
              onClick={() => { onEdit(job); setMenuOpen(false); }}>
              <i className="bi bi-pencil"></i>Edit
            </button>
            {currentIdx > 0 && (
              <button className="btn btn-sm w-100 text-start px-3 py-2 text-color-secondary d-flex gap-2 align-items-center" style={{ background: 'none', border: 'none', fontSize: '0.82rem', borderRadius: 0 }}
                onClick={() => { onStatusChange(job._id, stages[currentIdx - 1]); setMenuOpen(false); }}>
                <i className="bi bi-arrow-left"></i>Move Back
              </button>
            )}
            {currentIdx < stages.length - 1 && (
              <button className="btn btn-sm w-100 text-start px-3 py-2 text-color-secondary d-flex gap-2 align-items-center" style={{ background: 'none', border: 'none', fontSize: '0.82rem', borderRadius: 0 }}
                onClick={() => { onStatusChange(job._id, stages[currentIdx + 1]); setMenuOpen(false); }}>
                <i className="bi bi-arrow-right"></i>Move Forward
              </button>
            )}
            <hr className="my-1" style={{ borderColor: 'rgba(255,255,255,0.08)' }} />
            <button className="btn btn-sm w-100 text-start px-3 py-2 text-danger d-flex gap-2 align-items-center" style={{ background: 'none', border: 'none', fontSize: '0.82rem', borderRadius: 0 }}
              onClick={() => { onDelete(job._id); setMenuOpen(false); }}>
              <i className="bi bi-trash"></i>Delete
            </button>
          </div>
        )}
      </div>

      {/* Company + Title */}
      <div className="pe-4 mb-2">
        <div className="fw-semibold text-color-primary" style={{ fontSize: '0.88rem', lineHeight: 1.3 }}>{job.jobTitle}</div>
        <div className="text-color-secondary" style={{ fontSize: '0.8rem' }}>
          <i className="bi bi-building me-1"></i>{job.company}
          {job.location && <span className="ms-2 text-color-muted"><i className="bi bi-geo-alt me-1"></i>{job.location}</span>}
        </div>
      </div>

      {/* Salary */}
      {salary && <div className="text-color-muted mb-2" style={{ fontSize: '0.75rem' }}><i className="bi bi-cash me-1"></i>{salary}</div>}

      {/* Tags */}
      {job.tags?.length > 0 && (
        <div className="d-flex flex-wrap gap-1 mb-2">
          {job.tags.slice(0, 3).map((t, i) => (
            <span key={i} style={{ fontSize: '0.65rem', padding: '1px 6px', borderRadius: '20px', background: 'rgba(168,85,247,0.1)', color: '#c084fc', border: '1px solid rgba(168,85,247,0.2)' }}>#{t}</span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="d-flex justify-content-between align-items-center">
        <PriorityBadge priority={job.priority} />
        {job.appliedDate && <span className="text-color-muted" style={{ fontSize: '0.7rem' }}><i className="bi bi-send me-1"></i>{fmtDate(job.appliedDate)}</span>}
      </div>
    </div>
  );
};

// ─── Kanban Column ────────────────────────────────────────────────────────────
const KanbanColumn = ({ stage, jobs, onEdit, onDelete, onStatusChange, stages }) => {
  const c = STAGE_COLORS[stage];
  return (
    <div style={{ minWidth: '250px', maxWidth: '280px', flexShrink: 0 }}>
      {/* Column Header */}
      <div className="d-flex align-items-center justify-content-between mb-3 px-1">
        <div className="d-flex align-items-center gap-2">
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: c.text, boxShadow: `0 0 6px ${c.text}` }} />
          <span className="fw-semibold text-color-primary" style={{ fontSize: '0.875rem' }}>{stage}</span>
        </div>
        <span className="badge rounded-pill" style={{ background: c.bg, color: c.text, border: `1px solid ${c.border}`, fontSize: '0.72rem' }}>
          {jobs.length}
        </span>
      </div>
      {/* Cards */}
      <div style={{ minHeight: '60px' }}>
        {jobs.length === 0 ? (
          <div className="rounded-3 d-flex align-items-center justify-content-center" style={{ height: '60px', border: `1px dashed ${c.border}`, background: c.bg }}>
            <span className="text-color-muted" style={{ fontSize: '0.75rem' }}>No applications</span>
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

// ─── List Row ─────────────────────────────────────────────────────────────────
const ListRow = ({ job, onEdit, onDelete, onStatusChange }) => {
  const salary = fmtSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);

  return (
    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <td className="py-3 pe-3">
        <div className="fw-semibold text-color-primary" style={{ fontSize: '0.9rem' }}>{job.company}</div>
        <div className="text-color-muted" style={{ fontSize: '0.8rem' }}>{job.industry || job.companyType || '—'}</div>
      </td>
      <td className="py-3 pe-3">
        <div className="text-color-primary" style={{ fontSize: '0.875rem' }}>{job.jobTitle}</div>
        {job.location && <div className="text-color-muted small"><i className="bi bi-geo-alt me-1"></i>{job.location}</div>}
      </td>
      <td className="py-3 pe-3"><StatusBadge status={job.status} sm /></td>
      <td className="py-3 pe-3"><PriorityBadge priority={job.priority} /></td>
      <td className="py-3 pe-3 text-color-muted" style={{ fontSize: '0.8rem' }}>{salary || '—'}</td>
      <td className="py-3 pe-3 text-color-muted" style={{ fontSize: '0.8rem' }}>{job.platform || '—'}</td>
      <td className="py-3 pe-3 text-color-muted" style={{ fontSize: '0.8rem' }}>{fmtDate(job.appliedDate)}</td>
      <td className="py-3">
        <div className="d-flex gap-1">
          <button className="btn btn-sm text-color-muted p-1" title="Edit" onClick={() => onEdit(job)}>
            <i className="bi bi-pencil" style={{ fontSize: '0.8rem' }}></i>
          </button>
          <select
            className="form-select form-select-sm bg-transparent border-theme text-color-muted"
            value={job.status}
            onChange={(e) => onStatusChange(job._id, e.target.value)}
            style={{ width: '90px', fontSize: '0.72rem', borderColor: 'rgba(255,255,255,0.12)', padding: '2px 6px' }}
          >
            {PIPELINE_STAGES.map((s) => <option key={s} value={s} style={{ background: '#1a1a2e' }}>{s}</option>)}
          </select>
          <button className="btn btn-sm text-danger p-1" title="Delete" onClick={() => onDelete(job._id)}>
            <i className="bi bi-trash" style={{ fontSize: '0.8rem' }}></i>
          </button>
        </div>
      </td>
    </tr>
  );
};

// ─── Stats Bar ────────────────────────────────────────────────────────────────
const StatsBar = ({ stats }) => {
  if (!stats) return null;
  const items = [
    { label: 'Total', value: stats.total, icon: 'bi-briefcase', color: '#6366f1' },
    { label: 'Interviews', value: stats.interviews, icon: 'bi-people', color: '#a855f7' },
    { label: 'Offers', value: stats.offers, icon: 'bi-trophy', color: '#10b981' },
    { label: 'Rejected', value: stats.rejected, icon: 'bi-x-circle', color: '#ef4444' },
  ];
  return (
    <div className="row g-3 mb-4">
      {items.map((item, i) => (
        <div key={i} className="col-6 col-sm-3">
          <div className="card glass-card py-3 px-3 d-flex flex-row align-items-center gap-3">
            <div className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
              style={{ width: '40px', height: '40px', background: `${item.color}15`, color: item.color }}>
              <i className={`bi ${item.icon} fs-5`}></i>
            </div>
            <div>
              <div className="text-color-muted" style={{ fontSize: '0.75rem' }}>{item.label}</div>
              <div className="fw-bold fs-4 text-color-primary lh-1">{item.value ?? 0}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const Jobs = () => {
  const [jobs, setJobs] = useState([]);
  const [pipeline, setPipeline] = useState({});
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('kanban'); // 'kanban' | 'list'
  const [showModal, setShowModal] = useState(false);
  const [editJob, setEditJob] = useState(null);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      const [jobsData, statsData] = await Promise.all([getJobs(), getJobStats()]);
      setJobs(jobsData.data.jobs || []);
      setPipeline(jobsData.data.pipeline || {});
      setStats(statsData.data);
    } catch {
      showToast('Failed to load applications', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleSave = async (data) => {
    try {
      if (editJob?._id) {
        const res = await updateJob(editJob._id, data);
        setJobs((prev) => prev.map((j) => j._id === editJob._id ? res.data.job : j));
        showToast('Application updated');
      } else {
        const res = await createJob(data);
        setJobs((prev) => [res.data.job, ...prev]);
        showToast(`Added: ${res.data.job.company} — ${res.data.job.jobTitle}`);
      }
      setShowModal(false);
      setEditJob(null);
      fetchAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await deleteJob(id);
      setJobs((prev) => prev.filter((j) => j._id !== id));
      fetchAll();
      showToast('Application deleted');
    } catch {
      showToast('Failed to delete', 'error');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await updateJobStatus(id, status);
      setJobs((prev) => prev.map((j) => j._id === id ? res.data.job : j));
      fetchAll();
      showToast(`Moved to ${status}`);
    } catch {
      showToast('Failed to update status', 'error');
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

  // Filtered pipeline for kanban
  const filteredPipeline = {};
  PIPELINE_STAGES.forEach((s) => {
    filteredPipeline[s] = (pipeline[s] || []).filter((j) => {
      const matchSearch = !search || j.company.toLowerCase().includes(search.toLowerCase()) || j.jobTitle.toLowerCase().includes(search.toLowerCase());
      const matchPriority = !filterPriority || j.priority === filterPriority;
      return matchSearch && matchPriority;
    });
  });

  return (
    <div>
      <Toast toast={toast} />

      {/* Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
        <div>
          <h1 className="fw-bold text-gradient m-0">Job Tracker</h1>
          <p className="text-color-secondary mb-0">Track every application through your hiring pipeline</p>
        </div>
        <div className="d-flex gap-2">
          {/* View Toggle */}
          <div className="d-flex rounded-3 overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.12)' }}>
            {[['kanban', 'bi-kanban'], ['list', 'bi-list-ul']].map(([v, icon]) => (
              <button
                key={v}
                className="btn btn-sm px-3"
                style={{
                  background: view === v ? 'var(--accent-gradient)' : 'transparent',
                  color: view === v ? 'white' : 'var(--text-muted)',
                  border: 'none',
                  borderRadius: 0,
                }}
                onClick={() => setView(v)}
              >
                <i className={`bi ${icon} me-1`}></i>
                <span className="d-none d-sm-inline text-capitalize">{v}</span>
              </button>
            ))}
          </div>
          <button
            className="btn fw-semibold d-flex align-items-center gap-2"
            onClick={openAdd}
            style={{ background: 'var(--accent-gradient)', border: 'none', color: 'white', borderRadius: '10px' }}
          >
            <i className="bi bi-plus-lg"></i>
            <span className="d-none d-sm-inline">Add Application</span>
          </button>
        </div>
      </div>

      {/* Stats */}
      <StatsBar stats={stats} />

      {/* Filters */}
      <div className="d-flex gap-2 mb-4 flex-wrap">
        <div className="position-relative flex-grow-1" style={{ minWidth: '180px', maxWidth: '300px' }}>
          <i className="bi bi-search position-absolute text-color-muted" style={{ left: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.85rem' }}></i>
          <input
            type="text"
            className="form-control bg-transparent border-theme text-color-primary ps-5"
            placeholder="Search company or title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ '--bs-border-color': 'rgba(255,255,255,0.15)' }}
          />
        </div>
        <select
          className="form-select bg-transparent border-theme text-color-secondary"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{ maxWidth: '150px', borderColor: 'rgba(255,255,255,0.15)' }}
        >
          <option value="" style={{ background: '#1a1a2e' }}>All Stages</option>
          {PIPELINE_STAGES.map((s) => <option key={s} value={s} style={{ background: '#1a1a2e' }}>{s}</option>)}
        </select>
        <select
          className="form-select bg-transparent border-theme text-color-secondary"
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          style={{ maxWidth: '130px', borderColor: 'rgba(255,255,255,0.15)' }}
        >
          <option value="" style={{ background: '#1a1a2e' }}>All Priority</option>
          {PRIORITY_LEVELS.map((p) => <option key={p} value={p} style={{ background: '#1a1a2e' }}>{p}</option>)}
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border" style={{ color: 'var(--accent-color)', width: '2.5rem', height: '2.5rem' }} role="status"></div>
          <p className="text-color-muted mt-3 small">Loading your applications...</p>
        </div>
      ) : jobs.length === 0 ? (
        <div className="card glass-card text-center py-5">
          <i className="bi bi-briefcase fs-1 text-color-muted d-block mb-3"></i>
          <h5 className="text-color-secondary fw-semibold">No applications yet</h5>
          <p className="text-color-muted small mb-4">Start tracking your job hunt. Add your first application to begin.</p>
          <button
            className="btn fw-semibold mx-auto"
            style={{ background: 'var(--accent-gradient)', border: 'none', color: 'white', borderRadius: '10px', width: 'fit-content', padding: '10px 28px' }}
            onClick={openAdd}
          >
            <i className="bi bi-plus-lg me-2"></i>Add Your First Application
          </button>
        </div>
      ) : view === 'kanban' ? (
        /* ── KANBAN VIEW ── */
        <div>
          {KANBAN_GROUPS.map((group) => (
            <div key={group.label} className="mb-5">
              <div className="d-flex align-items-center gap-3 mb-3">
                <h6 className="text-color-muted fw-semibold text-uppercase m-0" style={{ fontSize: '0.75rem', letterSpacing: '0.1em' }}>{group.label}</h6>
                <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }}></div>
                <span className="text-color-muted" style={{ fontSize: '0.75rem' }}>
                  {group.stages.reduce((s, st) => s + (filteredPipeline[st]?.length || 0), 0)} total
                </span>
              </div>
              <div className="d-flex gap-4 pb-2" style={{ overflowX: 'auto', scrollbarWidth: 'thin' }}>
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
            </div>
          ))}
        </div>
      ) : (
        /* ── LIST VIEW ── */
        <div className="card glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="w-100" style={{ borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  {['Company', 'Job Title', 'Stage', 'Priority', 'Salary', 'Platform', 'Applied', 'Actions'].map((h) => (
                    <th key={h} className="text-color-muted fw-semibold px-3 py-3" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap', textAlign: 'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredJobs.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-5 text-color-muted">No applications match your filters.</td>
                  </tr>
                ) : (
                  filteredJobs.map((job) => (
                    <ListRow key={job._id} job={job} onEdit={openEdit} onDelete={handleDelete} onStatusChange={handleStatusChange} />
                  ))
                )}
              </tbody>
            </table>
          </div>
          {filteredJobs.length > 0 && (
            <div className="d-flex justify-content-between align-items-center px-4 py-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <span className="text-color-muted small">{filteredJobs.length} application{filteredJobs.length !== 1 ? 's' : ''}</span>
              <button className="btn btn-sm btn-link text-color-muted text-decoration-none" onClick={openAdd}>
                <i className="bi bi-plus me-1"></i>Add Application
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <JobFormModal
          job={editJob}
          onClose={() => { setShowModal(false); setEditJob(null); }}
          onSave={handleSave}
        />
      )}

      <style>{`
        @keyframes slideIn { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        .border-theme { border-color: rgba(255,255,255,0.15) !important; }
      `}</style>
    </div>
  );
};

export default Jobs;
