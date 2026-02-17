// src/pages/StockPage.js
import React, { useState, useEffect, useRef } from 'react';
import StockAPI from '../api/API';
import './StockPage.css';
import { useNavigate } from 'react-router-dom';

const StockPage = () => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const suggestionRefs = useRef([]);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [error, setError] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [popularStocks, setPopularStocks] = useState([]);
  const navigate = useNavigate();

  // Fetch popular stocks on mount
  useEffect(() => {
    StockAPI.getIndianStocks()
      .then(res => setPopularStocks(res.data || []))
      .catch(err => console.error("Error fetching popular stocks:", err));
  }, []);


  // Live suggestion search
  useEffect(() => {
    const delay = setTimeout(() => {
      if (query.trim()) {
        StockAPI.searchStocks(query)
          .then(res => setSuggestions(res.data.data || []))
          .catch(() => setSuggestions([]));
      } else {
        setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(delay);
  }, [query]);

  useEffect(() => {
    suggestionRefs.current = [];
  }, [suggestions]);

  useEffect(() => {
    if (highlightedIndex >= 0 && suggestionRefs.current[highlightedIndex]) {
      suggestionRefs.current[highlightedIndex].scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [highlightedIndex]);

  const extractSymbol = (text) => {
    const match = text.match(/\(([^)]+)\)$/);
    return match ? match[1] : text.trim();
  };

  const handleSuggestionClick = (stock) => {
    setQuery(`${stock.name} (${stock.symbol})`);
    setSelectedSymbol(stock.symbol);
    setSuggestions([]);
    setHighlightedIndex(-1);
    setError('');
  };

  const fetchQuote = async () => {
    const extracted = selectedSymbol || extractSymbol(query);
    if (!extracted) {
      setError('Please enter a valid stock symbol or select from suggestions.');
      return;
    }

    setIsSearching(true);
    setError('');

    try {
      const res = await StockAPI.getStockQuote(extracted);
      if (res?.data?.data) {
        navigate(`/quote/${extracted}`);
      } else {
        setError('❌ Stock data not found.');
      }
    } catch (err) {
      setError('❌ Failed to fetch stock data.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && suggestions.length > 0) {
        handleSuggestionClick(suggestions[highlightedIndex]);
      } else {
        fetchQuote();
      }
    }
  };

  return (
    <div className="stock-page animate-fade-in">
      <h2>Indian Stock Search</h2>
      <div className="search-box">

        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedSymbol('');
            setHighlightedIndex(-1);
            setError('');
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search by company name or symbol..."
        />
        <button
          onClick={fetchQuote}
          disabled={isSearching}
          className={isSearching ? 'loading' : ''}
        >
          {isSearching ? '...' : '🔍 Search'}
        </button>


        {suggestions.length > 0 && (
          <ul className="autocomplete-dropdown">
            {suggestions.map((stock, idx) => (
              <li
                key={idx}
                ref={(el) => (suggestionRefs.current[idx] = el)}
                className={highlightedIndex === idx ? 'highlighted' : ''}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => handleSuggestionClick(stock)}
              >
                {stock.name} ({stock.symbol})
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {popularStocks.length > 0 && (
        <div className="popular-stocks-section">
          <h3>📈 Trending Stocks</h3>
          <div className="popular-stocks-grid">
            {popularStocks.map((stock, idx) => (
              <div
                key={idx}
                className="stock-chip"
                onClick={() => navigate(`/quote/${stock.symbol}`)}
              >
                <span className="chip-name">{stock.name}</span>
                <div className="chip-meta">
                  <span className="chip-symbol">{stock.symbol.replace('.NS', '')}</span>
                  {stock.change !== undefined && (
                    <span className={`chip-change ${stock.change >= 0 ? 'pos' : 'neg'}`}>
                      {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)}%
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};

export default StockPage;
