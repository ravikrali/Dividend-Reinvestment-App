"""Build data/etfs.seed.json from the research workbook (Fund Data sheet).

Usage: python3 -I scripts/build-etf-seed.py <Daily_Weekly_Dividend_ETFs.xlsx> data/etfs.seed.json
"""
import datetime, json, sys
import openpyxl

src, dst = sys.argv[1], sys.argv[2]
ws = openpyxl.load_workbook(src, data_only=True)["Fund Data"]
rows = [r for r in ws.iter_rows(values_only=True) if any(v is not None for v in r)]
as_of = rows[1][2]
hi = next(i for i, r in enumerate(rows) if r[0] == "Ticker")
header = rows[hi]
col = {h: i for i, h in enumerate(header) if h}

def num(v):
    return float(v) if isinstance(v, (int, float)) else None

def freq(s):
    s = (s or "").lower()
    if s.startswith("daily"): return "daily"
    if s.startswith("twice"): return "twiceWeekly"
    if s.startswith("weekly"): return "weekly"
    if s.startswith("monthly"): return "monthly"
    return "unknown"

out = []
for r in rows[hi + 1:]:
    t = r[0]
    if not t or not isinstance(t, str) or not t.isupper() or len(t) > 6:
        continue
    g = lambda name: r[col[name]] if name in col else None
    inc = g("Inception")
    out.append({
        "ticker": t,
        "name": g("Fund name"),
        "type": "preferred" if t == "SATA" else "etf",
        "payFrequency": freq(g("Pay frequency")),
        "payFrequencyNote": g("Pay frequency"),
        "issuer": g("Issuer / fund brand"),
        "adviser": g("Adviser / manager"),
        "strategy": g("Strategy"),
        "inceptionDate": inc.date().isoformat() if isinstance(inc, datetime.datetime) else None,
        "aumMillions": num(g("AUM ($M)")),
        "aumAsOf": g("AUM as of (source)"),
        "expenseRatio": num(g("Expense ratio")),
        "distributionYield": num(g("Distribution yield")),
        "yieldBasis": g("Yield basis / source"),
        "price": num(r[col[[h for h in col if h.startswith("Price ($)")][0]]]),
        "avgDailyVolume30d": num(g("Avg daily volume (30d, shares)")),
        "priceChangeSinceInception": num(g("Price change since inception (NAV erosion)")),
        "priceChange12m": num(g("Price change, last 12 months")),
        "totalReturnAnnualized": num(g("Total return since inception (annualized, DRIP)")),
        "priceChangeAnnualized": num(g("Price change since inception (annualized)")),
    })

json.dump({
    "source": "Daily_Weekly_Dividend_ETFs.xlsx research workbook",
    "pricesAsOf": as_of.date().isoformat() if isinstance(as_of, datetime.datetime) else str(as_of),
    "note": "Seed data only; replaced by the market-data feed once chosen. Not investment advice.",
    "funds": out,
}, open(dst, "w"), indent=2)
print(len(out), "funds written")
