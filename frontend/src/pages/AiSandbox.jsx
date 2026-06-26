import React, { useState } from 'react';
import client from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';

const AiSandbox = () => {
  const [prompt, setPrompt] = useState('');
  const [systemInstruction, setSystemInstruction] = useState('You are an expert career coach helping job seekers optimize their application assets.');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { addToast } = useToast();

  const handleRunPrompt = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setLoading(true);
    setResult('');
    try {
      const response = await client.post('/ai/test', {
        prompt,
        systemInstruction,
      });
      setResult(response.data.data.response);
      addToast('AI evaluation completed successfully!', 'success');
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to execute AI request.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = 'form-control form-glass';
  const labelCls = 'form-label text-color-secondary small fw-medium mb-1';

  return (
    <div>
      {/* Page Header */}
      <PageHeader 
        title="AI Service Sandbox" 
        subtitle="Directly test the Gemini AI integration layer configuration." 
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'AI Sandbox' }]}
      />

      <div className="row g-3">
        {/* Configurations Form */}
        <div className="col-12 col-lg-5">
          <div className="card p-3">
            <h6 className="fw-bold text-color-primary mb-3">AI Config & User Prompt</h6>
            <form onSubmit={handleRunPrompt}>
              <div className="mb-3">
                <label className={labelCls}>System Instructions</label>
                <textarea
                  className={inputCls}
                  rows="3"
                  value={systemInstruction}
                  onChange={(e) => setSystemInstruction(e.target.value)}
                  placeholder="e.g. You are a strict ATS resume parser..."
                />
              </div>
              <div className="mb-3">
                <label className={labelCls}>User Prompt *</label>
                <textarea
                  className={inputCls}
                  rows="6"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Type the prompt content to test..."
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2" disabled={loading}>
                {loading ? (
                  <span className="spinner-border spinner-border-sm" role="status"></span>
                ) : (
                  <>
                    <i className="bi bi-cpu"></i>
                    <span>Execute Gemini Prompt</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Response Panel */}
        <div className="col-12 col-lg-7">
          <div className="card p-3 h-100 d-flex flex-column" style={{ minHeight: '350px' }}>
            <h6 className="fw-bold text-color-primary mb-3">AI Response Panel</h6>
            
            <div className="flex-grow-1 border border-theme bg-body-tertiary p-3 rounded-3 position-relative" style={{ minHeight: '260px' }}>
              {loading ? (
                <div className="d-flex flex-column align-items-center justify-content-center position-absolute top-50 start-50 translate-middle">
                  <div className="career-spinner mb-2" />
                  <span className="text-color-muted small">Gemini generating response...</span>
                </div>
              ) : result ? (
                <pre className="text-color-primary m-0 small" style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--mono)', lineHeight: '1.6' }}>
                  {result}
                </pre>
              ) : (
                <div className="text-color-muted text-center position-absolute top-50 start-50 translate-middle w-75">
                  <i className="bi bi-robot fs-1 d-block mb-1 text-color-muted"></i>
                  <span className="small text-color-secondary">Response output will show here.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AiSandbox;
