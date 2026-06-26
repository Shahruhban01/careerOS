import React from 'react';
import PageHeader from '../components/PageHeader.jsx';

const ROADMAP_ITEMS = [
  {
    category: 'Browser Extensions',
    items: [
      { title: 'Chrome Extension', desc: 'Save jobs directly from LinkedIn, Indeed, and other job boards with one click.', status: 'planned' },
    ],
  },
  {
    category: 'Data Imports',
    items: [
      { title: 'LinkedIn Import', desc: 'Import your LinkedIn profile, connections, and saved jobs automatically.', status: 'planned' },
      { title: 'Naukri Import', desc: 'Sync your Naukri profile and application history.', status: 'planned' },
      { title: 'Email Sync', desc: 'Auto-detect application confirmations and interview invites from your inbox.', status: 'research' },
      { title: 'Calendar Sync', desc: 'Sync interview schedules with Google Calendar or Outlook.', status: 'planned' },
    ],
  },
  {
    category: 'Platform Expansion',
    items: [
      { title: 'Mobile App', desc: 'Native iOS and Android app for tracking applications on the go.', status: 'research' },
      { title: 'Desktop App', desc: 'Electron-based desktop app with offline support.', status: 'planned' },
    ],
  },
  {
    category: 'Community & Intelligence',
    items: [
      { title: 'Referral Marketplace', desc: 'Connect with employees at target companies for referrals.', status: 'research' },
      { title: 'Public Company Database', desc: 'Crowdsourced database of company reviews, interview experiences, and salary data.', status: 'planned' },
      { title: 'Career Timeline', desc: 'Visual timeline of your entire career journey and milestones.', status: 'planned' },
      { title: 'AI Voice Assistant', desc: 'Voice-powered career coach for hands-free interview prep and advice.', status: 'research' },
    ],
  },
];

const statusConfig = {
  planned: { label: 'Planned', class: 'bg-primary-subtle text-primary' },
  research: { label: 'In Research', class: 'bg-warning-subtle text-warning' },
  development: { label: 'In Development', class: 'bg-info-subtle text-info' },
  launched: { label: 'Launched', class: 'bg-success-subtle text-success' },
};

const Roadmap = () => {
  return (
    <div className="container-fluid px-0">
      <PageHeader
        title="Feature Roadmap"
        subtitle="Upcoming features and integrations planned for CareerOS."
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Roadmap' }]}
      />

      <div className="row g-4 mt-1">
        {ROADMAP_ITEMS.map((group, gIdx) => (
          <div key={gIdx} className="col-12">
            <h6 className="fw-bold text-color-primary mb-3 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
              <span className="d-inline-block rounded bg-primary" style={{ width: '4px', height: '16px' }}></span>
              {group.category}
            </h6>
            <div className="row g-3">
              {group.items.map((item, iIdx) => (
                <div key={iIdx} className="col-12 col-md-6 col-xl-4">
                  <div className="card border-theme bg-surface p-4 h-100 hover-bg-body transition-all" style={{ borderRadius: '8px' }}>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h6 className="fw-bold text-color-primary mb-0" style={{ fontSize: '0.9rem' }}>{item.title}</h6>
                      <span className={`badge rounded-pill ${statusConfig[item.status].class}`} style={{ fontSize: '0.65rem' }}>
                        {statusConfig[item.status].label}
                      </span>
                    </div>
                    <p className="text-color-muted small mb-0 lh-sm">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="card border-theme bg-body-secondary p-4 mt-4 text-center" style={{ borderRadius: '8px' }}>
        <i className="bi bi-lightbulb text-warning fs-4 mb-2 d-block"></i>
        <span className="text-color-primary fw-bold d-block mb-1">Have a feature idea?</span>
        <span className="text-color-muted small">We're always looking for feedback. Feature requests can help shape the future of CareerOS.</span>
      </div>
    </div>
  );
};

export default Roadmap;
