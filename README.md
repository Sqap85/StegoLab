<h1 align="center"><img src="icon.svg" width="28" height="28" alt=""> StegoLab</h1>

<p align="center">
  <strong>Görüntü steganografisi için etkileşimli bir laboratuvar</strong><br>
  Bir resme metin, ses veya başka bir görüntü gizleyin. Hangi piksellerin değiştiğini inceleyin ve dosyanızı PNG veya JPEG’den geri alın.
</p>

<p align="center">
  <a href="https://sqap85.github.io/StegoLab/"><strong>StegoLab’ı aç</strong></a>
  &nbsp; · &nbsp;
  <a href="https://canva.link/b8tvzy308rlb7aq"><strong>Proje sunumunu Canva’da aç</strong></a>
</p>

[![StegoLab ana ekranında taşıyıcı olarak Mona Lisa, gizlenecek ses olarak Mozart’ın Türk Marşı ve kapasite göstergesi](docs/screenshots/veri-gizleme.png)](https://sqap85.github.io/StegoLab/)

## Mona Lisa’ya Mozart’ın Türk Marşı’nı gizleyin

**Steganografi**, bir mesajın varlığını başka bir içeriğin içinde gizleme tekniğidir. StegoLab’ın ilk deneyinde sekiz saniyelik bir ses kaydını *Mona Lisa*’nın piksellerine yerleştirirsiniz. Tüm işlemler tarayıcınızda gerçekleşir. Seçtiğiniz dosyalar sunucuya gönderilmez.

1. [Laboratuvarı açın](https://sqap85.github.io/StegoLab/) ve **Ses** sekmesindeki kaydı dinleyin.
2. **Çıktı biçimi** için **PNG · LSB**, **Kanal başına bit** için **1 bit** seçili kalsın. **Sesi gizle** düğmesine basın.
3. **Görüntü hazır** bölümünde iki portreyi karşılaştırın. **PNG’yi indir** ile `StegoLab.png` dosyasını kaydedin.
4. **Veri çıkar → Görsel seç** yoluyla bu dosyayı açın ve kaydı yeniden dinleyin. Orijinal portreye ihtiyacınız yok.

> [!TIP]
> Sonucu indirmeden denemek için **Gizlenen veriyi çıkar** düğmesini kullanın. Paylaşırken özgün dosyayı gönderin. Yeniden boyutlandırma, biçim dönüştürme ve JPEG’i yeniden sıkıştırma gizli veriyi bozabilir.

## Aynı deneyi JPEG ile tekrarlayın

**Çıktı biçimi** menüsünden **JPEG · DCT** seçin. **Sesi gizle** düğmesine basıp **JPEG’i indir** ile `StegoLab.jpg` dosyasını kaydedin. Bu dosyayı **Veri çıkar** sekmesinde açın. Ekranda **SHA-256 doğrulandı · JPEG · DCT** ifadesini ve sekiz saniyelik kaydı göreceksiniz.

| Yöntem | Verinin saklandığı yer | Mona Lisa’da net kapasite | Mozart kaydının kullandığı alan |
| --- | --- | ---: | ---: |
| PNG · LSB (1 bit) | Her RGB kanalının son biti | 2.059.868 bayt | %68,51 |
| JPEG · DCT | 8 × 8 bloklardaki frekans katsayıları | 1.804.268 bayt | %78,22 |

Yeni bir taşıyıcı görsel yüklediğinizde StegoLab, JPG ve JPEG için **JPEG · DCT**, PNG, WebP ve BMP için **PNG · LSB** seçer. **Çıktı biçimi** menüsünden bu seçimi değiştirebilirsiniz. Gizlenecek içeriği değiştirseniz de seçiminiz korunur. Mona Lisa’ya döndüğünüzde PNG seçilir.

İçerik JPEG’e sığmıyorsa ve PNG’de yeterli alan varsa **PNG’ye geç** düğmesi görünür. Düğme, içeriğin sığacağı en düşük kanal başına bit sayısını gösterir ve tıkladığınızda bu ayarı uygular.

JPEG çıktısında görüntü analizi, veriyi gizlerken yapılan değişikliklerle birlikte JPEG sıkıştırmasının etkisini de ölçer.

## PNG deneyinde portrede ne değişti?

Bu deneyde **3.293.739 piksel** değişti. Bu sayı portredeki piksellerin yaklaşık %60’ına karşılık geliyor. Yine de iki görüntüyü gözle ayırt etmek zor. Her renk kanalı 0 ile 255 arasında bir değer alır ve bu deneyde her kanaldaki değişim en fazla 1 oldu.

![Orijinal Mona Lisa, ses gizlenmiş PNG ve aralarındaki farkı 255 kat büyüten harita](docs/screenshots/goruntu-analizi.png)

Sağdaki harita, iki görüntü arasındaki renk farklarını **255 kat** büyütür. StegoLab veriyi sol üst köşeden başlayarak satır satır yazar. Ses kaydı kapasitenin %68,51’ini kullandığı için portrenin alt kısmına hiç veri yazılmadı. Haritada bu bölge siyah görünüyor.

### Bir piksele yakından bakın

**Piksel inceleme → Değişen piksele git** ile bir pikselin kırmızı, yeşil ve mavi (RGB) değerlerini karşılaştırabilirsiniz. Aşağıdaki örnekte yeşil kanal `01110001` (113) değerinden `01110000` (112) değerine düştü. Değişen son basamak, sayının değerini en az etkileyen bittir (*Least Significant Bit*, LSB).

![X=1, Y=0 konumundaki pikselin RGB değerleri ve 1–4 bit için net kapasite, değişen piksel oranı ve PSNR karşılaştırması](docs/screenshots/piksel-inceleme.png)

**1–4 bit karşılaştırması** aynı kaydın farklı ayarlarda portreyi nasıl etkilediğini gösterir. Kanal başına 4 bit kullanıldığında kayıt daha az piksele sığar, ancak her kanalın değeri daha fazla değişebilir. Bu örnekte değişen piksel oranı %59,96’dan %17,12’ye, PSNR ise 52,78 dB’den 38,75 dB’ye düşüyor.

**Hangi ayarı seçmeli?** Dosyanızın sığdığı en düşük bit sayısıyla başlayın. Daha düşük **MSE** (ortalama karesel hata) ve daha yüksek **PSNR** (tepe sinyal-gürültü oranı), orijinale daha yakın bir görüntüye işaret eder.

## PNG veya JPEG’den dosyayı geri alın

StegoLab, indirdiğiniz görüntünün biçimini otomatik olarak tanır. PNG’de kullanılan bit sayısını bulur, JPEG’de ise veriyi doğrudan katsayılardan okur. SHA-256 özeti eşleştiğinde metni okuyabilir, sesi dinleyebilir veya görüntüyü inceleyebilirsiniz. **Dosyayı indir** ile içeriği özgün biçiminde kaydedebilirsiniz.

![PNG’den çıkarılan 1.411.244 baytlık WAV kaydının SHA-256 doğrulaması, ses oynatıcısı ve indirme düğmesi](docs/screenshots/veri-cikarma.png)

> [!IMPORTANT]
> **StegoLab veriyi şifrelemez.** Çıktı dosyasına erişen biri StegoLab ile içeriği çıkarabilir. SHA-256 denetimi bozulmayı saptamaya yardımcı olur, gönderenin kimliğini doğrulamaz.

## Kendi deneyinizi oluşturun

**Görsel seç** ile *Mona Lisa* yerine kendi PNG, JPEG, WebP veya BMP görüntünüzü kullanabilirsiniz. Ardından bir sekme seçin. Kapasite göstergesi, içeriğin kaç bayt yer kapladığını ve görüntüye sığıp sığmadığını gösterir.

| Sekme | Kendi içeriğiniz | Hazır örnek |
| --- | --- | --- |
| **Metin** | Doğrudan yazılan metin veya UTF-8 kodlu TXT | Lewis Carroll’un *Alice’s Adventures in Wonderland* kitabının 12 bölümlük İngilizce tam metni |
| **Ses** | WAV veya MP3 | Mozart’ın *Türk Marşı* eserinin ilk sekiz saniyesi |
| **Görüntü** | PNG, JPEG, WebP veya BMP | Vincent van Gogh’un *Yıldızlı Gece* tablosu |

<details>
<summary><strong>Bir görüntüye ne kadar veri sığar?</strong></summary>

Her iki yöntemde de StegoLab v1 dosya bilgileri ve SHA-256 özeti için 52 baytlık bir başlık ayırır.

**PNG · LSB** her pikselin üç renk kanalını sırayla kullanır ve alfa kanalını atlar.

```text
Net kapasite (bayt) = max(0, ⌊genişlik × yükseklik × 3 × kanal başına bit / 8⌋ − 52)
```

**JPEG · DCT** her 8 × 8 piksel bloğunda parlaklık ve iki renk bileşenini ayrı ayrı işler. StegoLab, [JPEG standardındaki](https://www.w3.org/Graphics/JPEG/itu-t81.pdf) ayrık kosinüs dönüşümünü ve niceleme işlemini uygular. Her bileşende 56 katsayının tek veya çift olmasına göre 7 bayt saklar. Kenarlardaki eksik blokları son pikseli tekrarlayarak tamamlar.

```text
Net kapasite (bayt) = max(0, ⌈genişlik / 8⌉ × ⌈yükseklik / 8⌉ × 21 − 52)
```

Kitabın tamamı 154.451 bayt, ses kaydı 1.411.244 bayt ve *Yıldızlı Gece* 1.730.521 bayttır. Üç örneğin her biri 1.920 × 2.861 piksellik *Mona Lisa*’ya iki yöntemle de tek başına sığar.

</details>

<details>
<summary><strong>52 baytlık başlık yapısı</strong></summary>

StegoLab, bir harf de gizleseniz bir kitabın tamamını da gizleseniz **dosyanın başına yalnızca bir kez 52 baytlık başlık ekler**. Başlıktaki uzunluk alanı, ardından kaç bayt okunacağını belirtir. Böylece son pikselde hangi renk kanallarının kullanılmadığını ayrıca kaydetmeye gerek kalmaz.

### Başlıkta hangi bilgiler var?

PNG ve JPEG aynı paket yapısını kullanır. Aşağıdaki konumlar gizlenen paketin başından itibaren sıfırdan sayılır.

| Bayt konumu | Boyut | Alan | İçeriği |
| --- | ---: | --- | --- |
| 0–3 | 4 bayt | Tanımlayıcı | StegoLab paketinin başlangıcını belirten `SLAB` karakterleri |
| 4 | 1 bayt | Sürüm | StegoLab v1 için `1` |
| 5 | 1 bayt | Bit sayısı | PNG’de renk kanalı başına `1`–`4` bit, JPEG’de seçilen katsayı başına `1` bit |
| 6 | 1 bayt | İçerik türü | Metin için `1`, ses için `2`, görüntü için `3` |
| 7–11 | 5 bayt | Dosya uzantısı | `txt`, `wav` veya `png` gibi bir uzantı. Kalan baytlar sıfırla doldurulur. |
| 12–19 | 8 bayt | Veri uzunluğu | Başlık hariç, gizlenen dosyanın bayt cinsinden boyutu |
| 20–51 | 32 bayt | SHA-256 özeti | Başlığın ilk 20 baytıyla dosya içeriğinin art arda eklenmesiyle hesaplanan özet |

</details>

## Yerel geliştirme

StegoLab, HTML, CSS ve JavaScript modülleriyle çalışan statik bir web uygulamasıdır. Paket kurulumu veya derleme gerektirmez. Python 3 ile yerel bir sunucu başlatabilirsiniz.

```sh
git clone https://github.com/Sqap85/StegoLab.git
cd StegoLab
python -m http.server 8000 --bind 127.0.0.1
```

Tarayıcıda [127.0.0.1:8000](http://127.0.0.1:8000/) adresini açın. Sisteminizde Python 3 komutu `python3` ise son satırda `python` yerine `python3` kullanın. SHA-256 işlemleri için uygulamayı yerel sunucuda veya HTTPS üzerinden çalıştırın.

### Kod ve testler

| Dosya | Görevi |
| --- | --- |
| [`studio.js`](studio.js) | Dosya seçimi, kapasite göstergesi, önizleme ve piksel inceleme |
| [`codec.js`](codec.js) | LSB ile veri gizleme ve çıkarma, SHA-256 denetimi, MSE ve PSNR hesapları |
| [`png.js`](png.js) | PNG dosyalarını renk kanallarındaki bitleri koruyarak okuma ve yazma |
| [`jpeg.js`](jpeg.js) | JPEG kodlama, DCT katsayılarına veri yazma ve StegoLab JPEG dosyalarından veri çıkarma |
| [`jpeg-worker.js`](jpeg-worker.js) | JPEG işlemlerini ve çıktı doğrulamasını tarayıcıda arka planda çalıştırma |

[PNG](tests/png.test.mjs) ve [JPEG](tests/jpeg.test.mjs) testleri, hazır örneklerin bayt bayt aynı şekilde geri alınmasını, dört LSB ayarını, JPEG kapasite sınırını ve bozuk verinin reddedilmesini denetler. Node.js 22 veya üzeriyle proje dizininde çalıştırın.

```sh
node --test
```

## Örneklerin kaynakları

- [*Mona Lisa*](https://commons.wikimedia.org/wiki/File:Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg) — Leonardo da Vinci · C2RMF, Wikimedia Commons
- [*Türk Marşı*](https://commons.wikimedia.org/wiki/File:Rondo_Alla_Turka.ogg) — W. A. Mozart, K. 331 · Mutopia Project, Raul654, Wikimedia Commons. İlk sekiz saniye WAV biçimine dönüştürüldü.
- [*Alice’s Adventures in Wonderland*](https://www.gutenberg.org/ebooks/11) — Lewis Carroll · Project Gutenberg
- [*Yıldızlı Gece*](https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg) — Vincent van Gogh · Wikimedia Commons
