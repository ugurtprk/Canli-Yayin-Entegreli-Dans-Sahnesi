# Otomatik sürüm – Genel rehber

Halay, horon ve oyun havası gibi Türk halk oyunlarından esinlenen bu sahnede izleyicilerin adları dans eden karakterlerle birlikte görünür.

Uygulama, yerel WebSocket bağlantısından gelen hediye bilgilerini panelde belirlediğiniz kurallarla eşleştirir. Örneğin bir hediyeyi üç dakikalık katılıma, başka bir hediyeyi müzik değişikliğine bağlayabilirsiniz.

## Bir hediye geldiğinde

1. Uygulama hediyeyi gönderen izleyiciyi ve hediyeyi belirler.
2. Eşleşen kurala göre katılım, liderlik, özel şov veya müzik işlemini uygular.
3. Katılım için sahnede yer yoksa izleyici bekleme sırasına girer. Yer açıldığında sıradaki kişi otomatik katılır.

Bağlantı kurmadan da katılımcı ekleyebilir ve test panelinde örnek hediyeler deneyebilirsiniz.

## Dosyalar ne işe yarar?

| Dosya veya klasör | Görevi |
|---|---|
| `KUR.cmd` | Windows'ta kurulum adımlarını başlatır. |
| `BASLAT.cmd` | Yerel sunucuyu çalıştırır. |
| `server.mjs` | Sunucunun ana dosyasıdır. |
| `engine.mjs` | Katılım, süre, sıra ve sahne kurallarını yönetir. |
| `music.mjs` | Müzik işlemlerini yürütür. |
| `http.mjs` | HTTP isteklerinin işlenmesine yardımcı olur. |
| `public/` | Yönetim paneli ve yayın ekranının arayüz dosyalarını içerir. |
| `package.json` | Node.js proje bilgilerini ve komutlarını tanımlar. |
| `tests/` | Uygulama davranışlarını kontrol eden testleri içerir. |
| `data/` | Varsayılan ayarlarda kişisel ayarları ve yüklenen medyayı saklar. İlk kullanımda oluşabilir. |

---

[Kurulum](./o_version_kurulum.md) · [Ayarlar](./o_version_ayarlar.md) · [Ana proje sayfası](../README.md)
