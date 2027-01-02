// Reviewed 31 December 2026. Dated timetables, news and ticket pages in sources.json decide what runs.
// Each stop is [name, OpenStreetMap node] in timetable order. The intercity timetable gives only the end
// stations, so an intercity line shows the stops another source names, or its ends alone.
const stops = {
  'tehran-mashhad': [
    ['Tehran', 9876492676], ['Shahrud', 6010686096], ['Sabzevar', 6308427721], ['Neyshabur', 7156875660],
    ['Mashhad', 263264376],
  ],
  'tabriz-mashhad': [
    ['Tabriz', 13405746591], ['Ajabshir', 8424816786], ['Maragheh', 1997761041], ['Mianeh', 691708379],
    ['Zanjan', 691707839], ['Khorramdarreh', 691707435], ['Takestan', 691708334], ['Qazvin', 307983900],
    ['Karaj', 598847042], ['Tehran', 9876492676], ['Semnan', 7553161590], ['Damghan', 8364118919],
    ['Shahrud', 6010686096], ['Neqab', 4910706700], ['Neyshabur', 7156875660], ['Mashhad', 263264376],
  ],
  'tehran-khavaran': [['Tehran', 9876492676], ['Mianeh', 691708379], ['Khavaran (Tabriz)', 9894984314]],
  'tehran-urmia': [['Tehran', 9876492676], ['Urmia', 10888046205]],
  'tehran-van': [
    ['Tehran', 9876492676], ['Zanjan', 691707839], ['Tabriz', 13405746591], ['Salmas', 693386224], ['Razi', 693436974],
  ],
  'tehran-ardabil': [
    ['Tehran', 9876492676], ['Karaj', 598847042], ['Qazvin', 307983900], ['Zanjan', 691707839],
    ['Mianeh', 691708379], ['Ardabil', 11640585567],
  ],
  'rasht-mashhad': [['Rasht', 7787801741], ['Mashhad', 263264376]],
  'tehran-gorgan': [
    ['Tehran', 9876492676], ['Varamin', 1380788514], ['Pishva', 6042697654], ['Garmsar', 304822907],
    ['Zarrin Dasht', 13389112463], ['Firuzkuh', 684207587], ['Pol-e Sefid', 684209769], ['Zirab', 684207872],
    ['Shirgah', 1346791484], ['Qaemshahr', 5164517834], ['Sari', 8411400129], ['Neka', 684205488],
    ['Behshahr', 684206279], ['Bandar Gaz', 684207459], ['Bandar Torkaman', 684209169], ['Gorgan', 684206552],
  ],
  'sari-mashhad': [['Sari', 8411400129], ['Mashhad', 263264376]],
  'tehran-khorramshahr': [
    ['Tehran', 9876492676], ['Qom', 8914569123], ['Arak', 703788133], ['Shazand', 4905313748],
    ['Dorud', 2532589204], ['Andimeshk', 5928694731], ['Ahvaz', 3592924592], ['Khorramshahr', 695272576],
  ],
  'kermanshah-mashhad': [
    ['Kermanshah', 5340490475], ['Firuzan', 5350707205], ['Malayer', 4954213554], ['Arak', 703788133],
    ['Qom', 8914569123], ['Tehran', 9876492676], ['Semnan', 7553161590], ['Shahrud', 6010686096],
    ['Neqab', 4910706700], ['Neyshabur', 7156875660], ['Mashhad', 263264376],
  ],
  'hamadan-mashhad': [
    ['Hamadan', 6356682012], ['Saveh', 5060941284], ['Tehran', 9876492676], ['Semnan', 7553161590],
    ['Shahrud', 6010686096], ['Neqab', 4910706700], ['Neyshabur', 7156875660], ['Mashhad', 263264376],
  ],
  'sanandaj-mashhad': [
    ['Sanandaj', 13369900217], ['Hamadan', 6356682012], ['Tehran', 9876492676], ['Mashhad', 263264376],
  ],
  'tehran-shiraz': [
    ['Tehran', 9876492676], ['Mohammadiyeh', 6431487584], ['Kashan', 6464387616], ['Badrud', 679963164],
    ['Sistan', 7786409671], ['Shahreza', 5866216454], ['Abadeh', 6141956254], ['Eqlid', 2611140551],
    ['Safashahr', 1992216155], ['Saadatshahr', 1951308461], ['Marvdasht', 6011834918], ['Shiraz', 828648333],
  ],
  'shiraz-mashhad': [
    ['Shiraz', 828648333], ['Marvdasht', 6011834918], ['Saadatshahr', 1951308461], ['Safashahr', 1992216155],
    ['Eqlid', 2611140551], ['Abadeh', 6141956254], ['Shahreza', 5866216454], ['Sistan', 7786409671],
    ['Harand', 7786409736], ['Varzaneh', 7786409742], ['Ardakan', 6431443461], ['Tabas', 7786409746],
    ['Boshruyeh', 10861746626], ['Bajestan', 6385222135], ['Torbat-e Heydariyeh', 7786409749], ['Mashhad', 263264376],
  ],
  'isfahan-mashhad': [
    ['Isfahan', 5481960609], ['Sistan', 7786409671], ['Harand', 7786409736], ['Varzaneh', 7786409742],
    ['Tabas', 7786409746], ['Torbat-e Heydariyeh', 7786409749], ['Mashhad', 263264376],
  ],
  'isfahan-bandar-abbas': [['Isfahan', 5481960609], ['Bandar Abbas', 291583885]],
  'tehran-bandar-abbas': [
    ['Tehran', 9876492676], ['Mohammadiyeh', 6431487584], ['Kashan', 6464387616], ['Badrud', 679963164],
    ['Zavareh', 5922896636], ['Nain', 3429776934], ['Ardakan', 6431443461], ['Meybod', 6764719075],
    ['Yazd', 6360170938], ['Bafq', 1463887002], ['Sirjan', 679961467], ['Fin', 9259885659], ['Bandar Abbas', 291583885],
  ],
  'tehran-kerman': [
    ['Tehran', 9876492676], ['Mohammadiyeh', 6431487584], ['Kashan', 6464387616], ['Zavareh', 5922896636],
    ['Nain', 3429776934], ['Ardakan', 6431443461], ['Meybod', 6764719075], ['Yazd', 6360170938],
    ['Bafq', 1463887002], ['Zarand', 6007553193], ['Kerman', 4278603969],
  ],
  'tehran-zahedan': [['Tehran', 9876492676], ['Zahedan', 10973642626]],
  'kerman-mashhad': [['Kerman', 4278603969], ['Mashhad', 263264376]],
  'bandar-abbas-mashhad': [['Bandar Abbas', 291583885], ['Mashhad', 263264376]],
  'tehran-tabas': [
    ['Tehran', 9876492676], ['Varamin', 1380788514], ['Garmsar', 304822907], ['Semnan', 7553161590],
    ['Damghan', 8364118919], ['Shahrud', 6010686096], ['Jajarm', 8375084826], ['Azadvar', 8375084785],
    ['Neqab', 4910706700], ['Sabzevar', 6308427721], ['Neyshabur', 7156875660], ['Kashmar', 8165139292],
    ['Torbat-e Heydariyeh', 7786409749], ['Bajestan', 6385222135], ['Boshruyeh', 10861746626], ['Tabas', 7786409746],
  ],
  'tehran-khaf': [['Tehran', 9876492676], ['Khaf', 11356535334]],
  'parand': [
    ['Tehran', 9876492676], ['Tappeh Sefid', 6066000806], ['Eslamshahr', 3428590713], ['Nasimshahr', 4814259225],
    ['Golestan', 8384452462], ['Nasirshahr', 4814259121], ['Robat Karim', 8407721107], ['Parand', 8407713678],
  ],
  'emamzadeh': [
    ['Tehran', 9876492676], ['Rey', 8425526448], ['Varamin', 1380788514], ['Pishva', 6042697654],
    ['Emamzadeh', 13393175094],
  ],
  'garmsar': [
    ['Tehran', 9876492676], ['Rey', 8425526448], ['Varamin', 1380788514], ['Pishva', 6042697654], ['Garmsar', 304822907],
  ],
  'takestan': [
    ['Tehran', 9876492676], ['Shahr-e Qods', 4901552678], ['Karaj', 598847042], ['Hashtgerd', 8408627302],
    ['Abyek', 4902598622], ['Qazvin', 307983900], ['Takestan', 691708334],
  ],
  'qom': [['Tehran', 9876492676], ['Qom', 8914569123]],
  'jamkaran': [
    ['Tehran', 9876492676], ['Tappeh Sefid', 6066000806], ['Eslamshahr', 3428590713], ['Mohammadiyeh', 6431487584],
    ['Jamkaran', 6431497675],
  ],
  'firuzkuh': [
    ['Tehran', 9876492676], ['Rey', 8425526448], ['Varamin', 1380788514], ['Pishva', 6042697654],
    ['Abardezh', 8425526421], ['Garmsar', 304822907], ['Bonkuh', 684209122], ['Kabutar Darreh', 13389112422],
    ['Simin Dasht', 684207694], ['Zarrin Dasht', 13389112463], ['Mahabad', 13389112467], ['Firuzkuh', 684207587],
  ],
  'pol-e-sefid': [
    ['Gorgan', 684206552], ['Sabz Dasht', 3426301005], ['Bandar Torkaman', 684209169], ['Bandar Gaz', 684207459],
    ['Galugah', 684209279], ['Tirtash', 684208967], ['Behshahr', 684206279], ['Rostamkola', 684207133],
    ['Neka', 684205488], ['Shahid Nobakht', 684207291], ['Sari', 8411400129], ['Guni Bafi', 6831473485],
    ['Qaemshahr', 5164517834], ['Shirgah', 1346791484], ['Zirab', 684207872], ['Pol-e Sefid', 684209769],
  ],
  'andimeshk-ahvaz': [
    ['Andimeshk', 5928694731], ['Sabzab', 8568576454], ['Shush', 3979198995], ['Haft Tappeh', 695272412],
    ['Mian Ab', 695272203], ['Ahu Dasht', 695272085], ['Bamdezh', 695272523], ['Khavar', 4020043515],
    ['Nezamiyeh', 695272314], ['Ahvaz', 3592924592],
  ],
  'andimeshk-dorud': [
    ['Andimeshk', 5928694731], ['Dokuheh', 703775653], ['Gol Mahak', 703775751], ['Balarud', 8568609363],
    ['Mazu', 5072947444], ['Shahbazan', 703775997], ['Taleh Zang', 703776358], ['Tang-e Panj', 703774997],
    ['Tang-e Haft', 703776060], ['Keshvar', 703775750], ['Chamsangar', 703775015], ['Sepid Dasht', 1896328824],
    ['Bisheh', 703776188], ['Qarun', 1896111155], ['Dorud', 2532589204],
  ],
  'khorramshahr-ahvaz': [
    ['Khorramshahr', 695272576], ['Hoseyniyeh', 5571190060], ['Hamid', 695272568], ['Qods', 695272358],
    ['Ahvaz', 3592924592],
  ],
  'karun-mahshahr': [
    ['Karun', 703746660], ['Miandasht', 703746531], ['Khosravi', 703746658], ['Gorgor 5', 703746101],
    ['Sarbandar', 703746354], ['Mahshahr', 5310548154],
  ],
  'tabriz-jolfa': [
    ['Tabriz', 13405746591], ['Sahlan', 693258450], ['Sufian', 8075174695], ['Payam', 5978908229],
    ['Marand', 181314668], ['Harzand', 181315142], ['Gargar', 693323965], ['Jolfa', 693323915],
  ],
  'tabriz-university': [['Tabriz', 13405750504], ['Shahid Madani University', 8422396432]],
  'mashhad-sarakhs': [
    ['Mashhad', 263264376], ['Salam', 11143616908], ['Shahid Motahhari', 8411403094], ['Azadegan', 8411423084],
    ['Makhtumqoli', 3502553068], ['Marzdaran', 8411484085], ['Robat-e Sharaf', 8411528194],
    ['Gonbadli', 914517499], ['Sarakhs', 8412278740],
  ],
  'zahedan-khash': [['Zahedan', 10973642626], ['Khash', 10151261403]],
  'tehran-1': [
    ['Kahrizak', 2169298472], ['Haram-e Motahar-e Imam Khomeini', 11281419801], ['Shahed – Bagher Shahr', 660631367],
    ['Palayeshgah', 2169292190], ['Shahr-e Rey', 4452299882], ['Javanmard-e Ghassab', 3691093697],
    ['Ali Abad', 660633348], ['Shahid Bokharaei', 660635266], ['Payaneh Jonoub', 660636159], ['Shoush', 660637545],
    ['Meydan-e Mohammadiyeh', 660640714], ['Khayyam', 660640664], ['Panzdah-e Khordad', 3548939496],
    ['Emam Khomeini', 2169380710], ['Sa\'di', 660623347], ['Darvazeh Dowlat', 660623588],
    ['Ayatollah Taleghani', 660623849], ['Shohada-ye Haftom-e Tir', 5190423567], ['Shahid Mofatteh', 660624203],
    ['Shahid Beheshti', 5188238057], ['Mosalla-ye Emam Khomeini', 26751498], ['Shahid Hemmat', 12457390956],
    ['Shahid Haghani', 660658298], ['Mirdamad', 2169380721], ['Doctor Shari\'ati', 2169380705],
    ['Gholhak', 12457390955], ['Shahid Sadr', 14123565436], ['Gheytariyeh', 2169380696], ['Tajrish', 2152781392],
  ],
  'tehran-1-airport': [
    ['Shahed – Bagher Shahr', 5162855460], ['Shahr-e Aftab', 5003695296], ['Imam Khomeini Airport', 2367114843],
    ['Shahr-e Parand', 11271470415],
  ],
  'tehran-2': [
    ['Sadeghiyeh', 4453643066], ['Tarasht', 2120217849], ['Daneshgah-e Sharif', 864404756], ['Shademan', 5183625749],
    ['Shahid Navvab-e Safavi', 4452329924], ['Meydan-e Horr', 654082162], ['Daneshgah-e Emam Ali', 3778792864],
    ['Hassan Abad', 3691224155], ['Emam Khomeini', 5186262280], ['Mellat', 659784460], ['Baharestan', 659782107],
    ['Darvazeh Shemiran', 660627035], ['Emam Hossein', 660628277], ['Shahid Madani', 660628303],
    ['Sabalan', 660628364], ['Fadak', 3080821096], ['Janbazan', 4674995987], ['Sarsabz', 660628705],
    ['Daneshgah-e Elm-o San\'at', 660628852], ['Shahidan-e Bagheri', 14068031505], ['Tehranpars', 660628921],
    ['Farhangsara', 2169691367],
  ],
  'tehran-3': [
    ['Ghaem', 3778861797], ['Shahid Mahallati', 3778861792], ['Aghdasiyeh', 3778861791], ['Nobonyad', 3778861790],
    ['Hossein Abad', 3778861789], ['Meydan-e Heravi', 12457390951], ['Shahid Zeyn-e-ddin', 4453205974],
    ['Khajeh Abdollah-e Ansari', 14072135589], ['Shahid Sayyad-e Shirazi', 3778861786],
    ['Shahid Ghodousi', 12457390952], ['Sohrevardi', 14071134416], ['Shahid Beheshti', 5188238058],
    ['Mirza-ye Shirazi', 2831259303], ['Meydan-e Jahad', 2831259315], ['Meydan-e Hazrat-e Vali-e Asr', 10760685494],
    ['Teatr-e Shahr', 2169732979], ['Moniriyeh', 3649760926], ['Mahdiyeh', 4453224428], ['Rahahan', 12457390950],
    ['Javadiyeh', 3641204693], ['Zamzam', 5190555599], ['Shahrak-e Shariati', 3649760928], ['Abdol Abad', 4453604919],
    ['Ne\'mat Abad', 4453614390], ['Azadegan', 3649760925],
  ],
  'tehran-4': [
    ['Allameh Ja\'fari', 10860300370], ['Eram-e Sabz', 5161529740], ['Shahrak-e Ekbatan', 2169732956],
    ['Bimeh', 3930789262], ['Meydan-e Azadi', 2169732950], ['Ostad Moein', 2169732984],
    ['Doctor Habibollah', 4558309639], ['Shademan', 654081655], ['Towhid', 4452444057],
    ['Meydan-e Enghelab-e Eslami', 2169732952], ['Teatr-e Shahr', 5162910434], ['Ferdowsi', 660624968],
    ['Darvazeh Dowlat', 5188247276], ['Darvazeh Shemiran', 5188341404], ['Meydan-e Shohada', 6438071583],
    ['Ebn-e Sina', 14075125226], ['Pirouzi', 4544628125], ['Nabard', 2169732969], ['Nirou Havayi', 2169732980],
    ['Shahid Kolahdouz', 4553519985],
  ],
  'tehran-4-mehrabad': [
    ['Bimeh', 11417054145], ['Mehrabad Airport Terminals 1 & 2', 3930792665],
    ['Mehrabad Airport Terminals 4 & 6', 3930792260],
  ],
  'tehran-5': [
    ['Shahid Qasem Soleimani', 7954477623], ['Shahid Fakhrizadeh', 11737927452], ['Golshahr', 234515534],
    ['Mohammad Shahr', 4219347504], ['Karaj', 14066056332], ['Atmosfer', 234514733], ['Garmdarreh', 315075904],
    ['Vardavard', 234513683], ['Iran Khodro', 28972987], ['Chitgar', 5604727121], ['Varzeshgah-e Azadi', 5604726884],
    ['Eram-e Sabz', 5604726870], ['Sadeghiyeh', 14058433945],
  ],
  'tehran-6': [
    ['Shahid Arman Aliverdi', 3853324357], ['Shohada-ye Kan', 10761286147], ['Shahran', 3853324358],
    ['Shahr-e Ziba', 11263536540], ['Ayatollah Kashani', 3815456860], ['Shahid Sattari', 10235224668],
    ['Shahid Ashrafi Esfahani', 3815456838], ['Yadegar-e Emam', 3815456823], ['Marzdaran', 3815456820],
    ['Shahrak-e Azmayesh', 3815456806], ['Daneshgah-e Tarbiat Modarres', 3784648882], ['Kargar', 3853324374],
    ['Boostan-e Laleh', 3853324397], ['Meydan-e Hazrat-e Vali-e Asr', 3853324399], ['Maryam-e Moghaddas', 3853324412],
    ['Shohada-ye Haftom-e Tir', 3815456757], ['Bahar Shiraz', 10759924012], ['Sarbaz-e Vatan', 13426509301],
    ['Emam Hossein', 13426743991], ['Meydan-e Shohada', 660627594], ['Amir Kabir', 3815454729],
    ['Meydan-e Khorasan', 3815454724], ['Shahid Rezaei', 9149513247], ['Be\'sat', 5930756414],
    ['Kiyan Shahr', 3853324444], ['Shohada-ye Dowlat Abad', 3815454692],
  ],
  'tehran-7': [
    ['Meydan-e Ketab', 3784648857], ['Shahid Dadman', 10746895094], ['Meydan-e San\'at', 3784648885],
    ['Borj-e Milad-e Tehran', 3784648884], ['Boostan-e Goftegou', 3784648883],
    ['Daneshgah-e Tarbiat Modarres', 5190423569], ['Modafean-e Salamat', 10126282787], ['Towhid', 9360432983],
    ['Shahid Navvab-e Safavi', 3784648880], ['Roudaki', 3784648879], ['Komeyl', 3784648769], ['Beryanak', 4981028494],
    ['Helal Ahmar', 14075125224], ['Mahdiyeh', 3784648877], ['Meydan-e Mohammadiyeh', 5193453622],
    ['Mowlavi', 3784648875], ['Meydan-e Ghiyam', 3784645934], ['Shohada-ye Hefdah-e Shahrivar', 9817359618],
    ['Chehel Tan-e Doulab', 3784645922], ['Ahang', 3784648871], ['Basij', 3784648870],
    ['Varzeshgah-e Takhti', 3784648869],
  ],
  'mashhad-1': [
    ['Vakilabad', 287251086], ['Kuhestan Park', 5848352264], ['Exhibition', 5848352261],
    ['Eghbal Lahuri', 5848352260], ['Sayyad Shirazi', 5848352259], ['Sadaf', 5848352258], ['Haft-e Tir', 5848352280],
    ['Danesh Amouz', 5848352283], ['Seyyed Razi', 5848352257], ['Kowsar', 5848352253], ['Mellat Park', 5848352252],
    ['Azadi', 5848352236], ['Khayyam', 5848782907], ['Felestin', 5848782897], ['Taleghani', 5849418890],
    ['Ghaem', 5849418884], ['Shariati', 5849418877], ['Imam Khomeini', 5849418875], ['Basij', 5849418872],
    ['Hefdah-e Shahrivar', 5849418871], ['Parvin-e Etessami', 5849418870], ['Ghadir', 626965817],
    ['Bustan-e Reyhaneh', 3872397257], ['Airport', 3872397458],
  ],
  'mashhad-2': [
    ['Tabarsi', 3808291107], ['Velayat', 1229578079], ['Fajr', 1229578059], ['Nabovvat', 1229578063],
    ['Mofatteh', 1245398735], ['Raah Ahan', 1229578065], ['Shohada', 1229578080], ['Sa\'di', 1229578075],
    ['Shariati', 5162991969], ['Alandasht', 1229578067], ['Kouh Sangi', 3808279928], ['Shahid Kaveh', 1229578061],
    ['Shahid Fakouri', 3808279927],
  ],
  'mashhad-3': [
    ['Shohada', 3867928459], ['Bab Ol-Javad', 2810462314], ['Basij', 667355736], ['Imam Reza', 2810462167],
  ],
  'karaj-2': [
    ['45 Metri-ye Golshahr', 3805138138], ['Rajaei Shahr', 3804874657], ['Ayatollah Taleghani', 14534420478],
    ['Shahid Soltani', 3804874586],
  ],
  'isfahan-1': [
    ['Qods', 3690028835], ['Baharestan', 3787736361], ['Golestan', 3787736360], ['Shahid Mofatteh', 3690028848],
    ['Shahid Alikhani', 3690028850], ['Jaber', 3787736362], ['Kaveh', 3787736364], ['Shahid Chamran', 3787736365],
    ['Shahid Bahonar', 3787736366], ['Shohada', 3690028870], ['Takhti', 4020260397], ['Imam Hossein', 4769272241],
    ['Enghelab', 4020260297], ['Sie-o Se pol', 4020260791], ['Shari\'ati', 4020260298], ['Azadi', 7104501371],
    ['Daneshgah', 4020260594], ['Kargar', 4020260595], ['Kooye Emam', 4020260592],
    ['Defa-e Moghaddas (Soffeh)', 4023936989],
  ],
  'tabriz-1': [
    ['El Goli', 5160940294], ['Sahand', 5160940289], ['Emam Reza', 3717361636], ['Khayyam', 3717361658],
    ['29 Bahman', 5160940301], ['Ostad Shahriar', 5160940298], ['Daneshgah', 3717346468], ['Abresan', 3717346499],
    ['Meydan-e Ghotb', 3717346508], ['Mansour–Beheshti Intersection', 5188802230], ['Meydan-e Saat', 3717346529],
    ['Meydan-e Kohan', 7723664236], ['Ghongha', 7723664242], ['Gazeran', 7723664249], ['Laleh', 7723664268],
    ['Meydan-e Emam Hossein', 7723664270], ['Shahid Bakeri', 7723664282], ['Noor', 7723701692],
  ],
  'shiraz-1': [
    ['Ehsan', 815622281], ['Doctor Shari\'ati', 815622276], ['Mirza-ye Shirazi', 815622271], ['Shahed', 815622239],
    ['Qasr Dasht', 815613519], ['Shahid Motahhari', 314366213], ['Shahid Avini', 5014863146], ['Namazi', 3890672475],
    ['Emam Hossein', 3893392082], ['Zandiyeh', 3890683367], ['Vakil-Al-Roaya', 3890672464], ['Valiasr', 306435246],
    ['Shahid Kaveh', 306435241], ['Fazilat', 306435240], ['Razi', 5936862196], ['Ghadir', 306435238],
    ['Janbazan', 306434175], ['Forsat Shirazi', 306434174], ['Shahid Doran', 306434173],
    ['Shahid Dastgheib', 306435235],
  ],
  'shiraz-2': [
    ['Ghahramanan', 3893392193], ['Shohada-ye Adel Abad', 3893392189], ['Dowlat', 3893392274], ['Rahmat', 3893392187],
    ['Basij', 13196660856], ['Esteqlal', 3893392084], ['Emam Hossein', 11001703269],
  ],
};

// The main cities have established Chinese and Japanese names. Other stations keep their Latin names.
export const cityNames = [
  ['Tehran', '德黑兰', 'テヘラン'], ['Mashhad', '马什哈德', 'マシュハド'], ['Tabriz', '大不里士', 'タブリーズ'],
  ['Isfahan', '伊斯法罕', 'イスファハーン'], ['Shiraz', '设拉子', 'シーラーズ'], ['Qom', '库姆', 'ゴム'],
  ['Karaj', '卡拉季', 'キャラジ'], ['Ahvaz', '阿瓦士', 'アフヴァーズ'], ['Kermanshah', '克尔曼沙赫', 'ケルマーンシャー'],
  ['Urmia', '乌尔米耶', 'ウルミア'], ['Rasht', '拉什特', 'ラシュト'], ['Zahedan', '扎黑丹', 'ザーヘダーン'],
  ['Hamadan', '哈马丹', 'ハマダーン'], ['Kerman', '克尔曼', 'ケルマーン'], ['Yazd', '亚兹德', 'ヤズド'],
  ['Ardabil', '阿尔达比勒', 'アルダビール'], ['Bandar Abbas', '阿巴斯港', 'バンダレ・アッバース'],
  ['Arak', '阿拉克', 'アラーク'], ['Zanjan', '赞詹', 'ザンジャーン'], ['Sanandaj', '萨南达季', 'サナンダジュ'],
  ['Qazvin', '加兹温', 'ガズヴィーン'], ['Khorramshahr', '霍拉姆沙赫尔', 'ホッラムシャフル'],
  ['Gorgan', '戈尔甘', 'ゴルガーン'], ['Sari', '萨里', 'サーリー'], ['Kashan', '卡尚', 'カーシャーン'],
  ['Semnan', '塞姆南', 'セムナーン'], ['Shahrud', '沙赫鲁德', 'シャールード'], ['Neyshabur', '内沙布尔', 'ニーシャーブール'],
  ['Sabzevar', '萨卜泽瓦尔', 'サブゼヴァール'], ['Maragheh', '马拉盖', 'マラーゲ'], ['Tabas', '塔巴斯', 'タバス'],
];

const long = ['icr', 'intercity'], local = ['cr', 'commuter'];
const raja = 'Raja and other operators', rai = 'Islamic Republic of Iran Railways';
const express = ['Intercity train', '城际列车', '都市間列車'], suburban = ['Local train', '区域列车', '地域列車'];
const commuter = ['Tehran commuter train', '德黑兰通勤列车', 'テヘラン近郊列車'];
const metro = (en, zh, ja) => n => [en + ' Line ' + n, zh + n + '号线', ja + n + '号線'];
const lines = { tehran: metro('Tehran Metro', '德黑兰地铁', 'テヘラン地下鉄'), mashhad: metro('Mashhad Metro', '马什哈德地铁', 'マシュハド地下鉄'),
  karaj: metro('Karaj Metro', '卡拉季地铁', 'キャラジ地下鉄'), isfahan: metro('Isfahan Metro', '伊斯法罕地铁', 'イスファハーン地下鉄'),
  tabriz: metro('Tabriz Metro', '大不里士地铁', 'タブリーズ地下鉄'), shiraz: metro('Shiraz Metro', '设拉子地铁', 'シーラーズ地下鉄') };
const companies = { tehran: 'Tehran Metro', mashhad: 'Mashhad Urban Railway', karaj: 'Karaj Urban Railway',
  isfahan: 'Isfahan Metro', tabriz: 'Tabriz Urban Railway', shiraz: 'Shiraz Urban Railway' };

// Evidence for each main-line service. Metro lines use the row named after their city.
const evidenceOf = {
  'tehran-mashhad': 'intercity', 'tabriz-mashhad': 'intercity', 'tehran-khavaran': 'intercity',
  'tehran-urmia': 'intercity', 'tehran-van': 'van', 'tehran-ardabil': 'ardabil', 'rasht-mashhad': 'intercity',
  'tehran-gorgan': 'gorgan', 'sari-mashhad': 'intercity', 'tehran-khorramshahr': 'bonrail',
  'kermanshah-mashhad': 'malayer', 'hamadan-mashhad': 'intercity', 'sanandaj-mashhad': 'sanandaj',
  'tehran-shiraz': 'intercity', 'shiraz-mashhad': 'intercity', 'isfahan-mashhad': 'isfahan',
  'isfahan-bandar-abbas': 'intercity', 'tehran-bandar-abbas': 'bandar-abbas', 'tehran-kerman': 'kerman',
  'tehran-zahedan': 'intercity', 'kerman-mashhad': 'bonrail', 'bandar-abbas-mashhad': 'mashhad-trains',
  'tehran-tabas': 'tabas', 'tehran-khaf': 'intercity',
  parand: 'tehran-suburban', emamzadeh: 'tehran-suburban', garmsar: 'tehran-suburban', takestan: 'tehran-suburban',
  qom: 'tehran-suburban', jamkaran: 'tehran-suburban', firuzkuh: 'tehran-suburban', 'pol-e-sefid': 'north',
  'andimeshk-ahvaz': 'south', 'andimeshk-dorud': 'south', 'khorramshahr-ahvaz': 'south', 'karun-mahshahr': 'south',
  'tabriz-jolfa': 'azerbaijan', 'tabriz-university': 'university', 'mashhad-sarakhs': 'khorasan', 'zahedan-khash': 'southeast',
};
const tehranArea = new Set(['parand', 'emamzadeh', 'garmsar', 'takestan', 'qom', 'jamkaran', 'firuzkuh']);

const translated = (name, i) => i ? cityNames.find(row => row[0] === name)?.[i] ?? name : name;
export const patterns = Object.entries(stops).map(([id, list]) => {
  const [city, number] = id.split('-');
  const main = evidenceOf[id], [layer, mode] = !main ? [city, 'metro'] : tehranArea.has(id)
    || ['north', 'south', 'azerbaijan', 'university', 'khorasan', 'southeast'].includes(main) ? local : long;
  const title = !main ? lines[city](number) : tehranArea.has(id) ? commuter : layer === 'cr' ? suburban : express;
  const ends = [list[0][0], id === 'tehran-van' ? 'Van' : list.at(-1)[0]];
  const names = title.map((name, i) => name + ' · ' + ends.map(end => translated(end, i)).join(' – '));
  return { id, lineId: id, name: names[0], names, layer, mode, operator: main ? layer === 'cr' ? rai : raja : companies[city],
    evidenceId: main ?? 'metro-' + city, inventoryIds: [id], stops: list };
});

// Trains in the timetables that run entirely over lines drawn here, so they are not drawn again.
export const alsoRunning = ['Tehran – Ahvaz', 'Tehran – Yazd', 'Tehran – Tabriz', 'Tehran – Zanjan', 'Tehran – Mianeh',
  'Tehran – Maragheh', 'Tehran – Sari', 'Qom – Tabriz', 'Ahvaz – Mashhad', 'Arak – Mashhad', 'Malayer – Mashhad',
  'Qom – Mashhad', 'Kashan – Mashhad', 'Semnan – Mashhad', 'Garmsar – Mashhad', 'Varamin – Mashhad', 'Karaj – Mashhad',
  'Qazvin – Mashhad', 'Zanjan – Mashhad', 'Urmia – Mashhad', 'Ardabil – Mashhad', 'Khavaran (Tabriz) – Mashhad',
  'Abadeh – Mashhad', 'Yazd – Mashhad', 'Tabas – Mashhad'];

// Kept off the map, and why. "Missing" lines may be running but could not be confirmed, so the map is a preview.
const unconfirmed = 'Sold on ticket sites, but not in the winter timetable that was checked.';
const omitted = [
  ['tehran-isfahan', 'Tehran – Isfahan', 'isfahan-tickets', unconfirmed],
  ['tehran-rasht', 'Tehran – Rasht', 'rasht-tickets', unconfirmed],
];
const excluded = [
  ['herat', 'Mashhad – Herat', 'herat', 'Announced for January 2027. No sign that it has run.'],
  ['tabriz-metro-2', 'Tabriz Metro Line 2', 'metro-tabriz', 'Under construction.'],
  ['qom-metro', 'Qom Metro and monorail', 'metro-other', 'Not open.'],
  ['ahvaz-metro', 'Ahvaz Metro', 'metro-other', 'Not open.'],
  ['ahvaz-railbus', 'Ahvaz city railbus', 'osm', 'Mapped in OpenStreetMap, but no current timetable was found.'],
  ['mashhad-3-rest', 'Mashhad Metro Line 3, other stations', 'metro-mashhad', 'Not open.'],
  ['karaj-2-rest', 'Karaj Metro Line 2, other stations', 'metro-karaj', 'Not confirmed as open.'],
];
export const inventory = [
  ...patterns.map(({ id, name, evidenceId }) => ({ id, kind: 'corridor', name, status: 'open', evidenceId })),
  ...omitted.map(([id, name, evidenceId, reason]) => ({ id, kind: 'corridor', name, status: 'missing', evidenceId, reason })),
  ...excluded.map(([id, name, evidenceId, reason]) => ({ id, kind: 'corridor', name, status: 'excluded', evidenceId, reason })),
];

// Track lengths in kilometres when the map was reviewed. They catch later detours; they are not
// operator figures.
export const expectedKm = {
  'tehran-mashhad': 921.4, 'tabriz-mashhad': 1656.9, 'tehran-khavaran': 612.3, 'tehran-urmia': 789.1,
  'tehran-van': 956.8, 'tehran-ardabil': 633.3, 'rasht-mashhad': 1247.1, 'tehran-gorgan': 495.6,
  'sari-mashhad': 1046.7, 'tehran-khorramshahr': 922.3, 'kermanshah-mashhad': 1509.6, 'hamadan-mashhad': 1224,
  'sanandaj-mashhad': 1375.6, 'tehran-shiraz': 1021.6, 'shiraz-mashhad': 1707, 'isfahan-mashhad': 1184.7,
  'isfahan-bandar-abbas': 1016.4, 'tehran-bandar-abbas': 1333.1, 'tehran-kerman': 954.5,
  'tehran-zahedan': 1510.6, 'kerman-mashhad': 1098.2, 'bandar-abbas-mashhad': 1476.8, 'tehran-tabas': 1271,
  'tehran-khaf': 1058.3, parand: 47.4, emamzadeh: 54.6, garmsar: 114, takestan: 177.9, qom: 164.9,
  jamkaran: 159.7, firuzkuh: 202.2, 'pol-e-sefid': 209.9, 'andimeshk-ahvaz': 141.4, 'andimeshk-dorud': 207.7,
  'khorramshahr-ahvaz': 120.7, 'karun-mahshahr': 106.7, 'tabriz-jolfa': 146, 'tabriz-university': 45.2,
  'mashhad-sarakhs': 188.7, 'zahedan-khash': 188.1, 'tehran-1': 36.4, 'tehran-1-airport': 49.7,
  'tehran-2': 23.5, 'tehran-3': 31.6, 'tehran-4': 21.6, 'tehran-4-mehrabad': 1.5, 'tehran-5': 64.9,
  'tehran-6': 31.2, 'tehran-7': 25.6, 'mashhad-1': 23.8, 'mashhad-2': 13.8, 'mashhad-3': 4.8, 'karaj-2': 9.4,
  'isfahan-1': 20.2, 'tabriz-1': 16.1, 'shiraz-1': 22.6, 'shiraz-2': 7.4,
};

export const rules = { stopToleranceMetres: 150, exceptions: {
  'sanandaj-mashhad': { evidence: 'Hamadan station is on a short branch, so the train enters and leaves the same way',
    reverseAtStopIds: ['6356682012'] },
} };
