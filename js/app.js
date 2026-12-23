// Ekranı yönetir: diğer dosyalardaki parçaları birbirine bağlar.

const $ = id => document.getElementById(id);
const TARAMA_SIRASI = ["F", "R", "B", "L", "U", "D"];
const YONERGE = {
  F: "Beyaz merkez üstte olsun; <b>yeşil</b> merkezli yüzü kameraya göster.",
  R: "Beyaz üstte kalsın; küpü yana çevirip <b>kırmızı</b> merkezli yüzü göster.",
  B: "Beyaz üstte kalsın; aynı yönde çevirip <b>mavi</b> merkezli yüzü göster.",
  L: "Beyaz üstte kalsın; aynı yönde çevirip <b>turuncu</b> merkezli yüzü göster.",
  U: "<b>Beyaz</b> merkezli yüzü göster; <b>mavi</b> merkezli yüz yukarıda kalsın.",
  D: "<b>Sarı</b> merkezli yüzü göster; <b>yeşil</b> merkezli yüz yukarıda kalsın."
};

let durum, labler, elle, supheli;   // küpün durumu ve tarama verisi
let aktifYuz = "F", secilenRenk = "U";
let hamleler = [], adim = 0, oynuyor = false;

function mesaj(id, metin = "", hata = false) {
  $(id).textContent = metin;
  $(id).classList.toggle("hata", hata);
}

/* ---------- Tarama ---------- */

function taramaCiz() {
  $("yuzSecici").replaceChildren(...TARAMA_SIRASI.map(y => {
    const b = document.createElement("button");
    const renk = document.createElement("i");
    renk.style.background = RENKLER[y];
    b.append(renk);
    const tamam = !!labler[YUZLER.indexOf(y) * 9];
    b.classList.toggle("tamam", tamam);
    b.setAttribute("aria-pressed", y === aktifYuz);
    b.setAttribute("aria-label", `${RENK_ADI[y]} yüz${tamam ? ", tarandı" : ""}`);
    b.onclick = () => { aktifYuz = y; taramaCiz(); };
    return b;
  }));
  $("yonerge").innerHTML = YONERGE[aktifYuz];
  const tip = Tarama.kaynak?.tip;
  $("sahneBos").hidden = !!tip;
  $("yakalaBtn").disabled = !tip;
  $("zoomSatiri").hidden = tip !== "foto";
  $("sahne").classList.toggle("surukle", tip === "foto");
  $("kameraBtn").textContent = tip === "kamera" ? "Kamerayı kapat" : "Kamerayı aç";
}

$("kameraBtn").onclick = async () => {
  mesaj("taramaMesaj");
  if (Tarama.kaynak?.tip === "kamera") Tarama.kapat();
  else try {
    await Tarama.kameraAc();
  } catch (e) {
    const metin = {
      NotAllowedError: "Kamera izni verilmedi. Adres çubuğundaki kamera simgesinden izin ver veya fotoğraf yükle.",
      NotFoundError: "Kamera bulunamadı. Fotoğraf yükleyerek devam edebilirsin.",
      NotReadableError: "Kamera başka bir uygulamada açık olabilir. O uygulamayı kapatıp tekrar dene."
    }[e.name] || e.message;
    mesaj("taramaMesaj", metin, true);
  }
  taramaCiz();
};

$("fotoBtn").onclick = () => $("foto").click();
$("foto").onchange = async e => {
  const dosya = e.target.files[0];
  e.target.value = "";
  if (!dosya) return;
  try {
    await Tarama.fotoAc(dosya);
    $("zoom").value = 1;
    mesaj("taramaMesaj", "Küpün yüzü kılavuza oturana kadar fotoğrafı sürükle ve yakınlığı ayarla.");
  } catch (err) { mesaj("taramaMesaj", err.message, true); }
  taramaCiz();
};

$("zoom").oninput = e => {
  const z = +e.target.value, oran = z / Tarama.zoom;
  Tarama.hizala(z, Tarama.dx * oran, Tarama.dy * oran);
};

let tutulan = null;
Tarama.tuval.onpointerdown = e => {
  if (Tarama.kaynak?.tip !== "foto") return;
  tutulan = [e.clientX, e.clientY];
  Tarama.tuval.setPointerCapture(e.pointerId);
};
Tarama.tuval.onpointermove = e => {
  if (!tutulan) return;
  const o = BOY / Tarama.tuval.clientWidth;
  Tarama.hizala(Tarama.zoom, Tarama.dx + (e.clientX - tutulan[0]) * o, Tarama.dy + (e.clientY - tutulan[1]) * o);
  tutulan = [e.clientX, e.clientY];
};
Tarama.tuval.onpointerup = Tarama.tuval.onpointercancel = () => { tutulan = null; };

$("yakalaBtn").onclick = () => {
  const bas = YUZLER.indexOf(aktifYuz) * 9;
  const kaydedilen = aktifYuz;
  Tarama.renkleriOku().forEach((rgb, i) => {
    labler[bas + i] = rgbToLab(rgb);
    elle.delete(bas + i);
  });
  if (Tarama.kaynak.tip === "foto") Tarama.kapat();

  const hepsi = labler.every(Boolean);
  if (hepsi) {
    const s = dengeliSiniflandir(labler);
    durum = s.sonuc;
    supheli = s.supheli;
  } else {
    durum = geciciTahmin(labler).map((r, i) => r ?? durum[i]);
  }
  elle.forEach((renk, i) => { durum[i] = renk; supheli.delete(i); });

  const siradaki = TARAMA_SIRASI.find(y => !labler[YUZLER.indexOf(y) * 9]);
  if (siradaki) aktifYuz = siradaki;
  const ayni = YUZLER.find((y, n) => y !== kaydedilen && labler[n * 9 + 4] &&
    mesafe(labler[n * 9 + 4], labler[bas + 4]) < 8);
  if (ayni) mesaj("taramaMesaj",
    `${RENK_ADI[kaydedilen]} ve ${RENK_ADI[ayni]} merkezler neredeyse aynı renkte okundu. Aynı yüzü iki kez taramış olabilirsin.`, true);
  else mesaj("taramaMesaj", hepsi
    ? "Altı yüz de tarandı. Renkleri küpünle karşılaştır, sonra Çöz'e bas."
    : `${RENK_ADI[kaydedilen]} yüz kaydedildi.`);
  taramaCiz();
  durumDegisti();
};

/* ---------- Açık küp ---------- */

function paletCiz() {
  $("palet").replaceChildren(...YUZLER.map(y => {
    const b = document.createElement("button");
    b.style.background = RENKLER[y];
    b.setAttribute("aria-label", RENK_ADI[y]);
    b.setAttribute("aria-pressed", y === secilenRenk);
    b.onclick = () => { secilenRenk = y; paletCiz(); };
    return b;
  }));
}

function kupKur() {
  $("kup").replaceChildren(...YUZLER.map((yuz, n) => {
    const div = document.createElement("div");
    div.className = "yuz";
    div.style.gridArea = yuz;
    for (let i = n * 9; i < n * 9 + 9; i++) {
      const b = document.createElement("button");
      b.className = "kare";
      b.disabled = i % 9 === 4; // merkez, yüzün rengini belirler
      b.onclick = () => {
        durum[i] = secilenRenk;
        elle.set(i, secilenRenk);
        supheli.delete(i);
        durumDegisti();
      };
      div.append(b);
    }
    return div;
  }));
}

function durumDegisti() {
  document.querySelectorAll("#kup .yuz").forEach((div, n) => [...div.children].forEach((b, k) => {
    const i = n * 9 + k, renk = durum[i];
    b.style.background = renk ? RENKLER[renk] : "#5b636d";
    b.textContent = supheli.has(i) ? "?" : "";
    b.classList.toggle("supheli", supheli.has(i));
    b.setAttribute("aria-label", `${RENK_ADI[yuzHarfi(i)]} yüz, ${k + 1}. kare: ${renk ? RENK_ADI[renk] : "boş"}`);
  }));
  $("cozBtn").disabled = durum.includes(null);
  $("yonDuzeltBtn").hidden = true;
  mesaj("kontrolMesaj");
  oynuyor = false;
  $("cozum").hidden = true;
}

function sifirla() {
  durum = Array.from({ length: 54 }, (_, i) => (i % 9 === 4 ? yuzHarfi(i) : null));
  labler = Array(54).fill(null);
  elle = new Map();
  supheli = new Set();
  aktifYuz = "F";
  mesaj("taramaMesaj");
  taramaCiz();
  durumDegisti();
}
$("sifirlaBtn").onclick = sifirla;

$("ornekBtn").onclick = () => {
  sifirla();
  const karistir = Array.from({ length: 25 }, () =>
    YUZLER[Math.floor(Math.random() * 6)] + ["", "'", "2"][Math.floor(Math.random() * 3)]);
  durum = [...new Cube().move(karistir.join(" ")).asString()];
  durumDegisti();
};

let duzeltilmis = null;
$("yonDuzeltBtn").onclick = () => {
  durum = duzeltilmis;
  // Kareler yer değiştirdiği için eski tarama verisi artık bu dizilime uymaz.
  labler = Array(54).fill(null);
  elle = new Map();
  supheli = new Set();
  taramaCiz();
  durumDegisti();
  mesaj("kontrolMesaj", "Yüz yönleri düzeltildi. Küpünle karşılaştırıp Çöz'e bas.");
};

/* ---------- Çözüm ---------- */

$("cozBtn").onclick = async () => {
  const hata = kupHatasi(durum);
  if (hata) {
    duzeltilmis = yonleriDuzelt(durum);
    $("yonDuzeltBtn").hidden = !duzeltilmis;
    mesaj("kontrolMesaj", duzeltilmis
      ? "Renkler tutarlı ama en az bir yüz yanlış yönde taranmış. Doğru yönler bulundu." : hata, true);
    return;
  }
  const istenen = durum.join("");
  $("cozBtn").disabled = true;
  mesaj("kontrolMesaj", "Çözüm hesaplanıyor. İlk seferde birkaç saniye sürebilir.");
  try {
    const sonuc = await Cozucu.coz(durum);
    if (durum.join("") !== istenen) return; // beklerken küp değişti
    if (!sonuc.length) return mesaj("kontrolMesaj", "Bu küp zaten çözülmüş.");
    mesaj("kontrolMesaj", `Çözüm bulundu: ${sonuc.length} hamle.`);
    cozumuGoster(sonuc);
  } catch {
    mesaj("kontrolMesaj", "Çözüm hesaplanamadı. Sayfayı yenileyip tekrar dene.", true);
  } finally {
    $("cozBtn").disabled = durum.includes(null);
  }
};

const YUZ_TARIFI = { U: "Üst", D: "Alt", R: "Sağ", L: "Sol", F: "Ön", B: "Arka" };
function acikla(h) {
  if (h[1] === "2") return `${YUZ_TARIFI[h[0]]} yüzü yarım tur (180°) çevir.`;
  return `${YUZ_TARIFI[h[0]]} yüzü, o yüze karşıdan bakıyormuş gibi düşünerek, saat ${h[1] ? "yönünün tersine" : "yönünde"} 90° çevir.`;
}
const tersi = h => (h[1] === "2" ? h : h[1] ? h[0] : h + "'");

function cozumuGoster(liste) {
  hamleler = liste;
  adim = 0;
  $("cozum").hidden = false;
  if (!Kup3D.kap) Kup3D.kur($("sahne3d"));
  Kup3D.yukle(durum);
  $("hamleler").replaceChildren(...liste.map((h, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.textContent = h;
    b.onclick = () => { oynuyor = false; git(i); };
    li.append(b);
    return li;
  }));
  adimCiz();
  $("cozum").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

function adimCiz() {
  const bitti = adim === hamleler.length;
  $("sayac").textContent = bitti ? `${adim} hamlenin hepsi tamam` : `${hamleler.length} hamleden ${adim + 1}. hamle`;
  $("hamleAdi").textContent = bitti ? "Çözüldü" : hamleler[adim];
  $("hamleAciklama").textContent = bitti ? "Küpün altı yüzü de tek renk olmalı." : acikla(hamleler[adim]);
  $("geriBtn").disabled = adim === 0;
  $("ileriBtn").disabled = bitti;
  $("oynatBtn").disabled = bitti;
  $("oynatBtn").textContent = oynuyor ? "Duraklat" : "Oynat";
  [...$("hamleler").children].forEach((li, i) => {
    li.firstChild.classList.toggle("bitti", i < adim);
    if (i === adim) li.firstChild.setAttribute("aria-current", "step");
    else li.firstChild.removeAttribute("aria-current");
  });
}

function ileri() {
  if (adim >= hamleler.length) return Promise.resolve();
  const donus = Kup3D.hamle(hamleler[adim++], 450);
  adimCiz();
  return donus;
}
function git(hedef) {
  while (adim < hedef) Kup3D.hamle(hamleler[adim++], 0);
  while (adim > hedef) Kup3D.hamle(tersi(hamleler[--adim]), 0);
  adimCiz();
}

$("ileriBtn").onclick = () => { oynuyor = false; ileri(); };
$("geriBtn").onclick = () => {
  oynuyor = false;
  Kup3D.hamle(tersi(hamleler[--adim]), 450);
  adimCiz();
};
let oynatmaNo = 0;
$("oynatBtn").onclick = async () => {
  oynuyor = !oynuyor;
  const no = ++oynatmaNo;
  adimCiz();
  while (oynuyor && no === oynatmaNo && adim < hamleler.length) {
    await ileri();
    await new Promise(r => setTimeout(r, 550));
  }
  if (no === oynatmaNo) { oynuyor = false; adimCiz(); }
};

paletCiz();
kupKur();
sifirla();
