// Çözümü Web Worker'dan ister. Worker açılamazsa (ör. dosyaya çift tıklayınca)
// aynı hesabı sayfanın kendi içinde yapar.
const Cozucu = {
  worker: null, bekleyen: null, hazirMi: false,

  baslat() {
    try {
      this.worker = new Worker("js/worker.js");
      this.worker.onmessage = e => {
        if (e.data.cozum === undefined) return;
        this.bekleyen?.resolve(e.data.cozum);
        this.bekleyen = null;
      };
      this.worker.onerror = e => {
        e.preventDefault();
        this.worker = null;
        const b = this.bekleyen;
        this.bekleyen = null;
        if (b) this.yerelCoz(b.metin).then(b.resolve, b.reject);
      };
    } catch { this.worker = null; }
  },

  async yerelCoz(metin) {
    await new Promise(r => setTimeout(r, 50)); // "hesaplanıyor" yazısı görünsün
    if (!this.hazirMi) { Cube.initSolver(); this.hazirMi = true; }
    return Cube.fromString(metin).solve();
  },

  async coz(durum) {
    const metin = durum.join("");
    if (YUZLER.every((y, n) => durum.slice(n * 9, n * 9 + 9).every(k => k === y))) return [];
    const cozum = this.worker
      ? await new Promise((resolve, reject) => {
          this.bekleyen = { metin, resolve, reject };
          this.worker.postMessage(metin);
        })
      : await this.yerelCoz(metin);
    return cozum.trim().split(/\s+/);
  }
};
Cozucu.baslat();
