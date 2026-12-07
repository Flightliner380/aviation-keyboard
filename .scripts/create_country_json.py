
import json, mysql.connector
from dotenv import load_dotenv
import os

load_dotenv()

db = mysql.connector.connect(
    host=os.getenv("DB_HOST"),
    user=os.getenv("DB_USER"),
    password=os.getenv("DB_PASSWORD"),
    database=os.getenv("DB_NAME"),
    charset="utf8mb4"
)

cur = db.cursor(dictionary=True)
cur.execute("SELECT DISTINCT c1,countryname,iso,flag FROM tblcountry WHERE display=0")

data = []
for r in cur.fetchall():
    prefix = (r["c1"] or "").strip()
    if prefix and "-" not in prefix and prefix not in ("HL", "JA", "UK", "N"):
        prefix += "-"
    data.append({
        "prefix": prefix,
        "country": r["countryname"],
        "iso": r["iso"],
        "flag": r["flag"]
    })

data.sort(key=lambda x: x["prefix"])

with open("registration-prefixes.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)

cur.close()
db.close()
print(f"Exported {len(data)} countries to registration-prefixes.json")
