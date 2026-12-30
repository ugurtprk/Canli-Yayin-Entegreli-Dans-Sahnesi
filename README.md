# Canlı Yayın Entegreli Dans Sahnesi

Bu klasörde Türk halk oyunlarından esinlenilmiş aynı dans sahnesini iki farklı şekilde yönetmenizi sağlayan bağımsız uygulamalar bulunur. Başlamak için yalnızca kullanmak istediğiniz sürümün klasörünü açmanız yeterlidir.

## Neden iki sürüm var?

Bazı yayıncılar sohbetten gelen katılım isteklerini kendileri takip etmek ister. Bazıları ise yayın sırasında her hediyeye tek tek müdahale etmeden sahnenin ilerlemesini tercih eder. İki sürüm bu farklı kullanım biçimleri için hazırlandı.

### [Manuel_Version](./Manuel_Version/)

Sohbete “katıl” yazan bir izleyiciyi sahneye almak için adını ve süresini panele girersiniz. Dans liderini ve şov yapacak kişiyi siz seçersiniz. Sahne dolduğunda izleyicileri sıraya ekleyebilirsiniz. Yer açıldığında sıradaki kişi otomatik katılır.

Harici bir hediye bağlantısı kurmadan başlamak istiyorsanız bu sürümü seçebilirsiniz.

### [Oto_Version](./Oto_Version/)

Katılım, liderlik, şov ve müzik değişikliği için hediye kuralları belirleyebilirsiniz. Uyumlu bir yerel WebSocket kaynağı bağladığınızda uygulama gelen olayları bu kurallara göre işler.

Bağlantı kurmadan da yayın ekranını açabilir, katılımcıları elle ekleyebilir ve paneldeki test ortamında örnek hediyelerle kuralları deneyebilirsiniz.

## Tek sürüm kullanacaksanız

İki klasörün de kendi sunucusu, ayarları ve uygulama dosyaları vardır. Birini çalıştırmak için diğerini kurmanız veya açık tutmanız gerekmez.

- Yalnızca manuel sürümü kullanacaksanız bilgisayarınızdaki `Oto_Version` klasörünü silebilirsiniz.
- Yalnızca otomatik sürümü kullanacaksanız bilgisayarınızdaki `Manuel_Version` klasörünü silebilirsiniz.
- İkisini de denemek isterseniz klasörleri yan yana tutabilirsiniz. Manuel sürüm varsayılan olarak `8766`, otomatik sürüm `8765` portunu kullanır.

**Daha önce çalıştırdığınız bir sürümü silmeden önce** o klasördeki `data` klasörünü kontrol edin. Varsayılan ayarlarda yüklediğiniz müzikler, görseller ve kayıtlı ayarlar burada saklanır. Saklamak istediklerinizi proje klasörünün dışına yedekleyin.

## Kurulum ve kullanım belgeleri

Her sürümün çalışma mantığı, kurulum adımları ve özelleştirme seçenekleri ayrı belgelerde açıklanmıştır.

| Sürüm | Genel rehber | Kurulum | Ayarlar |
|---|---|---|---|
| Manuel Version | [m_version_rehber.md](./Manuel_Version/m_version_rehber.md) | [m_version_kurulum.md](./Manuel_Version/m_version_kurulum.md) | [m_version_ayarlar.md](./Manuel_Version/m_version_ayarlar.md) |
| Oto Version | [o_version_rehber.md](./Oto_Version/o_version_rehber.md) | [o_version_kurulum.md](./Oto_Version/o_version_kurulum.md) | [o_version_ayarlar.md](./Oto_Version/o_version_ayarlar.md) |

### Okuma sırası

1. Rehber: Programın çalışma mantığı ve dosya yapısı.
2. Kurulum: Gereksinimler ve çalıştırma adımları.
3. Ayarlar: Programı kendi yayınınıza göre özelleştirme.

## Yayıncı için öneriler

- Yayına başlamadan önce hediye eşleştirmelerini ve ekranda duyurduğunuz süreleri deneyin.
- Yayın yaptığınız platformun otomasyon, hediye ve gelir elde etme kurallarını kontrol edin.
- Katılımcı adları ve hediye geçmişi gibi bilgileri paylaşmadan önce gizliliği gözetin. Tanıtım görsellerinde örnek isimler kullanın.
- Yönetim panelini herkese açık internete açmayın. Yalnızca güvendiğiniz bağlantı kaynaklarını kullanın.
- Yerel ayarları ve medyayı yedekleyin. Kişisel kayıtları, erişim bilgilerini ve kendi data klasörünüzü herkese açık depoya yüklemeyin.

[Kullanım ve lisans koşulları](./LICENSE.md)
