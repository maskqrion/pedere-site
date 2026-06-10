/* global React, ReactDOM, PANO_DATA, useTweaks, TweaksPanel, TweakSection, TweakRadio, TweakColor */
const { useState, useEffect, useRef } = React;
const D = window.PANO_DATA;

/* ---------- yardımcılar ---------- */
const fmtPct = (n) => (n >= 0 ? "+" : "") + n.toFixed(2).replace(".", ",") + "%";
const yon = (n) => (n >= 0 ? "up" : "down");

function greeting(h) {
  if (h < 6) return "İyi geceler";
  if (h < 12) return "Günaydın";
  if (h < 18) return "İyi günler";
  return "İyi akşamlar";
}

// sparkline serisi (yeni eklenen hisseler için yer-tutucu)
function genSeri(base, dalga, n = 24) {
  const out = [];
  let v = base;
  for (let i = 0; i < n; i++) { v += (Math.sin(i * 0.7) + (Math.random() - 0.5)) * dalga; out.push(v); }
  return out;
}

// localStorage
const load = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ---------- Sparkline ---------- */
function Spark({ seri, dir, w = 96, h = 30 }) {
  const min = Math.min(...seri), max = Math.max(...seri);
  const span = max - min || 1;
  const step = w / (seri.length - 1);
  const pts = seri.map((v, i) => [i * step, h - ((v - min) / span) * (h - 4) - 2]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const area = d + ` L${w} ${h} L0 ${h} Z`;
  const col = dir === "up" ? "var(--up)" : "var(--down)";
  const id = "g" + Math.round(seri[0] * 1000) + dir + Math.round(seri[seri.length - 1] * 7);
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} width={w} height={h} preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={col} stopOpacity="0.20" />
          <stop offset="1" stopColor={col} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={col} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- Panel kabuğu ---------- */
function Panel({ no, title, meta, children, className = "" }) {
  return (
    <section className={"panel " + className}>
      <header className="panel-head">
        <span className="panel-no">{no} // {title}</span>
        {meta && <span className="panel-meta">{meta}</span>}
      </header>
      <div className="panel-body">{children}</div>
    </section>
  );
}

/* ---------- Değişim rozeti ---------- */
function Change({ n }) {
  const d = yon(n);
  return (
    <span className={"chg " + d}>
      <span className="arrow">{n >= 0 ? "▲" : "▼"}</span>
      {fmtPct(n)}
    </span>
  );
}

/* ---------- Piyasa kutusu ---------- */
function Tile({ item, dense }) {
  const d = yon(item.degisim);
  return (
    <div className="tile">
      <div className="tile-top">
        <span className="tile-ad">{item.ad}</span>
        {!dense && <span className="tile-grup">{item.grup}</span>}
      </div>
      <div className="tile-val">
        {item.birim && <span className="cur">{item.birim}</span>}{item.deger}
      </div>
      <div className="tile-bot">
        <Change n={item.degisim} />
        {!dense && <Spark seri={item.seri} dir={d} w={88} h={26} />}
      </div>
    </div>
  );
}

/* ---------- Takip satırı ---------- */
function WatchRow({ r, dense, onRemove }) {
  const d = yon(r.degisim);
  return (
    <div className="wrow">
      <div className="wsym">
        <span className="sym">{r.sembol}</span>
        <span className="sname">{r.ad}</span>
      </div>
      {dense ? <span className="spark-gap" /> : <Spark seri={r.seri} dir={d} w={110} h={26} />}
      <div className="wval"><span className="cur">{r.birim}</span>{r.deger}</div>
      <div className="wchg"><Change n={r.degisim} /></div>
      <button className="row-x" title="Listeden çıkar" onClick={onRemove}>×</button>
    </div>
  );
}

/* ---------- Hisse ekleme formu ---------- */
function AddForm({ onAdd, onCancel }) {
  const [sembol, setSembol] = useState("");
  const [ad, setAd] = useState("");
  const ref = useRef(null);
  useEffect(() => { ref.current && ref.current.focus(); }, []);
  const submit = (e) => {
    e.preventDefault();
    const s = sembol.trim().toUpperCase();
    if (!s) return;
    onAdd(s, ad.trim());
    setSembol(""); setAd("");
  };
  return (
    <form className="add-form" onSubmit={submit}>
      <input ref={ref} className="inp inp-sym" placeholder="SEMBOL" value={sembol}
        maxLength={8} onChange={(e) => setSembol(e.target.value.toUpperCase())} />
      <input className="inp inp-name" placeholder="İsim (opsiyonel)" value={ad}
        onChange={(e) => setAd(e.target.value)} />
      <button type="submit" className="mini-btn add">Ekle</button>
      <button type="button" className="mini-btn cancel" onClick={onCancel}>İptal</button>
    </form>
  );
}

/* ---------- Haber satırı ---------- */
function NewsRow({ n, dense, onDismiss }) {
  return (
    <div className="nrow">
      <div className="nmeta">
        {!dense && <span className="nkat">{n.kat}</span>}
        <span className="nsrc">{n.kaynak}</span>
        <span className="ntime">{n.dk} dk</span>
        <button className="news-x" title="Okundu · listeden kaldır" onClick={() => onDismiss(n.id)}>×</button>
      </div>
      <p className="nbas">{n.baslik}</p>
    </div>
  );
}

function NewsPanel({ no, title, meta, pool, dense, okunan, onDismiss }) {
  const aktif = pool.filter((n) => !okunan.includes(n.id)).slice(0, 5);
  return (
    <Panel no={no} title={title} meta={meta} className="p-news">
      <div className="news">
        {aktif.length === 0
          ? <div className="news-empty">Tüm haberler okundu.</div>
          : aktif.map((n) => <NewsRow key={n.id} n={n} dense={dense} onDismiss={onDismiss} />)}
      </div>
    </Panel>
  );
}

/* ---------- Saat ---------- */
function useNow() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/* ---------- Uygulama ---------- */
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "density": "detayli",
  "accent": "#C57B4A",
  "scale": "ferah"
}/*EDITMODE-END*/;

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const now = useNow();
  const dense = t.density === "sade";

  // canlı piyasa + haber verileri (server'dan beslenir, fallback: veri.js)
  const [piyasalar, setPiyasalar] = useState(D.piyasalar);
  const [turkiyeHaberleri, setTurkiyeHaberleri] = useState(D.turkiye);
  const [dunyaHaberleri, setDunyaHaberleri] = useState(D.dunya);
  const [sonGuncellemeZamani, setSonGuncellemeZamani] = useState(null);

  useEffect(() => {
    const fetchData = () =>
      fetch("/data.json?t=" + Date.now())
        .then((r) => r.json())
        .then((d) => {
          if (d.piyasalar) setPiyasalar(d.piyasalar);
          if (d.turkiye)   setTurkiyeHaberleri(d.turkiye);
          if (d.dunya)     setDunyaHaberleri(d.dunya);
          if (d.guncelleme) setSonGuncellemeZamani(new Date(d.guncelleme));
        })
        .catch(() => {});
    fetchData();
    const id = setInterval(fetchData, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  // takip listesi — eklenen hisseler tarayıcıda saklanır
  const [takip, setTakip] = useState(() => load("ilyas_takip", D.takip));
  const [adding, setAdding] = useState(false);
  useEffect(() => save("ilyas_takip", takip), [takip]);

  // okunan haberler — kapatılanlar saklanır, yerine havuzdan yenisi gelir
  const [okunan, setOkunan] = useState(() => load("ilyas_okunan", []));
  useEffect(() => save("ilyas_okunan", okunan), [okunan]);

  const addStock = (sembol, ad) => {
    const base = 40 + Math.random() * 260;
    const deg = +((Math.random() - 0.42) * 4).toFixed(2);
    setTakip((arr) => [...arr, {
      sembol, ad: ad || sembol, birim: "₺",
      deger: base.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      degisim: deg, seri: genSeri(base, base * 0.018),
    }]);
    setAdding(false);
  };
  const removeStock = (i) => setTakip((arr) => arr.filter((_, j) => j !== i));
  const dismiss = (id) => setOkunan((o) => (o.includes(id) ? o : [...o, id]));

  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  const tarih = now.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  let sonGuncelleme, kalan;
  if (sonGuncellemeZamani) {
    const gH = String(sonGuncellemeZamani.getHours()).padStart(2, "0");
    const gM = String(sonGuncellemeZamani.getMinutes()).padStart(2, "0");
    sonGuncelleme = gH + ":" + gM;
    const gecenDk = Math.floor((now - sonGuncellemeZamani) / 60000);
    kalan = Math.max(0, 60 - gecenDk);
  } else {
    sonGuncelleme = hh + ":00";
    kalan = 60 - now.getMinutes();
  }

  const k = D.kullanici;

  const watchMeta = (
    <span className="watch-meta">
      <span className="dim-meta">{takip.length} VARLIK</span>
      <button className="add-btn" onClick={() => setAdding((a) => !a)}>
        {adding ? "× KAPAT" : "+ EKLE"}
      </button>
    </span>
  );

  return (
    <div className={"canvas scale-" + t.scale} style={{ "--accent": t.accent }}>
      {/* üst şerit */}
      <div className="topbar">
        <span className="brand">İLYAS OS <span className="dim">// BORSA &amp; HABER PANOSU</span></span>
        <span className="topright">
          <span className="market-state"><i className="live-dot" /> BIST · AÇIK</span>
          <span className="dim">TÜRKİYE · İSTANBUL</span>
        </span>
      </div>

      {/* başlık bandı */}
      <div className="band">
        <Panel no="01" title="KULLANICI" meta="ÇEVRİMİÇİ" className="p-user">
          <div className="user">
            <div className="avatar">İÇ</div>
            <div className="user-info">
              <div className="uname">İlyas <em>Çakin</em></div>
              <div className="urole">{k.rol} · {k.sehir}</div>
            </div>
          </div>
          <div className="portfoy">
            <div className="pf-col">
              <span className="mlabel">PORTFÖY</span>
              <span className="pf-val">{k.portfoy.deger}</span>
            </div>
            <div className="pf-col pf-right">
              <span className="mlabel">GÜNLÜK</span>
              <Change n={k.portfoy.gunluk} />
            </div>
          </div>
        </Panel>

        <Panel no="02" title="OTURUM" className="p-session">
          <div className="greet">{greeting(now.getHours())}, <em>{k.ad.split(" ")[0]}.</em></div>
          <div className="greet-sub">{tarih.toUpperCase()}</div>
        </Panel>

        <Panel no="03" title="SAAT · İSTANBUL" className="p-clock">
          <div className="clock">
            {hh}<span className="colon">:</span>{mm}<span className="secs">{ss}</span>
          </div>
          <div className="clock-meta">
            <span className="upd"><i className="live-dot" /> Son güncelleme {sonGuncelleme}</span>
            <span className="next">Sonraki · {kalan} dk</span>
          </div>
        </Panel>
      </div>

      {/* ana ızgara */}
      <div className="main">
        <div className="col-left">
          <Panel no="04" title="PİYASALAR" meta="CANLI" className="p-markets">
            <div className="tiles">
              {piyasalar.map((m, i) => <Tile key={i} item={m} dense={dense} />)}
            </div>
          </Panel>
          <Panel no="05" title="TAKİP LİSTESİ" meta={watchMeta} className="p-watch">
            {adding && <AddForm onAdd={addStock} onCancel={() => setAdding(false)} />}
            <div className="watch">
              {takip.length === 0
                ? <div className="watch-empty">Liste boş — <button className="link-btn" onClick={() => setAdding(true)}>hisse ekleyin</button>.</div>
                : takip.map((r, i) => <WatchRow key={r.sembol + i} r={r} dense={dense} onRemove={() => removeStock(i)} />)}
            </div>
          </Panel>
        </div>

        <div className="col-right">
          <NewsPanel no="06" title="TÜRKİYE" meta="SİYASET · EKONOMİ"
            pool={turkiyeHaberleri} dense={dense} okunan={okunan} onDismiss={dismiss} />
          <NewsPanel no="07" title={<span>DÜNYA &amp; EKONOMİ</span>} meta="KÜRESEL · MERKEZ B."
            pool={dunyaHaberleri} dense={dense} okunan={okunan} onDismiss={dismiss} />
        </div>
      </div>

      <TweaksPanel>
        <TweakSection label="Görünüm" />
        <TweakRadio label="Veri yoğunluğu" value={t.density} options={["sade", "detayli"]}
          onChange={(v) => setTweak("density", v)} />
        <TweakRadio label="Yazı / aralık" value={t.scale} options={["ferah", "büyük"]}
          onChange={(v) => setTweak("scale", v)} />
        <TweakSection label="Vurgu rengi" />
        <TweakColor label="Accent" value={t.accent}
          options={["#C57B4A", "#C9A24A", "#7E9E63", "#9E8C6E"]}
          onChange={(v) => setTweak("accent", v)} />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
