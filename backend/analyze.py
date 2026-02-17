from datetime import datetime
from yahooquery import Ticker
import requests
import os
import pandas as pd
import numpy as np
from dotenv import load_dotenv

load_dotenv()
NEWS_API_KEY = os.getenv("NEWS_API_KEY")

# Load stock symbol to company name from CSV
try:
    df = pd.read_csv("stock_db.csv")
    COMPANY_NAMES = dict(zip(df["Symbol"].str.upper(), df["Company Name"]))
except Exception as e:
    print("❌ Error reading stock_db.csv:", e)
    COMPANY_NAMES = {}

def get_recent_news(symbol):
    news_articles = []
    
    # 1. Try YahooQuery News first
    try:
        yq = Ticker(symbol)
        yq_news = yq.news(5) # Get top 5
        if isinstance(yq_news, list):
            for item in yq_news:
                if isinstance(item, dict):
                    title = item.get('title')
                    if not title: continue # Skip if no title
                    
                    news_articles.append({
                        "title": title,
                        "url": item.get('link'),
                        "source": {"name": "Yahoo Finance (YQ)"},
                        "publishedAt": datetime.fromtimestamp(item.get('provider_publish_time')).isoformat() if item.get('provider_publish_time') else datetime.now().isoformat(),
                        "description": item.get('summary', 'Click to read full story on Yahoo Finance.'),
                        "urlToImage": None 
                    })
    except Exception as e:
        print(f"⚠️ YahooQuery news failed for {symbol}: {e}")

    # 2. Try yfinance News fallback (often better formatting)
    if len(news_articles) < 3:
        try:
            import yfinance as yf
            yf_ticker = yf.Ticker(symbol)
            yf_news = yf_ticker.news
            if yf_news:
                for item in yf_news[:5]:
                    title = item.get('title')
                    if not title: continue
                    
                    # Avoid duplicates
                    if any(title == n['title'] for n in news_articles):
                        continue
                        
                    pub_time = item.get('providerPublishTime', datetime.now().timestamp())
                    # yfinance thumbnail is nested like ['thumbnail']['resolutions'][0]['url']
                    img_url = None
                    try:
                         if 'thumbnail' in item and 'resolutions' in item['thumbnail']:
                             img_url = item['thumbnail']['resolutions'][0]['url']
                    except: pass

                    news_articles.append({
                        "title": title,
                        "url": item.get('link'),
                        "source": {"name": item.get('publisher', 'Yahoo Finance')},
                        "publishedAt": datetime.fromtimestamp(pub_time).isoformat(),
                        "description": "Read more on Yahoo Finance...",
                        "urlToImage": img_url
                    })
        except Exception as e:
             print(f"⚠️ yfinance news failed for {symbol}: {e}")

    # 3. Try NewsAPI as an enrichment if key is available
    if NEWS_API_KEY and len(news_articles) < 3:
        try:
            company_name = COMPANY_NAMES.get(symbol.upper().replace(".NS", ""), symbol)
            # Make query more flexible
            display_name = company_name.split(' ')[0] # Get first word for broader search
            query = f'({symbol.replace(".NS", "")} OR "{display_name}") AND (stock OR share)'

            url = (
                f"https://newsapi.org/v2/everything?"
                f"q={query}&"
                f"sortBy=publishedAt&"
                f"apiKey={NEWS_API_KEY}&"
                f"language=en&pageSize=5"
            )

            response = requests.get(url)
            data = response.json()

            if data.get("status") == "ok":
                articles = data.get("articles", [])
                for art in articles:
                    title = art.get('title')
                    if not title: continue

                    # Avoid duplicates safety check
                    if not any(title[:20] in (n['title'] or '') for n in news_articles):
                         news_articles.append(art)
        except Exception as e:
            print("⚠️ News API exception:", e)

    return news_articles[:10] # Return combined top 10




def get_stock_prediction(symbol):
    """
    Simulates a prediction based on technical indicators (SMA, RSI).
    """
    try:
        if "." not in symbol:
            symbol += ".NS"
        
        yq = Ticker(symbol)
        hist = yq.history(period="3mo")
        
        if hist.empty:
            return None
            
        if hasattr(hist.index, 'levels'):
            hist = hist.loc[symbol]

        # Calculate Indicators
        prices = hist['close']
        sma20 = prices.rolling(window=20).mean()
        sma50 = prices.rolling(window=50).mean()
        
        current_price = prices.iloc[-1]
        last_sma20 = sma20.iloc[-1]
        last_sma50 = sma50.iloc[-1]
        
        # RSI Calculation
        delta = prices.diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
        rs = gain / loss
        rsi = 100 - (100 / (1 + rs)).iloc[-1]
        
        # Decision Logic
        sentiment = "Neutral"
        confidence = 65
        
        if current_price > last_sma20 and current_price > last_sma50:
            if rsi < 70:
                sentiment = "Bullish"
                confidence = 82
            else:
                sentiment = "Overbought (Caution)"
                confidence = 55
        elif current_price < last_sma20 and current_price < last_sma50:
            if rsi > 30:
                sentiment = "Bearish"
                confidence = 78
            else:
                sentiment = "Oversold (Recovery Potential)"
                confidence = 60
        
        # Calculate expected range
        volatility = (prices.pct_change().std() * np.sqrt(1))  # 1-day volatility
        target_high = current_price * (1 + volatility)
        target_low = current_price * (1 - volatility)
        
        return {
            "sentiment": sentiment,
            "confidence": f"{confidence}%",
            "predictedRange": {
                "low": round(float(target_low), 2),
                "high": round(float(target_high), 2)
            },
            "technicalScore": round(float(rsi), 2),
            "advice": "Buy" if sentiment == "Bullish" else "Sell" if sentiment == "Bearish" else "Hold/Wait"
        }
    except Exception as e:
        print(f"❌ Error calculating prediction for {symbol}: {e}")
        return None

