# Síkalapok tervezése

Interaktív tananyag a BME Építőmérnöki Kar *Alapozás* tárgyához – a „Síkalapok tervezése” jegyzet 1–1.2.4. fejezete (18. oldal aljáig) és a 3. előadás diái alapján (a szerkezeti méretezés a 91–103. dia szerint), webes forrásokkal kiegészítve. A sorozatban ez előzi meg a *Síkalapok teherbírásszámítása* oldalt.

**Élő oldal:** https://sikalapoktervezese.vercel.app

## Tartalom (metróvonal-navigáció, 8 állomás)
1. **Síkalap vagy mélyalap?** – alapozási döntő (építmény, teherbíró réteg, talajvíz, kimosás, ferde teher), valós példák (MOL Campus, Burj Khalifa)
2. **Alaptípusok** – 3D alaptípus-labor (sáv, pillér, szalag, gerendarács, lemez, doboz, héj; változatok, teherút-részecskék), sávalap-metszet szerkesztő a szerkesztési szabályokkal, válaszfal-alapozás, pillér–alaptest kapcsolatok, lemezváltozatok, fotógaléria, Körszálló, játék
3. **A tervezés menete** – telek-szkenner (5 szempontcsoport), lejátszható folyamatábra négy forgatókönyvvel, linkek a társoldalakra
4. **Az alapsík** – 3D alapsík-tervező (fagyhatár, teherbíró réteg, talajvíz, pince, duzzadó agyag, szomszéd; téli jéglencse-animáció), fagyhatár-kalkulátor hőmérséklet-profillal, rézsűvonal-próba, lépcsőtervező, melléépítés-animáció, alapsík-detektív
5. **Határállapotok** – animált ULS/SLS kártyák, mozgáslétra, Transcona és Pisa, határállapot-játék, eljárás-választó, új EC7 (MOST/ÚJ), GC-mátrix, sorba rendezés
6. **Talajtörés** – törésimechanizmus-labor: forgatható 3D és 2D (általános, helyi, benyomódás; T_re, I_c, φ′, B, D/B*, alaptípus), teher–süllyedés görbe, Vesić-térkép, idő–süllyedés görbék
7. **A síkalapok szerkezeti méretezése** (2026-12-28, `#szerk`) – talpfeszültség; merev és hajlékony alaptest, K_s merevségi viszonyszám (DIN 4018) öt osztállyal; talpfeszültség-labor merev sávalapra (kötött / szemcsés talaj, teherszint a törésig, külpontosság, alapozási mélység; forgatható 3D és 2D, lejátszható terhelés); egyszerűsített lineáris eloszlás (egyenletes, trapéz, háromszög); lemez-labor (lemezvastagság, hossz, E_oed, teherelrendezés, hajlékony vagy merev épület; lehajlás, talpfeszültség, nyomaték; 3D és 2D); Winkler-elv és rugómodell a rugalmas féltérrel összevetve; forgatható 3D magyarázó ábra a k : h arány öt esetéről (azonos kinyúlás – öt alapmagasság), k : h magassági szabály táblázata, magasságtervező (3D és 2D), a szabály háttere (Eurocode 2, vasalatlan alapok); „Öt kérdés – öt válasz” (a vizsgakérdések mintaválaszai), kvíz
8. **Teszt és fogalomtár** (2026-11-30) – rendező játék (13 helyzet: síkalap vagy mélyalap?, húzással vagy koppintással), 50 igaz/hamis állítás egy listában a fejezetek sorrendjében (25 igaz, 25 hamis) magyarázattal és ragadós eredménysávval, eredménytábla (13 csempe, összesítéssel), 66 fogalmas fogalomtár keresővel, fejezetszűrővel, számlálóval és minden fogalomnál ugrással a megfelelő laborhoz

## Oldalon belüli ugrások (2026-11-30)
- Minden `#horgony`-kattintás a közös `jumpTo()`-n megy át (`js/core.js`): messzi célra azonnal ugrik, közelire simán görget, majd 3,3 s-ig utánaigazít, ha a később felépülő 3D-modellek, laborok, képek elmozdítják a célt; kerék, érintés, billentyű vagy kattintás leállítja. Más appból horgonnyal érkezve (pl. `#alapsik`) ugyanez fut.

## Szerkesztés
- Források: `_src/` (a Vercel nem teszi ki: `.vercelignore`)
  - `index.src.html`, `css/style.css`
  - `js/core.js` (közös motor, formázás-őr, kvíz/játék), `data.js` (kvízek, igaz/hamis, fogalomtár témakörökkel és ugrási célokkal, rendező játék), `w_ch1…7.js` (fejezetek), `toro_geo.js` (törési mechanizmus geometriája és 2D rajza), `szerk_calc.js` (a szerkezeti méretezés számítómagja: rugalmas féltér hajlékonysági mátrixa, merev sáv megfolyó és elváló talppal, véges differenciás lemezsáv, Winkler-rugók, K_s, ágyazási tényező), `w_szerk.js` (a 7. fejezet laborjai és 2D ábrái)
  - 3D (three.js r169, saját tárhelyről): `s3d_common.js`, `s3d_types.js`, `s3d_alapsik.js`, `s3d_toro.js`, `s3d_szerk.js` (a 7. fejezet három forgatható modellje)
- Újraépítés: `cd _src && python3 build.py` → egyfájlos `index.html`
- Betűk (Bricolage Grotesque, IBM Plex Sans/Mono) a `fonts/`, a three.js és a Hyphenopoly (magyar elválasztás) a `vendor/` mappában – nincs külső CDN-hívás.

A `main` ágra történő push után a Vercel automatikusan frissíti az oldalt.

## Net nélküli használat (2026-12-26)

A gyökérben lévő `sw.js` (az Alapozás-sorozat közös service workere: hálózat az első, a tároló csak net nélkül szolgál ki) és az `offline.json` (az előre elmenthető fájlok listája: tananyag, magyar / angol videók) a `MBalika/BME-Alapozas` repó `_src/pwa/` mappájából való. A service workert és a láblécben látható „Net nélkül is” sávot a közös lábléc (`alapozas-lablec.js`) kezeli – ebben a repóban ehhez más nem kell. Ha új fájl készül vagy fájl szűnik meg (kép, videó, aloldal), a lista frissítése: `python3 <BME-Alapozas>/_src/pwa/offline.py <ennek a repónak a mappája>`. A közös kereső és fogalomtár (bme-alapozas.vercel.app/kereso) adatai ennek az appnak a kész oldalából készülnek: ha a fogalomtár, egy fejezetcím vagy egy horgony változik, ott kell újrafuttatni a `_src/kereso/scrape.mjs`-t és a `build.py`-t.
