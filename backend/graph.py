from yahooquery import Ticker
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from datetime import datetime
from io import BytesIO
import base64

def generate_stock_graph(symbol: str, period: str = "1y"):
    try:
        yq = Ticker(symbol)
        data = yq.history(period=period)
        
        if data.empty:
             return None

        # yahooquery history returns a multi-index (symbol, date) if multiple symbols, 
        # or just date if single? Actually it's usually (symbol, date).
        if hasattr(data.index, 'levels'):
            data = data.loc[symbol]

        plt.figure(figsize=(10, 6))
        # Use dark theme colors for the graph
        plt.style.use('dark_background')
        plt.plot(data.index, data['close'], label='Close Price', color='#00f2fe', linewidth=2)
        plt.title(f'{symbol} Stock Price ({period})', color='white', pad=20)
        plt.grid(True, alpha=0.2)
        plt.legend()


        img_stream = BytesIO()
        plt.savefig(img_stream, format='png')
        plt.close() # Free memory
        img_stream.seek(0)

        img_data = base64.b64encode(img_stream.read()).decode('utf-8')

        return f"data:image/png;base64,{img_data}"
    except Exception as e:
        print(f"Error generating stock graph: {e}")
        return None
