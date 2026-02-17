// src/pages/QuotePage.js
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import StockAPI from '../api/API';
import './QuotePage.css';

const timeRanges = ['1mo', '3mo', '6mo', '1y', '2y', '5y', '10y'];

function QuotePage() {
  const { symbol } = useParams();
  const navigate = useNavigate();
  const [quote, setQuote] = useState(null);
  const [period, setPeriod] = useState('1y');
  const [error, setError] = useState('');
  const [graphData, setGraphData] = useState([]);

  const fetchData = useCallback(() => {
    if (!symbol) return;

    StockAPI.getStockQuote(symbol)
      .then(res => {
        const data = res.data.data || {};
        setQuote(data);
        setError('');
      })
      .catch(() => {
        setError('Failed to load stock data');
        setQuote(null);
      });

    StockAPI.getStockHistory(symbol, period)
      .then(res => {
        setGraphData(res.data.data || []);
      })
      .catch(() => {
        setGraphData([]);
      });
  }, [symbol, period]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (error) return <p className="error">{error}</p>;
  if (!quote) return <p>Loading...</p>;

  return (
    <div>
      <div className="quote-container">
        <button onClick={() => navigate(-1)} className="back-arrow-btn">
          ←
        </button>
        <h2>{quote.name} ({quote.symbol})</h2>
        <div className="price-large">₹{quote.price?.toLocaleString()}</div>
        <div className={`price-change ${quote.change >= 0 ? 'change-positive' : 'change-negative'}`}>
          {quote.change >= 0 ? '▲' : '▼'} ₹{Math.abs(quote.change).toFixed(2)} ({quote.changePercent?.toFixed(2)}%)
        </div>
        <p style={{ color: 'var(--text-secondary)', marginTop: '10px' }}>
          Last Updated: {new Date(quote.lastUpdated).toLocaleString()}
        </p>
        <button onClick={() => navigate(`/analyze/${quote.symbol}`)} className="analyze-btn">
          📊 Detailed Analysis
        </button>
      </div>

      <div className="period-selector">
        <label>Time Range</label>
        <select value={period} onChange={(e) => setPeriod(e.target.value)}>
          {timeRanges.map(range => (
            <option key={range} value={range}>{range}</option>
          ))}
        </select>
        <button onClick={fetchData}>Refresh Data</button>
      </div>

      {graphData && graphData.length > 0 ? (
        <div className="stock-graph">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3>Price Trend</h3>
            <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>{period.toUpperCase()}</span>
          </div>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={graphData}>
              <CartesianGrid stroke="var(--border-color)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="date"
                stroke="var(--text-secondary)"
                fontSize={12}
                tickFormatter={(str) => str && typeof str === 'string' && str.includes('-') ? str.split('-').slice(1).join('/') : str}
              />
              <YAxis
                domain={['auto', 'auto']}
                stroke="var(--text-secondary)"
                fontSize={12}
                tickFormatter={(val) => `₹${Number(val).toLocaleString()}`}
              />
              <Tooltip
                contentStyle={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '10px' }}
                itemStyle={{ color: 'var(--accent-primary)' }}
                labelStyle={{ color: 'var(--text-secondary)' }}
                formatter={(value) => [`₹${Number(value).toFixed(2)}`, 'Price']}
              />
              <Line
                type="monotone"
                dataKey="close"
                stroke="var(--accent-primary)"
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="stock-graph empty-state">
          <h3>Price Trend</h3>
          <div className="no-data-msg">
            <p>Historical data for {period} is currently unavailable for this stock.</p>
            <button onClick={fetchData} className="refresh-small">Retry</button>
          </div>
        </div>
      )}


      <div className="performance-whole">
        {quote.dayHigh && quote.dayLow && (
          <div className="performance-section">
            <h3>Today's Range</h3>
            <PerformanceBar label="" low={quote.dayLow} high={quote.dayHigh} current={quote.price} />
          </div>
        )}

        {quote.week52High && quote.week52Low && (
          <div className="performance-section">
            <h3>52-Week Range</h3>
            <PerformanceBar label="" low={quote.week52Low} high={quote.week52High} current={quote.price} />
          </div>
        )}
      </div>

      <div className="fundamentals-section">
        <h3>Fundamentals</h3>
        <div className="fundamentals-grid">
          <FundamentalItem label="Market Cap" value={quote.marketCap ? `₹${(quote.marketCap / 1e7).toFixed(2)} Cr` : 'N/A'} />
          <FundamentalItem label="P/E Ratio" value={quote.peRatio ? quote.peRatio.toFixed(2) : 'N/A'} />
          <FundamentalItem label="P/B Ratio" value={quote.pbRatio ? quote.pbRatio.toFixed(2) : 'N/A'} />
          <FundamentalItem label="Sector P/E" value={quote.sectorPE ? quote.sectorPE.toFixed(2) : 'N/A'} />
          <FundamentalItem label="Debt to Equity" value={quote.debtToEquity ? quote.debtToEquity.toFixed(2) : 'N/A'} />
          <FundamentalItem label="ROE" value={quote.roe ? (quote.roe * 100).toFixed(2) + '%' : 'N/A'} />
          <FundamentalItem label="EPS" value={quote.eps ? quote.eps.toFixed(2) : 'N/A'} />
          <FundamentalItem label="Div. Yield" value={quote.divYield ? quote.divYield.toFixed(2) + '%' : 'N/A'} />
          <FundamentalItem label="Book Value" value={quote.bookValue ? `₹${quote.bookValue.toFixed(2)}` : 'N/A'} />
          <FundamentalItem label="Face Value" value={quote.faceValue ? `₹${quote.faceValue.toFixed(2)}` : 'N/A'} />

        </div>
      </div>
      <hr />
      <hr />
    </div >
  );
}

const PerformanceBar = ({ label, low, high, current }) => {
  if (!low || !high || !current || high === low) return null;
  const percent = ((current - low) / (high - low)) * 100;
  return (
    <div className="performance-bar">
      {label && <div className="bar-label">{label}</div>}
      <div className="bar-track">
        <span className="bar-low">₹{parseFloat(low).toLocaleString()}</span>
        <div className="bar-fill">
          <div className="bar-arrow" style={{ left: `${Math.min(Math.max(percent, 0), 100)}%` }}>🔺</div>
        </div>
        <span className="bar-high">₹{parseFloat(high).toLocaleString()}</span>
      </div>
    </div>
  );
};


const FundamentalItem = ({ label, value }) => (
  <div className="fundamental-item">
    <div className="fundamental-label">{label}</div>
    <div className="fundamental-value">{value}</div>
  </div>
);


export default QuotePage;
