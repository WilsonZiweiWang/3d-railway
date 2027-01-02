// The trains of TCDD Taşımacılık: every stop of each, in order. The facts are those of published stop lists (see README.md); the places come from OpenStreetMap.
// A second list is for the other direction, or for trains on another way, where their stops differ. Kilometre posts at which a few trains halt are left out, as are
// five halts that are not in OpenStreetMap: Gökçe, İsmailbey, Kayacık, Kepçeli and Yeniköy.
// Three halts are in the order in which they stand along the line, not that of the lists: Akbulut, Davutlar Köyü and Selimağa.

const train = (category, profile) => (name, ...lists) => ({ category, profile, name, lists });
// Trains between Burdur and Isparta go back by Gümüşgün.
export const via = [{ from: 'Burdur', to: 'Isparta', name: 'Gümüşgün' }];
const far = train('intercity', 'mainline'), local = train('regional', 'mainline'), fast = train('highSpeed', 'highSpeed');

export const trains = [
  // High-speed trains (YHT). Each line has all the stations that any of its trains serves; most trains pass some of them.
  fast(null, 'Ankara > Eryaman YHT > Polatlı YHT > Eskişehir > Bozüyük YHT > Bilecik YHT > Pamukova YHT > Arifiye > İzmit > Gebze > Pendik > Bostancı > Söğütlüçeşme > Bakırköy > Halkalı'),
  fast(null, 'Halkalı > Bakırköy > Söğütlüçeşme > Bostancı > Pendik > Gebze > İzmit > Arifiye > Pamukova YHT > Bilecik YHT > Bozüyük YHT > Eskişehir > Selçuklu YHT > Konya > Çumra > Karaman'),
  fast(null, 'Ankara > Eryaman YHT > Polatlı YHT > Selçuklu YHT > Konya > Çumra > Karaman'),
  fast(null, 'Ankara > Elmadağ YHT > Kırıkkale YHT > Yerköy YHT > Yozgat YHT > Sorgun YHT > Akdağmadeni YHT > Yıldızeli YHT > Sivas'),
  fast(null, 'Söğütlüçeşme > Pendik > İzmit > Arifiye > Eskişehir > Ankara > Kırıkkale YHT > Yozgat YHT > Yıldızeli YHT > Sivas'),
  // Opened on 9 October 2026.
  fast(null, 'Çerkezköy > Büyükkarıştıran > Lüleburgaz YHT > Babaeski YHT > Edirne'),

  far('Doğu Ekspresi',
    'Ankara > Kayaş > Elmadağ > Irmak > Kırıkkale > Çerikli > Yerköy > Şefaatli > Sarıkent > Kanlıca > Yenifakılı > Boğazköprü > Kayseri > Yeniçubuk > Şarkışla > Hanlı > Kalın > Sivas > Bostankaya > Yenikangal > Çetinkaya > Avşar > Güneş > Göçentaşı > Cürek > Demirdağ > Divriği > Kemaliye Çaltı > Adatepe > Bağıştaş > İliç > Güllübağ > Yahşiler > Eriç > Kemah > Erzincan > Tanyeri > Demirkapı > Mercan > Çadırkaya > Erbaş > Karasu > Aşkale > Kandilli > Ilıca > Erzurum > Hasankale > Köprüköy > Horasan > Süngütaşı > Karaurgan > Topdağı > Sarıkamış > Selim > Kars',
    'Kars > Sarıkamış > Topdağı > Karaurgan > Süngütaşı > Horasan > Köprüköy > Hasankale > Erzurum > Ilıca > Kandilli > Aşkale > Karasu > Erbaş > Çadırkaya > Mercan > Erzincan > Kemah > Eriç > Yahşiler > Güllübağ > İliç > Bağıştaş > Adatepe > Kemaliye Çaltı > Divriği > Demirdağ > Cürek > Göçentaşı > Güneş > Avşar > Çetinkaya > Yenikangal > Bostankaya > Sivas > Şarkışla > Yeniçubuk > Kayseri > Boğazköprü > Yenifakılı > Kanlıca > Sarıkent > Şefaatli > Yerköy > Çerikli > Kırıkkale > Irmak > Elmadağ > Kayaş > Ankara',),
  far('Van Gölü Ekspresi',
    'Tatvan > Rahova > Sıcaksu > Muş > Kurt > Asmakaya > Oymapınar > Bozkanat > Uyanık > Genç > Suveren > Ekerek > Akbulut > Arındık > Beyhan > Palu > Muratbağı > Çağlar > Yurt > Elazığ > Yolçatı > Şefkat > Baskil > Pınarlı > Kuşsarayı > Gemici > Fırat > Battalgazi > Malatya > Dilek > Yazıhan > Hekimhan > Akgedik > Akçamağara > Demiriz > Çetinkaya > Yenikangal > Candoğan > Bostankaya > Sivas > Kalın > Bedirli > Hanlı > Şarkışla > Yeniçubuk > Karaözü > Sarıoğlan > Kayseri > Boğazköprü > Himmetdede > Yenifakılı > Kanlıca > Karasenir > Sarıkent > Şefaatli > Caferli > Karaosman > Yerköy > Sekili > Çerikli > Balışıh > Kırıkkale > Irmak > Elmadağ > Kayaş > Ankara',
    'Ankara > Kayaş > Elmadağ > Irmak > Kırıkkale > Balışıh > Çerikli > Sekili > Yerköy > Karaosman > Caferli > Şefaatli > Sarıkent > Karasenir > Kanlıca > Yenifakılı > Himmetdede > Boğazköprü > Kayseri > Sarıoğlan > Karaözü > Yeniçubuk > Şarkışla > Hanlı > Bedirli > Kalın > Sivas > Bostankaya > Yenikangal > Çetinkaya > Demiriz > Akçamağara > Akgedik > Hekimhan > Yazıhan > Malatya > Battalgazi > Fırat > Gemici > Kuşsarayı > Pınarlı > Baskil > Şefkat > Yolçatı > Elazığ > Yurt > Çağlar > Muratbağı > Palu > Beyhan > Arındık > Akbulut > Ekerek > Suveren > Genç > Uyanık > Bozkanat > Oymapınar > Asmakaya > Kurt > Muş > Sıcaksu > Rahova > Tatvan',),
  far('Güney Kurtalan Ekspresi',
    'Kurtalan > Demirlikuyu > Beşiri > Yaylıca > Batman > Salat > Çöltepe > Bismil > Ulam > Bozdemir > Diyarbakır > Leylek > Ergani > Sallar > Maden > Gezin > Gölcük > Sivrice > Kürk > Uluova > Yolçatı > Şefkat > Baskil > Pınarlı > Kuşsarayı > Gemici > Fırat > Battalgazi > Malatya > Dilek > Yazıhan > Hekimhan > Akgedik > Akçamağara > Demiriz > Çetinkaya > Yenikangal > Candoğan > Bostankaya > Sivas > Kalın > Bedirli > Hanlı > Şarkışla > Yeniçubuk > Karaözü > Sarıoğlan > Kayseri > Boğazköprü > Himmetdede > Yenifakılı > Kanlıca > Karasenir > Sarıkent > Şefaatli > Caferli > Karaosman > Yerköy > Sekili > Çerikli > Balışıh > Kırıkkale > Irmak > Elmadağ > Kayaş > Ankara',
    'Ankara > Kayaş > Elmadağ > Irmak > Kırıkkale > Balışıh > Çerikli > Sekili > Yerköy > Karaosman > Caferli > Şefaatli > Sarıkent > Karasenir > Kanlıca > Yenifakılı > Himmetdede > Boğazköprü > Kayseri > Sarıoğlan > Karaözü > Yeniçubuk > Şarkışla > Hanlı > Bedirli > Kalın > Sivas > Bostankaya > Yenikangal > Çetinkaya > Demiriz > Akçamağara > Akgedik > Hekimhan > Yazıhan > Malatya > Battalgazi > Fırat > Gemici > Kuşsarayı > Pınarlı > Baskil > Şefkat > Yolçatı > Uluova > Kürk > Sivrice > Gölcük > Gezin > Maden > Sallar > Ergani > Diyarbakır > Bozdemir > Ulam > Bismil > Çöltepe > Salat > Batman > Yaylıca > Beşiri > Demirlikuyu > Kurtalan',),
  far('4 Eylül Mavi Treni',
    'Ankara > Kayaş > Elmadağ > Irmak > Kırıkkale > Çerikli > Yerköy > Şefaatli > Kanlıca > Yenifakılı > Himmetdede > Boğazköprü > Kayseri > Sarıoğlan > Karaözü > Yeniçubuk > Şarkışla > Hanlı > Bedirli > Sivas > Bostankaya > Yenikangal > Çetinkaya > Demiriz > Akçamağara > Akgedik > Hekimhan > Yazıhan > Malatya',
    'Malatya > Yazıhan > Hekimhan > Akgedik > Akçamağara > Demiriz > Çetinkaya > Yenikangal > Bostankaya > Sivas > Kalın > Bedirli > Hanlı > Şarkışla > Yeniçubuk > Karaözü > Sarıoğlan > Kayseri > Boğazköprü > Yenifakılı > Kanlıca > Şefaatli > Yerköy > Çerikli > Kırıkkale > Irmak > Elmadağ > Kayaş > Ankara',),
  far('İzmir Mavi Treni',
    'Ankara > Sincan > Polatlı > Beylikköprü > Biçer > Yunusemre > Beylikova > Alpu > Eskişehir > Alayunt > Kütahya > Tavşanlı > Balıköy > Dursunbey > Balıkesir > Savaştepe > Soma > Kırkağaç > Akhisar > Saruhanlı > Manisa > Muradiye > Emiralem > Menemen > Çiğli > Basmane',),
  far('Konya Mavi Treni',
    'Konya > Sarayönü > Kadınhan > Ilgın > Çavuşcugöl > Argıthan > Akşehir > Sultandağı > Çay > Afyon > Yıldırımkemal > Dumlupınar > Oturak > Banaz > Uşak > İnay > Eşme > Güneyköy > Türkmentepe > Konaklar > Alaşehir > Kavaklıdere > Salihli > Ahmetli > Urganlı > Turgutlu > Manisa > Muradiye > Emiralem > Menemen > Çiğli > Basmane',
    'Basmane > Çiğli > Menemen > Emiralem > Muradiye > Manisa > Turgutlu > Urganlı > Ahmetli > Salihli > Kavaklıdere > Alaşehir > Konaklar > Eşme > İnay > Uşak > Banaz > Oturak > Dumlupınar > Yıldırımkemal > Afyon > Çay > Sultandağı > Akşehir > Argıthan > Çavuşcugöl > Ilgın > Kadınhan > Sarayönü > Meydan > Konya',),
  far('Ege Ekspresi',
    'Basmane > Çiğli > Menemen > Emiralem > Muradiye > Horozköy > Manisa > Karaağaçlı > Saruhanlı > Hacırahmanlı > İshakçelebi > Kayışlar > Kapaklı > Akhisar > Sünnetçiler > Çobanhasan > Bakır > Kırkağaç > Soma > Savaştepe > Çalıköy > Soğucak > Çukurhüseyin > Balıkesir (Gökköy) > Balıkesir > Selimağa > Dursunbey > Balıköy > Tavşanlı > Kütahya > Alayunt > Sabuncupınar > Eskişehir',
    'Eskişehir > Sabuncupınar > Alayunt > Kütahya > Tavşanlı > Balıköy > Dursunbey > Balıkesir > Balıkesir (Gökköy) > Çukurhüseyin > Soğucak > Çalıköy > Savaştepe > Soma > Kırkağaç > Bakır > Çobanhasan > Sünnetçiler > Akhisar > Kapaklı > Kayışlar > İshakçelebi > Hacırahmanlı > Saruhanlı > Karaağaçlı > Manisa > Horozköy > Muradiye > Ayvacık > Emiralem > Menemen > Çiğli > Basmane',),
  far('Pamukkale Ekspresi',
    'Eskişehir > Sabuncupınar > Alayunt > Kütahya > Çöğürler > Değirmenözü > Döğer > İhsaniye > Gazlıgöl > Afyon > Tınaztepe > Kocatepe > Sandıklı > Ekinova > Karakuyu > Dinar > Sütlaç > Baraklı > Evciler > Dazkırı > Çardak > Bozkurt > Kaklık > Goncalı > Denizli',
    'Denizli > Kaklık > Bozkurt > Çardak > Dazkırı > Evciler > Baraklı > Sütlaç > Dinar > Karakuyu > Ekinova > Sandıklı > Tınaztepe > Afyon > Gazlıgöl > İhsaniye > Döğer > Değirmenözü > Çöğürler > Kütahya > Alayunt > Sabuncupınar > Eskişehir',),
  far('6 Eylül Ekspresi',
    'Basmane > Çiğli > Menemen > Emiralem > Ayvacık > Muradiye > Manisa > Karaağaçlı > Saruhanlı > Akhisar > Kırkağaç > Soma > Savaştepe > Soğucak > Balıkesir (Gökköy) > Balıkesir > Susurluk > Aksakal > Bandırma Gar > Bandırma Şehir',
    'Bandırma Şehir > Bandırma Gar > Aksakal > Susurluk > Balıkesir > Balıkesir (Gökköy) > Çukurhüseyin > Soğucak > Savaştepe > Soma > Kırkağaç > Akhisar > Saruhanlı > Karaağaçlı > Manisa > Muradiye > Emiralem > Menemen > Çiğli > Basmane',),
  far('17 Eylül Ekspresi',
    'Basmane > Çiğli > Menemen > Emiralem > Muradiye > Manisa > Karaağaçlı > Saruhanlı > Akhisar > Kırkağaç > Soma > Savaştepe > Soğucak > Çukurhüseyin > Balıkesir (Gökköy) > Balıkesir > Susurluk > Aksakal > Bandırma Gar > Bandırma Şehir',
    'Bandırma Şehir > Bandırma Gar > Aksakal > Susurluk > Balıkesir > Balıkesir (Gökköy) > Soğucak > Savaştepe > Soma > Kırkağaç > Akhisar > Saruhanlı > Karaağaçlı > Manisa > Muradiye > Emiralem > Menemen > Çiğli > Basmane',),
  far('Ankara Ekspresi',
    'Ankara > Sincan > Polatlı > Eskişehir > Bozüyük > Karaköy > Bilecik > Arifiye > İzmit > Gebze > Pendik > Bostancı > Söğütlüçeşme > Bakırköy > Halkalı',
    'Halkalı > Bakırköy > Söğütlüçeşme > Bostancı > Pendik > Gebze > İzmit > Arifiye > Bilecik > Bozüyük > Eskişehir > Polatlı > Sincan > Ankara',),
  far('Göller – Güller Ekspresi',
    'Isparta > Gümüşgün > Burdur > Keçiborlu > Karakuyu > Dinar > Sütlaç > Baraklı > Evciler > Dazkırı > Çardak > Bozkurt > Kaklık > Denizli > Goncalı > Sarayköy > Buharkent > Horsunlu > Kuyucak > Nazilli > Atça > Sultanhisar > Köşk > Aydın > İncirliova > Germencik > Ortaklar > Çamlık > Selçuk > Tepeköy > Torbalı > Menderes > Adnan Menderes Havalimanı > Gaziemir > Basmane',
    'Basmane > Gaziemir > Adnan Menderes Havalimanı > Menderes > Torbalı > Tepeköy > Selçuk > Çamlık > Ortaklar > Germencik > İncirliova > Aydın > Köşk > Sultanhisar > Atça > Nazilli > Kuyucak > Horsunlu > Buharkent > Sarayköy > Goncalı > Denizli > Kaklık > Bozkurt > Çardak > Dazkırı > Evciler > Baraklı > Sütlaç > Dinar > Karakuyu > Keçiborlu > Gümüşgün > Burdur > Isparta',
    'Basmane > Gaziemir > Adnan Menderes Havalimanı > Torbalı > Tepeköy > Selçuk > Çamlık > Ortaklar > Germencik > İncirliova > Aydın > Köşk > Sultanhisar > Atça > Nazilli > Kuyucak > Horsunlu > Buharkent > Sarayköy > Goncalı > Denizli > Kaklık > Bozkurt > Çardak > Dazkırı > Evciler > Baraklı > Sütlaç > Dinar > Karakuyu > Keçiborlu > Gümüşgün > Isparta',),
  far('İstanbul – Sofya Ekspresi', 'Halkalı > Çerkezköy > Edirne > Kapıkule > Sofia'),

  local(null, 'Uşak > İnay > Ahmetler > Eşme > Armutlu Durağı > Güneyköy > Davutlar Köyü > Türkmentepe > Konaklar > Ceber Kamara > Gümüşçay Durağı > Killik > Alaşehir > Akkeçili Durağı > Piyadeler > Kavaklıdere > Köseali > Yeşilkavak > Kabazlı > Gümüşçayı > Salihli > Sart > Yaraşlı > Ahmetli > Urganlı > Turgutlu > Çobanisa > Manisa > Horozköy > Muradiye > Emiralem > Menemen > Çiğli > Basmane'),
  local(null, 'Karabük > Bolkuş > Balıkısık > Kölemen > Yeşilyenice > Cebeciler > Ibrıcak > Çamlaraltı > Kayadibi > Gökçebey > Üçburgu > Bakacakkadı > Kayıkçılar > Ahatlı > Çaycuma > Akyamaç > Kiremithane > Havalimanı Durağı > Saltukova > Derecikören > Gökçeler > Sefercik > Filyos > Türkali > Göbü > Muslu > Kazköy > Işıkveren > Çatalağzı > Kilimli > İnağzı > Kapuz > Zonguldak'),
  local(null, 'Denizli > Goncalı > Sarayköy > Buharkent > Horsunlu > Pamukören > Kuyucak > Nazilli > İsabeyli > Atça > Sultanhisar > Karaali > Köşk > Umurlu > İmamköy > Aydın > İncirliova > Germencik > Neşetiye > Ortaklar > Çamlık > Selçuk > Tepeköy > Torbalı > Pancar > Menderes > Adnan Menderes Havalimanı > Gaziemir > Basmane'),
  local(null, 'Basmane > Gaziemir > Adnan Menderes Havalimanı > Menderes > Pancar > Torbalı > Tepeköy > Sağlık > Selçuk > Çamlık > Ortaklar > Neşetiye > Germencik > İncirliova > Aydın > İmamköy > Umurlu > Köşk > Sultanhisar > Atça > İsabeyli > Nazilli > Kuyucak > Pamukören > Horsunlu > Buharkent > Sarayköy > Goncalı > Denizli'),
  local(null, 'Basmane > Gaziemir > Adnan Menderes Havalimanı > Menderes > Pancar > Torbalı > Tepeköy > Sağlık > Selçuk > Çamlık > Ortaklar > Neşetiye > Germencik > İncirliova > Aydın > İmamköy > Umurlu > Köşk > Karaali > Sultanhisar > Atça > İsabeyli > Nazilli'),
  local(null, 'Söke > Sazlıköy > Ortaklar > Germencik > İncirliova > Aydın > Umurlu > Köşk > Karaali > Sultanhisar > Atça > İsabeyli > Nazilli > Kuyucak > Pamukören > Horsunlu > Buharkent > Sarayköy > Goncalı > Denizli'),
  local(null, 'Basmane > Gaziemir > Adnan Menderes Havalimanı > Menderes > Pancar > Torbalı > Yedi Eylül > Gürgür > Taşkesik > Arıkbaşı > Karpuzlu > Elifli > Furunlu > Bayındır > Bayındır MYO > Yakaköy > Çatal > Pınarlı Durağı > Derebaşı > Doyranlı > İlkkurşun > Beytiköy > Ödemiş Gar > Ödemiş Şehir'),
  local(null, 'Basmane > Gaziemir > Adnan Menderes Havalimanı > Menderes > Pancar > Torbalı > Yedi Eylül > Gürgür > Taşkesik > Arıkbaşı > Karpuzlu > Elifli > Furunlu > Bayındır > Bayındır MYO > Yakaköy > Çatal > Tire Toki > Fen Lisesi Durağı > Tire'),
  local(null, 'Elazığ > Yurt > Çağlar > Muratbağı > Palu > Beyhan > Arındık > Akbulut > Ekerek > Suveren > Hodan > Genç > Uyanık > Bozkanat > Oymapınar > Asmakaya > Yamanlar > Ulukaya > Yeniköşk > Kurt > Muş > Sıcaksu > Rahova > Tatvan'),
  local(null, 'Amasya > Özel İdare > Boğazköy > Saluca > Suluova > Ayaz > Borsa > Hacıbayram > Kömür İşletmeleri > Havza > Bekdiğin > Ladik > Kavak > Germiyan > Çukurbük > Çiftlik > Boğaziçi > Çelikalan > Meşelidüz > Samsun'),
  local(null, 'Divriği > Çiğdem > Dutluk > Burmahan > Kemaliye Çaltı > Adatepe > Bağıştaş > İliç > Atma > Güllübağ > Yahşiler > Çakşur > Eriç > Kemah > Alp > Cebesoy > Erzincan'),
  local(null, 'Sivas > Bostankaya > Ulaşşehir > Tecer > Yeni Karasar > Gürpınar > Candoğan > Yenikangal > Çetinkaya > Avşar > Güneş > Aşağı Güneş > Göçentaşı > Bahçeli > Cürek > Demirdağ > Divriği'),
  local(null, 'Balıkesir > Gündoğan > Nusrat > Mezitler > Kireç > Selimağa > Dursunbey > Piribeyler > Gökçedağ > Alöve > Balıköy > Tavşanlı > Aliköy > Kütahya'),
  local(null, 'Batman > Soğuksu > Sazlık > Salat > Çöltepe > Bismil > Seyithasan > Ambar > Ulam > Arzuoğlu > Uğur > Bozdemir > Diyarbakır'),
  local(null, 'Mithatpaşa > Arifiye > Sapanca > Büyükderbent YHT > Köseköy > Kırkikievler > İzmit > Derince YHT > Yarımca YHT > Hereke YHT > Diliskelesi YHT > Gebze'),
  local(null, 'Afyon > Gazlıgöl > İhsaniye > Döğer > Demirözü > Değirmenözü > Çöğürler > Alayunt Müselles > Kütahya > Alayunt > Sabuncupınar > Eskişehir'),
  local(null, 'Ankara > Sincan > Sazpınarı > Esenkent > Türkobası > Malıköy > Temelli > Poyraz > Yenidoğan Durağı > Polatlı'),
  local(null, 'Akyaka > Şahnalar > Tabur > Kurudere > Duraklı > Kars'),
  local(null, 'Eskişehir > Sabuncupınar > Uluköy > Alayunt > Kütahya > Tavşanlı'),
  local(null, 'Karaman > Arıkören > Çumra > Kaşınhan > Konya'),
  local(null, 'Sivas > Kalın > Yıldızeli > Sandal > Subaşı > Çizözü > Topulyurdu > Yeşilyurt > Kunduz > Artova > Yenice D > Gümüşyurt > Güzelbeyli > Zile > Turhal > Samurçay > Kızoğlu > Kızılca > Ovasaray > Kayabaşı > Amasya > Boğazköy > Suluova > Hacıbayram > Havza > Bekdiğin > Ladik > Kavak > Germiyan > Çukurbük > Çiftlik > Boğaziçi > Çelikalan > Meşelidüz > Samsun'),
  local(null, 'Sivas > Bostankaya > Yenikangal > Çetinkaya > Demiriz > Akçamağara > Hekimhan > Malatya'),
  local(null, 'Gaziantep > Mustafa Yavuz > Taşlıca > Nizip'),
  local(null, 'Halkalı > Ömerli > Çatalca > Kabakça > Kurfallı > Sinekli > Çerkezköy > Velimeşe > Çorlu > Muratlı > Kayabeyli > Lüleburgaz > Alpullu > Pehlivanköy > Uzunköprü'),
];

// Names in the lists that OpenStreetMap spells another way.
export const names = {
  Afyon: 'Ali Çetinkaya', Ilıca: 'Ilıca (Aziziye)', Karaali: 'Karaali Durağı', Suveren: 'Yeni Suveren', Kadınhan: 'Kadınhanı', 'Balıkesir (Gökköy)': 'Gökköy', 'Bandırma Gar': 'Bandırma', Menderes: 'Cumaovası',
  'Armutlu Durağı': 'Armutlu', 'Ceber Kamara': 'Caberkamara', 'Gümüşçay Durağı': 'Gümüşçay', 'Akkeçili Durağı': 'Akkeçili', 'Havalimanı Durağı': 'Havalimanı', 'Pınarlı Durağı': 'Pınarlı', 'Ödemiş Gar': 'Ödemiş', 'Kömür İşletmeleri': 'Çeltek Kömür İşl.',
  'Büyükderbent YHT': 'Büyük Derbent', 'Derince YHT': 'Derince', 'Yarımca YHT': 'Yarımca', 'Hereke YHT': 'Hereke', 'Diliskelesi YHT': 'Diliskelesi', Topulyurdu: 'Topulyurdu Durağı', 'Yenice D': 'Yenice',
};
// Names to show where OpenStreetMap's is unclear on its own.
export const shown = { 'Ilıca (Aziziye)': 'Ilıca', 'Ali Çetinkaya': 'Afyon Ali Çetinkaya', 'Karaali Durağı': 'Karaali', 'Topulyurdu Durağı': 'Topulyurdu', 'Ömerli Tren İstasyonu': 'Ömerli' };
// The Sofia train leaves the map at the border; only the place of its last stop matters.
export const abroad = { Sofia: { name: 'Sofia', point: [23.3211, 42.7122] } };
