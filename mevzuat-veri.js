// Mevzuat verisi: madde özetleri, hız sınırları, kaza türleri. Özetler bizimdir, resmî metnin yerini tutmaz.
const MEV_DATE = '23.12.2026';
const MEV_LINK = [['2918 sayılı Kanun, resmî metin', 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=2918&MevzuatTur=1&MevzuatTertip=5'], ['Trafik Yönetmeliği, resmî metin', 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=8182&MevzuatTur=7&MevzuatTertip=5'], ['7574 sayılı değişiklik kanunu, 27.02.2026', 'https://www.resmigazete.gov.tr/eskiler/2026/02/20260227-0.htm'], ['Türk Ceza Kanunu, resmî metin', 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=5237&MevzuatTur=1&MevzuatTertip=5']];
const Y26 = '2026-02-27', T26 = '2026-07-03', A26 = '2026-12-19';
// Son değişiklikler: [tarih, başlık, kaza incelemesine etkisi, kaynak]
const MEV_SON = [
  [A26, 'Trafik Yönetmeliği, Resmî Gazete 33465', 'Araç takip ve kamera sistemi, görüntü kayıt cihazı ve acil durum butonu zorunluluğu ertelendi. Sürüş kuralları değişmedi. Ticari araçtan kamera kaydı isterken cihazın henüz zorunlu olmayabileceğini hesaba katın.', 'https://www.alomaliye.com/2026/12/19/karayollari-trafik-yonetmeligi-degisikligi/'],
  [T26, 'Trafik Yönetmeliği, Resmî Gazete 33299', 'Seyir halinde video ve televizyon izlemek ile sürücünün görüşünü kapatan eşya bulundurmak ayrıntılı düzenlendi.', 'https://www.hukukihaber.net/resmi-gazetede-yayimlandi-arac-ici-goruntu-ve-ses-cihazlarina-yeni-duzenleme'],
  [Y26, '7574 sayılı Kanun, Resmî Gazete 33181', 'KTK 46’ya yeni şerit ve ters yön bentleri eklendi, emniyet kemerini usulüne uygun kullanmamak kullanmamak sayıldı, yaptırımlar ağırlaştı.', 'https://www.resmigazete.gov.tr/eskiler/2026/02/20260227-0.htm']
];
// k: madde, g: konu, t: a asli kusur hali | k sürücü kuralı | y yaya kuralı | b bilgi, s: özet, d: uygulama ayrıntısı, r: birlikte bakılacak asli kusur hali, y: yürürlük başlangıcı (bent sonradan eklendiyse)
const M = (g, t, k, s, d = [], x = {}) => ({ g, t, k, s, d, ...x });
const MEV = [
  M('Asli kusur', 'a', 'KTK 84/a', 'Kırmızı ışıkta ya da yetkili memurun dur işaretinde geçmek', ['Işığın hangi yöne ne renkte yandığı sinyal planı, kamera ya da tanıkla ortaya konmalı.', 'Sarı ışıkta geçiş bu bent değildir, KTK 47 yönünden incelenir.']),
  M('Asli kusur', 'a', 'KTK 84/b', 'Taşıt giremez işaretli yola ya da bölünmüş yolda karşı yönün şeridine, rampasına veya bağlantı yoluna girmek', ['Levhanın varlığı ve görünürlüğü fotoğrafla gösterilmeli.']),
  M('Asli kusur', 'a', 'KTK 84/c', 'İkiden fazla şeritli yolda karşı yönün şeridine ya da yol bölümüne girmek', ['İki şeritli yolda karşı şeride geçme bu bende değil, 84/g ya da 84/e’ye girebilir.']),
  M('Asli kusur', 'a', 'KTK 84/d', 'Arkadan çarpmak', ['Takip mesafesi ve hız birlikte incelenir.', 'Öndeki aracın aniden ve gereksiz yavaşlaması, geri gelmesi ya da ışıksız durması sonucu değiştirebilir.']),
  M('Asli kusur', 'a', 'KTK 84/e', 'Geçme yasağı olan yerde öndeki aracı geçmek', ['Yasağın dayanağı levha, yer çizgisi ya da KTK 54’te sayılan yer olabilir.']),
  M('Asli kusur', 'a', 'KTK 84/f', 'Dönüş (doğrultu değiştirme) manevrasını yanlış yapmak', ['KTK 53’teki dönüş sırası adım adım karşılaştırılır.']),
  M('Asli kusur', 'a', 'KTK 84/g', 'Şeride tecavüz etmek', ['Çarpışma noktasının hangi şeritte kaldığı iz ve kalıntılarla belirlenir.']),
  M('Asli kusur', 'a', 'KTK 84/h', 'Kavşakta geçiş önceliğine uymamak', ['Önce ışık ve görevli, sonra levha, en son sağdan gelen kuralı aranır.']),
  M('Asli kusur', 'a', 'KTK 84/i', 'Kaplamanın dar olduğu yerde geçiş önceliğine uymamak'),
  M('Asli kusur', 'a', 'KTK 84/j', 'Manevraları düzenleyen genel şartlara uymamak', ['Geri gitme, parktan çıkma ve sağa ya da sola yanaşma burada incelenir.']),
  M('Asli kusur', 'a', 'KTK 84/k', 'Yerleşim yeri dışında, zorunluluk yokken taşıt yolunda park etmek ya da duraklamak ve gerekli önlemi almamak', ['Yerleşim yeri içinde uygulanmaz.', 'Arıza varsa Yönetmelik 116’daki önlemler sorulur.']),
  M('Asli kusur', 'a', 'KTK 84/l', 'Park yerindeki ya da kurala uygun park edilmiş araca çarpmak', ['Aracın yasak yerde park edilip edilmediği ayrıca bakılır.']),
  M('Asli kusur', 'b', 'KTK 84 son fıkra', 'Birden çok sürücü asli kusur hali işlediyse ya da kaza başka ihlalden doğduysa kusur oranı yönetmelikteki esaslara göre belirlenir'),
  M('Asli kusur', 'b', 'Yönetmelik 157/a', 'Zorunlu hal: başkasının kural dışı hareketi ya da teknik arıza yüzünden kazayı önlemek için kural ihlal eden ve bütün önlemlere rağmen kazaya yol açan sürücü asli kusurlu sayılmaz'),
  M('Asli kusur', 'b', 'Yönetmelik 157/b', 'Kusur; kurallar, asli kusur halleri, izler, sürücü ifadeleri ve varsa tanık ifadeleri birlikte değerlendirilerek belirlenir'),

  M('Şerit', 'k', 'KTK 46/a', 'Yolun sağından, hızına ve yol durumuna uygun şeritten gitmemek'),
  M('Şerit', 'k', 'KTK 46/b', 'Şerit değiştirmeden önce gireceği şeritteki araçların güvenle geçmesini beklememek', ['Aynalar, işaret ve boşluk ayrı ayrı sorulur.'], { r: '84/g ya da 84/j' }),
  M('Şerit', 'k', 'KTK 46/c', 'Trafiği aksatacak ya da tehlikeye sokacak biçimde şerit değiştirmek', [], { r: '84/g ya da 84/j' }),
  M('Şerit', 'k', 'KTK 46/d', 'Sola dönüş dışında en sol şeridi sürekli işgal etmek'),
  M('Şerit', 'k', 'KTK 46/f', 'Zorunlu haller dışında emniyet şeridini ya da banketi kullanmak'),
  M('Şerit', 'k', 'KTK 46/g', 'Trafiği tehlikeye sokacak biçimde art arda birden çok şerit değiştirmek', [], { r: '84/g' }),
  M('Şerit', 'k', 'KTK 46/h', 'Tek yönlü yolda ters yönde araç sürmek', [], { r: '84/b' }),
  M('Şerit', 'k', 'KTK 46/i', 'Yerleşim yeri içindeki bölünmüş yolda ters yönde araç sürmek', [], { r: '84/b', y: Y26 }),
  M('Şerit', 'k', 'KTK 46/j', 'Otoyolda ya da yerleşim yeri dışındaki bölünmüş yolda ters yönde araç sürmek', [], { r: '84/b', y: Y26 }),
  M('Şerit', 'k', 'KTK 46/k', 'Yaya yolunda araç sürmek', [], { y: Y26 }),
  M('Şerit', 'k', 'KTK 46/l', 'Bisiklet yolunda ya da şeridinde, bisiklet ve elektrikli skuter dışındaki aracı sürmek', [], { y: Y26 }),
  M('Şerit', 'k', 'KTK 46/n', 'Trafik akışını kısmen ya da tamamen kesecek biçimde yolda durmak', [], { y: Y26 }),
  M('Şerit', 'k', 'KTK 56/a', 'Şerit kullanma ve değiştirme kurallarına uymamak', ['Geçme, dönme, durma ve park dışında şerit değiştirilmez, iki şerit birden kullanılmaz.', 'Kavşağa yerleşim yeri dışında 150 m, içinde 30 m kala şerit değiştirilmez.', 'Şerit değiştirirken işaret verilir.'], { r: '84/g' }),
  M('Şerit', 'k', 'KTK 56/b', 'Karşılaşmada geçişi zorlaştıran yerde sağa yanaşmamak ya da eğimli dar yolda yol vermemek', ['Dik yolda inen araç; varsa sığınma cebine girer, yoksa sağa yanaşır, gerekirse geri gider.'], { r: '84/i' }),

  M('Hız ve mesafe', 'k', 'KTK 51', 'Hız sınırını aşmak', ['Sınır önce levhadan, levha yoksa Yönetmelik 100’deki tablodan alınır.', 'Hız; kayıt, iz ya da hesapla gösterilmeli. Yalnız tanık tahmini zayıf dayanaktır.', '2026’da değişen kısım yaptırımlardır, sınıra uyma yükümlülüğü sürüyor.']),
  M('Hız ve mesafe', 'k', 'KTK 52/a', 'Kavşağa, viraja, tepeye, geçide, tünele, dar köprüye ya da yol çalışmasına yaklaşırken yavaşlamamak', ['Hız sınırının altında olmak bu yükümlülüğü kaldırmaz.']),
  M('Hız ve mesafe', 'k', 'KTK 52/b', 'Hızını yüke, aracın durumuna, görüşe, yola, havaya ve trafiğe uydurmamak', ['Islak zemin, gece ve kısıtlı görüşte ayrıca değerlendirilir.']),
  M('Hız ve mesafe', 'k', 'KTK 52/c', 'Öndeki aracı güvenli mesafeden izlememek', ['Ölçüt Yönetmelik 107’dedir.'], { r: '84/d' }),
  M('Hız ve mesafe', 'k', 'KTK 56/c', 'Takip mesafesini korumamak', ['En az, hızın yarısı kadar metre. 90 km/s için 45 m.', 'İki saniyede gidilen yol da ölçüt olabilir.'], { r: '84/d' }),
  M('Hız ve mesafe', 'k', 'KTK 56/d', 'Gereksiz yere ya da aniden yavaşlayarak başkasını tehlikeye sokmak', ['Arkadan çarpmada öndeki sürücü için bakılır.']),
  M('Hız ve mesafe', 'b', 'Yönetmelik 100', 'Hız sınırları araç türüne ve yola göre belirlenir. Tablo bu sayfanın altındadır', ['Römorklu araçta sınır, aynı aracın römorksuz sınırından 10 km/s düşüktür.', 'Yerleşim yeri dışında en düşük hız 15, otoyolda 40 km/s’tir.', 'Levhayla ya da yetkili kararıyla sınır değişebilir.']),
  M('Hız ve mesafe', 'b', 'Yönetmelik 107', 'Takip mesafesi en az hızın yarısı kadar metredir, iki saniyede gidilen yol kadar da olabilir', ['Tehlikeli madde taşıyan araç, yerleşim yeri dışında en az 50 m bırakır.']),

  M('Dönüş ve manevra', 'k', 'KTK 53/a', 'Sağa dönüş kurallarına uymamak', ['İşaret vermek, sağ şeride girmek, yavaşlamak, dar kavisle dönmek, girilen yolun sağ şeridine geçmek.', 'Dönüşte yayaya, bisiklet ve elektrikli skuter sürücüsüne öncelik verilir.'], { r: '84/f' }),
  M('Dönüş ve manevra', 'k', 'KTK 53/b', 'Sola dönüş kurallarına uymamak', ['İşaret vermek, yolun soluna yanaşmak, yavaşlamak.', 'Sağdan gelen araca ve karşıdan gelip güvenle duramayacak araca yol vermek.', 'Geniş kavisle dönmek, dönüşten sonra sağa geçmek.'], { r: '84/f' }),
  M('Dönüş ve manevra', 'k', 'KTK 53/c', 'Dönel kavşakta dönüş kurallarına uymamak', ['Yavaşlamak, şeridi korumak, gereksiz şerit değiştirmemek, çıkışta sağa yanaşmak.'], { r: '84/f' }),
  M('Dönüş ve manevra', 'k', 'KTK 67', 'Manevrada başkasını tehlikeye sokmak, izin verilmeyen yerde geri gitmek ya da dönmek, işaret vermemek', ['Parktan çıkma, duraktan ayrılma ve geri gitme buradadır.'], { r: '84/j' }),
  M('Dönüş ve manevra', 'k', 'Yönetmelik 110', 'Başkası için tehlike yaratacak biçimde kapı açmak ya da sol kapıdan yolcu indirmek', ['Araç yolun sağında durur, yolcu sağdan iner.', 'Kapı ancak yol kullanıcıları için tehlike yoksa açılır.']),

  M('Geçme', 'k', 'KTK 54/a', 'Öndeki aracı geçme kurallarına uymamak', ['Arkadan gelen geçmeye başlamamış, öndeki geçme işareti vermemiş olmalı.', 'Karşı yön dahil yeterli uzaklık boş olmalı.', 'Soldan geçilir. Sağdan geçme, sola dönüş işareti veren araç gibi sınırlı hallerde olur.'], { r: 'yasak yerdeyse 84/e' }),
  M('Geçme', 'k', 'KTK 54/b', 'Geçmenin yasak olduğu yerde geçmek', ['İşaretle yasaklanan yer, görüşsüz tepe ve viraj, yaya, okul ve demiryolu geçidi, kavşak, iki yönlü köprü ve tünel.'], { r: '84/e' }),
  M('Geçme', 'k', 'KTK 55', 'Geçilen aracın yükümlülüklerine uymamak', ['Geçilirken hız artırılmaz, sola dönülmez ve başka araç geçilmeye çalışılmaz.', 'Geçiş üstünlüğü olan araca yol açılır.']),

  M('Kavşak', 'k', 'KTK 47', 'Trafik görevlisine, ışıklara, levhalara ve yer işaretlerine uymamak', ['Sıra şöyledir: görevli, ışık, levha ve yer işareti, genel kural.', 'Çelişirlerse üst sıradaki geçerlidir.'], { r: 'kırmızı ışıksa 84/a' }),
  M('Kavşak', 'k', 'KTK 57/a', 'Kavşağa yaklaşırken yavaşlamamak ve geçiş hakkı olana yol vermemek', ['Geçiş hakkı olan sürücü de yavaşlamakla yükümlüdür.'], { r: '84/h' }),
  M('Kavşak', 'k', 'KTK 57/b', 'Işıksız ve görevlisiz kavşakta öncelikli araca yol vermemek', ['Öncelikli olanlar: geçiş üstünlüğü olan araç, doğru giden tramvay, bölünmüş yoldaki, anayoldaki ve dönel kavşak içindeki araç.', 'Karayolu dışından çıkan araç karayolundakine yol verir.'], { r: '84/h' }),
  M('Kavşak', 'k', 'KTK 57/c', 'Önceliğin işaretlenmediği kavşakta sağdan gelene, motorsuz araçla motorlu araca yol vermemek', ['Uygulamak için yolların eşit olduğu ve levha bulunmadığı gösterilmeli.'], { r: '84/h' }),
  M('Kavşak', 'k', 'KTK 57/d', 'Kavşak içinde durmak zorunda kalacağı halde kavşağa girmek'),
  M('Kavşak', 'k', 'KTK 57/e', 'Işıklı ya da görevlili kavşakta gereksiz yavaşlamak veya durmak'),
  M('Kavşak', 'k', 'KTK 57/f', 'Aksine işaret yokken kavşakta raylı taşıta yol vermemek', [], { r: '84/h' }),
  M('Kavşak', 'k', 'KTK 76', 'Demiryolu geçidi kurallarına uymamak', ['Bariyer inerken ya da dur uyarısı varken geçilmez.', 'Bariyersiz geçitte durulur ve tren gelmediği görülür.']),
  M('Kavşak', 'k', 'KTK 71', 'Geçiş üstünlüğünü can ve mal güvenliğini gözetmeden kullanmak', ['Üstünlük yalnız görev halinde ve uyarı işaretleri açıkken kullanılır.']),

  M('Durma ve park', 'k', 'KTK 59', 'Yerleşim yeri dışında zorunluluk yokken taşıt yolunda durmak ya da park etmek', [], { r: '84/k' }),
  M('Durma ve park', 'k', 'KTK 60', 'Duraklamanın yasak olduğu yerde durmak', ['Sol şerit, yaya ve okul geçidi, kavşak, tünel, köprü, görüşsüz tepe ve viraj, durak, duran aracın yanı.', 'Bekleme amacıyla beş dakikayı aşan duraklama park sayılır.']),
  M('Durma ve park', 'k', 'KTK 61', 'Park etmenin yasak olduğu yere park etmek', ['Geçiş yolu önü, yangın musluğu ve durak yakını, kaldırım, engelli park yeri.']),
  M('Durma ve park', 'b', 'Yönetmelik 116', 'Yerleşim yeri dışında arızalanan araç mümkünse yoldan çıkarılır, olmazsa bankete ya da en sağa alınır ve hemen uyarı önlemi alınır'),

  M('Yaya ve iki teker', 'k', 'KTK 74', 'Yaya ve okul geçidinde, kavşak giriş ve çıkışında yayaya ilk geçiş hakkını vermemek', ['Işık ve görevli olmayan geçitte sürücü yavaşlar, geçmekte ya da geçmek üzere olan yayaya yol verir.']),
  M('Yaya ve iki teker', 'y', 'KTK 68', 'Yaya olarak geçit ya da kavşak dışında, güvenliği sağlamadan taşıt yoluna çıkmak, yaya yolunu kullanmamak', ['100 m içinde geçit varsa oradan geçilir.', 'Geçit yoksa trafiği engellemeden, güvenliğini sağlayarak en kısa sürede geçilir.', 'Kaldırım yoksa yolun solundan yürünür.']),
  M('Yaya ve iki teker', 'k', 'KTK 66', 'Bisiklet, elektrikli skuter, motorlu bisiklet ve motosiklet sürme kurallarına uymamak', ['Bir şeritte ikiden çok araç yan yana gitmez.', 'Yolcu ancak ayrı oturma yeri varsa taşınır.', 'Skuter otoyola ve hız sınırı 50 km/s üstündeki yola çıkamaz.', 'Tek tekerlek üstünde gitmek gibi akrobatik hareketler 27.02.2026’da ayrı bent olarak eklendi.']),
  M('Yaya ve iki teker', 'k', 'KTK 75', 'Okul taşıtının dur işaretinde durmamak'),
  M('Yaya ve iki teker', 'k', 'KTK 77', 'Görme engelli yaya karşısında yavaşlamamak ya da durmamak'),

  M('Sürücü ve donanım', 'k', 'KTK 48', 'Alkol, uyuşturucu ya da uyarıcı madde etkisinde araç sürmek', ['Otomobil sürücüsünde sınır 0,50 promil, diğer araçlarda 0,20 promil (Yönetmelik 97).', '1,00 promilin üstünde ayrıca adli işlem yapılır.', 'Alkol tek başına kazanın nedeni sayılmaz, nedensellik bağı ayrıca açıklanır.']),
  M('Sürücü ve donanım', 'k', 'KTK 73', 'Seyir halinde cep telefonu kullanmak ya da saygısız araç sürmek'),
  M('Sürücü ve donanım', 'k', 'Yönetmelik 144/c', 'Seyir halinde, izleme ve kullanma sahasındaki cihazda video ya da televizyon yayını izlemek', ['Sürüş, park ve navigasyon ekranı, araç kamerası ve araç ayar ekranı bu amaçla kullanılıyorsa yasak değildir.', 'Cihazda yayının açık olduğu kayıt, tanık ya da inceleme ile gösterilmeli. Ekranın bulunması tek başına yetmez.'], { y: T26 }),
  M('Sürücü ve donanım', 'k', 'Yönetmelik 63', 'Sürücünün görüş alanında yolu, yayayı, araçları ya da işaretleri görmeyi engelleyen eşya bulundurmak', ['Ön cama takılı araç kamerası ve telefon tutucu görüşü engelleyici sayılmaz.', 'Aracın üretim donanımı ile direksiyon ya da gösterge panelinin üst seviyesinden en çok 5 cm yükselen eşya da sayılmaz.', 'Eşyanın yeri araç içinden, sürücü göz hizasından fotoğraflanmalı.'], { y: T26 }),
  M('Sürücü ve donanım', 'b', 'Yönetmelik geçici 12', 'Zorunlu araçlarda takip ve kamera sistemi, görüntü kayıt cihazı ve acil durum butonu, model yılına göre 2028 ile 2032 arasındaki tarihlerden sonraki ilk muayeneye kadar aranmaz', ['2025–2027 model: 01.01.2028. 2022–2024: 01.01.2029. 2018–2021: 01.01.2030. 2014–2017: 01.01.2031. 2013 ve öncesi: 01.01.2032.', 'Araçta gönüllü takılmış kamera olabilir, kayıt yine de sorulmalı.'], { y: A26 }),
  M('Sürücü ve donanım', 'k', 'KTK 64', 'Farları ve ışıkları kurala uygun kullanmamak', ['Gece, tünelde ve kötü görüşte kullanım sorulur.']),
  M('Sürücü ve donanım', 'k', 'KTK 65', 'Aracı kurala aykırı yüklemek ya da yükü sabitlememek', ['Yükün düşmesi ya da dengeyi bozması kazayla bağlantılıysa incelenir.']),
  M('Sürücü ve donanım', 'k', 'KTK 78', 'Emniyet kemeri, kask ya da çocuk koltuğunu usulüne uygun kullanmamak', ['Kazanın nedeni değil, zararın artması yönünden incelenir.', '27.02.2026’dan beri usulüne uygun kullanmayan, hiç kullanmamış sayılır.']),

  M('Kaza sonrası', 'b', 'KTK 81', 'Kazaya karışanlar durur, önlem alır, bilgi verir, kaza yerini değiştirmez ve kazayı bildirir', ['Yalnız maddi hasarda taraflar yazılı tutanakla ayrılabilir.']),
  M('Kaza sonrası', 'b', 'KTK 82', 'Kaza yerinden geçenler de ilk yardım ve bildirimle yükümlüdür'),
  M('Kaza sonrası', 'b', 'Yönetmelik 156', 'Tutanakta yer, deliller, sürücüler, hasar ve kroki bulunur. Kusur oranı yazılmaz, kimin hangi kuralı ihlal ettiği yazılır'),

  M('Sorumluluk ve tazminat', 'b', 'KTK 85', 'Aracın işletilmesinden doğan zarardan işleten ve bağlı olduğu teşebbüs birlikte sorumludur'),
  M('Sorumluluk ve tazminat', 'b', 'KTK 86', 'İşleten; kendi kusuru ve araç bozukluğu olmadığını, kazanın mücbir sebepten ya da zarar görenin veya üçüncü kişinin ağır kusurundan doğduğunu ispat ederse kurtulur', ['Zarar görenin kusuru tazminatı azaltabilir.']),
  M('Sorumluluk ve tazminat', 'b', 'KTK 91', 'İşleten zorunlu mali sorumluluk sigortası yaptırır'),
  M('Sorumluluk ve tazminat', 'b', 'KTK 97', 'Zarar gören dava açmadan önce sigortacıya yazılı başvurur', ['Sigortacı 15 gün içinde yazılı yanıt vermezse ya da yanıt talebi karşılamazsa dava veya tahkim yolu açılır.']),
  M('Sorumluluk ve tazminat', 'b', 'KTK 109', 'Tazminat istemi, zararı ve sorumluyu öğrenmeden itibaren iki yılda, her halde kazadan itibaren on yılda zamanaşımına uğrar', ['Fiil suçsa ve ceza zamanaşımı daha uzunsa uzun olan süre uygulanır.']),
  M('Sorumluluk ve tazminat', 'b', 'KTK 111', 'Sorumluluğu kaldıran ya da daraltan anlaşma geçersizdir. Açıkça yetersiz uzlaşma iki yıl içinde iptal ettirilebilir'),

  M('Ceza hukuku', 'b', 'TCK 22', 'Taksir, özen yükümlülüğüne aykırılıkla sonucun öngörülmeden doğmasıdır. Sonuç öngörülüp istenmediyse bilinçli taksir olur', ['Bilinçli taksirde ceza üçte birden yarısına kadar artar.', 'Bu ayrımı mahkeme yapar, bilirkişi yazmaz.']),
  M('Ceza hukuku', 'b', 'TCK 85', 'Taksirle öldürme: iki yıldan altı yıla kadar hapis', ['Birden çok ölüm ya da ölümle birlikte yaralanma varsa on beş yıla kadar çıkar.']),
  M('Ceza hukuku', 'b', 'TCK 89', 'Taksirle yaralama: dört aydan iki yıla kadar hapis ya da adli para cezası', ['Bu sınırlar 25.12.2025’te 7571 sayılı Kanunla yükseltildi. Önceki olaylarda kaza tarihindeki metne bakılır.', 'Kemik kırığı ve hayati tehlike gibi sonuçlar cezayı artırır.', 'Kural olarak şikâyete bağlıdır.']),
  M('Ceza hukuku', 'b', 'TCK 179', 'Trafik güvenliğini tehlikeye sokma. Alkol ya da madde etkisiyle güvenli süremeyecek halde araç kullanmayı da kapsar', ['Yaralanma ya da ölüm olduğunda uygulamada kural olarak yalnız zarar suçundan ceza verilir.']),

  M('Bilirkişi raporu', 'b', 'Bilirkişilik K. 3', 'Bilirkişi teknik konuda görüş bildirir, hukuki nitelendirme ve değerlendirme yapamaz'),
  M('Bilirkişi raporu', 'b', 'HMK 279', 'Raporda taraflar, görev konusu, incelenen olgular, gerekçe ve sonuç, tarih ve imza bulunur', ['Görüş ayrılığı varsa nedeni yazılır.']),
  M('Bilirkişi raporu', 'b', 'HMK 281', 'Taraflar rapora tebliğden itibaren iki hafta içinde itiraz edebilir', ['İstenirse bir kez, en çok iki hafta ek süre verilebilir.']),
  M('Bilirkişi raporu', 'b', 'HMK 282', 'Hâkim raporu diğer delillerle birlikte serbestçe değerlendirir'),
  M('Bilirkişi raporu', 'b', 'CMK 67', 'Ceza dosyasında rapor yapılan işlemleri ve sonuçları açıklar, imzalanarak mercie verilir', ['Taraflara itiraz ya da yeni inceleme istemek için süre verilir.', 'Hukuki nitelendirme burada da yasaktır.'])
];
const MEVK = Object.fromEntries(MEV.map(m => [m.k, m]));
const MEV_KIND = { a: 'Asli kusur hali', k: 'Diğer sürücü kuralı', y: 'Yaya kuralı', b: 'Bilgi' };
const mevText = () => MEV.map(m => `${m.k} [${MEV_KIND[m.t]}]: ${m.s}.${m.d.length ? ' ' + m.d.join(' ') : ''}${m.r ? ' (birlikte bakılacak: KTK ' + m.r + ')' : ''}${m.y ? ' (27.02.2026 öncesi kazaya uygulanmaz)' : ''}`).join('\n');
// Bent, kaza tarihinde yürürlükte değilse uyarı metni döner
const notYet = (c, k) => MEVK[k]?.y && c.date && c.date.slice(0, 10) < MEVK[k].y ? `${k} bu biçimiyle ${fmtDate(MEVK[k].y)} tarihinde yürürlüğe girdi. Kaza daha önce olduğu için o günkü metne bakın.` : '';

// Yönetmelik 100: yerleşim içi, iki yönlü yol, bölünmüş yol, otoyol
const HIZ = [['Otomobil', 50, 90, 110, 120], ['Minibüs, otobüs', 50, 80, 90, 100], ['Kamyonet', 50, 80, 85, 95], ['Kamyon, çekici', 50, 80, 85, 90], ['Motosiklet', 50, 80, 90, 100], ['Tehlikeli madde taşıyan', 30, 50, 60, 70]];
const YOLT = ['Yerleşim yeri içi', 'İki yönlü yol', 'Bölünmüş yol', 'Otoyol'];

// Kaza türü → tarafların rolü, bakılacak kurallar ve toplanacak deliller
const TUR = [
  ['Arkadan çarpma', [['Arkadaki araç', 'KTK 84/d', 'KTK 56/c', 'KTK 52/b'], ['Öndeki araç', 'KTK 56/d', 'KTK 64']], ['Öndeki araç duruyor muydu, yavaşlıyor muydu?', 'Fren izi var mı, uzunluğu kaç metre?', 'Öndeki aracın fren lambaları çalışıyor muydu?']],
  ['Sola dönen ile karşıdan gelen', [['Sola dönen araç', 'KTK 84/f', 'KTK 53/b'], ['Karşıdan düz gelen araç', 'KTK 51', 'KTK 52/a']], ['Dönen sürücü karşıdan geleni hangi uzaklıktan görebiliyordu?', 'Karşıdan gelen aracın hızı neyle belirlendi?', 'Dönüş işareti verilmiş miydi?']],
  ['Işıksız kavşakta çarpışma', [['Yol vermesi gereken araç', 'KTK 84/h', 'KTK 57/a', 'KTK 57/b'], ['Geçiş hakkı olan araç', 'KTK 52/a', 'KTK 51']], ['Kavşakta dur, yol ver ya da anayol levhası var mı?', 'Levha yoksa hangi araç sağdan geliyordu?', 'Kavşakta görüşü kapatan bir engel var mıydı?']],
  ['Işıklı kavşakta çarpışma', [['Kırmızıda geçtiği ileri sürülen araç', 'KTK 84/a', 'KTK 47'], ['Diğer araç', 'KTK 57/a', 'KTK 52/a']], ['Sinyal planı ve kamera kaydı istendi mi?', 'Tanıklar hangi yönün ışığını gördü?']],
  ['Dönel kavşakta çarpışma', [['Kavşağa giren araç', 'KTK 84/h', 'KTK 57/b'], ['Kavşak içindeki araç', 'KTK 53/c', 'KTK 56/a']], ['Çarpışma anında hangi araç ada çevresindeydi?', 'Girişte yol ver levhası var mı?', 'Dönel kavşak kaç şeritli?']],
  ['Şerit değiştirirken çarpışma', [['Şerit değiştiren araç', 'KTK 84/g', 'KTK 46/b', 'KTK 56/a'], ['Şeridinde giden araç', 'KTK 51', 'KTK 55']], ['Çarpışma noktası hangi şeritte?', 'İşaret verilmiş miydi?', 'Hasar yan yüzeyde mi, köşede mi?']],
  ['Karşı şeride geçerek çarpışma', [['Karşı şeride geçen araç', 'KTK 84/g', 'KTK 46/a', 'KTK 52/b'], ['Kendi şeridindeki araç', 'KTK 51', 'KTK 56/b']], ['Yol iki şeritli mi, daha mı çok şeritli?', 'Orta çizgi düz mü, kesik mi?', 'Zemin, viraj ya da arıza etkili oldu mu?']],
  ['Hatalı geçme', [['Geçen araç', 'KTK 84/e', 'KTK 54/a', 'KTK 54/b'], ['Geçilen ya da karşıdan gelen araç', 'KTK 55', 'KTK 51']], ['Olay yerinde geçme yasağı levhası ya da düz çizgi var mı?', 'Görüş uzaklığı kaç metre?']],
  ['Geri gitme ya da parktan çıkma', [['Manevra yapan araç', 'KTK 84/j', 'KTK 67'], ['Yoldaki araç', 'KTK 51', 'KTK 52/b']], ['Araç geri mi gidiyordu, parktan mı çıkıyordu?', 'Yoldaki araç kaç metreden görülebiliyordu?']],
  ['Park etmiş ya da duran araca çarpma', [['Çarpan araç', 'KTK 84/l', 'KTK 52/b'], ['Duran araç', 'KTK 61', 'KTK 60', 'KTK 84/k']], ['Araç park yeri içinde miydi?', 'Yerleşim yeri içi mi, dışı mı?', 'Işık, reflektör gibi uyarı var mıydı?']],
  ['Kapı açılması', [['Kapısı açılan araç', 'Yönetmelik 110'], ['Çarpan araç', 'KTK 52/b', 'KTK 46/a']], ['Kapıyı kim açtı?', 'Araç nerede durmuştu?', 'Yanından geçen araç ne kadar yakındı?']],
  ['Yayaya çarpma', [['Sürücü', 'KTK 74', 'KTK 52/a', 'KTK 52/b'], ['Yaya', 'KTK 68', 'KTK 47']], ['Çarpma noktası geçidin içinde mi?', '100 m içinde yaya geçidi var mı?', 'Yaya hangi yönden, hangi hızda çıktı?', 'Aydınlatma nasıldı?']],
  ['Dar yolda karşılaşma', [['Yol vermesi gereken araç', 'KTK 84/i', 'KTK 56/b'], ['Diğer araç', 'KTK 52/b']], ['Yol eğimli mi, hangi araç iniyordu?', 'Yolun genişliği kaç metre?', 'Sığınma cebi var mı?']],
  ['Tek araçlı kaza', [['Sürücü', 'KTK 52/b', 'KTK 51', 'KTK 48']], ['Lastik, fren ya da teknik arıza incelendi mi?', 'Yolda çukur, buz ya da dökülme var mıydı?', 'Alkol ölçümü yapıldı mı?']]
].map(([ad, rol, soru]) => ({ ad, rol: rol.map(([ad, ...v]) => ({ ad, v })), soru }));

// ---- Hesaplar ----
const trn = (x, d = 1) => Number(x).toLocaleString('tr-TR', { maximumFractionDigits: d });
function hesapPaneli(onSave) {
  const inp = (id, t, v = '', at = {}) => { const i = h('input', { id: 'h-' + id, type: 'number', step: 'any', min: 0, value: v, inputmode: 'decimal', oninput: () => draw(), ...at }); return [i, field(t, i)]; };
  const [v, vf] = inp('v', 'Hız (km/s)', 50), arac = select(HIZ.map((x, i) => [String(i), x[0]]), '0', { id: 'h-arac', onchange: () => draw() }), yol = select(YOLT.map((x, i) => [String(i), x]), '0', { id: 'h-yol', onchange: () => draw() }), [lim, limf] = inp('lim', 'Levhadaki sınır (varsa)');
  const [d, df] = inp('d', 'Fren izi (m)'), [mu, muf] = inp('mu', 'Sürtünme katsayısı', .7, { max: 1.2 }), [eg, egf] = inp('eg', 'Eğim (%, yokuş aşağı eksi)', 0, { min: -30, max: 30 }), [re, ref] = inp('re', 'Tepki süresi (sn)', 1), o1 = h('div', { class: 'col', style: 'gap:6px' }), o2 = h('div', { class: 'col', style: 'gap:6px' }); let t1 = '', t2 = '';
  const big = (a, b) => h('p', {}, h('b', { style: 'font:600 22px/1.3 var(--disp)' }, a), ' ', b);
  const draw = () => {
    const V = num(v.value), L = num(lim.value) || HIZ[+arac.value][+yol.value + 1], f = num(mu.value) + num(eg.value) / 100, ok = f > .05 && f < 1.5;
    t1 = V > 0 ? `${trn(V)} km/s hız için sınır ${L} km/s (${num(lim.value) ? 'levha' : HIZ[+arac.value][0] + ', ' + YOLT[+yol.value].toLocaleLowerCase('tr')}): ${V > L ? trn(V - L) + ' km/s aşım' : 'sınır aşılmamış'}. En az takip mesafesi ${trn(V / 2)} m.` : '';
    o1.replaceChildren(...(V > 0 ? [big(V > L ? trn(V - L) + ' km/s aşım' : 'Sınır aşılmamış', `Sınır ${L} km/s`), big(trn(V / 2) + ' m', 'en az takip mesafesi'), big(trn(V / 3.6 * 2) + ' m', 'iki saniyede gidilen yol'), ok ? big(trn(V / 3.6 * num(re.value) + V * V / (254 * f)) + ' m', `durma mesafesi: ${trn(V / 3.6 * num(re.value))} m tepki, ${trn(V * V / (254 * f))} m fren`) : ''] : [h('p', { class: 'soft' }, 'Hız yazın.')]));
    const s = num(d.value), H = ok && s > 0 ? Math.sqrt(254 * f * s) : 0; t2 = H ? `${trn(s)} m fren izi, ${trn(num(mu.value), 2)} sürtünme katsayısı ve %${trn(num(eg.value))} eğimle fren başlangıç hızı en az yaklaşık ${trn(H, 0)} km/s (V = √(254 × f × d)).` : '';
    o2.replaceChildren(H ? big('en az ' + trn(H, 0) + ' km/s', 'fren başlangıcındaki yaklaşık hız') : h('p', { class: 'soft' }, ok ? 'Fren izini yazın.' : 'Katsayı ve eğimi kontrol edin.'));
  }; draw();
  const sv = g => onSave && btn('Bilgi kaydı olarak ekle', () => g() ? onSave(g()) : toast('Önce değerleri yazın.'), 's');
  return h('div', { class: 'g2', style: 'gap:28px' }, h('div', { class: 'col' }, h('h3', {}, 'Hız sınırı, takip ve durma mesafesi'), h('div', { class: 'g2' }, vf, field('Araç', arac), field('Yol', yol), limf), o1, sv(() => t1)), h('div', { class: 'col' }, h('h3', {}, 'Fren izinden yaklaşık hız'), h('div', { class: 'g2' }, df, muf, egf, ref), o2, sv(() => t2), h('p', { class: 'small soft' }, 'V = √(254 × f × d). Kuru asfaltta f çoğunlukla 0,6-0,8, ıslakta 0,4-0,6 alınır; ölçülmüş değer varsa onu yazın. Çarpışmada yitirilen hız hesaba girmediği için sonuç alt sınırdır. ABS’li araçta iz oluşmayabilir.')));
}

// ---- Mevzuat sayfası ----
let mevG = '';
function renderMevzuat() {
  const box = h('div'), low = s => s.toLocaleLowerCase('tr'), topics = [...new Set(MEV.map(m => m.g))], chips = h('div', { class: 'row', style: 'gap:6px' });
  const i = h('input', { id: 'mev-ara', type: 'search', placeholder: 'Madde ya da konu ara: kavşak, takip, zamanaşımı', 'aria-label': 'Mevzuatta ara', oninput: () => draw() });
  const row = m => h('div', { class: 'item', style: 'gap:4px' }, h('div', { class: 'row', style: 'gap:8px' }, h('b', { style: 'font-family:var(--disp);font-size:17px' }, m.k), m.t === 'a' && h('span', { class: 'tag t' }, 'Asli kusur'), m.t === 'y' && h('span', { class: 'tag' }, 'Yaya'), m.y && h('span', { class: 'tag' }, fmtDate(m.y) + (m.y === Y26 ? ' eklendi' : ' değişti'))), h('p', {}, m.s + '.'), m.d.length > 0 && h('ul', { class: 'small soft' }, m.d.map(x => h('li', {}, x))), m.r && h('p', { class: 'small' }, 'Birlikte bakın: KTK ' + m.r));
  const draw = () => {
    chips.replaceChildren(...['', ...topics].map(g => h('button', { type: 'button', class: 'b s' + (mevG === g ? ' on' : ''), 'aria-pressed': String(mevG === g), onclick: () => { mevG = g; draw(); } }, g || 'Tümü')));
    const q = low(i.value.trim()), r = MEV.filter(m => (!mevG || m.g === mevG) && low([m.k, m.g, m.s, ...m.d].join(' ')).includes(q)), gs = [...new Set(r.map(m => m.g))];
    box.replaceChildren(...(r.length ? gs.flatMap(g => [h('h2', { style: 'margin-top:22px' }, g), ...r.filter(m => m.g === g).map(row)]) : [h('p', { class: 'soft' }, 'Uyan madde yok. Aramayı ya da konuyu değiştirin.')]));
  };
  draw();
  mount(h('div', { class: 'col', style: 'max-width:1040px;gap:20px' }, h('h1', {}, 'Trafik mevzuatı'), h('p', { class: 'note' }, `${MEV.length} madde ve bendin özeti. Son kontrol ${MEV_DATE}. Resmî metnin yerini tutmaz: rapora yazmadan önce maddeyi, eski kazalarda da kaza tarihindeki metni kontrol edin.`), h('div', { class: 'row' }, MEV_LINK.map(([t, u]) => h('a', { href: u, target: '_blank', rel: 'noopener', style: 'color:var(--link)' }, t))), (d => d > 60 && h('p', { class: 'note' }, `Son kontrolün üzerinden ${d} gün geçti. Arada değişiklik olmuş olabilir, Resmî Gazete’ye bakın.`))(Math.floor((Date.now() - new Date(MEV_DATE.split('.').reverse().join('-'))) / 864e5)),
    h('section', { class: 'zone col' }, h('h2', {}, 'Son değişiklikler'), MEV_SON.map(([t, a, e, u]) => h('div', { class: 'sond' }, h('b', {}, fmtDate(t)), h('div', {}, h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', style: 'color:var(--link);font-weight:600' }, a), h('p', {}, e))))), i, chips, box,
    h('section', { class: 'col' }, h('h2', {}, 'Hız sınırları (km/s)'), h('div', { class: 'scroll' }, h('table', { style: 'border-collapse:collapse;width:100%' }, h('thead', {}, h('tr', {}, ['Araç', ...YOLT].map(x => h('th', { style: 'text-align:left;padding:8px;border-bottom:2px solid var(--cob)' }, x)))), h('tbody', {}, HIZ.map(r => h('tr', {}, r.map(x => h('td', { style: 'padding:8px;border-bottom:1px solid var(--line)' }, String(x)))))))), h('p', { class: 'small soft' }, 'Yönetmelik 100. 3 Temmuz ve 19 Aralık 2026 değişiklikleri bu tabloya dokunmadı. Bakanlık bazı yollarda sınırı artırabilir. Levha varsa levha geçerlidir.')),
    h('section', { class: 'zone col' }, h('h2', {}, 'Hız ve mesafe hesabı'), hesapPaneli())));
}
