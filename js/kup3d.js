// Three.js ile 3D küp. 26 küçük küpten oluşur; hamlede ilgili 9 tanesi döner.

// Yüzdeki satır (r) ve sütunu (c) 3D konuma çevirir. x: sağ, y: üst, z: ön
const KONUM = {
  U: (r, c) => [c - 1, 1, r - 1],  D: (r, c) => [c - 1, -1, 1 - r],
  F: (r, c) => [c - 1, 1 - r, 1],  B: (r, c) => [1 - c, 1 - r, -1],
  R: (r, c) => [1, 1 - r, 1 - c],  L: (r, c) => [-1, 1 - r, c - 1]
};
const EKSEN = { R: ["x", 1], L: ["x", -1], U: ["y", 1], D: ["y", -1], F: ["z", 1], B: ["z", -1] };

const Kup3D = {
  acik: false, animasyon: null,

  kur(kap) {
    this.kap = kap;
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      kap.textContent = "Tarayıcın 3D görüntüyü desteklemiyor. Hamleleri yazıdan takip edebilirsin.";
      return;
    }
    this.acik = true;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    kap.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.kamera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    this.kamera.position.set(0, 0, 9.5);
    this.govde = new THREE.Group();
    this.govde.rotation.set(0.5, -0.6, 0);
    this.scene.add(this.govde);

    // Sürükleyerek döndürme
    let son = null;
    kap.addEventListener("pointerdown", e => { son = [e.clientX, e.clientY]; kap.setPointerCapture(e.pointerId); });
    kap.addEventListener("pointermove", e => {
      if (!son) return;
      this.govde.rotation.y += (e.clientX - son[0]) * 0.01;
      this.govde.rotation.x = Math.max(-1.4, Math.min(1.4, this.govde.rotation.x + (e.clientY - son[1]) * 0.01));
      son = [e.clientX, e.clientY];
      this.ciz();
    });
    for (const olay of ["pointerup", "pointercancel"]) kap.addEventListener(olay, () => { son = null; });
    new ResizeObserver(() => this.boyutla()).observe(kap);
  },

  boyutla() {
    const { clientWidth: w, clientHeight: h } = this.kap;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
    this.kamera.aspect = w / h;
    this.kamera.updateProjectionMatrix();
    this.ciz();
  },

  ciz() { this.renderer.render(this.scene, this.kamera); },

  yukle(durum) {
    if (!this.acik) return;
    this.durdur();
    this.govde.clear();
    this.parcalar = {};
    const plastik = new THREE.MeshBasicMaterial({ color: "#15181c" });
    const kutu = new THREE.BoxGeometry(0.98, 0.98, 0.98);
    const etiket = new THREE.PlaneGeometry(0.84, 0.84);

    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      if (!x && !y && !z) continue;
      const m = new THREE.Mesh(kutu, plastik);
      m.position.set(x, y, z);
      this.parcalar[[x, y, z]] = m;
      this.govde.add(m);
    }
    durum.forEach((renk, i) => {
      const yuz = yuzHarfi(i);
      const [eksen, yon] = EKSEN[yuz];
      const k = i % 9;
      const parca = this.parcalar[KONUM[yuz](Math.floor(k / 3), k % 3)];
      const e = new THREE.Mesh(etiket, new THREE.MeshBasicMaterial({ color: RENKLER[renk] }));
      e.position[eksen] = yon * 0.495;
      const bak = new THREE.Vector3();
      bak[eksen] = yon;
      e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), bak);
      parca.add(e);
    });
    this.boyutla();
  },

  // Süren animasyonu hemen bitirir ki parçalar yarım dönmüş kalmasın.
  durdur() {
    if (!this.animasyon) return;
    cancelAnimationFrame(this.animasyon.id);
    this.animasyon.bitir();
  },

  hamle(ad, sure) {
    if (!this.acik) return Promise.resolve();
    this.durdur();
    const [eksen, yon] = EKSEN[ad[0]];
    // Yüze karşıdan bakınca saat yönü = dışa bakan eksende -90°
    const aci = -yon * (Math.PI / 2) * (ad[1] === "2" ? 2 : ad[1] === "'" ? -1 : 1);
    const katman = Object.values(this.parcalar).filter(p => Math.round(p.position[eksen]) === yon);
    const pivot = new THREE.Group();
    this.govde.add(pivot);
    katman.forEach(p => pivot.add(p));

    return new Promise(resolve => {
      const bitir = () => {
        pivot.rotation[eksen] = aci;
        pivot.updateMatrix();
        for (const p of katman) {
          p.applyMatrix4(pivot.matrix);
          p.position.round(); // küsurat hatası birikmesin
          this.govde.add(p);
        }
        this.govde.remove(pivot);
        this.animasyon = null;
        this.ciz();
        resolve();
      };
      if (!sure) return bitir();
      const bas = performance.now();
      const adim = t => {
        const o = Math.min(1, Math.max(0, (t - bas) / sure));
        if (o === 1) return bitir();
        pivot.rotation[eksen] = aci * (1 - (1 - o) ** 3);
        this.ciz();
        this.animasyon.id = requestAnimationFrame(adim);
      };
      this.animasyon = { bitir, id: requestAnimationFrame(adim) };
    });
  }
};
