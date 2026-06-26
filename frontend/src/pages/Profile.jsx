import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../api/authStore.js';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Loader from '../components/Loader.jsx';
import client from '../api/client.js';

const Profile = () => {
  const { user, setUser } = useAuthStore();
  const { addToast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('personal'); // 'personal' | 'preferences' | 'experience' | 'links'

  const [formData, setFormData] = useState({
    name: '',
    title: '',
    bio: '',
    skills: '',
    preferredRoles: '',
    preferredLocations: '',
    linkedinUrl: '',
    githubUrl: '',
    portfolioUrl: '',
    experience: [],
  });

  // Experience entry states
  const [newExp, setNewExp] = useState({
    company: '',
    role: '',
    startDate: '',
    endDate: '',
    current: false,
    description: '',
  });

  useEffect(() => {
    if (user?.profile) {
      setFormData({
        name: user.profile.name || '',
        title: user.profile.title || '',
        bio: user.profile.bio || '',
        skills: user.profile.skills ? user.profile.skills.join(', ') : '',
        preferredRoles: user.profile.preferredRoles ? user.profile.preferredRoles.join(', ') : '',
        preferredLocations: user.profile.preferredLocations ? user.profile.preferredLocations.join(', ') : '',
        linkedinUrl: user.profile.linkedinUrl || '',
        githubUrl: user.profile.githubUrl || '',
        portfolioUrl: user.profile.portfolioUrl || '',
        experience: user.profile.experience || [],
      });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const parsedData = {
      ...formData,
      skills: formData.skills.split(',').map(s => s.trim()).filter(s => s !== ''),
      preferredRoles: formData.preferredRoles.split(',').map(r => r.trim()).filter(r => r !== ''),
      preferredLocations: formData.preferredLocations.split(',').map(l => l.trim()).filter(l => l !== ''),
    };

    try {
      const response = await client.put('/auth/profile', parsedData);
      setUser(response.data.user);
      addToast('Profile details updated successfully!', 'success');
    } catch (error) {
      addToast(error.response?.data?.message || 'Failed to update profile details.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddExperience = (e) => {
    e.preventDefault();
    if (!newExp.company || !newExp.role || !newExp.startDate) {
      addToast('Company name, role title, and start date are required.', 'error');
      return;
    }

    setFormData((prev) => ({
      ...prev,
      experience: [...prev.experience, newExp],
    }));

    setNewExp({
      company: '',
      role: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
    });

    addToast('Work experience entry added. Save profile to save changes.', 'info');
  };

  const handleRemoveExperience = (idxToRemove) => {
    setFormData((prev) => ({
      ...prev,
      experience: prev.experience.filter((_, idx) => idx !== idxToRemove),
    }));
    addToast('Work experience entry removed. Save profile to save changes.', 'info');
  };

  const handleExpChange = (e) => {
    const { name, value, type, checked } = e.target;
    setNewExp((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const formatExpDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short' });
  };

  if (loading) return <Loader />;

  const tabs = [
    { id: 'personal', label: 'Personal Specs', icon: 'bi-person' },
    { id: 'preferences', label: 'Preferences', icon: 'bi-sliders' },
    { id: 'experience', label: 'Work History', icon: 'bi-briefcase' },
    { id: 'links', label: 'Social Portals', icon: 'bi-globe' },
  ];

  const inputCls = 'form-control form-glass';
  const labelCls = 'form-label text-color-secondary small fw-medium mb-1';

  return (
    <div>
      {/* Page Header */}
      <PageHeader 
        title="My Career Profile" 
        subtitle="Configure your application data to feed our AI recommendation models." 
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'My Profile' }]}
      />

      <div className="card p-0 overflow-hidden">
        {/* Navigation Tabs */}
        <div className="bg-body-tertiary border-bottom border-theme p-2.5">
          <div className="nav nav-pills gap-1 p-0.5 rounded bg-transparent">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`nav-link btn btn-sm py-2 px-3 border-0 d-flex align-items-center gap-1.5 ${activeTab === tab.id ? 'active bg-primary text-white fw-semibold' : 'text-color-secondary bg-transparent'}`}
                style={{ fontSize: '0.8rem', borderRadius: '6px' }}
                onClick={() => setActiveTab(tab.id)}
              >
                <i className={`bi ${tab.icon}`}></i>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Form panel */}
        <form onSubmit={handleSubmit}>
          <div className="card-body p-4">
            {/* Tab: Personal Specs */}
            {activeTab === 'personal' && (
              <div className="row g-3" style={{ maxWidth: '600px' }}>
                <div className="col-12">
                  <label className={labelCls}>Full Name</label>
                  <input
                    type="text"
                    name="name"
                    className={inputCls}
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. John Doe"
                  />
                </div>
                <div className="col-12">
                  <label className={labelCls}>Professional Title</label>
                  <input
                    type="text"
                    name="title"
                    className={inputCls}
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g. Lead Frontend Architect"
                  />
                </div>
                <div className="col-12">
                  <label className={labelCls}>Personal Bio</label>
                  <textarea
                    name="bio"
                    rows="5"
                    className={inputCls}
                    value={formData.bio}
                    onChange={handleChange}
                    placeholder="Summarize your tech skills, years of experience, and achievements..."
                  />
                </div>
              </div>
            )}

            {/* Tab: Preferences */}
            {activeTab === 'preferences' && (
              <div className="row g-3" style={{ maxWidth: '600px' }}>
                <div className="col-12">
                  <label className={labelCls}>Skills (comma-separated)</label>
                  <input
                    type="text"
                    name="skills"
                    className={inputCls}
                    value={formData.skills}
                    onChange={handleChange}
                    placeholder="e.g. React, Node.js, AWS, Kubernetes"
                  />
                </div>
                <div className="col-12">
                  <label className={labelCls}>Preferred Roles (comma-separated)</label>
                  <input
                    type="text"
                    name="preferredRoles"
                    className={inputCls}
                    value={formData.preferredRoles}
                    onChange={handleChange}
                    placeholder="e.g. Full Stack Engineer, Engineering Manager"
                  />
                </div>
                <div className="col-12">
                  <label className={labelCls}>Preferred Locations (comma-separated)</label>
                  <input
                    type="text"
                    name="preferredLocations"
                    className={inputCls}
                    value={formData.preferredLocations}
                    onChange={handleChange}
                    placeholder="e.g. San Francisco, London, Remote"
                  />
                </div>
              </div>
            )}

            {/* Tab: Work History */}
            {activeTab === 'experience' && (
              <div className="row g-4">
                {/* Experiences List */}
                <div className="col-12">
                  <span className="text-uppercase text-color-muted fw-bold d-block mb-3" style={{ fontSize: '0.65rem', letterSpacing: '0.05em' }}>
                    Current Experience Timeline
                  </span>

                  {formData.experience.length > 0 ? (
                    <div className="row g-3">
                      {formData.experience.map((exp, idx) => (
                        <div key={idx} className="col-12 col-md-6">
                          <div className="card p-3 border border-theme bg-surface shadow-sm position-relative">
                            <button
                              type="button"
                              onClick={() => handleRemoveExperience(idx)}
                              className="btn btn-sm btn-outline-danger p-0 border-0 rounded-circle d-flex align-items-center justify-content-center position-absolute"
                              style={{ width: '28px', height: '28px', top: '10px', right: '10px' }}
                              title="Delete entry"
                            >
                              <i className="bi bi-trash-fill"></i>
                            </button>
                            <h6 className="fw-bold text-color-primary m-0" style={{ fontSize: '0.88rem' }}>{exp.role}</h6>
                            <span className="text-color-secondary small d-block mb-1.5">{exp.company}</span>
                            
                            <span className="badge bg-body-secondary text-color-secondary border border-theme rounded-pill py-1 px-2.5 d-inline-block w-fit mb-2" style={{ fontSize: '0.68rem', width: 'fit-content' }}>
                              {formatExpDate(exp.startDate)} - {exp.current ? 'Present' : formatExpDate(exp.endDate)}
                            </span>
                            {exp.description && (
                              <p className="text-color-muted small mb-0 text-truncate-3" style={{ fontSize: '0.78rem', lineHeight: '1.4' }}>{exp.description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 border border-dashed rounded-3" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
                      <p className="text-color-muted small mb-0">No experience records added. Create one using the form below.</p>
                    </div>
                  )}
                </div>

                {/* Add Experience Form */}
                <div className="col-12">
                  <div className="border border-theme rounded p-3 bg-body-tertiary" style={{ maxWidth: '600px' }}>
                    <h6 className="fw-bold text-color-primary mb-3" style={{ fontSize: '0.85rem' }}>Append Work Experience</h6>
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label className={labelCls}>Company Name</label>
                        <input
                          type="text"
                          name="company"
                          className={`${inputCls} form-control-sm`}
                          value={newExp.company}
                          onChange={handleExpChange}
                          placeholder="e.g. Google"
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className={labelCls}>Role / Title</label>
                        <input
                          type="text"
                          name="role"
                          className={`${inputCls} form-control-sm`}
                          value={newExp.role}
                          onChange={handleExpChange}
                          placeholder="e.g. Software Engineer"
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <label className={labelCls}>Start Date</label>
                        <input
                          type="date"
                          name="startDate"
                          className={`${inputCls} form-control-sm`}
                          value={newExp.startDate}
                          onChange={handleExpChange}
                        />
                      </div>
                      <div className="col-12 col-md-4">
                        <label className={labelCls}>End Date</label>
                        <input
                          type="date"
                          name="endDate"
                          className={`${inputCls} form-control-sm`}
                          value={newExp.endDate}
                          onChange={handleExpChange}
                          disabled={newExp.current}
                        />
                      </div>
                      <div className="col-12 col-md-4 d-flex align-items-end pb-1.5">
                        <div className="form-check">
                          <input
                            type="checkbox"
                            name="current"
                            id="currentWorkCheck"
                            className="form-check-input"
                            checked={newExp.current}
                            onChange={handleExpChange}
                          />
                          <label htmlFor="currentWorkCheck" className="form-check-label text-color-secondary small">
                            Current role
                          </label>
                        </div>
                      </div>
                      <div className="col-12">
                        <label className={labelCls}>Description</label>
                        <textarea
                          name="description"
                          rows="3"
                          className={`${inputCls} form-control-sm`}
                          value={newExp.description}
                          onChange={handleExpChange}
                          placeholder="List key technologies used and main achievements..."
                        />
                      </div>
                      <div className="col-12 text-end">
                        <button 
                          type="button" 
                          onClick={handleAddExperience} 
                          className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1.5"
                        >
                          <i className="bi bi-plus-lg"></i>
                          <span>Append Experience</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Social Links */}
            {activeTab === 'links' && (
              <div className="row g-3" style={{ maxWidth: '600px' }}>
                <div className="col-12">
                  <label className={labelCls}>LinkedIn URL</label>
                  <div className="input-group">
                    <span className="input-group-text bg-body-secondary border-theme text-color-secondary"><i className="bi bi-linkedin"></i></span>
                    <input
                      type="url"
                      name="linkedinUrl"
                      className={inputCls}
                      value={formData.linkedinUrl}
                      onChange={handleChange}
                      placeholder="https://linkedin.com/in/username"
                    />
                  </div>
                </div>
                <div className="col-12">
                  <label className={labelCls}>GitHub URL</label>
                  <div className="input-group">
                    <span className="input-group-text bg-body-secondary border-theme text-color-secondary"><i className="bi bi-github"></i></span>
                    <input
                      type="url"
                      name="githubUrl"
                      className={inputCls}
                      value={formData.githubUrl}
                      onChange={handleChange}
                      placeholder="https://github.com/username"
                    />
                  </div>
                </div>
                <div className="col-12">
                  <label className={labelCls}>Portfolio URL</label>
                  <div className="input-group">
                    <span className="input-group-text bg-body-secondary border-theme text-color-secondary"><i className="bi bi-globe"></i></span>
                    <input
                      type="url"
                      name="portfolioUrl"
                      className={inputCls}
                      value={formData.portfolioUrl}
                      onChange={handleChange}
                      placeholder="https://myportfolio.com"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Form Actions Footer */}
          <div className="card-footer border-top border-theme p-3 text-end bg-surface">
            <button 
              type="submit" 
              className="btn btn-primary d-inline-flex align-items-center gap-2" 
              disabled={saving}
            >
              {saving ? (
                <span className="spinner-border spinner-border-sm" role="status"></span>
              ) : (
                <>
                  <i className="bi bi-check-lg"></i>
                  <span>Save Profile Details</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;
