/* ============================================================
   PANO VERİSİ — yer-tutucu (placeholder) veriler
   Gerçek değerler cloud code tarafında API'lardan beslenecek.
   Her nesnenin alanları API çıktısına birebir eşlenebilir:
     ad, sembol, deger, degisim (yüzde), yon (+1/-1), seri (sparkline)
   ============================================================ */
(function () {
  // küçük sparkline serisi üreten yardımcı (sadece görsel)
  function seri(baz, dalga, n) {
    const out = [];
    let v = baz;
    for (let i = 0; i < (n || 24); i++) {
      v += (Math.sin(i * 0.7) + (Math.random() - 0.5)) * dalga;
      out.push(v);
    }
    return out;
  }

  window.PANO_DATA = {
    kullanici: {
      ad: "İlyas Çakin",
      rol: "Bireysel Yatırımcı",
      sehir: "İstanbul",
      // portföy özeti (yer-tutucu)
      portfoy: { gunluk: +1.84, deger: "₺ 1.248.500" },
    },

    // 03 // PİYASALAR — ana endeks/varlık tabelası
    piyasalar: [
      { ad: "BIST 100", grup: "ENDEKS", deger: "10.842", birim: "", degisim: +1.42, seri: seri(10800, 18) },
      { ad: "BIST 30", grup: "ENDEKS", deger: "11.760", birim: "", degisim: +1.18, seri: seri(11700, 20) },
      { ad: "USD / TRY", grup: "DÖVİZ", deger: "42,18", birim: "₺", degisim: +0.21, seri: seri(42, 0.08) },
      { ad: "EUR / TRY", grup: "DÖVİZ", deger: "45,60", birim: "₺", degisim: +0.34, seri: seri(45.5, 0.09) },

      { ad: "Gram Altın", grup: "DEĞERLİ MADEN", deger: "4.250", birim: "₺", degisim: +0.67, seri: seri(4230, 9) },
      { ad: "Ons Altın", grup: "DEĞERLİ MADEN", deger: "3.380", birim: "$", degisim: +0.52, seri: seri(3370, 7) },
      { ad: "Gümüş / Ons", grup: "DEĞERLİ MADEN", deger: "33,20", birim: "$", degisim: -0.41, seri: seri(33.4, 0.18) },
      { ad: "Bitcoin", grup: "KRİPTO", deger: "96.400", birim: "$", degisim: +2.86, seri: seri(94000, 700) },

      { ad: "S&P 500", grup: "ABD ENDEKS", deger: "5.940", birim: "", degisim: +0.38, seri: seri(5920, 9) },
      { ad: "Nasdaq", grup: "ABD ENDEKS", deger: "19.480", birim: "", degisim: +0.61, seri: seri(19400, 40) },
      { ad: "Dow Jones", grup: "ABD ENDEKS", deger: "43.210", birim: "", degisim: -0.12, seri: seri(43300, 60) },
      { ad: "Ethereum", grup: "KRİPTO", deger: "3.620", birim: "$", degisim: +1.94, seri: seri(3560, 38) },
    ],

    // 04 // TAKİP LİSTESİ — izlenen hisseler
    takip: [
      { sembol: "THYAO", ad: "Türk Hava Yolları", deger: "312,00", birim: "₺", degisim: +2.31, seri: seri(305, 3) },
      { sembol: "ASELS", ad: "Aselsan", deger: "72,40", birim: "₺", degisim: +1.05, seri: seri(71.5, 0.7) },
      { sembol: "GARAN", ad: "Garanti BBVA", deger: "142,80", birim: "₺", degisim: -0.62, seri: seri(143.5, 1.1) },
      { sembol: "AAPL", ad: "Apple Inc.", deger: "214,30", birim: "$", degisim: +0.74, seri: seri(212, 1.4) },
      { sembol: "NVDA", ad: "NVIDIA Corp.", deger: "138,60", birim: "$", degisim: +3.42, seri: seri(133, 1.8) },
    ],

    // 05 // TÜRKİYE — iç siyaset + ekonomi (havuz; ilk 5'i gösterilir,
    // okunan kapatıldıkça yerine sıradaki gelir)
    turkiye: [
      { id: "tr1", kat: "EKONOMİ", kaynak: "TCMB", dk: 12, baslik: "Merkez Bankası faiz kararını açıkladı, piyasa beklentisi karşılandı" },
      { id: "tr2", kat: "SİYASET", kaynak: "AA", dk: 38, baslik: "Mecliste yeni ekonomi paketi görüşmeleri başladı" },
      { id: "tr3", kat: "EKONOMİ", kaynak: "Bloomberg HT", dk: 54, baslik: "Yıllık enflasyon verisi açıklandı, gözler hizmet kalemlerinde" },
      { id: "tr4", kat: "SİYASET", kaynak: "Reuters", dk: 71, baslik: "Bütçe görüşmelerinde yatırım teşvikleri öne çıkıyor" },
      { id: "tr5", kat: "EKONOMİ", kaynak: "Dünya", dk: 96, baslik: "İhracat rakamları aylık bazda yükseliş gösterdi" },
      { id: "tr6", kat: "EKONOMİ", kaynak: "AA", dk: 124, baslik: "Hazine yeni tahvil ihalesi takvimini paylaştı" },
      { id: "tr7", kat: "SİYASET", kaynak: "Reuters", dk: 152, baslik: "Kabinede ekonomi gündemi: yatırım ve istihdam masada" },
      { id: "tr8", kat: "EKONOMİ", kaynak: "Bloomberg HT", dk: 181, baslik: "Sanayi üretimi verisi beklentilerin üzerinde geldi" },
      { id: "tr9", kat: "SİYASET", kaynak: "AA", dk: 210, baslik: "Yeni teşvik paketi için yol haritası açıklandı" },
      { id: "tr10", kat: "EKONOMİ", kaynak: "Dünya", dk: 244, baslik: "Konut kredisi faizlerinde yeni düzenleme gündemde" },
    ],

    // 06 // DÜNYA & EKONOMİ — küresel + merkez bankaları (havuz)
    dunya: [
      { id: "dn1", kat: "MERKEZ B.", kaynak: "Reuters", dk: 20, baslik: "Fed tutanakları: faiz indiriminde temkinli mesaj" },
      { id: "dn2", kat: "KÜRESEL", kaynak: "Bloomberg", dk: 41, baslik: "Avrupa borsaları günü yükselişle kapattı" },
      { id: "dn3", kat: "EKONOMİ", kaynak: "FT", dk: 63, baslik: "Brent petrolde fiyatlar arz endişesiyle hareketlendi" },
      { id: "dn4", kat: "MERKEZ B.", kaynak: "ECB", dk: 88, baslik: "ECB Başkanı'ndan enflasyon hedefi açıklaması" },
      { id: "dn5", kat: "KÜRESEL", kaynak: "AP", dk: 110, baslik: "Asya piyasalarında teknoloji hisseleri öne çıktı" },
      { id: "dn6", kat: "EKONOMİ", kaynak: "Reuters", dk: 138, baslik: "Çin'den beklenen büyüme verisi açıklandı" },
      { id: "dn7", kat: "MERKEZ B.", kaynak: "Bloomberg", dk: 165, baslik: "BoE faiz kararını sabit tuttu, gözler enflasyonda" },
      { id: "dn8", kat: "KÜRESEL", kaynak: "FT", dk: 192, baslik: "Wall Street kapanışı: teknoloji hisseleri öncülük etti" },
      { id: "dn9", kat: "EKONOMİ", kaynak: "AP", dk: 220, baslik: "Altın ons fiyatı güvenli liman talebiyle yükseldi" },
      { id: "dn10", kat: "MERKEZ B.", kaynak: "Reuters", dk: 256, baslik: "Japonya Merkez Bankası para politikasında değişikliğe gitti" },
    ],
  };
})();
