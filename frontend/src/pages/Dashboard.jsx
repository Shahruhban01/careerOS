import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../api/authStore.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { getDashboardData } from '../api/dashboardApi.js';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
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
import { Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, ArcElement, Title, Tooltip, Legend, Filler
);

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
      <div className="d-flex rounded overflow-hidden mb-3" style={{ height: '8px', backgroundColor: 'var(--bg-app)' }}>
        {stages.map(({ key, color }) => {
          const pct = ((byStatus?.[key] || 0) / total) * 100;
          if (!pct) return null;
          return <div key={key} style={{ width: `${pct}%`, backgroundColor: color, transition: 'width 0.8s ease' }} title={`${key}: ${byStatus?.[key]}`} />;
        })}
      </div>
      <div className="row g-2">
        {stages.map(({ key, color, label }) => (
          <div key={key} className="col-6 col-sm-4 col-md-3 d-flex align-items-center gap-2">
            <span className="badge rounded-circle p-1" style={{ backgroundColor: color, width: '8px', height: '8px' }} />
            <span className="text-color-secondary" style={{ fontSize: '0.78rem' }}>
              {label}: <strong className="text-color-primary">{byStatus?.[key] || 0}</strong>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Success Rate Ring ─────────────────────────────────────────────────────────
const SuccessRing = ({ rate }) => {
  const r = 40;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - (rate || 0) / 100);
  const color = rate >= 30 ? 'var(--bs-success)' : rate >= 15 ? 'var(--bs-warning)' : 'var(--accent-color)';

  return (
    <div className="d-flex flex-column align-items-center justify-content-center position-relative py-2">
      <svg width="120" height="120" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--bg-app)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
      </svg>
      <div className="position-absolute text-center" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
        <span className="fw-bold d-block" style={{ color, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>{rate ?? 0}%</span>
        <span className="text-color-muted" style={{ fontSize: '0.68rem', textTransform: 'uppercase', fontWeight: 500 }}>Success</span>
      </div>
    </div>
  );
};

// ─── Main Dashboard Component ──────────────────────────────────────────────────
const Dashboard = () => {
  const { user } = useAuthStore();
  const { theme } = useTheme();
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
      <div className="d-flex flex-column align-items-center justify-content-center spinner-container" style={{ minHeight: '60vh' }}>
        <div className="career-spinner mb-3" />
        <p className="text-color-muted small">Loading your career dashboard...</p>
      </div>
    );
  }

  const hasJobs = (data?.totalApplications || 0) > 0;

  // ── Chart Configurations ────────────────────────────────────────────────────
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const labelColor = isDark ? '#94a3b8' : '#475569';

  const chartOptions = {
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: gridColor, drawBorder: false }, ticks: { color: labelColor, font: { size: 10 } } },
      y: { grid: { color: gridColor, drawBorder: false }, ticks: { color: labelColor, font: { size: 10 }, stepSize: 1 }, beginAtZero: true },
    },
    maintainAspectRatio: false,
    responsive: true,
  };

  const doughnutDefaults = {
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          color: labelColor,
          font: { size: 10 },
          padding: 8,
          boxWidth: 8,
          boxHeight: 8,
          usePointStyle: true,
        },
      },
    },
    maintainAspectRatio: false,
    responsive: true,
    cutout: '75%',
  };

  const monthlyChartData = {
    labels: data?.monthlyData?.map((d) => d.label) || [],
    datasets: [{
      data: data?.monthlyData?.map((d) => d.count) || [],
      backgroundColor: isDark ? 'rgba(99,102,241,0.1)' : 'rgba(79,70,229,0.06)',
      borderColor: isDark ? '#6366f1' : '#4f46e5',
      borderWidth: 2,
      borderRadius: 4,
      fill: true,
      tension: 0.35,
      pointBackgroundColor: isDark ? '#6366f1' : '#4f46e5',
      pointRadius: 3.5,
    }],
  };

  const platformChartData = {
    labels: data?.platformData?.map((d) => d.label) || ['No data'],
    datasets: [{
      data: data?.platformData?.map((d) => d.count) || [1],
      backgroundColor: [
        '#6366f1', '#a855f7', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'
      ],
      borderWidth: 0,
      hoverOffset: 6,
    }],
  };

  const priorityColors = {
    Low: '#6b7280', Medium: '#f59e0b', High: '#ef4444', Dream: '#a855f7'
  };
  
  const priorityChartData = {
    labels: data?.priorityData?.map((d) => d.label) || [],
    datasets: [{
      data: data?.priorityData?.map((d) => d.count) || [],
      backgroundColor: data?.priorityData?.map((d) => priorityColors[d.label] || '#6b7280') || [],
      borderWidth: 0,
      hoverOffset: 6,
    }],
  };

  // Header quick actions button nodes
  const headerActions = (
    <>
      {data?.followUps > 0 && (
        <button 
          className="btn btn-sm btn-outline-warning d-flex align-items-center gap-2" 
          onClick={() => navigate('/jobs')}
          style={{ fontSize: '0.8rem' }}
        >
          <i className="bi bi-bell-fill"></i>
          <span>{data.followUps} Follow-up{data.followUps > 1 ? 's' : ''} Due</span>
        </button>
      )}
      <button 
        className="btn btn-sm btn-primary d-flex align-items-center gap-2" 
        onClick={() => navigate('/jobs')}
      >
        <i className="bi bi-plus-lg"></i>
        <span>Add Application</span>
      </button>
    </>
  );

  return (
    <div>
      {/* Page Header */}
      <PageHeader 
        title={`${greeting}, ${firstName}!`} 
        subtitle="Here's your career search overview." 
        actions={headerActions}
      />

      {/* Metric Cards Grid */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total Applications', value: data?.totalApplications, icon: 'bi-briefcase', color: 'var(--bs-primary)', subtitle: `${data?.wishlist || 0} in wishlist`, onClick: () => navigate('/jobs') },
          { label: 'In Progress', value: data?.pending, icon: 'bi-hourglass-split', color: 'var(--bs-info)', subtitle: 'Awaiting responses', onClick: () => navigate('/jobs?status=Applied') },
          { label: 'Interviews', value: data?.interviews, icon: 'bi-chat-left-dots', color: 'var(--bs-warning)', subtitle: 'HR & Tech rounds due', onClick: () => navigate('/jobs') },
          { label: 'Offers', value: data?.offers, icon: 'bi-award', color: 'var(--bs-success)', subtitle: data?.joined ? `${data.joined} joined` : 'Awaiting decisions' },
          { label: 'Resumes', value: data?.totalResumes, icon: 'bi-file-earmark-pdf', color: 'var(--bs-danger)', subtitle: data?.avgAtsScore ? `Avg ATS: ${data.avgAtsScore}/100` : 'No analysis yet', onClick: () => navigate('/resumes') },
          { label: 'Rejected', value: data?.rejected, icon: 'bi-x-circle', color: 'var(--bs-secondary)', subtitle: `${data?.totalApplications ? Math.round((data.rejected / data.totalApplications) * 100) : 0}% rejection rate` },
        ].map((card, i) => (
          <div key={i} className="col-6 col-sm-4 col-xl-2">
            <StatCard {...card} />
          </div>
        ))}
      </div>

      {/* Row 2: Pipeline Bar + Success Rate */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-8">
          <div className="card p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold text-color-primary m-0">Pipeline Stages</h6>
              <button className="btn btn-sm btn-link text-color-secondary p-0 text-decoration-none" style={{ fontSize: '0.8rem' }} onClick={() => navigate('/jobs')}>
                View Tracker <i className="bi bi-arrow-right ms-1"></i>
              </button>
            </div>
            {hasJobs ? (
              <PipelineMiniBar byStatus={data?.byStatus} />
            ) : (
              <EmptyState icon="bi-kanban" message="No applications tracked yet. Start adding jobs to see your pipeline." actionLabel="Add Application" onAction={() => navigate('/jobs')} />
            )}
          </div>
        </div>
        <div className="col-12 col-lg-4">
          <div className="card p-3 h-100 d-flex flex-column align-items-center justify-content-center">
            <h6 className="fw-bold text-color-primary align-self-start mb-2">Offer Conversion</h6>
            <SuccessRing rate={data?.successRate} />
            <p className="text-color-muted small text-center mt-2 mb-0">
              {data?.successRate >= 30 ? '🎉 Excellent conversion rate!' : data?.successRate >= 15 ? '👍 Good — keep applying!' : hasJobs ? '📈 Keep going, it takes time' : 'Add applications to track success rate'}
            </p>
          </div>
        </div>
      </div>

      {/* Row 3: Charts */}
      <div className="row g-3 mb-4">
        {/* Monthly Applications Chart */}
        <div className="col-12 col-lg-6">
          <div className="card p-3 h-100">
            <h6 className="fw-bold text-color-primary mb-1">Monthly Application Activity</h6>
            <p className="text-color-secondary small mb-3">Submissions over the last 6 months</p>
            <div style={{ height: '220px', position: 'relative' }}>
              {hasJobs ? (
                <Line
                  data={monthlyChartData}
                  options={{
                    ...chartOptions,
                    plugins: {
                      legend: { display: false },
                      tooltip: {
                        backgroundColor: isDark ? '#131b2e' : '#ffffff',
                        borderColor: gridColor,
                        borderWidth: 1,
                        titleColor: labelColor,
                        bodyColor: labelColor,
                        padding: 8,
                        callbacks: { label: (c) => ` ${c.raw} application${c.raw !== 1 ? 's' : ''}` },
                      },
                    },
                  }}
                />
              ) : (
                <EmptyState icon="bi-graph-up" message="Apply to jobs to see your monthly activity chart" actionLabel="Add Application" onAction={() => navigate('/jobs')} />
              )}
            </div>
          </div>
        </div>

        {/* Platform breakdown */}
        <div className="col-12 col-md-6 col-lg-3">
          <div className="card p-3 h-100">
            <h6 className="fw-bold text-color-primary mb-1">Applications by Platform</h6>
            <p className="text-color-secondary small mb-3">Where you submitted entries</p>
            <div style={{ height: '200px', position: 'relative' }}>
              {hasJobs && data?.platformData?.length > 0 ? (
                <Doughnut data={platformChartData} options={doughnutDefaults} />
              ) : (
                <EmptyState icon="bi-diagram-3" message="No platform data available" />
              )}
            </div>
          </div>
        </div>

        {/* Priority breakdown */}
        <div className="col-12 col-md-6 col-lg-3">
          <div className="card p-3 h-100">
            <h6 className="fw-bold text-color-primary mb-1">Applications by Priority</h6>
            <p className="text-color-secondary small mb-3">Importance ranking of submissions</p>
            <div style={{ height: '200px', position: 'relative' }}>
              {hasJobs && data?.priorityData?.some((d) => d.count > 0) ? (
                <Doughnut data={priorityChartData} options={doughnutDefaults} />
              ) : (
                <EmptyState icon="bi-star" message="No priority data available" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Recent Activity & Roadmap */}
      <div className="row g-3">
        {/* Recent Activity */}
        <div className="col-12 col-lg-7">
          <div className="card p-3 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold text-color-primary m-0">Recent Activity Feed</h6>
              <span className="text-color-muted small" style={{ fontSize: '0.75rem' }}>{data?.recentActivity?.length || 0} events logged</span>
            </div>
            
            {data?.recentActivity?.length > 0 ? (
              <div className="list-group list-group-flush">
                {data.recentActivity.map((act, i) => (
                  <div 
                    key={i} 
                    className="list-group-item bg-transparent px-0 py-2.5 border-theme d-flex align-items-start gap-3"
                    style={{ borderTop: 'none' }}
                  >
                    <div
                      className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                      style={{ 
                        width: '32px', 
                        height: '32px', 
                        backgroundColor: 'var(--bg-app)', 
                        color: act.color || 'var(--accent-color)' 
                      }}
                    >
                      <i className={`bi ${act.icon || 'bi-activity'}`} style={{ fontSize: '0.85rem' }}></i>
                    </div>
                    <div className="flex-grow-1 min-w-0">
                      <span className="d-block text-color-primary text-truncate" style={{ fontSize: '0.85rem' }}>{act.text}</span>
                      <span className="text-color-muted" style={{ fontSize: '0.72rem' }}>{relativeTime(act.time)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState 
                icon="bi-activity" 
                message="No activity logged. Add job tracker applications or upload a resume to start tracking activity." 
              />
            )}
          </div>
        </div>

        {/* Roadmap */}
        <div className="col-12 col-lg-5">
          <div className="card p-3 h-100">
            <h6 className="fw-bold text-color-primary mb-3">Development Roadmap Progress</h6>
            <div className="d-flex flex-column gap-2">
              {[
                { phase: 'Phase 0', title: 'Project Foundation', status: 'Completed', progress: 100, isDone: true },
                { phase: 'Phase 1', title: 'Authentication & Profile', status: 'Completed', progress: 100, isDone: true },
                { phase: 'Phase 2', title: 'Resume Vault & ATS AI', status: 'Completed', progress: 100, isDone: true },
                { phase: 'Phase 3', title: 'Job Application Tracker', status: 'Completed', progress: 100, isDone: true },
                { phase: 'Phase 4', title: 'UI/UX Refactoring', status: 'Active', progress: 50, isDone: false },
                { phase: 'Phase 5', title: 'Interview Tracker', status: 'Planned', progress: 0, isDone: false },
              ].map((r, i) => (
                <div key={i} className="p-2.5 rounded-3 border border-theme bg-surface">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <div className="d-flex align-items-center gap-2">
                      <span className="badge bg-body-secondary text-color-secondary border border-theme" style={{ fontSize: '0.65rem' }}>{r.phase}</span>
                      <span className="fw-semibold text-color-primary" style={{ fontSize: '0.8rem' }}>{r.title}</span>
                    </div>
                    <span 
                      className={`badge ${r.isDone ? 'bg-success-subtle text-success border border-success-subtle' : r.status === 'Active' ? 'bg-primary-subtle text-primary border border-primary-subtle' : 'bg-body-secondary text-color-muted border border-theme'}`} 
                      style={{ fontSize: '0.65rem' }}
                    >
                      {r.status}
                    </span>
                  </div>
                  {r.progress > 0 && (
                    <div className="progress mt-1.5" style={{ height: '4px', backgroundColor: 'var(--bg-app)' }}>
                      <div 
                        className={`progress-bar ${r.isDone ? 'bg-success' : 'bg-primary'}`} 
                        role="progressbar" 
                        style={{ width: `${r.progress}%` }} 
                        aria-valuenow={r.progress} 
                        aria-valuemin="0" 
                        aria-valuemax="100"
                      ></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
