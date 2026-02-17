import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import StockAPI from "../api/API";
import "./AnalyzePage.css";

const AnalyzePage = () => {
  const { symbol: stockSymbol } = useParams();
  const navigate = useNavigate();
  const [news, setNews] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!stockSymbol) return;
    setLoading(true);
    StockAPI.getStockNews(stockSymbol)
      .then((res) => {
        if (res.data) {
          setNews(res.data.news || []);
          setPrediction(res.data.prediction || null);
        } else {
          setError("No data available for this stock at the moment.");
        }
      })
      .catch((err) => {
        setError(err.toString());
        console.error("Error fetching analysis:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [stockSymbol]);


  if (loading) {
    return (
      <div className="analyze-page loading">
        <div className="loader"></div>
        <p>Analyzing Market Sentiment...</p>
      </div>
    );
  }

  return (
    <div className="analyze-page-container">
      <button onClick={() => navigate(-1)} className="back-arrow-btn fixed-pos">
        ←
      </button>
      <div className="analyze-header animate-fade-in">
        <h2>Executive Analysis: {stockSymbol.replace('.NS', '')}</h2>
      </div>

      {prediction && (
        <div className="prediction-card animate-fade-in">
          <div className="prediction-main">
            <div className="prediction-stat">
              <label>Next Day Sentiment</label>
              <div className={`sentiment-value ${prediction.sentiment.toLowerCase()}`}>
                {prediction.sentiment}
              </div>
            </div>
            <div className="prediction-stat">
              <label>Model Confidence</label>
              <div className="stat-value">{prediction.confidence}</div>
            </div>
            <div className="prediction-stat">
              <label>Signal</label>
              <div className="stat-value highlight">{prediction.advice}</div>
            </div>
          </div>

          <div className="prediction-details">
            <div className="detail-item">
              <span>Expected Range (High)</span>
              <strong>₹{prediction.predictedRange.high}</strong>
            </div>
            <div className="detail-item">
              <span>Expected Range (Low)</span>
              <strong>₹{prediction.predictedRange.low}</strong>
            </div>
            <div className="detail-item">
              <span>Technical Score</span>
              <strong>{prediction.technicalScore}/100</strong>
            </div>
          </div>
          <div className="prediction-footer">
            * Predictions are based on technical momentum (RSI & Moving Averages). Market conditions can change rapidly.
          </div>
        </div>
      )}

      <div className="news-section">
        <h3>Latest Market Updates</h3>
        {news.length > 0 ? (
          <div className="news-grid">
            {news.map((item, index) => (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                key={index}
                className="news-card animate-fade-in"
                style={{ animationDelay: `${index * 0.1 + 0.3}s` }}
              >
                {item.urlToImage && (
                  <div className="news-card-image" style={{ backgroundImage: `url(${item.urlToImage})` }}></div>
                )}
                <div className="news-content">
                  <div className="news-origin">
                    <span className="source-badge">{item.source?.name}</span>
                    <span className="news-date">{new Date(item.publishedAt).toLocaleDateString()}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="no-news-vibe">
            <p>No major news reported for this symbol in the last 24 hours.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyzePage;
