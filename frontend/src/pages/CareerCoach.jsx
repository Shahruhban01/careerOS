import React, { useState } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import client from '../api/client.js';

const ADVICE_TOPICS = [
  'Skill Gap Analysis',
  'Learning Recommendations',
  'Application Strategy',
  'Interview Strategy',
  'Resume Improvements',
  'Career Advice'
];

const CareerCoach = () => {
  const [activeTab, setActiveTab] = useState('reports');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('weekly');
  const [selectedTopic, setSelectedTopic] = useState(ADVICE_TOPICS[0]);
  const { addToast } = useToast();

  const handleGenerateReport = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await client.post('/ai/career-report', { period: selectedPeriod });
      setResult(res.data.data.response);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to generate report.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAdvice = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await client.post('/ai/career-advice', { topic: selectedTopic });
      setResult(res.data.data.response);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to generate advice.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(result);
      addToast('Copied to clipboard!', 'success');
    }
  };

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="AI Career Coach"
        subtitle="Get data-driven reports and personalized career advice powered by AI."
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Career Coach' }]}
      />

      {/* Tab Navigation */}
      <ul className="nav nav-pills gap-2 mb-4 mt-2">
        <li className="nav-item">
          <button
            className={`nav-link btn btn-sm px-3 py-2 fw-medium ${activeTab === 'reports' ? 'active' : 'bg-body-secondary text-color-secondary border border-theme'}`}
            onClick={() => { setActiveTab('reports'); setResult(null); }}
          >
            <i className="bi bi-file-earmark-bar-graph me-1"></i> Progress Reports
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link btn btn-sm px-3 py-2 fw-medium ${activeTab === 'advice' ? 'active' : 'bg-body-secondary text-color-secondary border border-theme'}`}
            onClick={() => { setActiveTab('advice'); setResult(null); }}
          >
            <i className="bi bi-lightbulb me-1"></i> Career Advice
          </button>
        </li>
      </ul>

      <div className="row g-3">
        {/* Input Panel */}
        <div className="col-12 col-lg-4">
          <div className="card border-theme bg-surface p-4 h-100" style={{ borderRadius: '8px' }}>
            {activeTab === 'reports' ? (
              <>
                <h6 className="fw-bold text-color-primary mb-1" style={{ fontSize: '0.9rem' }}>Generate Report</h6>
                <p className="text-color-muted small mb-4">
                  AI will analyze your real application and interview data to produce an actionable progress report.
                </p>
                <label className="form-label small fw-medium text-color-secondary mb-1">Report Period</label>
                <div className="d-flex flex-column gap-2 mb-4">
                  {['daily', 'weekly', 'monthly'].map(p => (
                    <button
                      key={p}
                      onClick={() => setSelectedPeriod(p)}
                      className={`btn btn-sm text-start py-2 px-3 fw-medium ${selectedPeriod === p ? 'btn-primary' : 'btn-outline-secondary bg-body border-theme text-color-secondary'}`}
                      style={{ borderRadius: '6px', textTransform: 'capitalize' }}
                    >
                      <i className={`bi ${p === 'daily' ? 'bi-sun' : p === 'weekly' ? 'bi-calendar-week' : 'bi-calendar-month'} me-2`}></i>
                      {p} Report
                    </button>
                  ))}
                </div>
                <button className="btn btn-primary fw-medium w-100" onClick={handleGenerateReport} disabled={loading}>
                  {loading ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-stars me-2"></i>Generate Report</>}
                </button>
              </>
            ) : (
              <>
                <h6 className="fw-bold text-color-primary mb-1" style={{ fontSize: '0.9rem' }}>Get Career Advice</h6>
                <p className="text-color-muted small mb-4">
                  Select a topic and let AI provide tailored, actionable career guidance.
                </p>
                <label className="form-label small fw-medium text-color-secondary mb-1">Advice Topic</label>
                <select
                  className="form-select form-glass mb-4"
                  value={selectedTopic}
                  onChange={(e) => setSelectedTopic(e.target.value)}
                >
                  {ADVICE_TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <button className="btn btn-primary fw-medium w-100" onClick={handleGenerateAdvice} disabled={loading}>
                  {loading ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-stars me-2"></i>Get Advice</>}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Output Panel */}
        <div className="col-12 col-lg-8">
          <div className="card border-theme bg-surface p-4 h-100" style={{ borderRadius: '8px', minHeight: '400px' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold text-color-primary m-0">AI Output</h6>
              {result && (
                <button className="btn btn-sm btn-outline-secondary p-1 px-2" onClick={handleCopy}>
                  <i className="bi bi-clipboard me-1"></i> Copy
                </button>
              )}
            </div>

            <div className="bg-body-secondary border border-theme rounded-2 p-4 h-100 overflow-auto" style={{ maxHeight: '600px' }}>
              {loading ? (
                <div className="d-flex flex-column align-items-center justify-content-center h-100 text-color-muted py-5">
                  <div className="spinner-border text-primary mb-3"></div>
                  <span className="small fw-medium">AI is analyzing your data...</span>
                </div>
              ) : result ? (
                <pre className="text-color-primary m-0" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '0.88rem', lineHeight: '1.6' }}>
                  {result}
                </pre>
              ) : (
                <div className="d-flex flex-column align-items-center justify-content-center h-100 text-color-muted py-5">
                  <i className="bi bi-robot fs-1 mb-2"></i>
                  <span className="small fw-medium">Select an option and click generate to get started.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CareerCoach;
