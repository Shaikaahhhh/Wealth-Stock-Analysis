from yahooquery import Ticker
import json

ids = ["0P0000XW6W.BO", "0P0000XW1B.BO"]
yq = Ticker(ids)
price = yq.price
summary = yq.summary_detail
quotes = yq.quotes
fund_profile = yq.fund_profile

print("--- FUND PROFILE ---")
try:
    print(fund_profile) # Might have name
except:
    print("No fund profile")

print("--- PRICE DATA ---")
print(price[ids[0]]) 
