// The city lines that are in no open timetable. Those in `osmLines` take their stops from OpenStreetMap's route relations, which were compared with published
// lists of stops. Those in `handLines` have relations whose stops are missing, unnamed or out of order; their stops are listed here, each direction that differs.
const net = (category, system, operator, profile) => (label, ...relations) => ({ category, system, label, relations, operator, profile });
const rail = net('suburban', 'istanbul', 'TCDD Taşımacılık', 'local'), metro = net('metro', 'istanbul', 'Metro İstanbul', 'metro'), tram = net('tram', 'istanbul', 'Metro İstanbul', 'tram');
const ankara = net('metro', 'ankara', 'EGO', 'metro'), antalya = net('tram', 'antalya', 'Antalya Ulaşım', 'tram'), kayseri = net('tram', 'kayseri', 'Kayseri Ulaşım', 'tram');
const kocaeli = net('tram', 'kocaeli', 'UlaşımPark', 'tram'), gaziantep = net('tram', 'gaziantep', 'Gaziulaş', 'tram');

export const osmLines = [
  rail('Marmaray', 9468040, 9987139, 4289742, 4511012), rail('Halkalı – Bahçeşehir', 14039181, 16822093), rail('T6 Sirkeci – Kazlıçeşme', 16400029, 19587363),
  metro('M1A', 305496, 7719077), metro('M1B', 4289712, 7719075), metro('M2', 7719074, 11341406, 7719795, 7719796), metro('M3', 4289797, 7719073), metro('M4', 2396287, 11341395), metro('M5', 11344904, 11344905),
  metro('M6', 7719780, 7719781), metro('M7', 11799409, 11799410, 15085833, 15085834), metro('M8', 14900216, 14900217), metro('M9', 4289800, 7719072), metro('M11', 15083963, 15083964), metro('M12', 23131333, 23131334),
  { ...tram('T4', 7420264, 11344896), insert: [['Cebeci', 'Yeni Mahalle', '4958557322']] }, tram('T5', 12174615, 12174616),
  net('suburban', 'ankara', 'TCDD Taşımacılık', 'local')('Başkentray', 14118633, 14118634), ankara('Ankaray', 456693, 7877738), ankara('M1', 456707, 7877769), ankara('M2', 3604162, 7877885), ankara('M3', 7878077, 7981706), ankara('M4', 7981739, 7981745),
  net('suburban', 'izmir', 'İZBAN', 'local')('İZBAN', 15423228, 17437070, 16191185, 16191186),
  net('metro', 'bursa', 'Burulaş', 'metro')('1', 7868620), net('metro', 'bursa', 'Burulaş', 'metro')('2', 7869621), net('tram', 'bursa', 'Burulaş', 'tram')('T1', 11322581),
  antalya('T1A', 11813037, 11813040), antalya('T1B', 11813036, 11813039), antalya('T3', 10651839, 10651840),
  kayseri('T1', 11641755), kayseri('T3', 15568179), kayseri('T4', 15571056, 16623971),
  kocaeli('T1', 13772560), kocaeli('T2', 19531294), kocaeli('T3', 21419522),
  net('suburban', 'gaziantep', 'TCDD Taşımacılık', 'local')('Gaziray', 14785413, 14785798), gaziantep('T1', 15470242, 15470243), gaziantep('T2', 15471518), gaziantep('T3', 15463464, 15463465),
  net('tram', 'bozuyuk', 'Bozüyük Belediyesi', 'tram')('Boztram', 19044154),
];

// Spelling slips in OpenStreetMap, and stops of two lines at one place that carry the number of their line.
export const spelling = {
  'Havalimanı (Giden Yolcu)': 'Havalimanı',
  'Seka Devlet Hatanesi': 'Seka Devlet Hastanesi', 'Sağlik Bilimleri': 'Sağlık Bilimleri', Ismetpaşa: 'İsmetpaşa', 'Hukuk Fakultesi': 'Hukuk Fakültesi', 'Fen Edebiyat Fakultesi': 'Fen Edebiyat Fakültesi', 'Selçuk Üniversitesi Tıp Fakültesi': 'Tıp Fakültesi',
  Hava: 'Hava Durağı', Motor: 'Motor Durağı', Darmstad: 'Darmstadt', '75.Yıl': '75. Yıl',
};
export const respell = name => { const bare = name.replace(/^T[123]-/, ''); return spelling[bare] ?? bare; };

// The stops of Eskişehir's line 36 at Opera are round the corner from those of line 10.
// stops: one text for each direction that is not just the other one in reverse. around: [longitude, latitude, kilometres] in which to look for them.
const hand = (category, system, label, operator, profile, around, ...stops) => ({ category, system, label, operator, profile, around, stops });
const eskisehir = (label, ...stops) => hand('tram', 'eskisehir', label, 'ESTRAM', 'tram', [30.52, 39.77, 15], ...stops);
const konya = (label, ...stops) => hand('tram', 'konya', label, 'Konya Büyükşehir Belediyesi', 'tram', [32.5, 37.95, 25], ...stops);
const EAST = 'Otogar > Borsa > Yunuskent > Odunpazarı Belediyesi > Gökmeydan > Alanönü > Atatürk Lisesi > Belediye', WEST = 'İsmet İnönü > Ulus Anıtı (Gar) > Bağlar > Anadolu Üniversitesi > Hava Müzesi > Eczacılık Fakültesi';
const SOUTH = 'Şehitlik > Vişnelik > Atatürk Bulvarı > Göztepe > Büyükdere > Porsuk Spor Salonu > Osmangazi Üniversitesi', FROM_SOUTH = 'Osmangazi Üniversitesi > Porsuk Spor Salonu > Büyükdere > Göztepe > Atatürk Bulvarı > Vişnelik';
const CAMPUS = 'Kayalar Camii > Bosna Hersek > Buzlukbaşı Köprüsü > Fırat Caddesi > Piri Reis > Sancak > Japon Parkı > Yazır > MTA > Elmalılı Hamdi > Medaş > Otogar > Erenkaya > Binkonutlar > Eyüp Sultan > 1.Organize Sanayi > Teknik Lise > Sakarya > Şehitler Camii > Aydınlıkevler > Eski Sanayi > Kunduracılar > Kule > Nalçacı > Belediye';

export const handLines = [
  hand('tram', 'istanbul', 'T1', 'Metro İstanbul', 'tram', [28.92, 41.02, 12], 'Bağcılar > Güneştepe > Yavuz Selim > Soğanlı > Akıncılar > Güngören > Merter Tekstil Merkezi > Mehmet Akif > Zeytinburnu > Mithatpaşa > Seyitnizam-Akşemsettin > Merkez Efendi > Cevizlibağ-A.Ö.Y. > Topkapı > Pazartekke > Çapa - Şehremini > Fındıkzade > Haseki > Yusufpaşa > Aksaray > Laleli-Üniversite > Beyazıt - Kapalı Çarşı > Çemberlitaş > Sultanahmet > Gülhane > Sirkeci > Eminönü > Karaköy > Tophane > Fındıklı - MSÜ > Kabataş'),
  hand('metro', 'adana', 'M1', 'Adana Büyükşehir Belediyesi', 'metro', [35.32, 37.02, 9], 'Hastane > Kurttepe - Anadolu Lisesi > Huzurevi > Mavi Bulvar > Yurt > Yeşilyurt > Fatih > Vilayet > İstiklal Gazileri > Kocavezir > Hürriyet > Cumhuriyet > Akıncılar'),
  // Adapazarı station is shut while its track is put underground.
  hand('suburban', 'sakarya', 'Adaray', 'TCDD Taşımacılık', 'local', [30.38, 40.74, 8], 'Arifiye > Bahçelievler > Terminal > 32 Evler > Mithatpaşa'),
  hand('suburban', 'aydin', 'AYBAN', 'TCDD Taşımacılık', 'local', [27.85, 37.85, 25], 'İncirliova > Şehir Hastanesi > Aydın > Tekstil Park > Astim OSB > İmamköy > Umurlu > Aydın OSB > Köşk'),
  hand('tram', 'bursa', 'T2', 'Burulaş', 'tram', [29.07, 40.22, 8], 'Kent Meydanı > Gençosman > Beşyol > Fatih/Altınova > Bölge Adliye/Müftülük > Otokoop/Orman Bölge > BUTTİM > Panayır > Yeniceabat > Meslek Yüksek Okulu > Terminal'),
  hand('tram', 'kayseri', 'T2', 'Kayseri Ulaşım', 'tram', [35.52, 38.71, 15], 'Cumhuriyet Meydanı > Hunat > Büyükşehir Belediyesi > Fuzuli > Alpaslan > Tuna > Sema Yazar Parkı > Şehit Mustafa Şimşek > Şehit Furkan Doğan > Teknopark > Erciyes Üniversitesi > Hastaneler > Lojmanlar > Kızılay Kan Merkezi > Yurtlar Bölgesi > Bahçelievler > Talas Belediyesi > Talas Cemil Baba'),
  hand('tram', 'samsun', 'Samsun Tramvayı', 'SAMULAŞ', 'tram', [36.3, 41.28, 30], 'OMÜ Yurtlar > Eğitim Fakültesi > Yaşam Merkezi > Sağlık Bilimleri > Diş Hekimliği > Tıp Fakültesi > Lojmanlar > Eczaneler > Körfez > Pelitköy > Kurupelit > Yeni Mahalle > Atakent > Çobanlı > Ömürevleri > Türk-İş > Mimar Sinan > Atakum Belediyesi > Denizevleri > Karayolları > Güzel Sanatlar > Baruthane - Kalkancı > Samsun Müzesi / Fener > Gençlik Parkı > Liman > Büyük Cami / Opera > Cumhuriyet Meydanı > Gar > Kılıçdede > Samsunspor > Belediye Evleri > Mavi Işıklar > Balıkçı Barınağı > Asarağaç > Kirazlık > Örnek Sanayi > İlkadım Sanayi > 19 Mayıs Sanayi > Organize Sanayi > Kerimbey > Cumhuriyet > Tekkeköy > Stadyum'),
// Cars go round the faculties one way: out by Mühendislik Fakültesi, back from Hukuk Fakültesi.
  konya('Kampüs – Alaaddin', `Alaaddin > ${CAMPUS.split(' > ').toReversed().join(' > ')} > Kampüs Giriş > Tıp Fakültesi > Mühendislik Fakültesi > Fen Edebiyat Fakültesi > Hukuk Fakültesi`, `Hukuk Fakültesi > Tıp Fakültesi > Kampüs Giriş > ${CAMPUS} > Zafer > Alaaddin`),
  konya('Şehir Hastanesi – Alaaddin', 'Şehir Hastanesi > Adliye > Karşehir Caddesi > Spor ve Kongre Merkezi > Fetih Caddesi > Mevlana Kültür Merkezi > Mevlana > Hükümet > Zafer > Alaaddin', 'Alaaddin > Hükümet > Mevlana > Mevlana Kültür Merkezi > Fetih Caddesi > Spor ve Kongre Merkezi > Karşehir Caddesi > Adliye > Şehir Hastanesi'),
  eskisehir('1', `${EAST} > ES-ES (Çarşı) > ${WEST} > Uluönder > SSK`),
  eskisehir('3', `${FROM_SOUTH} > Şehitlik > ES-ES (Çarşı) > ${WEST} > Uluönder > SSK`),
  eskisehir('4', `${EAST} > ${SOUTH}`),
  eskisehir('7', 'Osmangazi Üniversitesi > Millet > Halk > Gültepe > İtfaiye > Piri Reis > Yenikent > Kartopu > Plevne > Çankaya', 'Çankaya > Nasrettin Hoca > Yenikent > Piri Reis > İtfaiye > Gültepe > Halk > Millet > Porsuk Spor Salonu > Osmangazi Üniversitesi'),
  eskisehir('8', 'SSK > Erzurum Kongresi > Vega Outlet > Baksan > Ulusal Egemenlik > Behçet Necatigil > Tombakzade > Gündüz Ökçün > Anıt > Fatih > 19 Mayıs > Arıcılar > Batıkent', 'Batıkent > Cumhuriyet > Tombakzade > Behçet Necatigil > Ulusal Egemenlik > Baksan > Ali Fuat Cebesoy > Erzurum Kongresi > Uluönder > SSK'),
  eskisehir('9', 'SSK > Erzurum Kongresi > Vega Outlet > Baksan > Ulusal Egemenlik > Behçet Necatigil > Çamlıca', 'Çamlıca > Birlik > Köprü > Ulusal Egemenlik > Baksan > Ali Fuat Cebesoy > Erzurum Kongresi > Uluönder > SSK'),
  eskisehir('10', `Kumlubel > Sıhhiye > Gaffar Okkan > Büyük Park > Opera > Mamure > Yıldız > ES-ES (Çarşı) > Belediye > Atatürk Lisesi > Alanönü > Gökmeydan > Odunpazarı Belediyesi > Yunusemre > Yenidoğan > Ertaş > Emek > Tarih Bulvarı > 71 Evler > Açelya > Yaşar Kemal > Öykü > Park > Şehir Hastanesi`),
  eskisehir('12', `${FROM_SOUTH} > Şehitlik > Belediye > Atatürk Lisesi > Alanönü > Gökmeydan > Odunpazarı Belediyesi > Yunusemre > Yenidoğan > Ertaş > Emek > Tarih Bulvarı > 71 Evler > Açelya > Yaşar Kemal > Öykü > ESTİM > Oto Center > Sultandere > Taner Kışlalı > 75. Yıl`),
  eskisehir('36', `Otogar > Kentpark > Şeker > İsmail Gaspıralı > Opera@12621082484 > Yıldız > ES-ES (Çarşı) > ${SOUTH}`, `${FROM_SOUTH} > ES-ES (Çarşı) > Yıldız > Mamure > Opera@12621082484 > İsmail Gaspıralı > Şeker > Kentpark > Otogar`),
];
