import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNotifications } from '../api/notificationApi.js';
import { useToast } from '../context/ToastContext.jsx';

const NotificationWidget = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await getNotifications();
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error('Failed to fetch notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 5 minutes in a real app, here we just fetch on mount
  }, []);

  const getIconForType = (type) => {
    switch (type) {
      case 'interview': return <i className="bi bi-calendar-event text-danger"></i>;
      case 'followup': return <i className="bi bi-envelope-paper text-warning"></i>;
      case 'system': return <i className="bi bi-info-circle text-primary"></i>;
      default: return <i className="bi bi-bell text-secondary"></i>;
    }
  };

  const handleNotificationClick = (url) => {
    // In a real app we might mark as read here before navigating
    if (url) {
      navigate(url);
      // Close offcanvas using bootstrap API if needed, but navigate might unmount/remount
      const offcanvasEl = document.getElementById('offcanvasNotifications');
      if (offcanvasEl) {
        const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl);
        bsOffcanvas?.hide();
      }
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <>
      {/* The Bell Trigger */}
      <button 
        className="btn btn-link text-color-secondary p-0 position-relative" 
        data-bs-toggle="offcanvas" 
        data-bs-target="#offcanvasNotifications" 
        aria-controls="offcanvasNotifications"
      >
        <i className="bi bi-bell fs-5"></i>
        {unreadCount > 0 && (
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.6rem' }}>
            {unreadCount}
          </span>
        )}
      </button>

      {/* The Offcanvas Panel */}
      <div className="offcanvas offcanvas-end bg-body border-start border-theme" tabIndex="-1" id="offcanvasNotifications" aria-labelledby="offcanvasNotificationsLabel">
        <div className="offcanvas-header border-bottom border-theme pb-3">
          <h5 className="offcanvas-title fw-bold text-color-primary m-0 d-flex align-items-center gap-2" id="offcanvasNotificationsLabel">
            <i className="bi bi-bell-fill"></i> Notifications
          </h5>
          <button type="button" className="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label="Close"></button>
        </div>
        <div className="offcanvas-body p-0 custom-scrollbar">
          {loading ? (
            <div className="d-flex justify-content-center py-5">
              <div className="spinner-border text-primary spinner-border-sm" role="status"></div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center text-color-muted py-5 px-4">
              <i className="bi bi-inbox fs-1 mb-2 d-block"></i>
              <span className="small fw-medium">You're all caught up!</span>
            </div>
          ) : (
            <div className="list-group list-group-flush">
              {notifications.map((notif) => (
                <button 
                  key={notif._id}
                  onClick={() => handleNotificationClick(notif.actionUrl)}
                  className={`list-group-item list-group-item-action p-3 border-bottom border-theme bg-transparent hover-bg-body-secondary transition-all ${!notif.read ? 'bg-primary-subtle border-start border-primary border-4' : ''}`}
                  style={{ borderStartWidth: !notif.read ? '4px' : '0' }}
                >
                  <div className="d-flex w-100 justify-content-between align-items-start mb-1">
                    <h6 className="mb-0 fw-semibold text-color-primary d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                      {getIconForType(notif.type)}
                      {notif.title}
                    </h6>
                    <small className="text-color-muted" style={{ fontSize: '0.7rem' }}>
                      {new Date(notif.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </small>
                  </div>
                  <p className="mb-0 text-color-secondary small lh-sm">
                    {notif.message}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
        {notifications.length > 0 && (
          <div className="offcanvas-footer p-3 border-top border-theme">
            <button className="btn btn-sm btn-outline-secondary w-100 fw-medium" onClick={() => setNotifications(notifications.map(n => ({...n, read: true})))}>
              Mark all as read
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default NotificationWidget;
