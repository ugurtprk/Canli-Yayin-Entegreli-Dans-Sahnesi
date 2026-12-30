# Canlı Yayın Entegreli Dans Sahnesi

Türk halk oyunlarından esinlenilerek geliştirilen, canlı yayınlar için tasarlanmış interaktif bir 3D dans sahnesidir.

Yayıncıların izleyicileri dans sahnesine dahil etmesini, katılımcıları yönetmesini ve etkileşimli bir yayın ortamı oluşturmasını sağlar.

Proje, birbirinden bağımsız çalışan manuel ve otomatik olmak üzere iki farklı sürüm içerir.

## Temel özellikler

- İnteraktif 3D dans sahnesi
- Halay, horon ve oyun havası animasyonları
- Katılımcı ve süre yönetimi
- Otomatik ilerleyen bekleme sırası
- Dans lideri belirleme
- Özel dans ve şov sistemi
- Özelleştirilebilir müzik ve hediye sistemi
- Özelleştirilebilir program adı ve yayın ekranı
- Yönetim paneli
- OBS Studio ve uyumlu canlı yayın yazılımları için tarayıcı kaynağı desteği

---

## Manuel Version

Yayıncının dans sahnesini doğrudan yönetim paneli üzerinden kontrol ettiği sürümdür.

Katılımcı ekleme, süre belirleme, dans lideri seçme ve özel şov işlemleri yayıncı tarafından gerçekleştirilir.

Harici bir hediye bağlantısı gerektirmeden kullanılabilir.

[Manuel sürümü incele](./Manuel_Version/)

<p align="center">
  <img width="49%" alt="Manuel1" src="https://github.com/user-attachments/assets/ebb04eed-0d38-480e-85a2-17863e3a7c19" />
  <img width="49%" alt="Manuel2" src="https://github.com/user-attachments/assets/9c2786b1-b26f-4317-b577-a3b7380ec825" />
</p>

---

## Oto Version

Canlı yayınlardan gelen hediye etkileşimlerini, belirlenen kurallara göre otomatik olarak işleyebilen sürümdür.

Uyumlu bir WebSocket kaynağı üzerinden katılım, süre, dans liderliği, özel şov ve müzik değiştirme işlemleri gerçekleştirilebilir.

Yayıncı gerektiğinde yönetim panelinden manuel müdahalede de bulunabilir.

Kasaba Muhtarı sistemi, yayın geçmişi ve bağımsız test ortamı içerir.

[Otomatik sürümü incele](./Oto_Version/)

<p align="center">
  <img width="49%" alt="Otomatik1" src="https://github.com/user-attachments/assets/792ff0b0-4ba0-4c18-b5e6-9c9d5007332b" />
  <img width="49%" alt="Otomatik2" src="https://github.com/user-attachments/assets/c2617c76-31ef-453f-8f3d-e129a93ec6c6" />
</p>

---

## Sürüm karşılaştırması

| Özellik | Manuel Version | Oto Version |
|---|:---:|:---:| 
| Yönetim paneli | ✅ | ✅ |
| Sahne kapasitesi | 17 kişi | 14 kişi |
| Katılımcı ekleme | Manuel | Manuel ve otomatik |
| Bekleme sırası | ✅ | ✅ |
| Dans lideri | Manuel | Manuel ve otomatik |
| Özel dans ve şov | Manuel | Manuel ve otomatik |
| Müzik yönetimi | Manuel | Manuel ve hediye etkileşimli |

## Kurulum ve kullanım belgeleri

Her sürümün çalışma mantığı, kurulum adımları ve özelleştirme seçenekleri ayrı belgelerde açıklanmıştır.

| Sürüm | Genel rehber | Kurulum | Ayarlar |
|---|---|---|---|
| Manuel Version | [Rehber](./Manuel_Version/m_version_rehber.md) | [Kurulum](./Manuel_Version/m_version_kurulum.md) | [Ayarlar](./Manuel_Version/m_version_ayarlar.md) |
| Oto Version | [Rehber](./Oto_Version/o_version_rehber.md) | [Kurulum](./Oto_Version/o_version_kurulum.md) | [Ayarlar](./Oto_Version/o_version_ayarlar.md) |

### Önerilen okuma sırası

1. Rehber — Programın çalışma mantığı ve dosya yapısı.
2. Kurulum — Sistem gereksinimleri ve çalıştırma adımları.
3. Ayarlar — Programı kendi yayınınıza göre özelleştirme.

## Sistem gereksinimleri

- Windows işletim sistemi
- Node.js 22 veya üzeri
- Güncel bir internet tarayıcısı
- Canlı yayın için uyumlu bir yayın yazılımı

Otomatik hediye işlemleri için uyumlu bir WebSocket bağlantı kaynağı gereklidir.

## Kullanılan teknolojiler

- JavaScript
- Node.js
- HTML
- CSS
- WebSocket

## Proje yapısı

```text
Canli-Yayin-Entegreli-Dans-Sahnesi/
├── Assets/
├── Manuel_Version/
├── Oto_Version/
├── LICENSE.md
└── README.md
```

Her iki sürümün kendi sunucusu, ayarları ve uygulama dosyaları bulunmaktadır.

Yalnızca kullanmak istediğiniz sürümü kurabilir ve çalıştırabilirsiniz. İki sürümün birlikte kurulması zorunlu değildir.

## Yayıncılar için bilgilendirme

- Yayına başlamadan önce programı ve hediye kurallarını test edin.
- Yayın yaptığınız platformun kullanım kurallarını kontrol edin.
- Kullanılan müzik ve görsellerin yayın haklarına dikkat edin.
- Katılımcı bilgilerinin gizliliğini koruyun.
- Yönetim panelini herkese açık internete açmayın.
- Kişisel ayarlarınızı ve medya dosyalarınızı yedekleyin.

Bu proje bağımsız olarak geliştirilmiştir. Adı geçen üçüncü taraf yazılımlar ve yayın platformlarıyla resmî bir ortaklığı bulunmamaktadır.

## Lisans

Projenin kullanım, paylaşım ve lisans koşulları aşağıdaki belgede açıklanmıştır.

[LICENSE.md](./LICENSE.md)

