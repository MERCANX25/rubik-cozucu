// Küpün veri modeli ve doğrulaması. Ekranla hiçbir ilgisi yoktur.

const YUZLER = ["U", "R", "F", "D", "L", "B"]; // cubejs'in beklediği sıra

const RENKLER = {
  U: "#ffffff", R: "#d62828", F: "#2a9d3a",
  D: "#ffd60a", L: "#ff7b00", B: "#1d4ed8"
};
const RENK_ADI = {
  U: "beyaz", R: "kırmızı", F: "yeşil", D: "sarı", L: "turuncu", B: "mavi"
};

// Her parçanın 54'lük array'deki kare index'leri.
// İlk kare her zaman U veya D yüzündedir (kenarlarda yoksa F veya B).
const KOSELER = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51]
];
const KENARLAR = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
  [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14]
];
const yuzHarfi = index => YUZLER[Math.floor(index / 9)];
const KOSE_ADI = KOSELER.map(k => k.map(yuzHarfi).join(""));
const KENAR_ADI = KENARLAR.map(k => k.map(yuzHarfi).join(""));

// Parçaların diziliminin tek mi çift mi olduğunu bulur (parity).
function parity(dizi) {
  let ters = 0;
  for (let i = 0; i < dizi.length; i++)
    for (let j = i + 1; j < dizi.length; j++)
      if (dizi[i] > dizi[j]) ters++;
  return ters % 2;
}

// Parçaları tanır: hangi parça nerede ve kaç adım dönük?
function parcalariBul(durum, yerler, adlar) {
  const sira = [];
  let donus = 0;
  for (const yer of yerler) {
    const n = yer.length;
    const harfler = yer.map(i => durum[i]);
    let bulunan = -1;
    for (let d = 0; d < n && bulunan < 0; d++) {
      const ad = harfler.map((_, i) => harfler[(i + d) % n]).join("");
      bulunan = adlar.indexOf(ad);
      if (bulunan >= 0) donus += d;
    }
    if (bulunan < 0) return { hata: harfler };
    if (sira.includes(bulunan)) return { hata: harfler, tekrar: true };
    sira.push(bulunan);
  }
  return { sira, donus };
}

// Sorun yoksa null, varsa açıklama döndürür.
function kupHatasi(durum) {
  for (const yuz of YUZLER) {
    const adet = durum.filter(k => k === yuz).length;
    if (adet !== 9) return `Her renkten 9 kare olmalı, ama ${adet} tane ${RENK_ADI[yuz]} var.`;
  }
  const kose = parcalariBul(durum, KOSELER, KOSE_ADI);
  const kenar = parcalariBul(durum, KENARLAR, KENAR_ADI);
  for (const [tur, p] of [["köşe", kose], ["kenar", kenar]]) {
    if (!p.hata) continue;
    const renkler = p.hata.map(h => RENK_ADI[h]).join("-");
    return p.tekrar
      ? `${renkler} ${tur} parçası iki kez görünüyor. Bir kare yanlış okunmuş olabilir.`
      : `${renkler} renkli bir ${tur} parçası gerçek küpte yok. Bir kare yanlış okunmuş veya bir yüz yanlış yönde taranmış olabilir.`;
  }
  const cozulemez = "Bu dizilim çözülemez. Renkler doğruysa küpün bir parçası sökülüp yanlış takılmış olabilir.";
  if (kose.donus % 3 !== 0) return cozulemez;
  if (kenar.donus % 2 !== 0) return cozulemez;
  if (parity(kose.sira) !== parity(kenar.sira)) return cozulemez;
  return null;
}

// Bir yüzün 9 karesini saat yönünde 90° döndürür.
const DONUS = [6, 3, 0, 7, 4, 1, 8, 5, 2];

// Yüzler yanlış yönde tarandıysa 4^6 = 4096 yön kombinasyonunu dener.
// Yalnızca tek bir geçerli sonuç varsa onu döndürür; yoksa tahmin yürütmez.
function yonleriDuzelt(durum) {
  const secenekler = YUZLER.map((_, y) => {
    const liste = [durum.slice(y * 9, y * 9 + 9)];
    for (let i = 0; i < 3; i++) liste.push(DONUS.map(k => liste[i][k]));
    return liste;
  });
  const bulunan = new Map();
  for (let n = 0; n < 4096; n++) {
    const aday = secenekler.flatMap((s, y) => s[(n >> (2 * y)) & 3]);
    if (!kupHatasi(aday)) bulunan.set(aday.join(""), aday);
    if (bulunan.size > 1) return null;
  }
  return bulunan.size === 1 ? [...bulunan.values()][0] : null;
}
