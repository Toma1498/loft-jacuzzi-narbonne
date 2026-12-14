#!/usr/bin/env python3
"""Lit le calendrier Airbnb (lien iCal dans la variable ICAL) et écrit busy.json :
la liste des nuits déjà prises. En cas d'erreur, l'ancien busy.json est conservé."""
import datetime as dt, json, os, re, sys, urllib.request

url = os.environ.get("ICAL", "").strip()
if not url:
    print("Pas de lien ICAL : busy.json inchangé"); sys.exit(0)
try:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (loft-jacuzzi-narbonne.fr)"})
    raw = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace")
except Exception as e:
    print("Lecture iCal impossible, busy.json inchangé :", e); sys.exit(0)
if "BEGIN:VCALENDAR" not in raw:
    print("Réponse inattendue, busy.json inchangé"); sys.exit(0)

def day(s):
    m = re.search(r"(\d{8})", s)
    return dt.date(int(m.group(1)[:4]), int(m.group(1)[4:6]), int(m.group(1)[6:])) if m else None

nights = set()
for ev in raw.split("BEGIN:VEVENT")[1:]:
    st = re.search(r"^DTSTART[^:\r\n]*:(.+)$", ev, re.M)
    en = re.search(r"^DTEND[^:\r\n]*:(.+)$", ev, re.M)
    if not st or not en: continue
    a, b = day(st.group(1)), day(en.group(1))
    if not a or not b: continue
    while a < b:
        nights.add(a.isoformat()); a += dt.timedelta(days=1)

out = {"updated": dt.datetime.utcnow().strftime("%Y-%m-%dT%H:%MZ"), "nights": sorted(nights)}
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "busy.json"), "w") as f:
    json.dump(out, f, separators=(",", ":"))
print(len(nights), "nuits prises")
