# Rubik Çözücü

3x3 Rubik küpünü kamera veya fotoğrafla tarayıp çözümünü adım adım gösteren web sitesi.

**Canlı site:** https://mercanx25.github.io/rubik-cozucu/

## Özellikler
- Kamera veya fotoğrafla 6 yüzü tarama, yanlış okunan rengi elle düzeltme
- Küpün gerçekten çözülebilir olup olmadığını doğrulama
- Yanlış yönde taranan yüzleri bulup düzeltme
- Kociemba algoritmasıyla çözüm (genellikle 22 hamle veya daha az)
- 3D küp üzerinde ileri, geri ve otomatik oynatma

Görüntüler tarayıcının içinde işlenir, hiçbir yere gönderilmez.

## Çalıştırma
Klasörü VS Code'da aç, `index.html` > **Open with Live Server**.

## Dosyalar
| Dosya | Görevi |
|---|---|
| `js/kup.js` | Küpün veri modeli ve doğrulama |
| `js/tarama.js` | Kamera, fotoğraf ve renk okuma |
| `js/renk.js` | Lab uzayında renk ayırma |
| `js/cozucu.js`, `js/worker.js` | Çözümü arka planda hesaplama |
| `js/kup3d.js` | 3D küp ve hamle animasyonu |
| `js/app.js` | Arayüz |

## Kütüphaneler
[cubejs](https://github.com/ldez/cubejs) ve [Three.js](https://threejs.org) (ikisi de MIT; lisansları `lib/` içinde).
