# Otomatik sürüm – Kurulum

## Windows için gereksinimler

- [Node.js LTS](https://nodejs.org/) (22 veya üzeri) ve güncel bir tarayıcı
- Yayın için OBS Studio veya uyumlu bir yayın yazılımı
- Gerçek hediyeleri almak için uyumlu bir WebSocket kaynağı. Yerel test için bu bağlantı gerekmez.
## İlk çalıştırma

1. Proje ZIP dosyasını tamamen çıkarın ve `Oto_Version` klasörünü açın.
2. `KUR.cmd` dosyasını çalıştırıp Node.js sürüm kontrolünün sonucunu okuyun. Harici npm paketi gerekmez.
3. `BASLAT.cmd` dosyasını çalıştırın. Sonraki açılışlarda bu adımla başlayabilirsiniz.
4. Yönetim panelini `http://127.0.0.1:8765/admin` adresinde açın. Yayın ekranının varsayılan adresi `http://127.0.0.1:8765/live` şeklindedir. Yayın boyunca sunucu penceresini açık tutun.

Sunucuyu elle başlatmak için aynı klasörde PowerShell açıp şu komutu çalıştırabilirsiniz.

```powershell
node server.mjs
```

## İlk deneme

Test panelinde bir katılım hediyesi seçip örnek bir kullanıcıyla deneyin. Kullanıcı adı ve süre yayın ekranında görünmelidir. Gerçek hediyeleri almak için [bağlantı ayarlarını](./o_version_ayarlar.md) tamamlayın.

## OBS Studio’ya ekleme

1. Yönetim panelinden yayın ekranı için verilen OBS adresini kopyalayın.
2. OBS Studio’da **Kaynaklar → + → Tarayıcı** yolunu izleyin.
3. Adresi URL alanına yapıştırın. Dikey yayın için genişliği `1080`, yüksekliği `1920` olarak ayarlayın. Yatay yayın kullanıyorsanız sahneyi OBS önizlemesinde tuvale göre konumlandırın.
4. Önizlemede yalnızca dans sahnesinin göründüğünü ve sesin tek kaynaktan geldiğini kontrol edin.

## Açılış sorunları

- `node` tanınmıyorsa terminali yeniden açıp `node --version` çalıştırın. Sürüm görünmüyorsa Node.js kurulumunu ve PATH ayarını kontrol edin.
- `ERR_MODULE_NOT_FOUND` hatasında proje dosyalarının birlikte çıkarıldığını ve doğru sürüm klasöründe olduğunuzu kontrol edin.
- `EADDRINUSE` hatasında aynı sunucunun başka bir pencerede açık olup olmadığını kontrol edin.

---

[Genel rehber](./o_version_rehber.md) · [Ayarlar](./o_version_ayarlar.md) · [Ana proje sayfası](../README.md)
