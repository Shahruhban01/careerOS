import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  uploadResume,
  getResumes,
  updateResume,
  deleteResume,
  analyzeResume,
  getDownloadUrl,
} from '../api/resumeApi.js';
import { useAuthStore } from '../api/authStore.js';

// ─── Helpers ────────────────────────────────────────────────────────────────
const formatFileSize = (bytes) => {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const getFileIcon = (mimetype) => {
  if (!mimetype) return 'bi-file-earmark';
  if (mimetype.includes('pdf')) return 'bi-file-earmark-pdf-fill';
  return 'bi-file-earmark-word-fill';
};

const getFileColor = (mimetype) => {
  if (!mimetype) return '#6366f1';
  if (mimetype.includes('pdf')) return '#ef4444';
  return '#3b82f6';
};

const getScoreBadge = (score) => {
  if (score === null || score === undefined) return { label: 'Not analyzed', cls: 'bg-secondary' };
  if (score >= 80) return { label: `${score}/100`, cls: 'bg-success' };
  if (score >= 60) return { label: `${score}/100`, cls: 'bg-warning text-dark' };
  return { label: `${score}/100`, cls: 'bg-danger' };
};

// ─── Upload Zone ─────────────────────────────────────────────────────────────
const UploadZone = ({ onUpload, uploading }) => {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [name, setName] = useState('');
  const [tags, setTags] = useState('');
  const fileInputRef = useRef(null);

  const handleFile = (file) => {
    if (!file) return;
    setSelectedFile(file);
    setName(file.name.replace(/\.[^.]+$/, ''));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleSubmit = async () => {
    if (!selectedFile) return;
    await onUpload(selectedFile, name, tags);
    setSelectedFile(null);
    setName('');
    setTags('');
  };

  return (
    <div className="card glass-card mb-4">
      <div className="d-flex align-items-center gap-2 mb-3">
        <div
          className="d-flex align-items-center justify-content-center rounded-3"
          style={{ width: '40px', height: '40px', background: 'rgba(99,102,241,0.15)', color: 'var(--accent-color)' }}
        >
          <i className="bi bi-cloud-upload-fill fs-5"></i>
        </div>
        <div>
          <h5 className="fw-bold text-color-primary m-0">Upload Resume</h5>
          <p className="text-color-muted small m-0">PDF, DOC, DOCX up to 5MB</p>
        </div>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !selectedFile && fileInputRef.current?.click()}
        className="d-flex flex-column align-items-center justify-content-center rounded-3 border-2 mb-3 position-relative"
        style={{
          minHeight: '140px',
          border: `2px dashed ${dragOver ? 'var(--accent-color)' : 'rgba(255,255,255,0.15)'}`,
          background: dragOver ? 'rgba(99,102,241,0.08)' : 'rgba(255,255,255,0.02)',
          cursor: selectedFile ? 'default' : 'pointer',
          transition: 'all 0.2s ease',
        }}
      >
        {selectedFile ? (
          <div className="d-flex align-items-center gap-3 px-4 py-2 w-100">
            <i
              className={`bi ${getFileIcon(selectedFile.type)} fs-2`}
              style={{ color: getFileColor(selectedFile.type) }}
            ></i>
            <div className="flex-grow-1 overflow-hidden">
              <div className="text-color-primary fw-semibold text-truncate">{selectedFile.name}</div>
              <div className="text-color-muted small">{formatFileSize(selectedFile.size)}</div>
            </div>
            <button
              className="btn btn-sm btn-outline-danger rounded-circle"
              onClick={(e) => { e.stopPropagation(); setSelectedFile(null); setName(''); }}
              style={{ width: '32px', height: '32px', padding: 0 }}
            >
              <i className="bi bi-x"></i>
            </button>
          </div>
        ) : (
          <div className="text-center py-3">
            <i className="bi bi-cloud-arrow-up fs-1 text-color-muted mb-2 d-block"></i>
            <p className="text-color-secondary mb-1 fw-medium">Drag & drop your resume here</p>
            <p className="text-color-muted small mb-0">or click to browse</p>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx"
          className="d-none"
          onChange={(e) => handleFile(e.target.files[0])}
        />
      </div>

      {selectedFile && (
        <div className="row g-3">
          <div className="col-12 col-md-5">
            <label className="form-label text-color-secondary small fw-semibold">Resume Name</label>
            <input
              type="text"
              className="form-control bg-transparent border-theme text-color-primary"
              placeholder="e.g. Google SWE Resume"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={{ '--bs-border-color': 'rgba(255,255,255,0.15)' }}
            />
          </div>
          <div className="col-12 col-md-5">
            <label className="form-label text-color-secondary small fw-semibold">Tags (comma-separated)</label>
            <input
              type="text"
              className="form-control bg-transparent border-theme text-color-primary"
              placeholder="e.g. tech, backend, 2024"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              style={{ '--bs-border-color': 'rgba(255,255,255,0.15)' }}
            />
          </div>
          <div className="col-12 col-md-2 d-flex align-items-end">
            <button
              className="btn w-100 fw-semibold"
              onClick={handleSubmit}
              disabled={uploading || !name.trim()}
              style={{
                background: 'var(--accent-gradient)',
                border: 'none',
                color: 'white',
                borderRadius: '10px',
                height: '38px',
              }}
            >
              {uploading ? (
                <span className="spinner-border spinner-border-sm" role="status"></span>
              ) : (
                <><i className="bi bi-upload me-1"></i>Upload</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── AI Analysis Panel ────────────────────────────────────────────────────────
const AiAnalysisPanel = ({ resume, onClose }) => {
  if (!resume) return null;
  const score = resume.aiScore;
  const scorePct = score ?? 0;

  const strokeDasharray = 2 * Math.PI * 40;
  const strokeDashoffset = strokeDasharray * (1 - scorePct / 100);
  const scoreColor = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <div
      className="card glass-card"
      style={{ borderColor: 'rgba(99,102,241,0.3)', borderWidth: '1px', borderStyle: 'solid' }}
    >
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div className="d-flex align-items-center gap-2">
          <div
            className="d-flex align-items-center justify-content-center rounded-3"
            style={{ width: '36px', height: '36px', background: 'rgba(99,102,241,0.15)', color: 'var(--accent-color)' }}
          >
            <i className="bi bi-stars"></i>
          </div>
          <div>
            <h6 className="fw-bold text-color-primary m-0">AI Analysis</h6>
            <p className="text-color-muted small m-0">{resume.name}</p>
          </div>
        </div>
        <button className="btn btn-sm text-color-muted" onClick={onClose}>
          <i className="bi bi-x-lg"></i>
        </button>
      </div>

      {score !== null && score !== undefined ? (
        <>
          {/* Score Ring */}
          <div className="d-flex align-items-center gap-4 mb-4 p-3 rounded-3" style={{ background: 'rgba(255,255,255,0.03)' }}>
            <svg width="100" height="100" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="10" />
              <circle
                cx="50" cy="50" r="40" fill="none"
                stroke={scoreColor}
                strokeWidth="10"
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 1s ease' }}
              />
            </svg>
            <div>
              <div className="fs-1 fw-bold" style={{ color: scoreColor }}>{score}</div>
              <div className="text-color-muted small">ATS Score / 100</div>
              <div className="text-color-secondary small mt-1">
                {score >= 80 ? '🎉 Excellent!' : score >= 60 ? '👍 Good — room to improve' : '⚠️ Needs work'}
              </div>
            </div>
          </div>

          {/* Review */}
          {resume.aiReview && (
            <div className="mb-3">
              <h6 className="text-color-secondary small fw-bold mb-2 text-uppercase letter-spacing-1">Overall Assessment</h6>
              <p className="text-color-primary small lh-base" style={{ lineHeight: '1.7' }}>{resume.aiReview}</p>
            </div>
          )}

          {/* Suggestions */}
          {resume.aiSuggestions?.length > 0 && (
            <div className="mb-3">
              <h6 className="text-color-secondary small fw-bold mb-2 text-uppercase">Suggestions</h6>
              <ul className="list-unstyled d-flex flex-column gap-2">
                {resume.aiSuggestions.map((s, i) => (
                  <li key={i} className="d-flex align-items-start gap-2">
                    <i className="bi bi-lightbulb-fill text-warning mt-1" style={{ fontSize: '0.75rem' }}></i>
                    <span className="text-color-secondary small">{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Keywords & Skills */}
          <div className="row g-3">
            {resume.atsKeywords?.length > 0 && (
              <div className="col-12">
                <h6 className="text-color-secondary small fw-bold mb-2 text-uppercase">ATS Keywords</h6>
                <div className="d-flex flex-wrap gap-2">
                  {resume.atsKeywords.map((kw, i) => (
                    <span key={i} className="badge" style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--accent-color)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '20px', padding: '4px 10px' }}>
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {resume.extractedSkills?.length > 0 && (
              <div className="col-12">
                <h6 className="text-color-secondary small fw-bold mb-2 text-uppercase">Detected Skills</h6>
                <div className="d-flex flex-wrap gap-2">
                  {resume.extractedSkills.map((sk, i) => (
                    <span key={i} className="badge" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '20px', padding: '4px 10px' }}>
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {resume.lastAiAnalysis && (
            <p className="text-color-muted small mt-3 mb-0">
              <i className="bi bi-clock me-1"></i>
              Last analyzed: {formatDate(resume.lastAiAnalysis)}
            </p>
          )}
        </>
      ) : (
        <div className="text-center py-4">
          <i className="bi bi-robot fs-1 text-color-muted d-block mb-3"></i>
          <p className="text-color-secondary">No AI analysis yet.</p>
          <p className="text-color-muted small">Click "Analyze" on any resume card to get your ATS score, suggestions, and keyword recommendations.</p>
        </div>
      )}
    </div>
  );
};

// ─── Resume Card ──────────────────────────────────────────────────────────────
const ResumeCard = ({ resume, isSelected, onSelect, onRename, onDelete, onAnalyze, onSetDefault, analyzing, accessToken }) => {
  const [showMenu, setShowMenu] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState(resume.name);
  const menuRef = useRef(null);

  // Close menu on outside click
  useEffect(() => {
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const scoreBadge = getScoreBadge(resume.aiScore);

  const handleNameSave = () => {
    if (nameVal.trim() && nameVal !== resume.name) onRename(resume._id, nameVal.trim());
    setEditingName(false);
  };

  const handleDownload = () => {
    const url = getDownloadUrl(resume._id);
    const token = accessToken;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.blob())
      .then((blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = resume.originalName || resume.name;
        a.click();
        URL.revokeObjectURL(a.href);
      });
  };

  return (
    <div
      className={`glass-panel border-theme p-3 rounded-3 position-relative`}
      style={{
        cursor: 'pointer',
        border: isSelected ? '1.5px solid var(--accent-color)' : '1px solid rgba(255,255,255,0.08)',
        transition: 'all 0.2s ease',
        background: isSelected ? 'rgba(99,102,241,0.05)' : 'rgba(255,255,255,0.02)',
      }}
      onClick={() => onSelect(resume)}
    >
      {/* Default Badge */}
      {resume.isDefault && (
        <span
          className="position-absolute badge"
          style={{
            top: '10px',
            right: '40px',
            background: 'rgba(16,185,129,0.15)',
            color: '#10b981',
            border: '1px solid rgba(16,185,129,0.3)',
            borderRadius: '20px',
            fontSize: '0.7rem',
          }}
        >
          <i className="bi bi-star-fill me-1"></i>Default
        </span>
      )}

      {/* Menu Button */}
      <div className="position-absolute" style={{ top: '8px', right: '8px' }} ref={menuRef}>
        <button
          className="btn btn-sm text-color-muted p-1"
          onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
          style={{ lineHeight: 1, width: '28px', height: '28px' }}
        >
          <i className="bi bi-three-dots-vertical"></i>
        </button>
        {showMenu && (
          <div
            className="position-absolute rounded-3 py-1 shadow-lg"
            style={{
              right: 0,
              top: '32px',
              zIndex: 100,
              minWidth: '170px',
              background: 'var(--bg-card)',
              border: '1px solid rgba(255,255,255,0.12)',
              backdropFilter: 'blur(20px)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {[
              { icon: 'bi-pencil', label: 'Rename', action: () => { setEditingName(true); setShowMenu(false); } },
              { icon: 'bi-star', label: resume.isDefault ? 'Remove Default' : 'Set as Default', action: () => { onSetDefault(resume._id, !resume.isDefault); setShowMenu(false); } },
              { icon: 'bi-stars', label: 'AI Analyze', action: () => { onAnalyze(resume._id); setShowMenu(false); } },
              { icon: 'bi-download', label: 'Download', action: () => { handleDownload(); setShowMenu(false); } },
              { icon: 'bi-trash', label: 'Delete', action: () => { onDelete(resume._id); setShowMenu(false); }, danger: true },
            ].map((item, i) => (
              <button
                key={i}
                className={`btn btn-sm w-100 text-start px-3 py-2 d-flex align-items-center gap-2 ${item.danger ? 'text-danger' : 'text-color-secondary'}`}
                style={{ borderRadius: 0, fontSize: '0.875rem', background: 'none', border: 'none' }}
                onClick={item.action}
              >
                <i className={`bi ${item.icon}`}></i>
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* File Icon */}
      <div className="d-flex align-items-center gap-3 mb-3 pe-5">
        <div
          className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
          style={{
            width: '52px',
            height: '52px',
            background: `${getFileColor(resume.mimetype)}15`,
            color: getFileColor(resume.mimetype),
          }}
        >
          <i className={`bi ${getFileIcon(resume.mimetype)} fs-3`}></i>
        </div>
        <div className="flex-grow-1 overflow-hidden">
          {editingName ? (
            <input
              type="text"
              className="form-control form-control-sm bg-transparent border-theme text-color-primary"
              value={nameVal}
              autoFocus
              onChange={(e) => setNameVal(e.target.value)}
              onBlur={handleNameSave}
              onKeyDown={(e) => { if (e.key === 'Enter') handleNameSave(); if (e.key === 'Escape') { setNameVal(resume.name); setEditingName(false); } }}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="text-color-primary fw-semibold text-truncate" style={{ fontSize: '0.95rem' }}>
              {resume.name}
            </div>
          )}
          <div className="text-color-muted small text-truncate">{resume.originalName}</div>
        </div>
      </div>

      {/* Meta Info */}
      <div className="d-flex flex-wrap gap-2 align-items-center">
        <span className="text-color-muted" style={{ fontSize: '0.75rem' }}>
          <i className="bi bi-calendar3 me-1"></i>{formatDate(resume.createdAt)}
        </span>
        <span className="text-color-muted" style={{ fontSize: '0.75rem' }}>
          <i className="bi bi-hdd me-1"></i>{formatFileSize(resume.size)}
        </span>
        <span className="text-color-muted" style={{ fontSize: '0.75rem' }}>
          <i className="bi bi-layers me-1"></i>v{resume.version}
        </span>
      </div>

      {/* Tags */}
      {resume.tags?.length > 0 && (
        <div className="d-flex flex-wrap gap-1 mt-2">
          {resume.tags.map((tag, i) => (
            <span
              key={i}
              style={{
                fontSize: '0.7rem',
                padding: '2px 8px',
                borderRadius: '20px',
                background: 'rgba(168,85,247,0.12)',
                color: '#a855f7',
                border: '1px solid rgba(168,85,247,0.25)',
              }}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* ATS Score */}
      <div className="d-flex align-items-center justify-content-between mt-3 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <span className={`badge ${scoreBadge.cls}`} style={{ fontSize: '0.75rem' }}>
          <i className="bi bi-robot me-1"></i>{scoreBadge.label}
        </span>
        {analyzing ? (
          <span className="text-color-muted small">
            <span className="spinner-border spinner-border-sm me-1" style={{ width: '12px', height: '12px' }}></span>
            Analyzing...
          </span>
        ) : (
          <button
            className="btn btn-sm text-color-muted p-0"
            onClick={(e) => { e.stopPropagation(); onAnalyze(resume._id); }}
            style={{ fontSize: '0.75rem' }}
            title="Run AI Analysis"
          >
            <i className="bi bi-stars me-1"></i>
            {resume.aiScore !== null && resume.aiScore !== undefined ? 'Re-analyze' : 'Analyze'}
          </button>
        )}
      </div>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const Resumes = () => {
  const { accessToken } = useAuthStore();
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [selectedResume, setSelectedResume] = useState(null);
  const [toast, setToast] = useState(null);
  const [filterTag, setFilterTag] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchResumes = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getResumes();
      setResumes(data.data.resumes || []);
    } catch {
      showToast('Failed to load resumes', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const handleUpload = async (file, name, tags) => {
    try {
      setUploading(true);
      const data = await uploadResume(file, name, tags);
      setResumes((prev) => [data.data.resume, ...prev]);
      showToast(`"${data.data.resume.name}" uploaded successfully!`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleRename = async (id, newName) => {
    try {
      const data = await updateResume(id, { name: newName });
      setResumes((prev) => prev.map((r) => (r._id === id ? data.data.resume : r)));
      if (selectedResume?._id === id) setSelectedResume(data.data.resume);
      showToast('Resume renamed');
    } catch {
      showToast('Failed to rename', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this resume? This cannot be undone.')) return;
    try {
      await deleteResume(id);
      setResumes((prev) => prev.filter((r) => r._id !== id));
      if (selectedResume?._id === id) setSelectedResume(null);
      showToast('Resume deleted');
    } catch {
      showToast('Failed to delete', 'error');
    }
  };

  const handleAnalyze = async (id) => {
    try {
      setAnalyzingId(id);
      const data = await analyzeResume(id);
      const updated = data.data.resume;
      setResumes((prev) => prev.map((r) => (r._id === id ? updated : r)));
      setSelectedResume(updated);
      showToast(`AI analysis complete! Score: ${updated.aiScore}/100`);
    } catch (err) {
      showToast(err.response?.data?.message || 'AI analysis failed', 'error');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleSetDefault = async (id, isDefault) => {
    try {
      const data = await updateResume(id, { isDefault });
      setResumes((prev) =>
        prev.map((r) =>
          r._id === id
            ? data.data.resume
            : isDefault
            ? { ...r, isDefault: false }
            : r
        )
      );
      showToast(isDefault ? 'Default resume set' : 'Default removed');
    } catch {
      showToast('Failed to update', 'error');
    }
  };

  // Get all unique tags
  const allTags = [...new Set(resumes.flatMap((r) => r.tags || []))];

  // Filter resumes
  const filtered = resumes.filter((r) => {
    const matchTag = !filterTag || r.tags?.includes(filterTag);
    const matchSearch = !searchTerm || r.name.toLowerCase().includes(searchTerm.toLowerCase()) || r.originalName?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchTag && matchSearch;
  });

  // Stats
  const analyzed = resumes.filter((r) => r.aiScore !== null && r.aiScore !== undefined);
  const avgScore = analyzed.length > 0 ? Math.round(analyzed.reduce((s, r) => s + r.aiScore, 0) / analyzed.length) : null;

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div
          className="position-fixed top-0 end-0 m-4 alert shadow-lg"
          style={{
            zIndex: 9999,
            minWidth: '280px',
            background: toast.type === 'error' ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)',
            border: `1px solid ${toast.type === 'error' ? 'rgba(239,68,68,0.4)' : 'rgba(16,185,129,0.4)'}`,
            color: toast.type === 'error' ? '#fca5a5' : '#6ee7b7',
            borderRadius: '12px',
            backdropFilter: 'blur(20px)',
            animation: 'slideIn 0.3s ease',
          }}
        >
          <i className={`bi ${toast.type === 'error' ? 'bi-exclamation-circle' : 'bi-check-circle'} me-2`}></i>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
        <div>
          <h1 className="fw-bold text-gradient m-0">Resume Vault</h1>
          <p className="text-color-secondary mb-0">Manage, version, and AI-analyze your resumes</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          {avgScore !== null && (
            <span className="badge glass-panel border-theme px-3 py-2 text-color-primary">
              <i className="bi bi-robot me-1"></i>Avg ATS: {avgScore}/100
            </span>
          )}
          <span className="badge glass-panel border-theme px-3 py-2 text-color-primary">
            <i className="bi bi-files me-1"></i>{resumes.length} Resume{resumes.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Stats Row */}
      {resumes.length > 0 && (
        <div className="row g-3 mb-4">
          {[
            { label: 'Total Resumes', value: resumes.length, icon: 'bi-files', color: '#6366f1' },
            { label: 'Analyzed', value: analyzed.length, icon: 'bi-robot', color: '#a855f7' },
            { label: 'Avg ATS Score', value: avgScore !== null ? `${avgScore}/100` : '—', icon: 'bi-graph-up', color: '#10b981' },
            { label: 'Default Resume', value: resumes.find((r) => r.isDefault)?.name?.substring(0, 12) + (resumes.find((r) => r.isDefault)?.name?.length > 12 ? '…' : '') || 'Not Set', icon: 'bi-star-fill', color: '#f59e0b' },
          ].map((stat, i) => (
            <div key={i} className="col-6 col-xl-3">
              <div className="card glass-card py-3 px-4 d-flex flex-row align-items-center gap-3">
                <div
                  className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                  style={{ width: '44px', height: '44px', background: `${stat.color}15`, color: stat.color }}
                >
                  <i className={`bi ${stat.icon} fs-5`}></i>
                </div>
                <div>
                  <div className="text-color-muted small">{stat.label}</div>
                  <div className="text-color-primary fw-bold">{stat.value}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Zone */}
      <UploadZone onUpload={handleUpload} uploading={uploading} />

      {/* Main Content */}
      <div className="row g-4">
        {/* Resume List */}
        <div className={selectedResume ? 'col-12 col-lg-7' : 'col-12'}>
          {/* Search & Filter */}
          {resumes.length > 0 && (
            <div className="d-flex gap-3 mb-3 flex-wrap">
              <div className="flex-grow-1 position-relative" style={{ minWidth: '200px' }}>
                <i className="bi bi-search position-absolute text-color-muted" style={{ left: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.875rem' }}></i>
                <input
                  type="text"
                  className="form-control bg-transparent border-theme text-color-primary ps-5"
                  placeholder="Search resumes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ '--bs-border-color': 'rgba(255,255,255,0.15)' }}
                />
              </div>
              {allTags.length > 0 && (
                <div className="d-flex gap-2 align-items-center flex-wrap">
                  <button
                    className={`btn btn-sm ${!filterTag ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setFilterTag('')}
                    style={{ borderRadius: '20px', fontSize: '0.8rem' }}
                  >
                    All
                  </button>
                  {allTags.map((tag) => (
                    <button
                      key={tag}
                      className={`btn btn-sm ${filterTag === tag ? 'btn-primary' : 'btn-outline-secondary'}`}
                      onClick={() => setFilterTag(filterTag === tag ? '' : tag)}
                      style={{ borderRadius: '20px', fontSize: '0.8rem' }}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Resume Cards Grid */}
          {loading ? (
            <div className="d-flex justify-content-center align-items-center py-5">
              <div className="text-center">
                <div className="spinner-border" role="status" style={{ color: 'var(--accent-color)', width: '2.5rem', height: '2.5rem' }}></div>
                <p className="text-color-muted mt-3 small">Loading your resumes...</p>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="card glass-card text-center py-5">
              <i className="bi bi-file-earmark-person-fill fs-1 text-color-muted d-block mb-3"></i>
              <h5 className="text-color-secondary fw-semibold">
                {resumes.length === 0 ? 'No resumes yet' : 'No resumes match your search'}
              </h5>
              <p className="text-color-muted small">
                {resumes.length === 0
                  ? 'Upload your first resume above to get started with AI-powered ATS analysis.'
                  : 'Try a different search term or tag filter.'}
              </p>
            </div>
          ) : (
            <div className={`d-grid gap-3`} style={{ gridTemplateColumns: selectedResume ? '1fr' : 'repeat(auto-fill, minmax(300px, 1fr))', display: 'grid' }}>
              {filtered.map((resume) => (
                <ResumeCard
                  key={resume._id}
                  resume={resume}
                  isSelected={selectedResume?._id === resume._id}
                  onSelect={(r) => setSelectedResume(selectedResume?._id === r._id ? null : r)}
                  onRename={handleRename}
                  onDelete={handleDelete}
                  onAnalyze={handleAnalyze}
                  onSetDefault={handleSetDefault}
                  analyzing={analyzingId === resume._id}
                  accessToken={accessToken}
                />
              ))}
            </div>
          )}
        </div>

        {/* AI Analysis Sidebar */}
        {selectedResume && (
          <div className="col-12 col-lg-5">
            <div className="sticky-top" style={{ top: '80px' }}>
              <AiAnalysisPanel
                resume={selectedResume}
                onClose={() => setSelectedResume(null)}
              />
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
};

export default Resumes;
