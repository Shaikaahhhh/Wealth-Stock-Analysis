// src/App.js
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainLayout from './components/MainLayout';
import HomePage from './pages/intro';
import StockPage from './pages/StockPage';
import QuotePage from './pages/QuotePage';
import AnalyzePage from './pages/AnalyzePage';
import './index.css'; // Global styles

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="stocks" element={<StockPage />} />
          <Route path="quote/:symbol" element={<QuotePage />} />
          <Route path="/analyze/:symbol" element={<AnalyzePage />} />
          <Route path="*" element={<div style={{ padding: 20 }}>404 - Page Not Found</div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
