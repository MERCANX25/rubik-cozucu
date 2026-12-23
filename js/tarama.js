// Kamera ve fotoğraf aynı canvas'a çizilir; renkler oradan okunur.

const BOY = 480;                               // canvas kenarı (px)
const KUTU = { bas: BOY * 0.17, kenar: BOY * 0.66 }; // 3x3 kılavuzun yeri

const Tarama = {
  tuval: document.getElementById("tuval"),
  kaynak: null, // { tip: "kamera" | "foto", el, w, h }
  zoom: 1, dx: 0, dy: 0,

  get ctx() { return this.tuval.getContext("2d", { willReadFrequently: true }); },

  async kameraAc() {
    if (!navigator.mediaDevices?.getUserMedia)
      throw new Error("Tarayıcı kameraya izin vermiyor. Siteyi localhost veya HTTPS üzerinden aç.");
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false
    });
    this.kapat();
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    this.kaynak = { tip: "kamera", el: video, w: video.videoWidth, h: video.videoHeight };
    this.hizala(1, 0, 0);
    const dongu = () => {
      if (this.kaynak?.el !== video) return;
      this.kaynak.w = video.videoWidth;
      this.kaynak.h = video.videoHeight;
      this.ciz();
      requestAnimationFrame(dongu);
    };
    dongu();
  },

  async fotoAc(dosya) {
    const img = new Image();
    img.src = URL.createObjectURL(dosya); // dosya bilgisayardan çıkmaz
    try { await img.decode(); }
    catch { throw new Error("Bu görsel açılamadı. JPG veya PNG dosyası dene."); }
    finally { URL.revokeObjectURL(img.src); }
    this.kapat();
    this.kaynak = { tip: "foto", el: img, w: img.naturalWidth, h: img.naturalHeight };
    this.hizala(1, 0, 0);
  },

  kapat() {
    if (this.kaynak?.tip === "kamera")
      this.kaynak.el.srcObject.getTracks().forEach(t => t.stop());
    this.kaynak = null;
    this.ctx.clearRect(0, 0, BOY, BOY);
  },

  hizala(zoom, dx, dy) {
    Object.assign(this, { zoom, dx, dy });
    this.ciz();
  },

  ciz() {
    if (!this.kaynak) return;
    const { el, w, h } = this.kaynak;
    const s = (BOY / Math.min(w, h)) * this.zoom;
    this.ctx.fillStyle = "#15181c";
    this.ctx.fillRect(0, 0, BOY, BOY);
    this.ctx.drawImage(el, (BOY - w * s) / 2 + this.dx, (BOY - h * s) / 2 + this.dy, w * s, h * s);
  },

  // Her karenin ortasındaki %40'lık bölgenin medyan RGB değerini döndürür.
  renkleriOku() {
    this.ciz();
    const hucre = KUTU.kenar / 3;
    const boy = Math.round(hucre * 0.4);
    return Array.from({ length: 9 }, (_, i) => {
      const x = KUTU.bas + (i % 3 + 0.5) * hucre - boy / 2;
      const y = KUTU.bas + (Math.floor(i / 3) + 0.5) * hucre - boy / 2;
      const px = this.ctx.getImageData(Math.round(x), Math.round(y), boy, boy).data;
      return [0, 1, 2].map(kanal => {
        const v = [];
        for (let p = kanal; p < px.length; p += 4) v.push(px[p]);
        return v.sort((a, b) => a - b)[v.length >> 1];
      });
    });
  }
};
