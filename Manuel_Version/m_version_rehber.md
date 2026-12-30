# Manuel sürüm – Genel rehber

Halay, horon ve oyun havası gibi Türk halk oyunlarından esinlenen bu sahnede izleyicilerin adları dans eden karakterlerle birlikte görünür.

Sohbetteki katılım isteklerini yayıncı takip eder. Harici bir hediye bağlantısı gerekmez.

## Örnek yayın akışı

1. Sohbete “katıl” yazan bir izleyicinin adını panele girin. Süreyi örneğin üç dakika olarak belirleyip kişiyi ekleyin.
2. Sahne doluysa izleyiciyi bekleme sırasına alın. Yer açıldığında sıradaki kişi otomatik katılır.
3. Dans liderini ve özel şov yapacak katılımcıyı panelden seçin.
4. Süresi dolan kişi sahneden ayrılır. Gerektiğinde katılımcıyı panelden daha erken çıkarabilirsiniz.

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

[Kurulum](./m_version_kurulum.md) · [Ayarlar](./m_version_ayarlar.md) · [Ana proje sayfası](../README.md)
