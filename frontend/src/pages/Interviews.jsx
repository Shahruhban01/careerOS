import React, { useState, useEffect, useRef } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import DataTable from '../components/DataTable.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { getJobs } from '../api/jobApi.js';
import {
  getInterviews,
  createInterview,
  updateInterview,
  deleteInterview,
} from '../api/interviewApi.js';

const ROUND_TYPES = [
  'OA (Online Assessment)',
  'Technical Phone Screen',
  'HR / Recruiter Round',
  'Coding & Algorithms',
  'System Design',
  'Manager / HM Round',
  'Behavioral Round',
  'Onsite Round',
  'Other',
];

const PLATFORMS = [
  'Google Meet',
  'Zoom',
  'Microsoft Teams',
  'Phone Call',
  'In-Person',
  'HackerRank',
  'Codility',
  'CoderPad',
  'Webex',
  'Other',
];

const RESULT_COLORS = {
  Scheduled: 'bg-primary-subtle text-primary-emphasis border-primary-subtle',
  Pending:   'bg-warning-subtle text-warning-emphasis border-warning-subtle',
  Passed:    'bg-success-subtle text-success-emphasis border-success-subtle',
  Failed:    'bg-danger-subtle text-danger-emphasis border-danger-subtle',
  Cancelled: 'bg-secondary-subtle text-secondary-emphasis border-secondary-subtle',
};

const Interviews = () => {
  const [interviews, setInterviews] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editInterview, setEditInterview] = useState(null);
  const [saving, setSaving] = useState(false);

  // Filters
  const [searchCompany, setSearchCompany] = useState('');
  const [filterResult, setFilterResult] = useState('');

  // Dynamic Lists inside Form
  const [formQuestions, setFormQuestions] = useState([]);
  const [formCodingProblems, setFormCodingProblems] = useState([]);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newCodingText, setNewCodingText] = useState('');

  const [form, setForm] = useState({
    jobApplication: '',
    company: '',
    jobTitle: '',
    round: 'Technical Phone Screen',
    date: '',
    time: '',
    platform: 'Google Meet',
    interviewer: '',
    feedback: '',
    notes: '',
    result: 'Scheduled',
  });

  const { addToast } = useToast();

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [intRes, jobRes] = await Promise.all([
        getInterviews(),
        getJobs(),
      ]);
      setInterviews(intRes.data.interviews || []);
      setJobs(jobRes.data.jobs || []);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to fetch interview records.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const openAdd = () => {
    setEditInterview(null);
    setFormQuestions([]);
    setFormCodingProblems([]);
    setNewQuestionText('');
    setNewCodingText('');
    const today = new Date().toISOString().split('T')[0];
    setForm({
      jobApplication: '',
      company: '',
      jobTitle: '',
      round: 'Technical Phone Screen',
      date: today,
      time: '12:00',
      platform: 'Google Meet',
      interviewer: '',
      feedback: '',
      notes: '',
      result: 'Scheduled',
    });
    setShowModal(true);
  };

  const openEdit = (interview) => {
    setEditInterview(interview);
    setFormQuestions(interview.questions || []);
    setFormCodingProblems(interview.codingProblems || []);
    setNewQuestionText('');
    setNewCodingText('');
    
    // Format Date for input tag (YYYY-MM-DD)
    const formattedDate = interview.date
      ? new Date(interview.date).toISOString().split('T')[0]
      : '';

    setForm({
      jobApplication: interview.jobApplication?._id || interview.jobApplication || '',
      company: interview.company || '',
      jobTitle: interview.jobTitle || '',
      round: interview.round || 'Technical Phone Screen',
      date: formattedDate,
      time: interview.time || '',
      platform: interview.platform || 'Google Meet',
      interviewer: interview.interviewer || '',
      feedback: interview.feedback || '',
      notes: interview.notes || '',
      result: interview.result || 'Scheduled',
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this interview record?')) return;
    try {
      await deleteInterview(id);
      addToast('Interview record removed successfully', 'success');
      setInterviews((prev) => prev.filter((i) => i._id !== id));
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete interview', 'error');
    }
  };

  const handleJobSelect = (jobId) => {
    if (!jobId) {
      setForm((prev) => ({ ...prev, jobApplication: '', company: '', jobTitle: '' }));
      return;
    }
    const selectedJob = jobs.find((j) => j._id === jobId);
    if (selectedJob) {
      setForm((prev) => ({
        ...prev,
        jobApplication: jobId,
        company: selectedJob.company,
        jobTitle: selectedJob.jobTitle,
      }));
    }
  };

  // Form List Management
  const addQuestion = () => {
    if (!newQuestionText.trim()) return;
    setFormQuestions((prev) => [...prev, newQuestionText.trim()]);
    setNewQuestionText('');
  };
  const removeQuestion = (idx) => {
    setFormQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const addCoding = () => {
    if (!newCodingText.trim()) return;
    setFormCodingProblems((prev) => [...prev, newCodingText.trim()]);
    setNewCodingText('');
  };
  const removeCoding = (idx) => {
    setFormCodingProblems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.round.trim() || !form.date) {
      addToast('Please fill in all required fields', 'error');
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      questions: formQuestions,
      codingProblems: formCodingProblems,
    };

    // If jobApplication is empty string, set to null
    if (!payload.jobApplication) payload.jobApplication = null;

    try {
      if (editInterview) {
        const res = await updateInterview(editInterview._id, payload);
        addToast('Interview details updated successfully', 'success');
        setInterviews((prev) => prev.map((i) => (i._id === editInterview._id ? res.data.interview : i)));
      } else {
        const res = await createInterview(payload);
        addToast('Interview logged successfully', 'success');
        setInterviews((prev) => [...prev, res.data.interview]);
      }
      setShowModal(false);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save interview record', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Helper date conversions
  const fmtDate = (dString) => {
    if (!dString) return '—';
    return new Date(dString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Filter Logic for timeline/lists
  const filteredInterviews = interviews.filter((item) => {
    const cMatch = item.company?.toLowerCase().includes(searchCompany.toLowerCase());
    const rMatch = !filterResult || item.result === filterResult;
    return cMatch && rMatch;
  });

  const now = new Date();
  const upcomingInterviews = filteredInterviews.filter((item) => {
    const iDate = new Date(item.date);
    // Include scheduled or pending items from today onwards
    return (item.result === 'Scheduled' || item.result === 'Pending') && iDate >= new Date(now.setHours(0,0,0,0));
  });

  const stats = {
    total: interviews.length,
    upcoming: interviews.filter(i => i.result === 'Scheduled' || i.result === 'Pending').length,
    passed: interviews.filter(i => i.result === 'Passed').length,
    failed: interviews.filter(i => i.result === 'Failed').length,
  };

  // DataTable columns configuration
  const columns = [
    {
      key: 'company',
      label: 'Company & Role',
      sortable: true,
      render: (row) => (
        <div>
          <span className="fw-semibold text-color-primary">{row.company}</span>
          {row.jobTitle && <span className="text-color-secondary d-block small" style={{ fontSize: '0.74rem' }}>{row.jobTitle}</span>}
        </div>
      ),
    },
    {
      key: 'round',
      label: 'Interview Round',
      sortable: true,
      render: (row) => (
        <span className="text-color-primary fw-medium">{row.round}</span>
      ),
    },
    {
      key: 'date',
      label: 'Date & Time',
      sortable: true,
      render: (row) => (
        <div>
          <span className="d-block text-color-primary">{fmtDate(row.date)}</span>
          {row.time && <span className="text-color-secondary small" style={{ fontSize: '0.74rem' }}><i className="bi bi-clock me-1"></i>{row.time}</span>}
        </div>
      ),
    },
    {
      key: 'platform',
      label: 'Platform & Context',
      sortable: true,
      render: (row) => (
        <div>
          <span className="d-block text-color-primary">
            <i className="bi bi-camera-video me-1 text-color-secondary"></i>
            {row.platform}
          </span>
          {row.interviewer && <span className="text-color-secondary small" style={{ fontSize: '0.74rem' }}>Host: {row.interviewer}</span>}
        </div>
      ),
    },
    {
      key: 'result',
      label: 'Status',
      sortable: true,
      render: (row) => {
        const cls = RESULT_COLORS[row.result] || 'bg-light text-color-secondary border-theme';
        return (
          <span className={`badge border rounded-pill py-1 px-2.5 ${cls}`} style={{ fontSize: '0.7rem' }}>
            {row.result}
          </span>
        );
      },
    },
    {
      key: 'actions',
      label: '',
      style: { textAlign: 'right' },
      render: (row) => (
        <div className="d-flex gap-1 justify-content-end align-items-center">
          <button className="btn btn-sm btn-outline-secondary p-1 border-0" title="Edit" onClick={() => openEdit(row)}>
            <i className="bi bi-pencil" style={{ fontSize: '0.8rem' }}></i>
          </button>
          <button className="btn btn-sm btn-outline-danger p-1 border-0" title="Delete" onClick={() => handleDelete(row._id)}>
            <i className="bi bi-trash" style={{ fontSize: '0.8rem' }}></i>
          </button>
        </div>
      ),
    },
  ];

  const inputCls = 'form-control form-glass';
  const selectCls = 'form-select form-glass';
  const labelCls = 'form-label text-color-secondary small fw-semibold mb-1';

  return (
    <div>
      {/* Page Header */}
      <PageHeader
        title="Interview Tracker"
        subtitle="Schedule rounds, log coderpad questions, and track feedback."
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Interviews' }]}
        actions={
          <button className="btn btn-sm btn-primary d-flex align-items-center gap-2" onClick={openAdd}>
            <i className="bi bi-plus-lg"></i>
            <span>Log Interview</span>
          </button>
        }
      />

      {/* Stats Overview */}
      {interviews.length > 0 && (
        <div className="row g-3 mb-4">
          {[
            { label: 'Total Interviews', value: stats.total, icon: 'bi-calendar4-event', color: 'var(--bs-primary)' },
            { label: 'Upcoming / Scheduled', value: stats.upcoming, icon: 'bi-clock-history', color: 'var(--bs-info)' },
            { label: 'Rounds Passed', value: stats.passed, icon: 'bi-check-circle', color: 'var(--bs-success)' },
            { label: 'Rounds Failed', value: stats.failed, icon: 'bi-x-circle', color: 'var(--bs-danger)' },
          ].map((stat, i) => (
            <div key={i} className="col-6 col-md-3">
              <StatCard {...stat} />
            </div>
          ))}
        </div>
      )}

      <div className="row g-3">
        {/* Main Content Area: Vault list */}
        <div className={upcomingInterviews.length > 0 ? 'col-12 col-xl-8' : 'col-12'}>
          {/* Filters Bar */}
          {interviews.length > 0 && (
            <div className="d-flex gap-2 mb-3 flex-wrap align-items-center">
              <div className="input-group input-group-sm flex-grow-1" style={{ maxWidth: '280px' }}>
                <span className="input-group-text bg-transparent border-theme text-color-muted">
                  <i className="bi bi-search" style={{ fontSize: '0.8rem' }}></i>
                </span>
                <input
                  type="text"
                  className="form-control form-glass"
                  placeholder="Search by company..."
                  value={searchCompany}
                  onChange={(e) => setSearchCompany(e.target.value)}
                />
              </div>

              <select
                className="form-select form-select-sm form-glass"
                value={filterResult}
                onChange={(e) => setFilterResult(e.target.value)}
                style={{ width: '130px', height: '31px' }}
              >
                <option value="">All Results</option>
                {Object.keys(RESULT_COLORS).map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          )}

          {/* Data Table */}
          {loading ? (
            <div className="d-flex flex-column align-items-center justify-content-center spinner-container py-5">
              <div className="career-spinner mb-3" />
              <p className="text-color-muted small">Loading interview log...</p>
            </div>
          ) : interviews.length === 0 ? (
            <EmptyState
              icon="bi-calendar4-week"
              title="No interviews scheduled"
              message="You haven't logged any interviews yet. Add a scheduled round or log past interview feedback to start tracking your rounds."
              actionLabel="Log Interview"
              onAction={openAdd}
            />
          ) : (
            <DataTable
              columns={columns}
              data={filteredInterviews}
              loading={loading}
              searchKeys={[]}
              onRowClick={openEdit}
            />
          )}
        </div>

        {/* Sidebar: Upcoming interviews timeline */}
        {upcomingInterviews.length > 0 && (
          <div className="col-12 col-xl-4">
            <div className="card p-3 border-theme">
              <h6 className="fw-bold text-color-primary mb-3">Upcoming Schedules</h6>
              <div className="d-flex flex-column gap-2.5">
                {upcomingInterviews.map((item) => (
                  <div key={item._id} className="p-3 rounded-2 border border-theme bg-body-tertiary">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1.5">
                      <div>
                        <span className="fw-semibold text-color-primary d-block lh-sm">{item.company}</span>
                        <span className="text-color-secondary small" style={{ fontSize: '0.75rem' }}>{item.jobTitle || 'Role Not Specified'}</span>
                      </div>
                      <span className={`badge border rounded-pill ${RESULT_COLORS[item.result]}`} style={{ fontSize: '0.625rem' }}>
                        {item.round.split(' ')[0]}
                      </span>
                    </div>

                    <div className="text-color-secondary small mb-2" style={{ fontSize: '0.74rem' }}>
                      <div className="d-flex align-items-center gap-1.5 mb-0.5">
                        <i className="bi bi-calendar3 text-color-muted"></i>
                        <span>{fmtDate(item.date)} at {item.time || 'TBD'}</span>
                      </div>
                      <div className="d-flex align-items-center gap-1.5">
                        <i className="bi bi-camera-video text-color-muted"></i>
                        <span>{item.platform}</span>
                      </div>
                    </div>

                    <div className="d-flex gap-1">
                      <button className="btn btn-sm btn-outline-secondary py-1 px-2.5 flex-grow-1" style={{ fontSize: '0.72rem' }} onClick={() => openEdit(item)}>
                        Manage Round
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal Add/Edit Dialog */}
      {showModal && (
        <div className="modal fade show d-block" tabIndex="-1" role="dialog" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1060 }} onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-dialog modal-dialog-centered modal-lg" role="document">
            <div className="modal-content border border-theme bg-surface shadow-lg" style={{ borderRadius: '6px' }}>
              
              {/* Header */}
              <div className="modal-header border-bottom border-theme p-3 align-items-center">
                <div className="d-flex align-items-center gap-2">
                  <div className="d-flex align-items-center justify-content-center rounded-3 bg-primary-subtle text-primary" style={{ width: '36px', height: '36px' }}>
                    <i className="bi bi-calendar-check fs-5"></i>
                  </div>
                  <div>
                    <h5 className="modal-title fw-bold text-color-primary" style={{ fontSize: '1rem' }}>
                      {editInterview ? 'Edit Interview Details' : 'Log Interview Round'}
                    </h5>
                    <p className="text-color-muted small mb-0" style={{ fontSize: '0.75rem' }}>
                      {editInterview ? `Record for ${form.company}` : 'Track upcoming schedules or document past rounds'}
                    </p>
                  </div>
                </div>
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setShowModal(false)}></button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-3 overflow-y-auto" style={{ maxHeight: '65vh' }}>
                  <div className="row g-3">
                    
                    {/* Link to Job Application */}
                    <div className="col-12">
                      <label className={labelCls}>Link Tracked Job Application (Optional)</label>
                      <select className={selectCls} value={form.jobApplication} onChange={(e) => handleJobSelect(e.target.value)}>
                        <option value="">-- Manual entry (Not linked) --</option>
                        {jobs.map((job) => (
                          <option key={job._id} value={job._id}>
                            {job.company} — {job.jobTitle} ({job.status})
                          </option>
                        ))}
                      </select>
                      <small className="text-color-muted d-block mt-0.5" style={{ fontSize: '0.7rem' }}>
                        Selecting a tracked job automatically fills company and role details.
                      </small>
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Company Name *</label>
                      <input type="text" className={inputCls} placeholder="e.g. Google, Atlassian" value={form.company} onChange={(e) => setForm(p => ({ ...p, company: e.target.value }))} required />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Job Title / Role</label>
                      <input type="text" className={inputCls} placeholder="e.g. Senior Frontend Developer" value={form.jobTitle} onChange={(e) => setForm(p => ({ ...p, jobTitle: e.target.value }))} />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Interview Round *</label>
                      <input 
                        type="text" 
                        className={inputCls} 
                        list="rounds-list" 
                        placeholder="e.g. Tech Screen, System Design" 
                        value={form.round} 
                        onChange={(e) => setForm(p => ({ ...p, round: e.target.value }))} 
                        required 
                      />
                      <datalist id="rounds-list">
                        {ROUND_TYPES.map(r => <option key={r} value={r} />)}
                      </datalist>
                    </div>

                    <div className="col-6 col-md-3">
                      <label className={labelCls}>Date *</label>
                      <input type="date" className={inputCls} value={form.date} onChange={(e) => setForm(p => ({ ...p, date: e.target.value }))} required />
                    </div>

                    <div className="col-6 col-md-3">
                      <label className={labelCls}>Time (TBD or format)</label>
                      <input type="text" className={inputCls} placeholder="e.g. 14:00, 10:30 AM" value={form.time} onChange={(e) => setForm(p => ({ ...p, time: e.target.value }))} />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Platform / Location</label>
                      <input 
                        type="text" 
                        className={inputCls} 
                        list="platforms-list" 
                        placeholder="e.g. Zoom, Google Meet" 
                        value={form.platform} 
                        onChange={(e) => setForm(p => ({ ...p, platform: e.target.value }))} 
                      />
                      <datalist id="platforms-list">
                        {PLATFORMS.map(p => <option key={p} value={p} />)}
                      </datalist>
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Host / Interviewer(s)</label>
                      <input type="text" className={inputCls} placeholder="e.g. Sarah Connor (Recruiter)" value={form.interviewer} onChange={(e) => setForm(p => ({ ...p, interviewer: e.target.value }))} />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Result Status *</label>
                      <select className={selectCls} value={form.result} onChange={(e) => setForm(p => ({ ...p, result: e.target.value }))} required>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Pending">Pending Decision</option>
                        <option value="Passed">Passed Round</option>
                        <option value="Failed">Failed Round</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>

                    <div className="col-12">
                      <hr className="border-theme my-2" />
                    </div>

                    {/* Questions Asked */}
                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Questions Asked</label>
                      <div className="input-group input-group-sm mb-2">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Explain Event Loop in JS"
                          value={newQuestionText}
                          onChange={(e) => setNewQuestionText(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addQuestion())}
                        />
                        <button className="btn btn-outline-secondary" type="button" onClick={addQuestion}>Add</button>
                      </div>
                      
                      {formQuestions.length > 0 ? (
                        <ul className="list-group list-group-flush border rounded-3 p-1 overflow-y-auto bg-body-tertiary" style={{ maxHeight: '120px' }}>
                          {formQuestions.map((q, idx) => (
                            <li key={idx} className="list-group-item d-flex justify-content-between align-items-center py-1 px-2.5 bg-transparent border-0 small text-color-primary">
                              <span className="text-truncate flex-grow-1 pe-2">{q}</span>
                              <button type="button" className="btn btn-link btn-sm p-0 text-danger text-decoration-none" onClick={() => removeQuestion(idx)}>
                                <i className="bi bi-x-lg"></i>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-color-muted small mb-0 px-1">No questions documented.</p>
                      )}
                    </div>

                    {/* Coding Problems */}
                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Coding Problems</label>
                      <div className="input-group input-group-sm mb-2">
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. LeetCode 206 - Reverse List"
                          value={newCodingText}
                          onChange={(e) => setNewCodingText(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCoding())}
                        />
                        <button className="btn btn-outline-secondary" type="button" onClick={addCoding}>Add</button>
                      </div>
                      
                      {formCodingProblems.length > 0 ? (
                        <ul className="list-group list-group-flush border rounded-3 p-1 overflow-y-auto bg-body-tertiary" style={{ maxHeight: '120px' }}>
                          {formCodingProblems.map((cp, idx) => (
                            <li key={idx} className="list-group-item d-flex justify-content-between align-items-center py-1 px-2.5 bg-transparent border-0 small text-color-primary">
                              <span className="text-truncate flex-grow-1 pe-2">{cp}</span>
                              <button type="button" className="btn btn-link btn-sm p-0 text-danger text-decoration-none" onClick={() => removeCoding(idx)}>
                                <i className="bi bi-x-lg"></i>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-color-muted small mb-0 px-1">No coding problems documented.</p>
                      )}
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>General Notes & Prep</label>
                      <textarea className={inputCls} rows="3" placeholder="Interviewer panel details, links to slide decks..." value={form.notes} onChange={(e) => setForm(p => ({ ...p, notes: e.target.value }))} style={{ resize: 'vertical' }} />
                    </div>

                    <div className="col-12 col-md-6">
                      <label className={labelCls}>Feedback & Retrospective</label>
                      <textarea className={inputCls} rows="3" placeholder="Self-critique, what went well, parts to study next time..." value={form.feedback} onChange={(e) => setForm(p => ({ ...p, feedback: e.target.value }))} style={{ resize: 'vertical' }} />
                    </div>

                  </div>
                </div>

                {/* Footer buttons */}
                <div className="modal-footer border-top border-theme p-3">
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-sm btn-primary px-4"
                    disabled={saving || !form.company.trim() || !form.round.trim() || !form.date}
                  >
                    {saving ? (
                      <span className="spinner-border spinner-border-sm" role="status"></span>
                    ) : (
                      <>
                        <i className="bi bi-check-lg me-1"></i>
                        <span>{editInterview ? 'Save Changes' : 'Log Interview'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Interviews;
