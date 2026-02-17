// src/components/MainLayout.js
import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import './MainLayout.css';

function MainLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => setIsMenuOpen(prev => !prev);
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <div className="app-container">
      {/* Toggle Button */}
      <button
        className={`menu-button ${isMenuOpen ? 'open' : ''}`}
        onClick={toggleMenu}
        aria-label="Toggle menu"
      >
        <div className="menu-icon"></div>
      </button>

      {/* Side Menu */}
      <div className={`side-menu ${isMenuOpen ? 'open' : ''}`} id="side-menu">
        <nav>
          <ul>
            <li>
              <NavLink to="/" end className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`} onClick={closeMenu}>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/stocks" className={({ isActive }) => `menu-link ${isActive ? 'active' : ''}`} onClick={closeMenu}>
                Stocks
              </NavLink>
            </li>
            <li>
              <a
                href="https://www.investopedia.com"
                target="_blank"
                rel="noopener noreferrer"
                className="menu-link"
                onClick={closeMenu}
              >
                Wealth Guide
              </a>
            </li>
          </ul>
        </nav>
      </div>

      {/* Main Content */}
      <main className={`main-content ${isMenuOpen ? 'shifted' : ''}`}>
        <div className="page-container">
          <Outlet />
        </div>

        <footer className="site-footer">
          <p className="copyright-text">
            Copyright &copy; {new Date().getFullYear()} Wealth Pro. All rights reserved.
          </p>
        </footer>
      </main>

    </div>
  );
}

export default MainLayout;
