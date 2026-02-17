// src/api/API.js
import axios from 'axios';

// Create an Axios instance with a base URL
const API = axios.create({
  baseURL: 'http://127.0.0.1:5000/api',
  timeout: 30000,
});



// Optional: Interceptor for centralized error handling
API.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error?.response || error?.message);
    return Promise.reject(
      error?.response?.data?.error || 'An error occurred while fetching data.'
    );
  }
);

// Individual API functions
const searchStocks = (query) =>
  API.get('/search', { params: { q: query } });

const getStockQuote = (symbol, period = '1y') =>
  API.get('/quote-with-graph', { params: { symbol, period } });

const getIndianStocks = () =>
  API.get('/indian-stocks');

const getStockHistory = (symbol, period = '1y') =>
  API.get('/history', { params: { symbol, period } });

const getStockNews = (symbol) =>
  API.get(`/analyze/${symbol}`);

// Exporting as an object for cleaner import and usage
const StockAPI = {
  searchStocks,
  getStockQuote,
  getIndianStocks,
  getStockHistory,
  getStockNews,
};

export default StockAPI;
