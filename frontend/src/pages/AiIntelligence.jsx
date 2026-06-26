import React, { useState } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import {
  generateCoverLetter,
  generateInterviewPrep,
  generateSalaryEstimate,
  generateResumeMatch
} from '../api/aiApi.js';

const TOOLS = [
  { id: 'cover_letter', label: 'Cover Letter Writer', icon: 'bi-file-earmark-text' },
  { id: 'resume_match', label: 'Resume ATS Matcher', icon: 'bi-file-person' },
  { id: 'interview_coach', label: 'Interview Coach', icon: 'bi-mic' },
  { id: 'salary_estimate', label: 'Salary Estimator', icon: 'bi-cash-stack' },
];

const AiIntelligence = () => {
  const [activeTool, setActiveTool] = useState(TOOLS[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  
  const { addToast } = useToast();

  // Form States
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [location, setLocation] = useState('');
  const [experience, setExperience] = useState('Mid-level');
  const [tone, setTone] = useState('Professional');

  const handleGenerate = async () => {
    setLoading(true);
    setResult(null);
    try {
      let res;
      if (activeTool.id === 'cover_letter') {
        if (!jobTitle || !company) throw new Error('Job Title and Company are required.');
        res = await generateCoverLetter({ jobTitle, company, jobDescription, tone });
      } else if (activeTool.id === 'resume_match') {
        if (!jobDescription || !resumeText) throw new Error('Job Description and Resume Text are required.');
        res = await generateResumeMatch({ jobDescription, resumeText });
      } else if (activeTool.id === 'interview_coach') {
        if (!jobTitle) throw new Error('Job Title is required.');
        res = await generateInterviewPrep({ jobTitle, company });
      } else if (activeTool.id === 'salary_estimate') {
        if (!jobTitle) throw new Error('Job Title is required.');
        res = await generateSalaryEstimate({ jobTitle, location, experience });
      }
      setResult(res.data.response);
      addToast('Generation successful!', 'success');
    } catch (err) {
      addToast(err.message || err.response?.data?.message || 'Failed to generate response.', 'error');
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
    <div className="container-fluid px-0 h-100 d-flex flex-column">
      <PageHeader
        title="AI Career Coach"
        subtitle="Leverage AI to write cover letters, analyze your resume, and prepare for interviews."
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'AI Intelligence' }]}
      />

      <div className="row g-3 flex-grow-1 mt-1">
        {/* Sidebar Tools */}
        <div className="col-12 col-md-4 col-lg-3">
          <div className="card border-theme bg-surface h-100 p-3" style={{ borderRadius: '8px' }}>
            <h6 className="fw-bold text-color-primary mb-3" style={{ fontSize: '0.85rem', letterSpacing: '0.04em' }}>
              AI TOOLS
            </h6>
            <div className="nav flex-column gap-2">
              {TOOLS.map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => {
                    setActiveTool(tool);
                    setResult(null);
                  }}
                  className={`btn btn-sm text-start py-2 px-3 fw-medium transition-all ${
                    activeTool.id === tool.id 
                      ? 'btn-primary bg-primary-subtle text-primary border-primary border' 
                      : 'btn-outline-secondary bg-body border-theme text-color-secondary hover-bg-body'
                  }`}
                  style={{ borderRadius: '6px' }}
                >
                  <i className={`bi ${tool.icon} me-2`}></i>
                  {tool.label}
                </button>
              ))}
            </div>

            <div className="mt-auto pt-4">
              <div className="p-3 bg-body-secondary rounded-2 border border-theme text-center">
                <i className="bi bi-robot text-primary fs-4 mb-2 d-block"></i>
                <span className="d-block text-color-primary fw-bold" style={{ fontSize: '0.8rem' }}>CareerOS AI</span>
                <span className="d-block text-color-muted mt-1" style={{ fontSize: '0.7rem' }}>
                  Powered by Google Gemini. Review outputs carefully.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Workspace */}
        <div className="col-12 col-md-8 col-lg-9 d-flex flex-column gap-3">
          
          {/* Input Form Card */}
          <div className="card border-theme bg-surface p-4" style={{ borderRadius: '8px' }}>
            <div className="d-flex align-items-center gap-2 mb-4 pb-3 border-bottom border-theme">
              <div 
                className="d-flex align-items-center justify-content-center rounded bg-primary-subtle text-primary" 
                style={{ width: '32px', height: '32px' }}
              >
                <i className={`bi ${activeTool.icon}`}></i>
              </div>
              <h5 className="fw-bold text-color-primary m-0">{activeTool.label}</h5>
            </div>

            <div className="row g-3">
              {/* Job Title - Used by almost all */}
              {(activeTool.id !== 'resume_match') && (
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-medium text-color-secondary mb-1">Target Job Title *</label>
                  <input 
                    type="text" 
                    className="form-control form-glass" 
                    placeholder="e.g. Frontend Developer"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                  />
                </div>
              )}

              {/* Company - Used by Cover Letter & Interview */}
              {(activeTool.id === 'cover_letter' || activeTool.id === 'interview_coach') && (
                <div className="col-12 col-md-6">
                  <label className="form-label small fw-medium text-color-secondary mb-1">Target Company *</label>
                  <input 
                    type="text" 
                    className="form-control form-glass" 
                    placeholder="e.g. Vercel"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                  />
                </div>
              )}

              {/* Location & Experience - Used by Salary Estimator */}
              {activeTool.id === 'salary_estimate' && (
                <>
                  <div className="col-12 col-md-3">
                    <label className="form-label small fw-medium text-color-secondary mb-1">Location</label>
                    <input 
                      type="text" 
                      className="form-control form-glass" 
                      placeholder="e.g. San Francisco"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-3">
                    <label className="form-label small fw-medium text-color-secondary mb-1">Experience Level</label>
                    <select className="form-select form-glass" value={experience} onChange={(e) => setExperience(e.target.value)}>
                      <option value="Entry-level">Entry-level (0-2 yrs)</option>
                      <option value="Mid-level">Mid-level (3-5 yrs)</option>
                      <option value="Senior">Senior (5+ yrs)</option>
                      <option value="Staff/Principal">Staff/Principal</option>
                    </select>
                  </div>
                </>
              )}

              {/* Tone - Used by Cover Letter */}
              {activeTool.id === 'cover_letter' && (
                <div className="col-12 col-md-12">
                  <label className="form-label small fw-medium text-color-secondary mb-1">Writing Tone</label>
                  <select className="form-select form-glass" value={tone} onChange={(e) => setTone(e.target.value)}>
                    <option value="Professional">Professional & Formal</option>
                    <option value="Enthusiastic">Enthusiastic & Passionate</option>
                    <option value="Confident">Confident & Direct</option>
                    <option value="Creative">Creative & Unique</option>
                  </select>
                </div>
              )}

              {/* Resume Text - Used by Resume Match */}
              {activeTool.id === 'resume_match' && (
                <div className="col-12">
                  <label className="form-label small fw-medium text-color-secondary mb-1">Paste Your Resume Text *</label>
                  <textarea 
                    className="form-control form-glass" 
                    rows="6" 
                    placeholder="Paste the raw text of your resume here..."
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                  ></textarea>
                </div>
              )}

              {/* Job Description - Used by Cover Letter & Resume Match */}
              {(activeTool.id === 'cover_letter' || activeTool.id === 'resume_match') && (
                <div className="col-12">
                  <label className="form-label small fw-medium text-color-secondary mb-1">Job Description {activeTool.id === 'cover_letter' ? '(Optional but recommended)' : '*'}</label>
                  <textarea 
                    className="form-control form-glass" 
                    rows="5" 
                    placeholder="Paste the target job description here..."
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                  ></textarea>
                </div>
              )}

            </div>

            <div className="mt-4 pt-3 border-top border-theme d-flex justify-content-end">
              <button 
                className="btn btn-primary fw-medium px-4" 
                onClick={handleGenerate}
                disabled={loading}
              >
                {loading ? (
                  <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                ) : (
                  <i className="bi bi-stars me-2"></i>
                )}
                Generate with AI
              </button>
            </div>
          </div>

          {/* Results Card */}
          {(result || loading) && (
            <div className="card border-theme bg-surface p-4 flex-grow-1" style={{ borderRadius: '8px', minHeight: '300px' }}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold text-color-primary m-0">AI Output</h6>
                {result && (
                  <button className="btn btn-sm btn-outline-secondary p-1 px-2" onClick={handleCopy}>
                    <i className="bi bi-clipboard"></i> Copy
                  </button>
                )}
              </div>
              
              <div className="bg-body-secondary border border-theme rounded-2 p-4 h-100 overflow-auto" style={{ maxHeight: '500px' }}>
                {loading ? (
                  <div className="d-flex flex-column align-items-center justify-content-center h-100 text-color-muted">
                    <div className="spinner-border text-primary mb-3" role="status"></div>
                    <span className="small fw-medium">AI is generating your response...</span>
                  </div>
                ) : (
                  <pre className="text-color-primary m-0" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '0.88rem', lineHeight: '1.6' }}>
                    {result}
                  </pre>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default AiIntelligence;
