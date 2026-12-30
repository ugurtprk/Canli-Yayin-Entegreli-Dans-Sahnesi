# Manuel sürüm – Kurulum

## Windows için gereksinimler

- [Node.js LTS](https://nodejs.org/) (22 veya üzeri) ve güncel bir tarayıcı
- Yayın için OBS Studio veya uyumlu bir yayın yazılımı

## İlk çalıştırma

1. Proje ZIP dosyasını tamamen çıkarın ve `Manuel_Version` klasörünü açın.
2. `KUR.cmd` dosyasını çalıştırıp Node.js sürüm kontrolünün sonucunu okuyun. Harici npm paketi gerekmez.
3. `BASLAT.cmd` dosyasını çalıştırın. Sonraki açılışlarda bu adımla başlayabilirsiniz.
4. Yönetim panelini `http://127.0.0.1:8766/admin` adresinde açın. Yayın ekranının varsayılan adresi `http://127.0.0.1:8766/live` şeklindedir. Yayın boyunca sunucu penceresini açık tutun.

Sunucuyu elle başlatmak için aynı klasörde PowerShell açıp şu komutu çalıştırabilirsiniz.

```powershell
node server.mjs
```

## İlk deneme

Panelde ad olarak `Deneme` yazın, bir süre seçin ve katılımcıyı ekleyin. Yayın ekranında adı ve kalan süreyi kontrol edin. Ardından kişiyi panelden çıkarın.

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

[Genel rehber](./m_version_rehber.md) · [Ayarlar](./m_version_ayarlar.md) · [Ana proje sayfası](../README.md)
