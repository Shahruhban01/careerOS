import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../api/authStore.js';
import { useToast } from '../context/ToastContext.jsx';
import client from '../api/client.js';
import Loader from '../components/Loader.jsx';

const Profile = () => {
  const { user, setUser } = useAuthStore();
  const { addToast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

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

  // Add work experience to temporary list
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

    // Reset inputs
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

  // Remove work experience from list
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

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short' });
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="mb-4">
        <h1 className="fw-bold text-gradient m-0">My Career Profile</h1>
        <p className="text-color-secondary mb-0">Configure your application data to feed our AI recommendation models.</p>
      </div>

      <div className="card glass-card p-4">
        <form onSubmit={handleSubmit}>
          <div className="row g-4">
            {/* Personal details */}
            <div className="col-12 col-md-6">
              <h5 className="fw-bold text-gradient mb-3"><i className="bi bi-person-fill me-2"></i>Personal Details</h5>
              <div className="mb-3">
                <label className="form-label text-color-secondary">Full Name</label>
                <input
                  type="text"
                  name="name"
                  className="form-control form-glass"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="John Doe"
                />
              </div>
              <div className="mb-3">
                <label className="form-label text-color-secondary">Professional Title</label>
                <input
                  type="text"
                  name="title"
                  className="form-control form-glass"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Senior React Developer"
                />
              </div>
              <div className="mb-3">
                <label className="form-label text-color-secondary">Bio</label>
                <textarea
                  name="bio"
                  rows="4"
                  className="form-control form-glass"
                  value={formData.bio}
                  onChange={handleChange}
                  placeholder="Brief summary of your professional expertise..."
                />
              </div>
            </div>

            {/* Career details */}
            <div className="col-12 col-md-6">
              <h5 className="fw-bold text-gradient mb-3"><i className="bi bi-gear-fill me-2"></i>Preference Filters</h5>
              <div className="mb-3">
                <label className="form-label text-color-secondary">Skills (comma-separated)</label>
                <input
                  type="text"
                  name="skills"
                  className="form-control form-glass"
                  value={formData.skills}
                  onChange={handleChange}
                  placeholder="React, Express, MongoDB, Node.js"
                />
              </div>
              <div className="mb-3">
                <label className="form-label text-color-secondary">Preferred Roles (comma-separated)</label>
                <input
                  type="text"
                  name="preferredRoles"
                  className="form-control form-glass"
                  value={formData.preferredRoles}
                  onChange={handleChange}
                  placeholder="Frontend Architect, Full Stack Developer"
                />
              </div>
              <div className="mb-3">
                <label className="form-label text-color-secondary">Preferred Locations (comma-separated)</label>
                <input
                  type="text"
                  name="preferredLocations"
                  className="form-control form-glass"
                  value={formData.preferredLocations}
                  onChange={handleChange}
                  placeholder="San Francisco, London, Remote"
                />
              </div>
            </div>

            {/* Experiences list */}
            <div className="col-12">
              <hr className="border-theme" />
              <h5 className="fw-bold text-gradient mb-3"><i className="bi bi-briefcase-fill me-2"></i>Work Experience History</h5>
              
              {formData.experience.length > 0 ? (
                <div className="row g-3 mb-4">
                  {formData.experience.map((exp, idx) => (
                    <div key={idx} className="col-12 col-lg-6">
                      <div className="glass-panel border-theme p-3 position-relative" style={{ borderRadius: '12px' }}>
                        <button
                          type="button"
                          onClick={() => handleRemoveExperience(idx)}
                          className="btn btn-sm btn-outline-danger position-absolute top-3 end-3 border-0 rounded-circle"
                          style={{ width: '32px', height: '32px', padding: 0 }}
                          title="Remove Entry"
                        >
                          <i className="bi bi-trash-fill"></i>
                        </button>
                        <h6 className="fw-bold text-color-primary m-0">{exp.role}</h6>
                        <span className="text-color-secondary small d-block mb-2">{exp.company}</span>
                        <span className="badge bg-indigo-900 text-indigo-200 small mb-2" style={{ backgroundColor: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-color)' }}>
                          {formatDate(exp.startDate)} - {exp.current ? 'Present' : formatDate(exp.endDate)}
                        </span>
                        {exp.description && (
                          <p className="text-color-muted small m-0 text-truncate-3">{exp.description}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-color-muted small text-center py-3">No work experiences added yet. Fill out the form below to append entries.</p>
              )}

              {/* Add experience form inside a subcard */}
              <div className="glass-panel border-theme p-4 mt-3" style={{ borderRadius: '12px', background: 'rgba(255,255,255,0.01)' }}>
                <h6 className="fw-semibold text-color-primary mb-3">Add Experience Entry</h6>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label text-color-secondary small">Company Name</label>
                    <input
                      type="text"
                      name="company"
                      className="form-control form-glass form-control-sm"
                      value={newExp.company}
                      onChange={handleExpChange}
                      placeholder="E.g., Google"
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label text-color-secondary small">Role / Job Title</label>
                    <input
                      type="text"
                      name="role"
                      className="form-control form-glass form-control-sm"
                      value={newExp.role}
                      onChange={handleExpChange}
                      placeholder="E.g., Software Engineer"
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label text-color-secondary small">Start Date</label>
                    <input
                      type="date"
                      name="startDate"
                      className="form-control form-glass form-control-sm"
                      value={newExp.startDate}
                      onChange={handleExpChange}
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label text-color-secondary small">End Date</label>
                    <input
                      type="date"
                      name="endDate"
                      className="form-control form-glass form-control-sm"
                      value={newExp.endDate}
                      onChange={handleExpChange}
                      disabled={newExp.current}
                    />
                  </div>
                  <div className="col-12 col-md-4 d-flex align-items-end pb-2">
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
                    <label className="form-label text-color-secondary small">Description</label>
                    <textarea
                      name="description"
                      rows="3"
                      className="form-control form-glass form-control-sm"
                      value={newExp.description}
                      onChange={handleExpChange}
                      placeholder="Summarize your main responsibilities and achievements..."
                    />
                  </div>
                  <div className="col-12 text-end">
                    <button type="button" onClick={handleAddExperience} className="btn btn-glass-secondary btn-sm d-inline-flex align-items-center gap-1">
                      <i className="bi bi-plus-lg"></i>
                      <span>Add Experience</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Links */}
            <div className="col-12">
              <hr className="border-theme" />
              <h5 className="fw-bold text-gradient mb-3"><i className="bi bi-globe me-2"></i>Social Portals</h5>
              <div className="row g-3">
                <div className="col-12 col-md-4">
                  <label className="form-label text-color-secondary">LinkedIn Profile URL</label>
                  <div className="input-group">
                    <span className="input-group-text form-glass border-end-0" style={{ color: 'var(--text-secondary)' }}><i className="bi bi-linkedin"></i></span>
                    <input
                      type="url"
                      name="linkedinUrl"
                      className="form-control form-glass"
                      value={formData.linkedinUrl}
                      onChange={handleChange}
                      placeholder="https://linkedin.com/in/username"
                    />
                  </div>
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label text-color-secondary">GitHub Profile URL</label>
                  <div className="input-group">
                    <span className="input-group-text form-glass border-end-0" style={{ color: 'var(--text-secondary)' }}><i className="bi bi-github"></i></span>
                    <input
                      type="url"
                      name="githubUrl"
                      className="form-control form-glass"
                      value={formData.githubUrl}
                      onChange={handleChange}
                      placeholder="https://github.com/username"
                    />
                  </div>
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label text-color-secondary">Portfolio Website URL</label>
                  <div className="input-group">
                    <span className="input-group-text form-glass border-end-0" style={{ color: 'var(--text-secondary)' }}><i className="bi bi-globe"></i></span>
                    <input
                      type="url"
                      name="portfolioUrl"
                      className="form-control form-glass"
                      value={formData.portfolioUrl}
                      onChange={handleChange}
                      placeholder="https://portfolio.com"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="col-12 mt-4 text-end">
              <button type="submit" className="btn btn-premium d-inline-flex align-items-center gap-2" disabled={saving}>
                {saving ? (
                  <span className="spinner-border spinner-border-sm" role="status"></span>
                ) : (
                  <>
                    <i className="bi bi-save2-fill"></i>
                    <span>Save Profile Details</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;
