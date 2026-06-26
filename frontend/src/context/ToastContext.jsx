import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="custom-toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`custom-toast ${toast.type}`}>
            <div className="d-flex align-items-center gap-2">
              {toast.type === 'success' && <i className="bi bi-check-circle-fill text-success"></i>}
              {toast.type === 'error' && <i className="bi bi-exclamation-triangle-fill text-danger"></i>}
              {toast.type === 'info' && <i className="bi bi-info-circle-fill text-primary"></i>}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              className="btn-close"
              onClick={() => removeToast(toast.id)}
              style={{ fontSize: '0.75rem', filter: 'invert(1)' }}
            ></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
