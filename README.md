# Wealth Pro

Wealth Pro is a financial analytics platform designed to empower users with real-time stock insights, interactive charts, and data-driven analysis. It combines a robust Python/Flask backend for data processing with a dynamic React frontend for seamless user interaction.

## 🚀 Features

*   **Real-time Stock Data**: Fetch live stock quotes, market trends, and historical performance powered by Yahoo Finance (`yfinance`, `yahooquery`).
*   **Interactive Visualizations**: Dynamic charts to manipulate timeframes (1D, 5D, 1M, 6M, 1Y, 5Y) and analyze price movements.
*   **Financial News Integration**: Integrated with NewsAPI to deliver relevant market news and sentiment analysis.
*   **Stock Predictions**: Includes basic prediction models to assist with investment decisions.
*   **Market Overview**: View popular Indian stocks and trending companies at a glance.
*   **Search**: Find any listed company by name or symbol.

## 🛠 Tech Stack

*   **Frontend**: React.js, Chart.js (or similar graphing library), CSS Modules/Styled Components.
*   **Backend**: Python, Flask, Pandas, NumPy.
*   **Data Sources**: Yahoo Finance API, NewsAPI.
*   **Database**: (Optional/In-progress) PostgreSQL connectivity for user data.

## 📦 Installation & Setup

### Prerequisites

*   Node.js & npm
*   Python 3.8+

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/wealth-pro.git
cd wealth-pro
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Set up environment variables:
Create a `.env` file in the `backend/` directory and add your keys:

```
NEWS_API_KEY=your_news_api_key_here
FLASK_DEBUG=1
```

Run the backend server:

```bash
python app.py
```
The server will start on `http://localhost:5000`.

### 3. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Set up environment variables:
Create a `.env` file in the `frontend/` directory:

```
REACT_APP_API_BASE_URL=http://localhost:5000/api
```

Run the frontend application:

```bash
npm start
```
The app will open in your browser at `http://localhost:3000`.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.
