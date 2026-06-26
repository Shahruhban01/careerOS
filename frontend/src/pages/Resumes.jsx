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
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';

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
  if (mimetype.includes('pdf')) return 'bi-file-earmark-pdf';
  return 'bi-file-earmark-word';
};

const getFileColor = (mimetype) => {
  if (!mimetype) return 'var(--accent-color)';
  if (mimetype.includes('pdf')) return 'var(--bs-danger)';
  return 'var(--bs-primary)';
};

const getScoreBadgeClass = (score) => {
  if (score === null || score === undefined) return 'bg-secondary-subtle text-secondary border border-secondary-subtle';
  if (score >= 80) return 'bg-success-subtle text-success border border-success-subtle';
  if (score >= 60) return 'bg-warning-subtle text-warning border border-warning-subtle';
  return 'bg-danger-subtle text-danger border border-danger-subtle';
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
    <div className="card p-3 mb-4">
      <div className="d-flex align-items-center gap-2 mb-3">
        <div 
          className="d-flex align-items-center justify-content-center rounded-3 bg-primary-subtle text-primary"
          style={{ width: '36px', height: '36px' }}
        >
          <i className="bi bi-cloud-arrow-up fs-5"></i>
        </div>
        <div>
          <h6 className="fw-bold text-color-primary m-0">Upload Resume Asset</h6>
          <p className="text-color-secondary small m-0" style={{ fontSize: '0.75rem' }}>PDF, DOC, DOCX up to 5MB</p>
        </div>
      </div>

      {/* Drag & Drop Area */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !selectedFile && fileInputRef.current?.click()}
        className="d-flex flex-column align-items-center justify-content-center rounded-3 border-2 mb-3 position-relative"
        style={{
          minHeight: '120px',
          border: `2px dashed ${dragOver ? 'var(--bs-primary)' : 'var(--bs-border-color)'}`,
          backgroundColor: dragOver ? 'var(--bs-primary-bg-subtle)' : 'var(--bs-body-bg)',
          cursor: selectedFile ? 'default' : 'pointer',
          transition: 'all 0.15s ease-in-out',
        }}
      >
        {selectedFile ? (
          <div className="d-flex align-items-center gap-3 px-4 py-2 w-100">
            <i 
              className={`bi ${getFileIcon(selectedFile.type)} fs-2`}
              style={{ color: getFileColor(selectedFile.type) }}
            ></i>
            <div className="flex-grow-1 overflow-hidden text-start">
              <div className="text-color-primary fw-semibold text-truncate small">{selectedFile.name}</div>
              <div className="text-color-muted small" style={{ fontSize: '0.75rem' }}>{formatFileSize(selectedFile.size)}</div>
            </div>
            <button
              className="btn btn-sm btn-outline-danger rounded-circle p-0 d-flex align-items-center justify-content-center"
              onClick={(e) => { e.stopPropagation(); setSelectedFile(null); setName(''); }}
              style={{ width: '28px', height: '28px' }}
            >
              <i className="bi bi-x"></i>
            </button>
          </div>
        ) : (
          <div className="text-center py-2">
            <i className="bi bi-file-earmark-arrow-up fs-2 text-color-muted mb-1 d-block"></i>
            <p className="text-color-primary mb-0 fw-medium small">Drag and drop your resume file here</p>
            <p className="text-color-muted small mb-0" style={{ fontSize: '0.72rem' }}>or click to browse local files</p>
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
        <div className="row g-2 align-items-end">
          <div className="col-12 col-md-5">
            <label className="form-label text-color-secondary small fw-medium mb-1">Resume Label</label>
            <input
              type="text"
              className="form-control form-glass"
              placeholder="e.g. Full Stack Developer Resume"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="col-12 col-md-5">
            <label className="form-label text-color-secondary small fw-medium mb-1">Tags (comma-separated)</label>
            <input
              type="text"
              className="form-control form-glass"
              placeholder="e.g. react, node, 2026"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
            />
          </div>
          <div className="col-12 col-md-2">
            <button
              className="btn btn-primary w-100 fw-medium"
              onClick={handleSubmit}
              disabled={uploading || !name.trim()}
              style={{ height: '34px', fontSize: '0.82rem' }}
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
  const scoreColor = score >= 80 ? 'var(--bs-success)' : score >= 60 ? 'var(--bs-warning)' : 'var(--bs-danger)';

  return (
    <div className="card border-theme bg-surface shadow-sm p-3">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-3 pb-3 border-bottom border-theme">
        <div className="d-flex align-items-center gap-2">
          <div 
            className="d-flex align-items-center justify-content-center rounded-3 bg-primary-subtle text-primary"
            style={{ width: '32px', height: '32px' }}
          >
            <i className="bi bi-stars"></i>
          </div>
          <div>
            <h6 className="fw-bold text-color-primary m-0" style={{ fontSize: '0.9rem' }}>AI Feedback</h6>
            <p className="text-color-muted small m-0" style={{ fontSize: '0.72rem' }}>{resume.name}</p>
          </div>
        </div>
        <button className="btn btn-sm text-color-muted p-0 border-0" onClick={onClose}>
          <i className="bi bi-x-lg"></i>
        </button>
      </div>

      {score !== null && score !== undefined ? (
        <>
          {/* Score Info Ring */}
          <div className="d-flex align-items-center gap-4 mb-3 p-3 rounded-3 bg-body-secondary">
            <svg width="80" height="80" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}>
              <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border-color)" strokeWidth="8" />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke={scoreColor}
                strokeWidth="8"
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.8s ease' }}
              />
            </svg>
            <div>
              <div className="h3 fw-bold mb-0" style={{ color: scoreColor, letterSpacing: '-0.02em' }}>{score}</div>
              <div className="text-color-muted small fw-medium" style={{ fontSize: '0.75rem', textTransform: 'uppercase' }}>ATS Score / 100</div>
              <div className="text-color-secondary small mt-0.5">
                {score >= 80 ? '🎉 Ready to apply!' : score >= 60 ? '👍 Good - minor improvements' : '⚠️ Needs formatting work'}
              </div>
            </div>
          </div>

          {/* Assessment Review Text */}
          {resume.aiReview && (
            <div className="mb-3">
              <span className="text-uppercase text-color-muted fw-bold d-block mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                Overall Assessment
              </span>
              <p className="text-color-secondary small mb-0" style={{ lineHeight: '1.6', fontSize: '0.8rem' }}>{resume.aiReview}</p>
            </div>
          )}

          {/* Suggestions List */}
          {resume.aiSuggestions?.length > 0 && (
            <div className="mb-3">
              <span className="text-uppercase text-color-muted fw-bold d-block mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                Suggestions & Improvements
              </span>
              <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                {resume.aiSuggestions.map((s, i) => (
                  <li key={i} className="d-flex align-items-start gap-2">
                    <i className="bi bi-lightbulb text-warning mt-0.5" style={{ fontSize: '0.85rem' }}></i>
                    <span className="text-color-secondary small" style={{ fontSize: '0.78rem' }}>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Keyword tags */}
          <div className="row g-2">
            {resume.atsKeywords?.length > 0 && (
              <div className="col-12">
                <span className="text-uppercase text-color-muted fw-bold d-block mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                  ATS Keywords
                </span>
                <div className="d-flex flex-wrap gap-1">
                  {resume.atsKeywords.map((kw, i) => (
                    <span key={i} className="badge bg-body-secondary text-color-secondary border border-theme" style={{ fontSize: '0.68rem', padding: '3px 6px' }}>
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {resume.extractedSkills?.length > 0 && (
              <div className="col-12 mt-3">
                <span className="text-uppercase text-color-muted fw-bold d-block mb-1.5" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                  Extracted Skills
                </span>
                <div className="d-flex flex-wrap gap-1">
                  {resume.extractedSkills.map((sk, i) => (
                    <span key={i} className="badge bg-body-secondary text-color-secondary border border-theme" style={{ fontSize: '0.68rem', padding: '3px 6px' }}>
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {resume.lastAiAnalysis && (
            <p className="text-color-muted small mt-4 pt-2 border-top border-theme mb-0 text-end" style={{ fontSize: '0.7rem' }}>
              <i className="bi bi-clock me-1"></i>
              Analyzed {formatDate(resume.lastAiAnalysis)}
            </p>
          )}
        </>
      ) : (
        <div className="text-center py-4">
          <i className="bi bi-robot fs-1 text-color-muted d-block mb-2"></i>
          <p className="text-color-secondary small fw-medium mb-1">No AI feedback yet</p>
          <p className="text-color-muted small mb-0" style={{ fontSize: '0.72rem', maxWidth: '240px', margin: '0 auto' }}>
            Click "Analyze" on any resume below to parse content and get your ATS score.
          </p>
        </div>
      )}
    </div>
  );
};

// ─── Resume Card Component ────────────────────────────────────────────────────
const ResumeCard = ({ resume, isSelected, onSelect, onRename, onDelete, onAnalyze, onSetDefault, analyzing, accessToken }) => {
  const [showMenu, setShowMenu] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState(resume.name);
  const menuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const scoreBadgeClass = getScoreBadgeClass(resume.aiScore);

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
      className={`card p-3 border shadow-sm ${isSelected ? 'border-primary' : 'border-theme'}`}
      style={{
        cursor: 'pointer',
        backgroundColor: isSelected ? 'var(--bs-primary-bg-subtle)' : 'var(--bs-card-bg)',
      }}
      onClick={() => onSelect(resume)}
    >
      {/* Default Indicator Badge */}
      {resume.isDefault && (
        <span
          className="position-absolute badge bg-success-subtle text-success border border-success-subtle rounded-pill"
          style={{ top: '12px', right: '40px', fontSize: '0.68rem', padding: '2px 8px' }}
        >
          <i className="bi bi-star-fill me-1" style={{ fontSize: '0.62rem' }}></i>Default
        </span>
      )}

      {/* Menu Button Trigger */}
      <div className="position-absolute" style={{ top: '8px', right: '8px' }} ref={menuRef}>
        <button
          className="btn btn-sm text-color-muted p-0 border-0"
          onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
          style={{ width: '24px', height: '24px' }}
        >
          <i className="bi bi-three-dots-vertical"></i>
        </button>
        {showMenu && (
          <ul 
            className="dropdown-menu show dropdown-menu-end border border-theme shadow p-1 mt-1 position-absolute" 
            style={{ right: 0, top: '100%', zIndex: 1020, fontSize: '0.8rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <li>
              <button className="dropdown-item rounded py-1.5" onClick={() => { setEditingName(true); setShowMenu(false); }}>
                <i className="bi bi-pencil me-2"></i> Rename Label
              </button>
            </li>
            <li>
              <button className="dropdown-item rounded py-1.5" onClick={() => { onSetDefault(resume._id, !resume.isDefault); setShowMenu(false); }}>
                <i className="bi bi-star me-2"></i> {resume.isDefault ? 'Remove Default' : 'Set as Default'}
              </button>
            </li>
            <li>
              <button className="dropdown-item rounded py-1.5" onClick={() => { onAnalyze(resume._id); setShowMenu(false); }}>
                <i className="bi bi-stars me-2"></i> AI Analyze ATS
              </button>
            </li>
            <li>
              <button className="dropdown-item rounded py-1.5" onClick={() => { handleDownload(); setShowMenu(false); }}>
                <i className="bi bi-download me-2"></i> Download File
              </button>
            </li>
            <li>
              <hr className="dropdown-divider border-theme my-1" />
            </li>
            <li>
              <button className="dropdown-item text-danger rounded py-1.5" onClick={() => { onDelete(resume._id); setShowMenu(false); }}>
                <i className="bi bi-trash me-2"></i> Delete File
              </button>
            </li>
          </ul>
        )}
      </div>

      {/* Main Info */}
      <div className="d-flex align-items-center gap-3 mb-3 pe-5">
        <div
          className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
          style={{
            width: '44px',
            height: '44px',
            backgroundColor: `${getFileColor(resume.mimetype)}15`,
            color: getFileColor(resume.mimetype),
          }}
        >
          <i className={`bi ${getFileIcon(resume.mimetype)} fs-4`}></i>
        </div>
        <div className="flex-grow-1 overflow-hidden text-start">
          {editingName ? (
            <input
              type="text"
              className="form-control form-control-sm form-glass"
              value={nameVal}
              autoFocus
              onChange={(e) => setNameVal(e.target.value)}
              onBlur={handleNameSave}
              onKeyDown={(e) => { if (e.key === 'Enter') handleNameSave(); if (e.key === 'Escape') { setNameVal(resume.name); setEditingName(false); } }}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="text-color-primary fw-semibold text-truncate" style={{ fontSize: '0.88rem' }}>
              {resume.name}
            </div>
          )}
          <div className="text-color-muted small text-truncate" style={{ fontSize: '0.75rem' }}>{resume.originalName}</div>
        </div>
      </div>

      {/* Meta Specs */}
      <div className="d-flex flex-wrap gap-2.5 align-items-center text-color-muted" style={{ fontSize: '0.74rem' }}>
        <span>
          <i className="bi bi-calendar3 me-1"></i>{formatDate(resume.createdAt)}
        </span>
        <span>
          <i className="bi bi-hdd me-1"></i>{formatFileSize(resume.size)}
        </span>
        <span>
          <i className="bi bi-layers me-1"></i>v{resume.version}
        </span>
      </div>

      {/* Tags */}
      {resume.tags?.length > 0 && (
        <div className="d-flex flex-wrap gap-1 mt-2">
          {resume.tags.map((tag, i) => (
            <span
              key={i}
              className="badge bg-body-secondary text-color-secondary border border-theme"
              style={{ fontSize: '0.68rem', padding: '2px 6px' }}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer Analysis Controls */}
      <div className="d-flex align-items-center justify-content-between mt-3 pt-2 border-top border-theme" style={{ fontSize: '0.75rem' }}>
        <span className={`badge ${scoreBadgeClass}`} style={{ fontSize: '0.7rem' }}>
          <i className="bi bi-robot me-1"></i>
          {resume.aiScore !== null && resume.aiScore !== undefined ? `${resume.aiScore}/100` : 'Not analyzed'}
        </span>
        
        {analyzing ? (
          <span className="text-color-muted small d-flex align-items-center gap-1">
            <span className="spinner-border spinner-border-sm" style={{ width: '10px', height: '10px' }} role="status"></span>
            <span>Analyzing...</span>
          </span>
        ) : (
          <button
            className="btn btn-sm btn-link text-color-secondary p-0 text-decoration-none"
            onClick={(e) => { e.stopPropagation(); onAnalyze(resume._id); }}
            style={{ fontSize: '0.75rem' }}
          >
            <i className="bi bi-stars me-1 text-primary"></i>
            {resume.aiScore !== null && resume.aiScore !== undefined ? 'Re-analyze' : 'Analyze'}
          </button>
        )}
      </div>
    </div>
  );
};

// ─── Main Vault Page Component ──────────────────────────────────────────────────
const Resumes = () => {
  const { accessToken } = useAuthStore();
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [selectedResume, setSelectedResume] = useState(null);
  const [filterTag, setFilterTag] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const { addToast } = useToast();

  const fetchResumes = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getResumes();
      setResumes(data.data.resumes || []);
    } catch {
      addToast('Failed to load resumes', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const handleUpload = async (file, name, tags) => {
    try {
      setUploading(true);
      const data = await uploadResume(file, name, tags);
      setResumes((prev) => [data.data.resume, ...prev]);
      addToast(`"${data.data.resume.name}" uploaded successfully!`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleRename = async (id, newName) => {
    try {
      const data = await updateResume(id, { name: newName });
      setResumes((prev) => prev.map((r) => (r._id === id ? data.data.resume : r)));
      if (selectedResume?._id === id) setSelectedResume(data.data.resume);
      addToast('Resume label updated.');
    } catch {
      addToast('Failed to rename resume', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this resume? This cannot be undone.')) return;
    try {
      await deleteResume(id);
      setResumes((prev) => prev.filter((r) => r._id !== id));
      if (selectedResume?._id === id) setSelectedResume(null);
      addToast('Resume deleted successfully.');
    } catch {
      addToast('Failed to delete resume', 'error');
    }
  };

  const handleAnalyze = async (id) => {
    try {
      setAnalyzingId(id);
      const data = await analyzeResume(id);
      const updated = data.data.resume;
      setResumes((prev) => prev.map((r) => (r._id === id ? updated : r)));
      setSelectedResume(updated);
      addToast(`AI analysis complete! ATS score: ${updated.aiScore}/100`);
    } catch (err) {
      addToast(err.response?.data?.message || 'AI analysis failed', 'error');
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
      addToast(isDefault ? 'Default resume selected' : 'Removed default indicator');
    } catch {
      addToast('Failed to update resume defaults', 'error');
    }
  };

  const allTags = [...new Set(resumes.flatMap((r) => r.tags || []))];

  const filtered = resumes.filter((r) => {
    const matchTag = !filterTag || r.tags?.includes(filterTag);
    const matchSearch = !searchTerm || r.name.toLowerCase().includes(searchTerm.toLowerCase()) || r.originalName?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchTag && matchSearch;
  });

  const analyzed = resumes.filter((r) => r.aiScore !== null && r.aiScore !== undefined);
  const avgScore = analyzed.length > 0 ? Math.round(analyzed.reduce((s, r) => s + r.aiScore, 0) / analyzed.length) : null;

  return (
    <div>
      {/* Page Header */}
      <PageHeader 
        title="Resume Vault" 
        subtitle="Manage, version, and AI-analyze your resumes" 
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Resume Vault' }]}
        actions={
          <div className="d-flex gap-2">
            {avgScore !== null && (
              <span className="badge bg-body-secondary text-color-secondary border border-theme py-2 px-3">
                <i className="bi bi-robot me-1 text-primary"></i>Avg ATS: {avgScore}/100
              </span>
            )}
            <span className="badge bg-body-secondary text-color-secondary border border-theme py-2 px-3">
              <i className="bi bi-files me-1 text-primary"></i>{resumes.length} File{resumes.length !== 1 ? 's' : ''}
            </span>
          </div>
        }
      />

      {/* Stats Cards */}
      {resumes.length > 0 && (
        <div className="row g-3 mb-4">
          {[
            { label: 'Total Vault Files', value: resumes.length, icon: 'bi-files', color: 'var(--accent-color)' },
            { label: 'AI Analyzed Resumes', value: analyzed.length, icon: 'bi-robot', color: '#a855f7' },
            { label: 'Average ATS Score', value: avgScore !== null ? `${avgScore}/100` : '—', icon: 'bi-graph-up', color: 'var(--bs-success)' },
            { label: 'Selected Default', value: resumes.find((r) => r.isDefault)?.name || 'Not Set', icon: 'bi-star-fill', color: '#f59e0b' },
          ].map((stat, i) => (
            <div key={i} className="col-6 col-md-3">
              <StatCard {...stat} />
            </div>
          ))}
        </div>
      )}

      {/* Upload Zone */}
      <UploadZone onUpload={handleUpload} uploading={uploading} />

      {/* Main vault row */}
      <div className="row g-3">
        <div className={selectedResume ? 'col-12 col-lg-8' : 'col-12'}>
          {/* Search bar and tags filter */}
          {resumes.length > 0 && (
            <div className="d-flex gap-2 mb-3 flex-wrap align-items-center">
              <div className="input-group input-group-sm flex-grow-1" style={{ maxWidth: '280px' }}>
                <span className="input-group-text bg-transparent border-theme text-color-muted">
                  <i className="bi bi-search" style={{ fontSize: '0.8rem' }}></i>
                </span>
                <input
                  type="text"
                  className="form-control form-glass bg-transparent"
                  placeholder="Search resumes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {allTags.length > 0 && (
                <div className="d-flex gap-1 align-items-center flex-wrap">
                  <button
                    className={`btn btn-sm rounded-pill px-2.5 py-0.5 border-0 ${!filterTag ? 'btn-primary' : 'bg-body-secondary text-color-secondary border border-theme'}`}
                    onClick={() => setFilterTag('')}
                    style={{ fontSize: '0.75rem' }}
                  >
                    All Tags
                  </button>
                  {allTags.map((tag) => (
                    <button
                      key={tag}
                      className={`btn btn-sm rounded-pill px-2.5 py-0.5 border-0 ${filterTag === tag ? 'btn-primary' : 'bg-body-secondary text-color-secondary border border-theme'}`}
                      onClick={() => setFilterTag(filterTag === tag ? '' : tag)}
                      style={{ fontSize: '0.75rem' }}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Cards Vault */}
          {loading ? (
            <div className="d-flex flex-column align-items-center justify-content-center spinner-container py-5">
              <div className="career-spinner mb-3" />
              <p className="text-color-muted small">Loading resumes...</p>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState 
              icon="bi-file-earmark-person" 
              title="No resumes found"
              message={resumes.length === 0 ? 'Upload your first resume file above to start analyzing it with AI.' : 'Try adjusting your search queries or tag filters.'}
            />
          ) : (
            <div 
              className="row g-3"
            >
              {filtered.map((resume) => (
                <div key={resume._id} className={selectedResume ? 'col-12 col-md-6 col-lg-12' : 'col-12 col-md-6 col-lg-4'}>
                  <ResumeCard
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
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar AI Analysis */}
        {selectedResume && (
          <div className="col-12 col-lg-4">
            <div className="sticky-top" style={{ top: '5rem' }}>
              <AiAnalysisPanel
                resume={selectedResume}
                onClose={() => setSelectedResume(null)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Resumes;
