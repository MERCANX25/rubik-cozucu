// Kameradan okunan RGB değerlerini 6 küp rengine ayırır.

// RGB -> Lab. Lab'da iki renk arasındaki mesafe, gözün algıladığı farka yakındır.
function rgbToLab([r, g, b]) {
  const lin = [r, g, b].map(v => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const x = (0.4124 * lin[0] + 0.3576 * lin[1] + 0.1805 * lin[2]) / 0.9505;
  const y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  const z = (0.0193 * lin[0] + 0.1192 * lin[1] + 0.9505 * lin[2]) / 1.089;
  const f = t => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

// Parlaklık (L) gölgeden çok etkilendiği için farkının ağırlığı yarıya iner.
function mesafe(p, q) {
  return Math.hypot((p[0] - q[0]) * 0.5, p[1] - q[1], p[2] - q[2]);
}

const VARSAYILAN_LAB = Object.fromEntries(YUZLER.map(y =>
  [y, rgbToLab([1, 3, 5].map(i => parseInt(RENKLER[y].slice(i, i + 2), 16)))]
));

function enYakin(lab, referans) {
  return YUZLER.reduce((a, b) => mesafe(lab, referans[b]) < mesafe(lab, referans[a]) ? b : a);
}

// Tarama sürerken gösterilen geçici tahmin.
function geciciTahmin(labler) {
  const referans = { ...VARSAYILAN_LAB };
  YUZLER.forEach((y, n) => { if (labler[n * 9 + 4]) referans[y] = labler[n * 9 + 4]; });
  return labler.map((lab, i) =>
    !lab ? null : i % 9 === 4 ? yuzHarfi(i) : enYakin(lab, referans));
}

// 54 kare tamamlanınca: her renge tam 9 kare düşecek şekilde gruplar.
function dengeliSiniflandir(labler) {
  let merkez = Object.fromEntries(YUZLER.map((y, n) => [y, labler[n * 9 + 4]]));
  let sonuc;

  for (let tur = 0; tur < 4; tur++) {
    // 1) Tüm (kare, renk) çiftlerini yakından uzağa sırala, kota dolana kadar ata.
    sonuc = labler.map((_, i) => (i % 9 === 4 ? yuzHarfi(i) : null));
    const kota = Object.fromEntries(YUZLER.map(y => [y, 8]));
    const ciftler = [];
    labler.forEach((lab, i) => {
      if (i % 9 !== 4) for (const y of YUZLER) ciftler.push([mesafe(lab, merkez[y]), i, y]);
    });
    ciftler.sort((a, b) => a[0] - b[0]);
    for (const [, i, y] of ciftler)
      if (!sonuc[i] && kota[y] > 0) { sonuc[i] = y; kota[y]--; }

    // 2) İki karenin rengini takas etmek toplam mesafeyi azaltıyorsa takas et.
    for (let degisti = true; degisti;) {
      degisti = false;
      for (let i = 0; i < 54; i++) for (let j = i + 1; j < 54; j++) {
        if (i % 9 === 4 || j % 9 === 4 || sonuc[i] === sonuc[j]) continue;
        const simdi = mesafe(labler[i], merkez[sonuc[i]]) + mesafe(labler[j], merkez[sonuc[j]]);
        const takas = mesafe(labler[i], merkez[sonuc[j]]) + mesafe(labler[j], merkez[sonuc[i]]);
        if (takas < simdi - 1e-6) {
          [sonuc[i], sonuc[j]] = [sonuc[j], sonuc[i]];
          degisti = true;
        }
      }
    }

    // 3) Referans rengi, o gruptaki 9 karenin ortalamasıyla güncelle.
    merkez = Object.fromEntries(YUZLER.map(y => {
      const grup = labler.filter((_, i) => sonuc[i] === y);
      return [y, [0, 1, 2].map(k => grup.reduce((t, l) => t + l[k], 0) / 9)];
    }));
  }

  // Başka bir renge de neredeyse aynı derecede yakınsa şüpheli say.
  const supheli = new Set();
  labler.forEach((lab, i) => {
    if (i % 9 === 4) return;
    const kendi = mesafe(lab, merkez[sonuc[i]]);
    const diger = Math.min(...YUZLER.filter(y => y !== sonuc[i]).map(y => mesafe(lab, merkez[y])));
    if (kendi > diger * 0.65) supheli.add(i);
  });
  return { sonuc, supheli };
}
