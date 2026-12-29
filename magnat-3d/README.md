# Magnát 3D

3D hra v prohlížeči. Jsi podnikatel: pracuješ v dílně, maluješ obrazy, chodíš na schůzky a vyjednáváš, vyvíjíš telefony a počítače, jezdíš autem po dálnici do jiných měst a zemí, spojuješ firmy a nakonec koupíš celou zemi.

## Jak hrát

Otevři `index.html` v prohlížeči (potřebuje internet kvůli knihovně three.js).

- **W A S D** – chůze / jízda, **Shift** – rychleji
- **E** – vstoupit / použít
- **F** – nasednout do auta / vystoupit
- **M** – mapa
- **P** nebo **Esc** – pauza
- **T** – mobil (úkoly, burza, tým, reklama, zakázky…)
- **H** – klakson
- **N** – nitro (když ho máš)
- **V** – pohled z kabiny řidiče
- **R** – rádio v autě (Pop, Rock, Klasika)
- **K** – fotoaparát (fotky se ukládají do Galerie v mobilu)
- herní ovladač (Xbox / PlayStation) taky funguje
- **L** – omezovač rychlosti, **+ / −** – změna o 10 km/h
- **Mezerník / C** – vrtulník výš / níž
- **myš** – táhni = rozhlížení

## Co ve hře je

- více hráčů (účtů) – každý má svou uloženou hru, vybírá se na úvodní obrazovce

- 36 měst: všechna krajská města Česka, Německo, Slovensko, Rakousko, Polsko, USA, Japonsko a Emiráty
- dálnice mezi městy, hraniční přechody, letiště; německá dálnice bez omezení (doporučeno 130), jinde limity podle země
- radary a policie (limit 50 km/h ve městě, 130 km/h na dálnici)
- domov, dílna, kancelář a továrna (pásové linky, roboti, kontrola kvality), do kterých se dá vejít
- schůzky s klienty a vyjednávání o ceně
- chodci, provoz, střídání dne a noci
- mobil s aplikacemi: úkoly s odměnami, burza s akciemi, zaměstnanci, reklama a billboardy, zakázky (balíky a taxi), kalendář, zprávy, banka, statistiky
- počasí a roční období (déšť, sníh, mlha – ve sněhu auto klouže)
- zvuky motoru, klaksonu, radaru a sirény
- náhodné události (konkurence, virální video, výpadek proudu…)
- pes, který s tebou chodí všude
- úrovně a XP (od Začátečníka po Legendu), ohňostroje, mraky, záře světel v noci a hudba na pozadí
- sídla partnerů: Originál Studio v Los Angeles, Volta Motors v Berlíně a NOVA Space v Miami – spojení se domlouvá osobně
- Vánoce v prosinci: stromy se světýlky, sníh a adventní kalendář v mobilu
- brigáda v restauraci, metro ve velkých městech, rozhovory s lidmi a hledání ztracených zvířátek, policejní auto se sirénou
- lunapark s ruským kolem a kolotočem, kupování domů s nájmem (Reality), honička za zlodějem, sněhuláci
- jezero s lodí a pokladem na ostrůvku, požáry k uhašení, holubi v parcích, akvárium doma, tramvaje
- fotbal v parku, rybaření u jezírka, souboj o trh s konkurencí Hruška Inc.
- zlaté mince po ulicích, pouliční závody s branami, nitro, vrtulník a šatník (oblek a čepice)

## Hraní s kamarádem online

Hraj na webu https://kamen006.github.io/techtycoon/magnat-3d/ (GitHub Pages musí být zapnuté).

1. Jeden hráč otevře mobil (T) → **Kamarád** → **Založit online hru** a dostane kód.
2. Druhý hráč otevře stejnou adresu, v mobilu dá **Kamarád**, napíše kód a **Připojit se**.
3. Když jste ve stejném městě, vidíte se. Můžete si psát v chatu a posílat peníze.

Hráči se spojují přes veřejný MQTT server (broker.emqx.io, broker.hivemq.com nebo test.mosquitto.org) přes zabezpečený WebSocket. Zprávy v chatu proto nejsou soukromé. Uvnitř Claude artifactu online hraní nefunguje.

## 💻 Stáhnout do PC jako aplikaci

Hra jde nainstalovat jako aplikace (má vlastní ikonu na ploše, otevře se ve vlastním okně a jde hrát i bez internetu):

1. Otevři https://kamen006.github.io/techtycoon/magnat-3d/ v **Chromu** nebo **Edge**.
2. V úvodním menu klikni na **💻 Stáhnout do PC jako aplikaci** (nebo na ikonu instalace vpravo v adresním řádku).
3. Potvrď **Nainstalovat**. Magnát 3D pak najdeš na ploše a v nabídce Start.

Uložené hry zůstanou stejné jako na webu. Nové verze hry se stáhnou samy, když je PC připojené k internetu. Hraní s kamarádem online potřebuje internet.

## 🔑 Hráči, přihlášení a hesla

- **Přihlásit se** – vyber svého hráče a klikni **Hrát**. Hráč se zámkem 🔒 chce heslo.
- **Nový hráč** – napiš jméno, název firmy a případně heslo (nepovinné). Dva hráči nemůžou mít stejné jméno.
- Hráči se ukládají v prohlížeči na tomhle počítači. Na jiný počítač je přeneseš přes **💾 Přenést hráče na jiný počítač** (stáhnout / nahrát zálohu).
- V pauze tlačítko **Uložit a odhlásit se** vrátí na přihlášení.

## 🧪 Test celé hry

`node magnat-3d/test/test-hry.js` projde automaticky přihlášení, registraci, hesla, zálohy, všechna místa ve městě, interiéry, auto, mobil, mapu, cestování, schůzky, pauzu a ukládání (132 kontrol).
