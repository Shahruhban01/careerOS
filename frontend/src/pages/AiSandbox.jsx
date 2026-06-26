import React, { useState } from 'react';
import client from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';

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

  return (
    <div>
      <div className="mb-4">
        <h1 className="fw-bold text-gradient m-0">AI Service Sandbox</h1>
        <p className="text-color-secondary mb-0">Directly test the Gemini AI integration layer configuration.</p>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-5">
          <div className="card glass-card">
            <h5 className="fw-bold text-color-primary mb-3">AI Config & Prompt</h5>
            <form onSubmit={handleRunPrompt}>
              <div className="mb-3">
                <label className="form-label text-color-secondary">System Instruction</label>
                <textarea
                  className="form-control form-glass"
                  rows="3"
                  value={systemInstruction}
                  onChange={(e) => setSystemInstruction(e.target.value)}
                  placeholder="E.g., You are a strict ATS parser..."
                />
              </div>
              <div className="mb-3">
                <label className="form-label text-color-secondary">User Prompt</label>
                <textarea
                  className="form-control form-glass"
                  rows="6"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Type what you want to ask the AI models..."
                  required
                />
              </div>
              <button type="submit" className="btn btn-premium w-100 d-flex align-items-center justify-content-center gap-2" disabled={loading}>
                {loading ? (
                  <span className="spinner-border spinner-border-sm" role="status"></span>
                ) : (
                  <>
                    <i className="bi bi-cpu-fill"></i>
                    <span>Execute Gemini Prompt</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        <div className="col-12 col-lg-7">
          <div className="card glass-card h-100 d-flex flex-column">
            <h5 className="fw-bold text-color-primary mb-3">AI Response Panel</h5>
            <div className="flex-grow-1 glass-panel border-theme p-3 rounded-3 position-relative" style={{ minHeight: '300px', background: 'rgba(0,0,0,0.2)' }}>
              {loading ? (
                <div className="d-flex flex-column align-items-center justify-content-center position-absolute top-50 start-50 translate-middle">
                  <div className="spinner-border text-primary mb-2" role="status"></div>
                  <span className="text-color-secondary small">Gemini generating response...</span>
                </div>
              ) : result ? (
                <pre className="text-color-primary m-0" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                  {result}
                </pre>
              ) : (
                <div className="text-color-muted text-center position-absolute top-50 start-50 translate-middle">
                  <i className="bi bi-robot fs-1 d-block mb-2"></i>
                  <span>AI response will stream here once executed.</span>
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
