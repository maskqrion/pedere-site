"""
Borsa & Haber Panosu -- Veri Cekici
Calistir: python fetch_data.py
Cikti:    data.json (server.py tarafindan sunulur)
"""

import json
import os
import sys
import math
from datetime import datetime, timezone
from pathlib import Path
from dotenv import load_dotenv

# Windows terminal icin UTF-8 zorla
if sys.stdout.encoding and sys.stdout.encoding.lower() not in ("utf-8", "utf8"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

load_dotenv()

NEWSAPI_KEY = os.getenv("NEWSAPI_KEY", "")
OUT_FILE = Path(__file__).parent / "data.json"

# ---------------------------------------------------------------------------
# Yardimcilar
# ---------------------------------------------------------------------------

def fmt_tr(val, decimals=2):
    """Sayiyi Turk bicimiyle string'e cevirir."""
    try:
        rounded = round(float(val), decimals)
        s = f"{rounded:.{decimals}f}"
        int_part, *dec_part = s.split(".")
        # binlik ayrac
        result_int = ""
        for i, c in enumerate(reversed(int_part.lstrip("-"))):
            if i and i % 3 == 0:
                result_int = "." + result_int
            result_int = c + result_int
        if int_part.startswith("-"):
            result_int = "-" + result_int
        return result_int + ("," + dec_part[0] if dec_part and decimals > 0 else "")
    except Exception:
        return str(val)


def seri_from_prices(prices):
    """Fiyat listesinden 24 noktalik sparkline serisi uretir."""
    if not prices or len(prices) < 2:
        return [0.0] * 24
    step = max(1, len(prices) // 24)
    sampled = [float(prices[i]) for i in range(0, len(prices), step)][:24]
    while len(sampled) < 24:
        sampled.append(sampled[-1])
    return [round(v, 4) for v in sampled]


# ---------------------------------------------------------------------------
# Piyasa Verisi -- yfinance
# ---------------------------------------------------------------------------

# (sembol, goruntu_adi, grup, birim, ondalık, ozel_tip)
# ozel_tip: None | "gram_altin" | "ons_altin"
SEMBOLLER = [
    ("USDTRY=X",  "USD / TRY",    "DOVIZ",          "₺",  2,  None),
    ("EURTRY=X",  "EUR / TRY",    "DOVIZ",          "₺",  2,  None),
    ("GC=F",      "Gram Altin",   "DEGERLI MADEN",  "₺",  0,  "gram_altin"),
    ("GC=F",      "Ons Altin",    "DEGERLI MADEN",  "$",  0,  "ons_altin"),
    ("SI=F",      "Gumus / Ons",  "DEGERLI MADEN",  "$",  2,  None),
    ("BTC-USD",   "Bitcoin",      "KRIPTO",         "$",  0,  None),
    ("^GSPC",     "S&P 500",      "ABD ENDEKS",     "",   0,  None),
    ("^IXIC",     "Nasdaq",       "ABD ENDEKS",     "",   0,  None),
    ("^DJI",      "Dow Jones",    "ABD ENDEKS",     "",   0,  None),
    ("ETH-USD",   "Ethereum",     "KRIPTO",         "$",  0,  None),
]

# BIST sembolleri icin ayri deneme sirasi
BIST_SEMBOLLER = [
    ("XU100.IS", "BIST 100", "ENDEKS", "", 0),
    ("XU030.IS", "BIST 30",  "ENDEKS", "", 0),
]
BIST_ALTERNATIFLER = {
    "XU100.IS": ["XU100.IS", "BIST:XU100", "^XU100"],
    "XU030.IS": ["XU030.IS", "BIST:XU030", "^XU030"],
}


def cek_fiyat(ticker_obj, sym):
    """Fiyat ve onceki kapanisi ceker, hata durumunda None doner."""
    try:
        fi = ticker_obj.fast_info
        son = float(fi.last_price)
        prev = float(fi.previous_close or son)
        if son <= 0:
            return None
        return son, prev
    except Exception:
        return None


def cek_tarihsel(ticker_obj):
    """24 saatlik saatlik kapanis verisini list olarak doner."""
    try:
        df = ticker_obj.history(period="2d", interval="1h")
        if not df.empty:
            return df["Close"].dropna().tolist()
    except Exception:
        pass
    return []


def fetch_piyasalar():
    try:
        import yfinance as yf
    except ImportError:
        print("[HATA] yfinance kurulu degil: pip install yfinance")
        return []

    piyasalar = []

    # --- BIST sembollerini dene ---
    for bist_sym, ad, grup, birim, decimals in BIST_SEMBOLLER:
        bulundu = False
        for deneme_sym in BIST_ALTERNATIFLER.get(bist_sym, [bist_sym]):
            try:
                t = yf.Ticker(deneme_sym)
                sonuc = cek_fiyat(t, deneme_sym)
                if sonuc:
                    son, prev = sonuc
                    degisim = round((son - prev) / prev * 100, 2) if prev else 0.0
                    seri = seri_from_prices(cek_tarihsel(t))
                    deger = fmt_tr(son, decimals)
                    piyasalar.append({
                        "ad": ad, "grup": grup, "deger": deger,
                        "birim": birim, "degisim": degisim, "seri": seri,
                    })
                    print(f"  [OK] {ad}: {deger} ({degisim:+.2f}%) [{deneme_sym}]")
                    bulundu = True
                    break
            except Exception:
                continue
        if not bulundu:
            print(f"  [--] {ad}: veri alinamadi, yer tutucu kullaniliyor")
            piyasalar.append({
                "ad": ad, "grup": grup, "deger": "—",
                "birim": birim, "degisim": 0.0, "seri": [0.0] * 24,
            })

    # --- USD/TRY kurunu once cek (altin donusumu icin) ---
    usdtry_val = 1.0
    try:
        fx = yf.Ticker("USDTRY=X")
        r = cek_fiyat(fx, "USDTRY=X")
        if r:
            usdtry_val = r[0]
    except Exception:
        pass

    # --- Diger semboller ---
    unique_syms = list(dict.fromkeys(s[0] for s in SEMBOLLER if s[0] != "USDTRY=X"))
    all_syms = ["USDTRY=X"] + unique_syms
    print(f"  Toplu veri cekiliyor ({len(all_syms)} sembol)...")

    tickers_obj = {}
    try:
        batch = yf.Tickers(" ".join(all_syms))
        tickers_obj = batch.tickers
    except Exception as e:
        print(f"  [UYARI] Toplu cekimde sorun: {e}, tekli deneniyor...")
        for s in all_syms:
            try:
                tickers_obj[s] = yf.Ticker(s)
            except Exception:
                pass

    # USD/TRY guncelle
    if "USDTRY=X" in tickers_obj:
        r = cek_fiyat(tickers_obj["USDTRY=X"], "USDTRY=X")
        if r:
            usdtry_val = r[0]

    for sym, ad, grup, birim, decimals, ozel in SEMBOLLER:
        t = tickers_obj.get(sym)
        if t is None:
            try:
                t = yf.Ticker(sym)
            except Exception:
                pass

        try:
            r = cek_fiyat(t, sym) if t else None
            if not r:
                raise ValueError("fiyat alinamadi")
            son, prev = r
            raw_hist = cek_tarihsel(t) if t else []

            if ozel == "gram_altin":
                son_tl = son / 31.1035 * usdtry_val
                prev_tl = prev / 31.1035 * usdtry_val
                degisim = round((son_tl - prev_tl) / prev_tl * 100, 2) if prev_tl else 0.0
                seri = seri_from_prices([v / 31.1035 * usdtry_val for v in raw_hist])
                deger = fmt_tr(son_tl, 0)
            elif ozel == "ons_altin":
                degisim = round((son - prev) / prev * 100, 2) if prev else 0.0
                seri = seri_from_prices(raw_hist)
                deger = fmt_tr(son, 0)
            else:
                degisim = round((son - prev) / prev * 100, 2) if prev else 0.0
                seri = seri_from_prices(raw_hist)
                deger = fmt_tr(son, decimals)

            piyasalar.append({
                "ad": ad, "grup": grup, "deger": deger,
                "birim": birim, "degisim": degisim, "seri": seri,
            })
            print(f"  [OK] {ad}: {deger} ({degisim:+.2f}%)")

        except Exception as e:
            print(f"  [--] {ad}: {e}")
            piyasalar.append({
                "ad": ad, "grup": grup, "deger": "—",
                "birim": birim, "degisim": 0.0, "seri": [0.0] * 24,
            })

    # Gorunum siralamasi: BIST > Doviz > Maden > Kripto > ABD
    SIRA = ["ENDEKS", "DOVIZ", "DEGERLI MADEN", "KRIPTO", "ABD ENDEKS"]
    piyasalar.sort(key=lambda x: SIRA.index(x["grup"]) if x["grup"] in SIRA else 99)

    # Orijinal Turkce isimleri geri yukle
    TR_ISIMLER = {
        "USD / TRY": "USD / TRY",
        "EUR / TRY": "EUR / TRY",
        "Gram Altin": "Gram Altın",
        "Ons Altin": "Ons Altın",
        "Gumus / Ons": "Gümüş / Ons",
        "Bitcoin": "Bitcoin",
        "S&P 500": "S&P 500",
        "Nasdaq": "Nasdaq",
        "Dow Jones": "Dow Jones",
        "Ethereum": "Ethereum",
        "BIST 100": "BIST 100",
        "BIST 30": "BIST 30",
    }
    GRUP_TR = {
        "DOVIZ": "DÖVİZ",
        "DEGERLI MADEN": "DEĞERLİ MADEN",
        "KRIPTO": "KRİPTO",
        "ABD ENDEKS": "ABD ENDEKS",
        "ENDEKS": "ENDEKS",
    }
    for p in piyasalar:
        p["ad"] = TR_ISIMLER.get(p["ad"], p["ad"])
        p["grup"] = GRUP_TR.get(p["grup"], p["grup"])

    return piyasalar


# ---------------------------------------------------------------------------
# Haber Verisi -- NewsAPI
# ---------------------------------------------------------------------------

def fetch_haberler():
    if not NEWSAPI_KEY or NEWSAPI_KEY.startswith("buraya"):
        print("  [UYARI] NEWSAPI_KEY ayarli degil -- .env dosyasini duzenleyin")
        print("  Ucretsiz kayit: https://newsapi.org/register")
        return [], []

    import requests

    def istek(url, params):
        try:
            r = requests.get(
                url,
                params={**params, "apiKey": NEWSAPI_KEY},
                timeout=10,
                headers={"User-Agent": "Mozilla/5.0"},
            )
            r.raise_for_status()
            return r.json().get("articles", [])
        except Exception as e:
            print(f"  [HATA] NewsAPI: {e}")
            return []

    NEWSAPI_URL = "https://newsapi.org/v2/top-headlines"
    NEWSAPI_EVERYTHING = "https://newsapi.org/v2/everything"

    tr_makaleler = istek(NEWSAPI_URL, {
        "country": "tr", "category": "business", "pageSize": 10,
    })
    if len(tr_makaleler) < 5:
        tr_makaleler += istek(NEWSAPI_EVERYTHING, {
            "q": "ekonomi TCMB borsa Turkiye",
            "language": "tr",
            "sortBy": "publishedAt",
            "pageSize": 10,
        })

    dunya_makaleler = istek(NEWSAPI_EVERYTHING, {
        "q": "Fed ECB central bank inflation interest rate global markets",
        "language": "en",
        "sortBy": "publishedAt",
        "pageSize": 10,
    })

    def makale_cevir(m, idx, prefix, varsayilan_kat):
        now = datetime.now(timezone.utc)
        try:
            pub = datetime.fromisoformat(m["publishedAt"].replace("Z", "+00:00"))
            dk = max(1, int((now - pub).total_seconds() / 60))
        except Exception:
            dk = idx * 20 + 10
        kaynak = (m.get("source") or {}).get("name") or "Haber"
        baslik = (m.get("title") or "").strip()
        # Kaynak adini basliktan cikar
        for ayrac in [" - ", " | "]:
            if baslik.endswith(ayrac + kaynak):
                baslik = baslik[: -(len(ayrac) + len(kaynak))].strip()
        if not baslik:
            baslik = "—"
        return {
            "id": f"{prefix}{idx+1}",
            "kat": varsayilan_kat,
            "kaynak": kaynak[:20],
            "dk": dk,
            "baslik": baslik[:120],
        }

    turkiye = [makale_cevir(m, i, "tr", "EKONOMİ") for i, m in enumerate(tr_makaleler[:10])]
    dunya = [makale_cevir(m, i, "dn", "KÜRESEL") for i, m in enumerate(dunya_makaleler[:10])]

    print(f"  [OK] Turkiye: {len(turkiye)} haber")
    print(f"  [OK] Dunya: {len(dunya)} haber")
    return turkiye, dunya


# ---------------------------------------------------------------------------
# Ana
# ---------------------------------------------------------------------------

def main():
    print("=" * 50)
    print("Borsa & Haber Panosu -- Veri Guncelleniyor")
    print("=" * 50)

    print("\n[1/2] Piyasa verileri cekiliyor...")
    piyasalar = fetch_piyasalar()

    print("\n[2/2] Haberler cekiliyor...")
    turkiye, dunya = fetch_haberler()

    # Eski data.json varsa ve haber alinamazsa eski haberleri koru
    if OUT_FILE.exists():
        try:
            eski = json.loads(OUT_FILE.read_text(encoding="utf-8"))
            if not turkiye:
                turkiye = eski.get("turkiye", [])
            if not dunya:
                dunya = eski.get("dunya", [])
            # BIST verisini de koru (piyasalar doluysa parca parca guncelle)
            if piyasalar and eski.get("piyasalar"):
                eski_map = {p["ad"]: p for p in eski["piyasalar"]}
                for i, p in enumerate(piyasalar):
                    if p["deger"] == "—" and p["ad"] in eski_map:
                        piyasalar[i] = eski_map[p["ad"]]
        except Exception:
            pass

    veri = {
        "piyasalar": piyasalar,
        "turkiye": turkiye,
        "dunya": dunya,
        "guncelleme": datetime.now().isoformat(timespec="seconds"),
    }

    OUT_FILE.write_text(json.dumps(veri, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n[TAMAM] data.json guncellendi --> {OUT_FILE}")
    print(f"        Guncelleme zamani: {veri['guncelleme']}")


if __name__ == "__main__":
    main()
