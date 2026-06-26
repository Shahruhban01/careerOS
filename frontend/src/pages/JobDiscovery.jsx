import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { getDiscoveryJobs, bookmarkJob } from '../api/jobDiscoveryApi.js';
import { useNavigate } from 'react-router-dom';

const JobDiscovery = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [activeTag, setActiveTag] = useState('');
  const [bookmarkingId, setBookmarkingId] = useState(null);
  
  const { addToast } = useToast();
  const navigate = useNavigate();

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (remoteOnly) params.remote = true;
      if (activeTag) params.tag = activeTag;
      
      const res = await getDiscoveryJobs(params);
      setJobs(res.data.jobs || []);
    } catch (err) {
      addToast('Failed to load discovery feed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchJobs();
    }, 400);
    return () => clearTimeout(delayDebounceFn);
  }, [search, remoteOnly, activeTag]);

  const handleBookmark = async (jobId) => {
    setBookmarkingId(jobId);
    try {
      await bookmarkJob(jobId);
      addToast('Job saved to your tracker!', 'success');
      // Update UI to show saved state
      setJobs(jobs.map(j => j._id === jobId ? { ...j, saved: true } : j));
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save job.', 'error');
    } finally {
      setBookmarkingId(null);
    }
  };

  const formatCurrency = (amount, currency = 'USD') => {
    if (!amount) return 'N/A';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  };

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="Job Discovery"
        subtitle="Explore trending roles, remote opportunities, and mass-hiring companies."
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Discovery' }]}
      />

      {/* Filters Toolbar */}
      <div className="bg-surface border-theme p-3 rounded-2 mb-4 mt-2">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-5">
            <div className="input-group">
              <span className="input-group-text bg-body-secondary border-theme text-color-muted">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control form-glass"
                placeholder="Search roles, companies..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-auto">
            <div className="form-check form-switch mt-1">
              <input 
                className="form-check-input cursor-pointer" 
                type="checkbox" 
                role="switch" 
                id="remoteSwitch" 
                checked={remoteOnly}
                onChange={(e) => setRemoteOnly(e.target.checked)}
              />
              <label className="form-check-label text-color-secondary fw-medium small cursor-pointer" htmlFor="remoteSwitch">
                Remote Only
              </label>
            </div>
          </div>
          <div className="col d-flex gap-2 justify-content-md-end overflow-auto pb-2 pb-md-0 hide-scrollbar">
            {['Trending', 'Mass Hiring', 'AI', 'Fintech'].map(tag => (
              <button 
                key={tag}
                onClick={() => setActiveTag(activeTag === tag ? '' : tag)}
                className={`btn btn-sm rounded-pill px-3 fw-medium ${activeTag === tag ? 'btn-primary' : 'btn-outline-secondary bg-body border-theme text-color-secondary'}`}
                style={{ whiteSpace: 'nowrap' }}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Job Feed */}
      {loading ? (
        <div className="d-flex justify-content-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon="bi-binoculars"
          title="No jobs found"
          message="Try adjusting your search criteria or tags."
        />
      ) : (
        <div className="row g-3">
          {jobs.map(job => (
            <div key={job._id} className="col-12 col-xl-6">
              <div className="card border-theme bg-surface h-100 hover-bg-body transition-all" style={{ borderRadius: '8px' }}>
                <div className="card-body p-4 d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <h5 className="card-title fw-bold text-color-primary mb-1">{job.jobTitle}</h5>
                      <div className="d-flex align-items-center gap-2 text-color-secondary fw-medium small">
                        <i className="bi bi-building"></i> {job.company}
                        <span className="text-color-muted">•</span>
                        <i className="bi bi-geo-alt"></i> {job.location} ({job.locationType})
                      </div>
                    </div>
                    <div className="d-flex flex-column align-items-end gap-2">
                      <div className="d-flex gap-1 flex-wrap justify-content-end">
                        {job.tags.map((tag, idx) => (
                          <span key={idx} className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <span className="text-success fw-bold small">
                        {formatCurrency(job.salaryMin)} - {formatCurrency(job.salaryMax)}
                      </span>
                    </div>
                  </div>
                  
                  <p className="card-text text-color-muted small mt-3 mb-4 flex-grow-1 line-clamp-2">
                    {job.description}
                  </p>

                  <div className="d-flex align-items-center justify-content-between mt-auto pt-3 border-top border-theme">
                    <button 
                      className="btn btn-sm btn-link text-decoration-none text-color-secondary fw-medium p-0"
                      onClick={() => window.alert('Company profile opening simulated.')}
                    >
                      View Company <i className="bi bi-arrow-right ms-1"></i>
                    </button>

                    {job.saved ? (
                      <button className="btn btn-sm btn-success fw-medium px-3" onClick={() => navigate('/jobs')}>
                        <i className="bi bi-check2-circle me-1"></i> Saved to Tracker
                      </button>
                    ) : (
                      <button 
                        className="btn btn-sm btn-primary fw-medium px-4" 
                        onClick={() => handleBookmark(job._id)}
                        disabled={bookmarkingId === job._id}
                      >
                        {bookmarkingId === job._id ? (
                          <span className="spinner-border spinner-border-sm" role="status"></span>
                        ) : (
                          <><i className="bi bi-bookmark-plus me-1"></i> Save to Tracker</>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default JobDiscovery;
