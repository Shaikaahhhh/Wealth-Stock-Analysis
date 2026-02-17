import React from 'react';
import { useNavigate } from 'react-router-dom';
import './intro.css';

function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="home-container">
      {/* Hero Section */}
      <section className="hero-section animate-fade-in">
        <div className="hero-content">
          <h1 className="hero-title">
            Wealth <span className="highlight-text">Pro</span>
          </h1>
          <h2 className="hero-subtitle">Intelligent Investing for the Modern Era</h2>
          <p className="hero-description">
            Experience the future of finance with real-time market tracking,
            AI-powered predictions, and institutional-grade analysis tools—simplified for you.
          </p>

          <div className="hero-actions">
            <button className="btn-primary" onClick={() => navigate('/stocks')}>
              🚀 Explore Stocks
            </button>
            <button className="btn-secondary" onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}>
              Learn More
            </button>
          </div>
        </div>

        {/* Abstract Visual or Dashboard Preview could go here */}
        <div className="hero-visual">
          <div className="visual-circle"></div>
          <div className="visual-graph-line"></div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="features-section">
        <div className="section-header">
          <h3>Why Choose Wealth Pro?</h3>
          <p>Everything you need to build and protect your wealth.</p>
        </div>

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🧠</div>
            <h4>AI-Powered Analysis</h4>
            <p>
              Leverage advanced machine learning models to predict market trends
              and identify breakout opportunities before they happen.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">⚡</div>
            <h4>Real-Time Data</h4>
            <p>
              Access live quotes, instant news updates, and dynamic charts
              that keep you synchronized with the global markets.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🛡️</div>
            <h4>Secure & Reliable</h4>
            <p>
              Built with enterprise-grade security to ensure your data
              and financial insights remain private and protected.
            </p>
          </div>
        </div>
      </section>

      {/* Footer / Call to Action */}
      <section className="cta-section">
        <div className="cta-content">
          <h3>
            Want to learn more? Check out daily updates on <a href="https://www.cnbctv18.com/market-live/" target="_blank" rel="noopener noreferrer" className="wealth-guide-link">CNBC TV18</a>
          </h3>
        </div>
      </section>


    </div>
  );
}

export default HomePage;