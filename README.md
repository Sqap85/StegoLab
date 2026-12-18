# StegoLab

[Görüntü işleme laboratuvarını aç](https://sqap85.github.io/StegoLab/)

Mozart örneğiyle başlamak için **Sesi gizle** düğmesine basın. Oluşan PNG’yi indirip **Veri çıkar** bölümünde açın veya **Gizlenen veriyi çıkar** düğmesiyle hemen dinleyin. Kitap ve resim örnekleri için Metin ve Görüntü sekmelerini kullanın.

Dosyalar tarayıcıda işlenir. Görüntüyü yeniden boyutlandırmak, JPEG’e dönüştürmek veya başka bir uygulamada filtrelemek mesajı bozabilir. LSB yöntemi şifreleme sağlamaz. SHA-256 denetimi bozulmayı sınar, göndereni doğrulamaz.

## Uyum

StegoLab v1 biçiminde her pikselin RGB kanallarından sırayla 1–4 bit kullanılır. Net kapasite, toplam kanal sayısı ile bit derinliğinin çarpımının sekize bölümünden tam baytlar alınıp 52 baytlık başlık çıkarılarak bulunur. Hazır portre 1920 × 2861 pikseldir ve 1 bit ayarında 2.059.868 bayt taşır.

## Çalıştırma

Statik dosyalar doğrudan GitHub Pages üzerinde çalışır. Yerel deneme için bu dizinde `python3 -m http.server --bind 127.0.0.1 8000` çalıştırıp [yerel sayfayı](http://127.0.0.1:8000/) açın. SHA-256 hesaplaması için HTTPS veya localhost kullanın.

## Katkıda bulunanlar

- [Nurdan Tahsin](https://github.com/NurdanTahsin)

## Örnekler

- [Mona Lisa](https://commons.wikimedia.org/wiki/File:Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg) · Leonardo da Vinci, C2RMF.
- [Türk Marşı](https://commons.wikimedia.org/wiki/File:Rondo_Alla_Turka.ogg) · W. A. Mozart, K. 331, Mutopia Project, Raul654. İlk sekiz saniye WAV biçimine dönüştürüldü.
- [Alice’s Adventures in Wonderland](https://www.gutenberg.org/ebooks/11) · Lewis Carroll. İngilizce tam metin, 12 bölüm.
- [Yıldızlı Gece](https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg) · Vincent van Gogh.
