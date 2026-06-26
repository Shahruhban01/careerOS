import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import { getAnalyticsOverview } from '../api/analyticsApi.js';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// Chart Theme Constants (matching our Slate/Indigo CSS theme)
const THEME_COLORS = {
  primary: '#4f46e5',
  primaryLight: 'rgba(79, 70, 229, 0.2)',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#3b82f6',
  gray: '#64748b',
  grayLight: 'rgba(100, 116, 139, 0.1)'
};

const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await getAnalyticsOverview();
        setData(res.data);
      } catch (err) {
        addToast('Failed to load analytics data.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [addToast]);

  if (loading) {
    return (
      <div className="d-flex justify-content-center py-5">
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  if (!data) return null;

  const { summary, pipeline, platforms, timeline } = data;

  // --- Chart Configurations ---

  // 1. Pipeline Doughnut Chart
  // Filter out stages with 0 count for a cleaner chart
  const activePipeline = pipeline.filter(p => p.count > 0);
  const pipelineChartData = {
    labels: activePipeline.map(p => p.stage),
    datasets: [{
      data: activePipeline.map(p => p.count),
      backgroundColor: [
        THEME_COLORS.gray, THEME_COLORS.info, THEME_COLORS.primary,
        THEME_COLORS.warning, '#8b5cf6', THEME_COLORS.success,
        THEME_COLORS.danger, '#14b8a6', '#f43f5e'
      ],
      borderWidth: 0,
      hoverOffset: 4
    }]
  };
  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'right', labels: { color: THEME_COLORS.gray, font: { family: 'Inter', size: 12 } } }
    },
    cutout: '75%'
  };

  // 2. Timeline Line Chart
  const timelineChartData = {
    labels: timeline.map(t => t.month),
    datasets: [{
      label: 'Applications Sent',
      data: timeline.map(t => t.count),
      borderColor: THEME_COLORS.primary,
      backgroundColor: THEME_COLORS.primaryLight,
      fill: true,
      tension: 0.4,
      pointBackgroundColor: THEME_COLORS.primary,
      pointBorderColor: '#fff',
      pointBorderWidth: 2,
      pointRadius: 4,
    }]
  };
  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { mode: 'index', intersect: false }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: THEME_COLORS.gray, font: { family: 'Inter' } } },
      y: { grid: { color: THEME_COLORS.grayLight }, ticks: { color: THEME_COLORS.gray, stepSize: 1 } }
    }
  };

  // 3. Platform Bar Chart
  const platformChartData = {
    labels: platforms.map(p => p.platform),
    datasets: [
      {
        label: 'Total Applications',
        data: platforms.map(p => p.total),
        backgroundColor: THEME_COLORS.grayLight,
        borderRadius: 4
      },
      {
        label: 'Interviews Landed',
        data: platforms.map(p => p.interviews),
        backgroundColor: THEME_COLORS.success,
        borderRadius: 4
      }
    ]
  };
  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { color: THEME_COLORS.gray, font: { family: 'Inter', size: 12 } } },
      tooltip: { mode: 'index', intersect: false }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: THEME_COLORS.gray, font: { family: 'Inter' } } },
      y: { grid: { color: THEME_COLORS.grayLight }, ticks: { color: THEME_COLORS.gray, stepSize: 1 } }
    }
  };

  return (
    <div className="container-fluid px-0 h-100 d-flex flex-column">
      <PageHeader
        title="Analytics Overview"
        subtitle="Track your job search performance and visualize your pipeline."
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Analytics' }]}
      />

      {/* Top KPI Cards */}
      <div className="row g-3 mb-4 mt-1">
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            title="Total Applications"
            value={summary.totalApplications}
            icon="bi-send"
            colorClass="text-primary"
            bgClass="bg-primary-subtle"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            title="Interviews Landed"
            value={summary.totalInterviews}
            icon="bi-mic"
            colorClass="text-info"
            bgClass="bg-info-subtle"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            title="Interview Rate"
            value={`${summary.interviewRate}%`}
            icon="bi-graph-up-arrow"
            colorClass="text-warning"
            bgClass="bg-warning-subtle"
          />
        </div>
        <div className="col-12 col-sm-6 col-xl-3">
          <StatCard
            title="Offers Received"
            value={summary.totalOffers}
            icon="bi-award"
            colorClass="text-success"
            bgClass="bg-success-subtle"
            trend={summary.offerRate > 0 ? `${summary.offerRate}% Offer Rate` : null}
            trendUp={true}
          />
        </div>
      </div>

      {/* Charts Grid */}
      <div className="row g-3">
        {/* Monthly Activity (Line Chart) */}
        <div className="col-12 col-lg-8">
          <div className="card border-theme bg-surface h-100 p-4" style={{ borderRadius: '8px' }}>
            <h6 className="fw-bold text-color-primary mb-1">Application Velocity</h6>
            <span className="text-color-muted small d-block mb-4">Volume of applications sent over the last 6 months</span>
            <div style={{ height: '300px' }}>
              {timeline.length > 0 ? (
                <Line data={timelineChartData} options={lineOptions} />
              ) : (
                <div className="d-flex align-items-center justify-content-center h-100 text-color-muted small">Not enough data</div>
              )}
            </div>
          </div>
        </div>

        {/* Pipeline Breakdown (Doughnut Chart) */}
        <div className="col-12 col-lg-4">
          <div className="card border-theme bg-surface h-100 p-4" style={{ borderRadius: '8px' }}>
            <h6 className="fw-bold text-color-primary mb-1">Current Pipeline</h6>
            <span className="text-color-muted small d-block mb-4">Distribution across all stages</span>
            <div style={{ height: '300px' }}>
              {activePipeline.length > 0 ? (
                <Doughnut data={pipelineChartData} options={doughnutOptions} />
              ) : (
                <div className="d-flex align-items-center justify-content-center h-100 text-color-muted small">Pipeline is empty</div>
              )}
            </div>
          </div>
        </div>

        {/* Platform Success (Bar Chart) */}
        <div className="col-12">
          <div className="card border-theme bg-surface p-4" style={{ borderRadius: '8px' }}>
            <h6 className="fw-bold text-color-primary mb-1">Platform Effectiveness</h6>
            <span className="text-color-muted small d-block mb-4">Comparing total applications vs interviews landed per platform</span>
            <div style={{ height: '300px' }}>
              {platforms.length > 0 ? (
                <Bar data={platformChartData} options={barOptions} />
              ) : (
                <div className="d-flex align-items-center justify-content-center h-100 text-color-muted small">No platform data available</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
