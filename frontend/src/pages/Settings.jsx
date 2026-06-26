import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext.jsx';
import { useAuthStore } from '../api/authStore.js';
import PageHeader from '../components/PageHeader.jsx';
import { getSettings, updateSettings, exportAllData, deleteAccount } from '../api/settingsApi.js';

const TABS = [
  { id: 'general', label: 'General', icon: 'bi-gear' },
  { id: 'notifications', label: 'Notifications', icon: 'bi-bell' },
  { id: 'ai', label: 'AI Configuration', icon: 'bi-cpu' },
  { id: 'appearance', label: 'Appearance', icon: 'bi-palette' },
  { id: 'data', label: 'Data & Privacy', icon: 'bi-shield-lock' },
  { id: 'danger', label: 'Danger Zone', icon: 'bi-exclamation-triangle' },
];

const Settings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { addToast } = useToast();
  const navigate = useNavigate();
  const logout = useAuthStore(s => s.logout);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await getSettings();
        setSettings(res.data.settings);
      } catch (err) {
        addToast('Failed to load settings.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, [addToast]);

  const handleSave = async (section, data) => {
    setSaving(true);
    try {
      const res = await updateSettings({ [section]: data });
      setSettings(res.data.settings);
      addToast('Settings saved.', 'success');
    } catch (err) {
      addToast('Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await exportAllData();
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `careeros-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      addToast('Data exported successfully!', 'success');
    } catch (err) {
      addToast('Export failed.', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('Are you absolutely sure? This will permanently delete your account and all associated data. This action cannot be undone.')) return;
    try {
      await deleteAccount();
      addToast('Account deleted.', 'info');
      logout();
      navigate('/login');
    } catch (err) {
      addToast('Failed to delete account.', 'error');
    }
  };

  if (loading) return <div className="d-flex justify-content-center py-5"><div className="spinner-border text-primary"></div></div>;
  if (!settings) return null;

  const labelCls = 'form-label small fw-medium text-color-secondary mb-1';

  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="Settings"
        subtitle="Manage your preferences, AI configuration, and account."
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Settings' }]}
      />

      <div className="row g-3 mt-1">
        {/* Left Tab Navigation */}
        <div className="col-12 col-md-3">
          <div className="card border-theme bg-surface p-3" style={{ borderRadius: '8px' }}>
            <div className="nav flex-column gap-1">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`btn btn-sm text-start py-2 px-3 fw-medium ${activeTab === tab.id ? 'btn-primary' : 'btn-outline-secondary bg-body border-theme text-color-secondary'}`}
                  style={{ borderRadius: '6px' }}
                >
                  <i className={`bi ${tab.icon} me-2`}></i>{tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Content Panel */}
        <div className="col-12 col-md-9">
          <div className="card border-theme bg-surface p-4" style={{ borderRadius: '8px' }}>

            {/* General */}
            {activeTab === 'general' && (
              <div style={{ maxWidth: '500px' }}>
                <h6 className="fw-bold text-color-primary mb-4">General Settings</h6>
                <div className="mb-3">
                  <label className={labelCls}>Default Currency</label>
                  <select className="form-select form-glass" value={settings.general?.defaultCurrency || 'USD'} onChange={(e) => setSettings({ ...settings, general: { ...settings.general, defaultCurrency: e.target.value } })}>
                    {['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="mb-4">
                  <label className={labelCls}>Timezone</label>
                  <input type="text" className="form-control form-glass" value={settings.general?.timezone || 'UTC'} onChange={(e) => setSettings({ ...settings, general: { ...settings.general, timezone: e.target.value } })} placeholder="e.g. America/New_York" />
                </div>
                <button className="btn btn-primary btn-sm fw-medium" disabled={saving} onClick={() => handleSave('general', settings.general)}>
                  {saving ? <span className="spinner-border spinner-border-sm"></span> : 'Save Changes'}
                </button>
              </div>
            )}

            {/* Notifications */}
            {activeTab === 'notifications' && (
              <div style={{ maxWidth: '500px' }}>
                <h6 className="fw-bold text-color-primary mb-4">Notification Preferences</h6>
                {[
                  { key: 'interviewReminders', label: 'Interview Reminders', desc: 'Get notified about upcoming interviews' },
                  { key: 'followUpReminders', label: 'Follow-up Reminders', desc: 'Reminder for stale applications needing follow-ups' },
                  { key: 'trendingJobs', label: 'Trending Jobs', desc: 'Alerts about trending and mass-hiring companies' },
                  { key: 'aiSuggestions', label: 'AI Suggestions', desc: 'Proactive AI career recommendations' },
                  { key: 'systemNotifications', label: 'System Notifications', desc: 'Platform updates and announcements' },
                ].map(item => (
                  <div key={item.key} className="d-flex justify-content-between align-items-center py-3 border-bottom border-theme">
                    <div>
                      <span className="fw-medium text-color-primary d-block" style={{ fontSize: '0.88rem' }}>{item.label}</span>
                      <span className="text-color-muted small">{item.desc}</span>
                    </div>
                    <div className="form-check form-switch m-0">
                      <input className="form-check-input" type="checkbox" checked={settings.notifications?.[item.key] ?? true} onChange={(e) => setSettings({ ...settings, notifications: { ...settings.notifications, [item.key]: e.target.checked } })} />
                    </div>
                  </div>
                ))}
                <button className="btn btn-primary btn-sm fw-medium mt-4" disabled={saving} onClick={() => handleSave('notifications', settings.notifications)}>
                  {saving ? <span className="spinner-border spinner-border-sm"></span> : 'Save Preferences'}
                </button>
              </div>
            )}

            {/* AI Configuration */}
            {activeTab === 'ai' && (
              <div style={{ maxWidth: '500px' }}>
                <h6 className="fw-bold text-color-primary mb-4">AI Configuration</h6>
                <div className="mb-3">
                  <label className={labelCls}>Gemini Model</label>
                  <select className="form-select form-glass" value={settings.ai?.model || 'gemini-3.1-flash-lite'} onChange={(e) => setSettings({ ...settings, ai: { ...settings.ai, model: e.target.value } })}>
                    <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite (Fast)</option>
                    <option value="gemini-2.5-flash">Gemini 2.5 Flash (Balanced)</option>
                    <option value="gemini-2.5-pro">Gemini 2.5 Pro (Best)</option>
                  </select>
                </div>
                <div className="mb-4">
                  <label className={labelCls}>Custom API Key (Optional)</label>
                  <input type="password" className="form-control form-glass" value={settings.ai?.apiKey || ''} onChange={(e) => setSettings({ ...settings, ai: { ...settings.ai, apiKey: e.target.value } })} placeholder="Overrides server-side key" />
                  <small className="text-color-muted d-block mt-1">Leave blank to use the server default.</small>
                </div>
                <button className="btn btn-primary btn-sm fw-medium" disabled={saving} onClick={() => handleSave('ai', settings.ai)}>
                  {saving ? <span className="spinner-border spinner-border-sm"></span> : 'Save AI Settings'}
                </button>
              </div>
            )}

            {/* Appearance */}
            {activeTab === 'appearance' && (
              <div style={{ maxWidth: '500px' }}>
                <h6 className="fw-bold text-color-primary mb-4">Appearance</h6>
                <div className="mb-3">
                  <label className={labelCls}>Theme</label>
                  <div className="d-flex gap-2">
                    {['light', 'dark', 'system'].map(t => (
                      <button key={t} onClick={() => setSettings({ ...settings, appearance: { ...settings.appearance, theme: t } })} className={`btn btn-sm px-3 fw-medium ${settings.appearance?.theme === t ? 'btn-primary' : 'btn-outline-secondary bg-body border-theme text-color-secondary'}`} style={{ textTransform: 'capitalize' }}>{t}</button>
                    ))}
                  </div>
                </div>
                <div className="d-flex justify-content-between align-items-center py-3 border-bottom border-theme mb-4">
                  <div>
                    <span className="fw-medium text-color-primary d-block" style={{ fontSize: '0.88rem' }}>Compact Mode</span>
                    <span className="text-color-muted small">Reduce spacing for denser information display</span>
                  </div>
                  <div className="form-check form-switch m-0">
                    <input className="form-check-input" type="checkbox" checked={settings.appearance?.compactMode ?? false} onChange={(e) => setSettings({ ...settings, appearance: { ...settings.appearance, compactMode: e.target.checked } })} />
                  </div>
                </div>
                <button className="btn btn-primary btn-sm fw-medium" disabled={saving} onClick={() => handleSave('appearance', settings.appearance)}>
                  {saving ? <span className="spinner-border spinner-border-sm"></span> : 'Save Appearance'}
                </button>
              </div>
            )}

            {/* Data & Privacy */}
            {activeTab === 'data' && (
              <div style={{ maxWidth: '500px' }}>
                <h6 className="fw-bold text-color-primary mb-4">Data & Privacy</h6>
                <div className="card border-theme bg-body-secondary p-4 mb-3" style={{ borderRadius: '8px' }}>
                  <h6 className="fw-bold text-color-primary mb-1" style={{ fontSize: '0.88rem' }}>Export All Data</h6>
                  <p className="text-color-muted small mb-3">Download a JSON file containing all your applications, interviews, resumes, documents, companies, and settings.</p>
                  <button className="btn btn-outline-primary btn-sm fw-medium" onClick={handleExport}>
                    <i className="bi bi-download me-1"></i> Export My Data
                  </button>
                </div>
              </div>
            )}

            {/* Danger Zone */}
            {activeTab === 'danger' && (
              <div style={{ maxWidth: '500px' }}>
                <h6 className="fw-bold text-danger mb-4">Danger Zone</h6>
                <div className="card border-danger bg-danger-subtle p-4" style={{ borderRadius: '8px' }}>
                  <h6 className="fw-bold text-danger mb-1" style={{ fontSize: '0.88rem' }}>Delete Account</h6>
                  <p className="text-color-muted small mb-3">Permanently delete your account and all associated data. This action is irreversible.</p>
                  <button className="btn btn-danger btn-sm fw-medium" onClick={handleDeleteAccount}>
                    <i className="bi bi-trash me-1"></i> Delete My Account
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
