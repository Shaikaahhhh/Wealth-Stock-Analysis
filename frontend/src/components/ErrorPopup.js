import React, { useEffect } from 'react';
import './ErrorPopup.css';

const ErrorPopup = ({ message, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 5000); // Auto-close after 5 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="error-popup">
      <div className="error-content">
        <span className="error-icon">⚠️</span>
        <p>{message}</p>
        <button className="close-btn" onClick={onClose}>
          &times;
        </button>
      </div>
    </div>
  );
};

export default ErrorPopup;