import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../api/authStore.js';
import { getDashboardData } from '../api/dashboardApi.js';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler
);

// ─── Chart Defaults ────────────────────────────────────────────────────────────
const chartDefaults = {
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false }, ticks: { color: '#6b7280', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false }, ticks: { color: '#6b7280', font: { size: 11 } }, beginAtZero: true },
  },
  maintainAspectRatio: false,
  responsive: true,
};

const doughnutDefaults = {
  plugins: {
    legend: {
      display: true,
      position: 'right',
      labels: { color: '#9ca3af', font: { size: 11 }, padding: 12, boxWidth: 12, boxHeight: 12 },
    },
  },
  maintainAspectRatio: false,
  responsive: true,
  cutout: '70%',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const relativeTime = (date) => {
  if (!date) return '—';
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// ─── Metric Card ──────────────────────────────────────────────────────────────
const MetricCard = ({ label, value, icon, color, subtitle, onClick, trend }) => (
  <div
    className="card glass-card h-100 p-4 d-flex flex-row align-items-center justify-content-between"
    style={{ cursor: onClick ? 'pointer' : 'default', transition: 'border-color 0.2s', borderColor: 'rgba(255,255,255,0.07)' }}
    onClick={onClick}
    onMouseEnter={(e) => onClick && (e.currentTarget.style.borderColor = color + '50')}
    onMouseLeave={(e) => onClick && (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)')}
  >
    <div>
      <span className="text-color-muted d-block mb-1" style={{ fontSize: '0.8rem' }}>{label}</span>
      <span className="fw-bold text-color-primary lh-1" style={{ fontSize: '2rem' }}>{value ?? 0}</span>
      {subtitle && <span className="text-color-muted d-block mt-1" style={{ fontSize: '0.75rem' }}>{subtitle}</span>}
      {trend !== undefined && (
        <span style={{ fontSize: '0.72rem', color: trend >= 0 ? '#10b981' : '#ef4444' }}>
          <i className={`bi bi-arrow-${trend >= 0 ? 'up' : 'down'}-short`}></i>
          {Math.abs(trend)}% vs last month
        </span>
      )}
    </div>
    <div
      className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
      style={{ width: '56px', height: '56px', background: `${color}15`, color }}
    >
      <i className={`bi ${icon} fs-3`}></i>
    </div>
  </div>
);

// ─── Pipeline Mini Bar ─────────────────────────────────────────────────────────
const PipelineMiniBar = ({ byStatus }) => {
  const stages = [
    { key: 'Wishlist',  color: '#6366f1', label: 'Wishlist'  },
    { key: 'Applied',   color: '#3b82f6', label: 'Applied'   },
    { key: 'HR',        color: '#f97316', label: 'HR'        },
    { key: 'Technical', color: '#ef4444', label: 'Tech'      },
    { key: 'Offer',     color: '#10b981', label: 'Offer'     },
    { key: 'Joined',    color: '#059669', label: 'Joined'    },
    { key: 'Rejected',  color: '#6b7280', label: 'Rejected'  },
  ];
  const total = Object.values(byStatus || {}).reduce((s, v) => s + v, 0) || 1;

  return (
    <div>
      <div className="d-flex rounded-3 overflow-hidden mb-2" style={{ height: '12px' }}>
        {stages.map(({ key, color }) => {
          const pct = ((byStatus?.[key] || 0) / total) * 100;
          if (!pct) return null;
          return <div key={key} style={{ width: `${pct}%`, background: color, transition: 'width 1s ease' }} title={`${key}: ${byStatus?.[key]}`} />;
        })}
      </div>
      <div className="d-flex flex-wrap gap-3">
        {stages.map(({ key, color, label }) => (
          <div key={key} className="d-flex align-items-center gap-1">
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color, flexShrink: 0 }} />
            <span className="text-color-muted" style={{ fontSize: '0.72rem' }}>{label}: <strong style={{ color: 'var(--text-color-primary)', fontWeight: 600 }}>{byStatus?.[key] || 0}</strong></span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Empty State ──────────────────────────────────────────────────────────────
const EmptyChart = ({ icon, message, action, onAction }) => (
  <div className="d-flex flex-column align-items-center justify-content-center h-100 py-4">
    <i className={`bi ${icon} fs-1 text-color-muted mb-3`}></i>
    <p className="text-color-muted small mb-2 text-center">{message}</p>
    {action && (
      <button className="btn btn-sm" style={{ background: 'var(--accent-gradient)', border: 'none', color: 'white', borderRadius: '8px', fontSize: '0.8rem' }} onClick={onAction}>
        {action}
      </button>
    )}
  </div>
);

// ─── Success Rate Ring ─────────────────────────────────────────────────────────
const SuccessRing = ({ rate }) => {
  const r = 44;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - (rate || 0) / 100);
  const color = rate >= 30 ? '#10b981' : rate >= 15 ? '#f59e0b' : '#6366f1';

  return (
    <div className="d-flex flex-column align-items-center">
      <svg width="110" height="110" viewBox="0 0 110 110" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="10" />
        <circle
          cx="55" cy="55" r={r} fill="none"
          stroke={color} strokeWidth="10"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1.2s ease' }}
        />
      </svg>
      <div style={{ marginTop: '-80px', textAlign: 'center', zIndex: 1 }}>
        <div className="fw-bold fs-2" style={{ color }}>{rate ?? 0}%</div>
        <div className="text-color-muted" style={{ fontSize: '0.72rem', marginTop: '-4px' }}>Success Rate</div>
      </div>
      <div style={{ height: '30px' }} />
    </div>
  );
};

// ─── Main Dashboard ───────────────────────────────────────────────────────────
const Dashboard = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getDashboardData();
      setData(res.data);
    } catch (e) {
      setError('Could not load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  const firstName = user?.profile?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  if (loading) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border mb-3" style={{ color: 'var(--accent-color)', width: '2.5rem', height: '2.5rem' }} />
        <p className="text-color-muted small">Loading your career dashboard...</p>
      </div>
    );
  }

  // ── Chart Data ───────────────────────────────────────────────────────────────
  const hasJobs = (data?.totalApplications || 0) > 0;

  const monthlyChartData = {
    labels: data?.monthlyData?.map((d) => d.label) || [],
    datasets: [{
      data: data?.monthlyData?.map((d) => d.count) || [],
      backgroundColor: 'rgba(99,102,241,0.25)',
      borderColor: '#6366f1',
      borderWidth: 2,
      borderRadius: 6,
      fill: true,
      tension: 0.4,
      pointBackgroundColor: '#6366f1',
      pointRadius: 4,
    }],
  };

  const platformChartData = {
    labels: data?.platformData?.map((d) => d.label) || ['No data'],
    datasets: [{
      data: data?.platformData?.map((d) => d.count) || [1],
      backgroundColor: [
        'rgba(99,102,241,0.8)', 'rgba(168,85,247,0.8)', 'rgba(59,130,246,0.8)',
        'rgba(16,185,129,0.8)', 'rgba(245,158,11,0.8)', 'rgba(239,68,68,0.8)',
      ],
      borderWidth: 0,
      hoverOffset: 8,
    }],
  };

  const priorityColors = {
    Low: 'rgba(107,114,128,0.7)', Medium: 'rgba(245,158,11,0.7)',
    High: 'rgba(239,68,68,0.7)', Dream: 'rgba(168,85,247,0.7)',
  };
  const priorityChartData = {
    labels: data?.priorityData?.map((d) => d.label) || [],
    datasets: [{
      data: data?.priorityData?.map((d) => d.count) || [],
      backgroundColor: data?.priorityData?.map((d) => priorityColors[d.label] || '#6b7280') || [],
      borderWidth: 0,
      hoverOffset: 8,
    }],
  };

  return (
    <div>
      {/* Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-2">
        <div>
          <h1 className="fw-bold text-gradient m-0">{greeting}, {firstName}!</h1>
          <p className="text-color-secondary mb-0">Here's your career search overview.</p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          {data?.followUps > 0 && (
            <button className="btn btn-sm d-flex align-items-center gap-2" style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.35)', color: '#f59e0b', borderRadius: '10px' }} onClick={() => navigate('/jobs')}>
              <i className="bi bi-bell-fill"></i>
              {data.followUps} follow-up{data.followUps > 1 ? 's' : ''} due
            </button>
          )}
          <button className="btn btn-sm d-flex align-items-center gap-2" style={{ background: 'var(--accent-gradient)', border: 'none', color: 'white', borderRadius: '10px' }} onClick={() => navigate('/jobs')}>
            <i className="bi bi-plus-lg"></i>Add Application
          </button>
        </div>
      </div>

      {/* ── Row 1: Metric Cards ──────────────────────────────────────────────── */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total Applications', value: data?.totalApplications, icon: 'bi-briefcase-fill', color: '#6366f1', subtitle: `${data?.wishlist || 0} in wishlist`, onClick: () => navigate('/jobs') },
          { label: 'In Progress', value: data?.pending, icon: 'bi-hourglass-split', color: '#3b82f6', subtitle: 'Applied & pending response', onClick: () => navigate('/jobs?status=Applied') },
          { label: 'Interviews', value: data?.interviews, icon: 'bi-people-fill', color: '#a855f7', subtitle: 'OA + HR + Technical + Manager', onClick: () => navigate('/jobs') },
          { label: 'Offers', value: data?.offers, icon: 'bi-trophy-fill', color: '#10b981', subtitle: data?.joined ? `${data.joined} joined` : 'Awaiting decision' },
          { label: 'Resumes', value: data?.totalResumes, icon: 'bi-file-earmark-pdf-fill', color: '#ef4444', subtitle: data?.avgAtsScore ? `Avg ATS: ${data.avgAtsScore}/100` : 'No AI analysis yet', onClick: () => navigate('/resumes') },
          { label: 'Rejected', value: data?.rejected, icon: 'bi-x-circle-fill', color: '#6b7280', subtitle: `${data?.totalApplications ? Math.round((data.rejected / data.totalApplications) * 100) : 0}% rejection rate` },
        ].map((card, i) => (
          <div key={i} className="col-6 col-xl-2">
            <MetricCard {...card} />
          </div>
        ))}
      </div>

      {/* ── Row 2: Pipeline Bar + Success Rate ───────────────────────────────── */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-8">
          <div className="card glass-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold text-color-primary m-0">Pipeline Overview</h5>
              <button className="btn btn-sm text-color-muted" style={{ fontSize: '0.8rem' }} onClick={() => navigate('/jobs')}>
                View Tracker <i className="bi bi-arrow-right ms-1"></i>
              </button>
            </div>
            {hasJobs ? (
              <PipelineMiniBar byStatus={data?.byStatus} />
            ) : (
              <EmptyChart icon="bi-kanban" message="No applications tracked yet. Start adding jobs to see your pipeline." action="Add Application" onAction={() => navigate('/jobs')} />
            )}
          </div>
        </div>
        <div className="col-12 col-lg-4">
          <div className="card glass-card h-100 d-flex flex-column align-items-center justify-content-center">
            <h5 className="fw-bold text-color-primary mb-3 align-self-start">Success Rate</h5>
            <SuccessRing rate={data?.successRate} />
            <p className="text-color-muted small text-center mt-2 mb-0">
              {data?.successRate >= 30 ? '🎉 Excellent conversion rate!' : data?.successRate >= 15 ? '👍 Good — keep applying!' : hasJobs ? '📈 Keep going, it takes time' : 'Add applications to track success rate'}
            </p>
          </div>
        </div>
      </div>

      {/* ── Row 3: Charts ─────────────────────────────────────────────────────── */}
      <div className="row g-4 mb-4">
        {/* Monthly Applications Bar/Line Chart */}
        <div className="col-12 col-lg-6">
          <div className="card glass-card h-100">
            <h5 className="fw-bold text-color-primary mb-1">Monthly Applications</h5>
            <p className="text-color-muted small mb-3">Last 6 months</p>
            <div style={{ height: '220px', position: 'relative' }}>
              {hasJobs ? (
                <Line
                  data={monthlyChartData}
                  options={{
                    ...chartDefaults,
                    plugins: {
                      legend: { display: false },
                      tooltip: {
                        backgroundColor: 'rgba(17,24,39,0.95)',
                        borderColor: 'rgba(99,102,241,0.5)',
                        borderWidth: 1,
                        titleColor: '#f3f4f6',
                        bodyColor: '#9ca3af',
                        padding: 10,
                        callbacks: { label: (c) => ` ${c.raw} application${c.raw !== 1 ? 's' : ''}` },
                      },
                    },
                    scales: {
                      x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6b7280', font: { size: 11 } } },
                      y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6b7280', font: { size: 11 }, stepSize: 1 }, beginAtZero: true },
                    },
                  }}
                />
              ) : (
                <EmptyChart icon="bi-graph-up" message="Apply to jobs to see your monthly activity chart" action="Add Application" onAction={() => navigate('/jobs')} />
              )}
            </div>
          </div>
        </div>

        {/* Platform Doughnut */}
        <div className="col-12 col-md-6 col-lg-3">
          <div className="card glass-card h-100">
            <h5 className="fw-bold text-color-primary mb-1">By Platform</h5>
            <p className="text-color-muted small mb-3">Where you applied</p>
            <div style={{ height: '200px', position: 'relative' }}>
              {hasJobs && data?.platformData?.length > 0 ? (
                <Doughnut data={platformChartData} options={doughnutDefaults} />
              ) : (
                <EmptyChart icon="bi-diagram-3" message="Platform breakdown appears after you add applications with platform info" />
              )}
            </div>
          </div>
        </div>

        {/* Priority Doughnut */}
        <div className="col-12 col-md-6 col-lg-3">
          <div className="card glass-card h-100">
            <h5 className="fw-bold text-color-primary mb-1">By Priority</h5>
            <p className="text-color-muted small mb-3">Job importance levels</p>
            <div style={{ height: '200px', position: 'relative' }}>
              {hasJobs && data?.priorityData?.some((d) => d.count > 0) ? (
                <Doughnut data={priorityChartData} options={doughnutDefaults} />
              ) : (
                <EmptyChart icon="bi-star-half" message="Priority breakdown appears after adding applications" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Row 4: Recent Activity + Roadmap ─────────────────────────────────── */}
      <div className="row g-4">
        {/* Recent Activity */}
        <div className="col-12 col-lg-7">
          <div className="card glass-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold text-color-primary m-0">Recent Activity</h5>
              <span className="text-color-muted small">{data?.recentActivity?.length || 0} events</span>
            </div>
            {data?.recentActivity?.length > 0 ? (
              <div className="d-flex flex-column gap-0">
                {data.recentActivity.map((act, i) => (
                  <div key={i} className="d-flex align-items-start gap-3 py-3" style={{ borderBottom: i < data.recentActivity.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' }}>
                    <div
                      className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                      style={{ width: '36px', height: '36px', background: `${act.color}18`, color: act.color }}
                    >
                      <i className={`bi ${act.icon}`} style={{ fontSize: '0.85rem' }}></i>
                    </div>
                    <div className="flex-grow-1 overflow-hidden">
                      <span className="d-block text-color-primary" style={{ fontSize: '0.875rem', lineHeight: 1.4 }}>{act.text}</span>
                      <span className="text-color-muted" style={{ fontSize: '0.75rem' }}>{relativeTime(act.time)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="d-flex flex-column align-items-center justify-content-center py-4">
                <i className="bi bi-activity fs-1 text-color-muted mb-3"></i>
                <p className="text-color-muted small text-center mb-3">Your activity feed is empty. Start by adding job applications or uploading your resume.</p>
                <div className="d-flex gap-2">
                  <button className="btn btn-sm" style={{ background: 'var(--accent-gradient)', border: 'none', color: 'white', borderRadius: '8px' }} onClick={() => navigate('/jobs')}>
                    <i className="bi bi-briefcase me-1"></i>Add Job
                  </button>
                  <button className="btn btn-sm" style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', borderRadius: '8px' }} onClick={() => navigate('/resumes')}>
                    <i className="bi bi-file-earmark-pdf me-1"></i>Upload Resume
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Roadmap + Quick Stats */}
        <div className="col-12 col-lg-5">
          {/* Quick Stats */}
          <div className="card glass-card mb-4">
            <h5 className="fw-bold text-color-primary mb-3">Quick Stats</h5>
            <div className="row g-3">
              {[
                { label: 'Follow-Ups Due', value: data?.followUps ?? 0, icon: 'bi-bell', color: '#f59e0b' },
                { label: 'Avg ATS Score', value: data?.avgAtsScore ? `${data.avgAtsScore}/100` : '—', icon: 'bi-robot', color: '#a855f7' },
                { label: 'Joined', value: data?.joined ?? 0, icon: 'bi-building-check', color: '#10b981' },
                { label: 'Wishlist', value: data?.wishlist ?? 0, icon: 'bi-bookmark-star', color: '#6366f1' },
              ].map((s, i) => (
                <div key={i} className="col-6">
                  <div className="d-flex align-items-center gap-2 p-3 rounded-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0" style={{ width: '36px', height: '36px', background: `${s.color}15`, color: s.color }}>
                      <i className={`bi ${s.icon}`}></i>
                    </div>
                    <div>
                      <div className="text-color-muted" style={{ fontSize: '0.72rem' }}>{s.label}</div>
                      <div className="fw-bold text-color-primary">{s.value}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Implementation Roadmap */}
          <div className="card glass-card">
            <h5 className="fw-bold text-color-primary mb-3">Implementation Roadmap</h5>
            <div className="d-flex flex-column gap-2">
              {[
                { phase: 'Phase 0', title: 'Project Foundation',       status: 'Completed', progress: 100, cls: 'bg-success' },
                { phase: 'Phase 1', title: 'Authentication & Profile', status: 'Completed', progress: 100, cls: 'bg-success' },
                { phase: 'Phase 2', title: 'Resume Vault & ATS AI',    status: 'Completed', progress: 100, cls: 'bg-success' },
                { phase: 'Phase 3', title: 'Job Application Tracker',  status: 'Completed', progress: 100, cls: 'bg-success' },
                { phase: 'Phase 4', title: 'Dashboard & Analytics',    status: 'Active',    progress: 90,  cls: 'bg-primary' },
                { phase: 'Phase 5', title: 'Interview Tracker',        status: 'Planned',   progress: 0,   cls: 'bg-secondary' },
              ].map((r, i) => (
                <div key={i} className="p-3 rounded-3" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <div className="d-flex align-items-center gap-2">
                      <span className="badge" style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--accent-color)', fontSize: '0.68rem' }}>{r.phase}</span>
                      <strong className="text-color-primary" style={{ fontSize: '0.82rem' }}>{r.title}</strong>
                    </div>
                    <span className={`badge rounded-pill ${r.cls}`} style={{ fontSize: '0.68rem' }}>{r.status}</span>
                  </div>
                  {r.progress > 0 && (
                    <div className="progress" style={{ height: '4px', background: 'rgba(255,255,255,0.05)' }}>
                      <div className="progress-bar" style={{ width: `${r.progress}%`, background: r.cls === 'bg-success' ? '#10b981' : 'var(--accent-gradient)' }}></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slideIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default Dashboard;
