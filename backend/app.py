from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_caching import Cache
from datetime import datetime
import pandas as pd
import yfinance as yf
from graph import generate_stock_graph
from dotenv import load_dotenv
load_dotenv()
from analyze import get_recent_news, get_stock_prediction
from yahooquery import Ticker as YQTicker
import os
import traceback
import requests

# Create a custom session for yfinance to help avoid rate limits
session = requests.Session()
session.headers.update({
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
    'Accept-Language': 'en-US,en;q=0.9',
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache'
})


print("🔑 NEWS_API_KEY Loaded successfully." if os.getenv("NEWS_API_KEY") else "❌ NEWS_API_KEY NOT FOUND")


# Initialize Flask app
app = Flask(__name__)
CORS(app)



# Configure caching
app.config['CACHE_TYPE'] = 'SimpleCache'
app.config['CACHE_DEFAULT_TIMEOUT'] = 300  # 5 minutes
cache = Cache(app)

# ✅ Load stock list from CSV
try:
    csv_file = 'stock_db_new.csv' if os.path.exists('stock_db_new.csv') else 'stock_db.csv'
    print(f"📂 Loading stocks from {csv_file}...")
    df = pd.read_csv(csv_file)
    if 'Symbol' not in df.columns or 'Company Name' not in df.columns:
        # Fallback for different column names in new CSV if any
        if 'SYMBOL' in df.columns: df.rename(columns={'SYMBOL': 'Symbol'}, inplace=True)
        if 'NAME OF COMPANY' in df.columns: df.rename(columns={'NAME OF COMPANY': 'Company Name'}, inplace=True)

    if 'Symbol' not in df.columns or 'Company Name' not in df.columns:
        raise ValueError("CSV must have 'Symbol' and 'Company Name' columns")

    df['Yahoo Symbol'] = df['Symbol'].astype(str) + '.NS'
    print(f"✅ Loaded {len(df)} stocks from CSV.")
except Exception as e:
    print("❌ Error loading CSV file:", e)
    df = pd.DataFrame()

@app.route('/')
def home():
    return jsonify({"message": "Flask backend is running!"})

@app.route('/api/history', methods=['GET'])
def get_stock_history():
    symbol = request.args.get('symbol', '').upper()
    period = request.args.get('period', '1y')
    try:
        if "." not in symbol:
            symbol += ".NS"
            
        yq = YQTicker(symbol)
        data = yq.history(period=period)

        # Handle potential dictionary error response
        if isinstance(data, dict):
            print(f"⚠️ YahooQuery history error for {symbol}: {data}")
            return jsonify({"data": [], "error": "Provider error"})

        if data is None or (isinstance(data, pd.DataFrame) and data.empty):
            return jsonify({"data": []})

        if hasattr(data.index, 'levels'):
            try:
                data = data.loc[symbol]
            except KeyError:
                return jsonify({"data": []})

        history_data = []
        for index, row in data.iterrows():
            try:
                # Ensure we have a valid date and close price
                date_str = str(index.date()) if hasattr(index, 'date') else str(index)
                close_price = row.get('close')
                
                # Skip if close is NaN or missing
                if pd.isna(close_price):
                    continue
                    
                history_data.append({
                    "date": date_str, 
                    "close": float(close_price)
                })
            except Exception:
                continue

        return jsonify({"data": history_data})
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500




@app.route('/api/quote-with-graph', methods=['GET'])
@cache.cached(timeout=30, query_string=True) 
def get_quote_with_graph():
    symbol = request.args.get('symbol', '').upper()
    period = request.args.get('period', '1y')

    if not symbol:
        return jsonify({'error': 'Missing symbol'}), 400

    try:
        ticker_symbol = symbol
        if "." not in ticker_symbol:
            ticker_symbol += ".NS"

        # Try YahooQuery first - much faster and more reliable
        yq_stock = YQTicker(ticker_symbol)
        price_data = yq_stock.price.get(ticker_symbol, {})
        key_stats = yq_stock.key_stats.get(ticker_symbol, {})
        summary_detail = yq_stock.summary_detail.get(ticker_symbol, {})
        
        price = None
        change = 0
        change_percent = 0
        company_name = None

        if isinstance(price_data, dict) and price_data:
            price = price_data.get('regularMarketPrice')
            change = price_data.get('regularMarketChange', 0)
            change_percent = price_data.get('regularMarketChangePercent', 0)
            company_name = price_data.get('shortName') or price_data.get('longName')

        # Fallback to yfinance if price is still None
        if price is None:
            print(f"⚠️ YahooQuery failed for {ticker_symbol}, trying yfinance...")
            stock = yf.Ticker(ticker_symbol, session=session)
            hist = stock.history(period='2d')
            if not hist.empty:
                price = float(hist['Close'].iloc[-1])
                if len(hist) >= 2:
                    prev_close = float(hist['Close'].iloc[-2])
                    change = price - prev_close
                    change_percent = (change / prev_close) * 100 if prev_close else 0

        # Last resort for name from CSV
        if not company_name:
            match = df[df['Symbol'] == symbol.replace(".NS", "")]
            if not match.empty:
                company_name = match.iloc[0]['Company Name']
            else:
                company_name = ticker_symbol.replace(".NS", "")

        if price is None:
            raise ValueError(f"Could not fetch real-time data for {ticker_symbol}. Both providers failed.")

        # Generate graph (still uses yfinance in graph.py, but we can update that too)
        graph_image = None
        try:
            graph_image = generate_stock_graph(ticker_symbol, period)
        except Exception as e:
            print(f"⚠️ Graph generation failed for {ticker_symbol}: {e}")

        # Combine data from all sources
        quote_data = {
            'symbol': ticker_symbol,
            'name': company_name,
            'price': round(float(price), 2) if price else 0,
            'change': round(float(change), 2) if change else 0,
            'changePercent': round(float(change_percent * 100), 2) if change_percent and change_percent < 1 else round(float(change_percent), 2),
            'currency': price_data.get('currency', 'INR'),
            'marketCap': price_data.get('marketCap') or summary_detail.get('marketCap'),
            "lastUpdated": datetime.now().isoformat(),
            'dayHigh': summary_detail.get('dayHigh') or price_data.get('regularMarketDayHigh'),
            'dayLow': summary_detail.get('dayLow') or price_data.get('regularMarketDayLow'),
            'week52High': summary_detail.get('fiftyTwoWeekHigh'),
            'week52Low': summary_detail.get('fiftyTwoWeekLow'),
            'graph': graph_image,
            'peRatio': summary_detail.get('trailingPE') or key_stats.get('trailingPE'),
            'pbRatio': key_stats.get('priceToBook'),
            'sectorPE': key_stats.get('forwardPE'),
            'debtToEquity': key_stats.get('debtToEquity'),
            'roe': key_stats.get('returnOnEquity'),
            'eps': key_stats.get('trailingEps'),
            'dividendYield': summary_detail.get('dividendYield'),
            'bookValue': key_stats.get('bookValue'),
            'faceValue': None, # Face value not always in YQ
        }

        # Fix change percent if it's very small (sometimes YQ returns it as a fraction)
        if abs(quote_data['changePercent']) < 0.1 and quote_data['change'] != 0:
             # Recalculate if suspicious
             prev = price - change
             if prev != 0:
                 quote_data['changePercent'] = round((change / prev) * 100, 2)

        return jsonify({'data': quote_data})

    except Exception as e:
        traceback.print_exc()
        print(f"❌ Final Error fetching stock data for {symbol}: {e}")
        return jsonify({
            'error': f'Failed to fetch real-time data: {str(e)}',
            'isRateLimited': 'Too Many Requests' in str(e)
        }), 503






@app.route('/quote/<symbol>')
def get_quote(symbol):
    if not symbol:
        return jsonify({'error': 'Missing symbol'}), 400

    try:
        symbol = symbol.upper()
        if not symbol.endswith(".NS") and "." not in symbol:
            symbol += ".NS"

        stock = yf.Ticker(symbol, session=session)
        info = stock.info or {}


        price = info.get('regularMarketPrice') or info.get('currentPrice')
        if price is None:
            hist = stock.history(period='1d')
            if not hist.empty:
                price = float(hist['Close'].iloc[-1])

        quote = {
            "symbol": symbol,
            "name": info.get("shortName") or info.get("longName") or symbol,
            "price": price,
            "change": info.get("regularMarketChange", 0),
            "changePercent": info.get("regularMarketChangePercent", 0),
            "lastUpdated": datetime.now().isoformat(),
            "dayHigh": info.get("dayHigh") or info.get("regularMarketDayHigh"),
            "dayLow": info.get("dayLow") or info.get("regularMarketDayLow"),
            "week52High": info.get("fiftyTwoWeekHigh"),
            "week52Low": info.get("fiftyTwoWeekLow"),
            "marketCap": info.get("marketCap"),
            "peRatio": info.get("trailingPE"),
            "pbRatio": info.get("priceToBook"),
            "sectorPE": info.get("forwardPE"),
            "debtToEquity": info.get("debtToEquity"),
            "roe": info.get("returnOnEquity"),
            "eps": info.get("trailingEps"),
            "divYield": info.get("dividendYield"),
            "bookValue": info.get("bookValue"),
            "faceValue": info.get("faceValue"),
        }

        return jsonify({"data": quote})
    except Exception as e:
        traceback.print_exc()
        print("❌ Error in /quote:", e)
        return jsonify({'error': str(e)}), 500




@app.route('/api/analyze/<symbol>', methods=['GET'])
def analyze_stock(symbol):
    try:
        news_items = get_recent_news(symbol)
        prediction = get_stock_prediction(symbol)
        return jsonify({
            "news": news_items,
            "prediction": prediction
        })
    except Exception as e:
        print("❌ Error in /api/analyze:", e)
        return jsonify({"error": str(e)}), 500

    
@app.route('/api/indian-stocks', methods=['GET'])
@cache.cached(timeout=14400) # Cache for 4 hours
def popular_indian_stocks():
    # A pool of high-performing/famous Indian stocks to track
    symbols = [
        "RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "ITC.NS", 
        "SBIN.NS", "BHARTIARTL.NS", "ICICIBANK.NS", "LICI.NS", "HINDUNILVR.NS",
        "LT.NS", "BAJFINANCE.NS", "MARUTI.NS", "SUNPHARMA.NS", "TITAN.NS",
        "ADANIENT.NS", "TATAMOTORS.NS", "AXISBANK.NS", "WIPRO.NS", "ONGC.NS",
        "HCLTECH.NS", "KOTAKBANK.NS", "ULTRACEMCO.NS", "NTPC.NS", "JIOFIN.NS"
    ]
    
    try:
        yq = YQTicker(symbols)
        prices = yq.price
        
        trending_list = []
        for sym in symbols:
            # Handle dictionary results from yahooquery
            data = prices.get(sym, {})
            if isinstance(data, dict) and 'regularMarketChangePercent' in data:
                change = data.get('regularMarketChangePercent', 0)
                # Normalize change percentage (some providers return 0.01 for 1%)
                if abs(change) < 0.2 and change != 0: 
                    # This is a heuristic: if absolute change is very small, it might be a fraction.
                    # In YQ, regularMarketChangePercent is often a decimal (0.02 = 2%)
                    change = change * 100
                    
                trending_list.append({
                    "symbol": sym,
                    "name": data.get('shortName') or sym.replace(".NS", ""),
                    "change": change
                })

        
        # Sort by best performance (highest change percentage)
        trending_list.sort(key=lambda x: x['change'], reverse=True)
        
        # Return top 10
        return jsonify(trending_list[:10])
        
    except Exception as e:
        print(f"⚠️ Dynamic trending stocks failed: {e}. Returning fallback list.")
        # Fallback to hardcoded list if API fails
        return jsonify([ 
            {"symbol": "RELIANCE.NS", "name": "Reliance Industries"},
            {"symbol": "TCS.NS", "name": "Tata Consultancy Services"},
            {"symbol": "HDFCBANK.NS", "name": "HDFC Bank"},
            {"symbol": "INFY.NS", "name": "Infosys"},
            {"symbol": "ITC.NS", "name": "ITC Limited"},
            {"symbol": "SBIN.NS", "name": "State Bank of India"},
            {"symbol": "WIPRO.NS", "name": "Wipro"},
            {"symbol": "TATAMOTORS.NS", "name": "Tata Motors"},
            {"symbol": "JIOFIN.NS", "name": "Jio Financial Services"},
            {"symbol": "TITAN.NS", "name": "Titan Company Ltd"}
        ])

@app.route('/api/search', methods=['GET'])
@cache.cached(timeout=3600, query_string=True)
def search_stocks():
    query = request.args.get('q', '').lower().strip()
    if not query:
        return jsonify({'success': False, 'error': 'Query parameter "q" is required'}), 400

    try:
        matches = df[df['Company Name'].str.contains(query, case=False, na=False) |
                     df['Symbol'].str.contains(query, case=False, na=False)]


        results = [
            {
                'symbol': row['Symbol'],
                'name': row['Company Name']
            } for _, row in matches.iterrows()

        ]
        return jsonify({'success': True, 'data': results})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500








if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
