from yahooquery import Ticker
import json

ids = ["0P0000XW6W.BO", "0P0000XW1B.BO"]
yq = Ticker(ids)
price = yq.price
summary = yq.summary_detail
quotes = yq.quotes

print("Price Keys:", price[ids[0]].keys() if isinstance(price[ids[0]], dict) else "Not dict")
print("ShortName:", price[ids[0]].get('shortName'))
print("LongName:", price[ids[0]].get('longName'))
print("QuoteType Title:", quotes[ids[0]].get('longName'))
