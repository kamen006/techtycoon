# Kartička Magnát 3D pro 3D tiskárnu

Kartička velikosti kreditky (86 × 54 mm, celková výška 2,2 mm, destička bez nápisů 1,4 mm) s nápisem MAGNÁT 3D,
QR kódem a adresou hry. V rohu je dírka na klíčenku.

![Náhled](nahled.png)

## Soubory

| Soubor | K čemu |
|---|---|
| `magnat3d_karticka.stl` | celá kartička v jednom kuse |
| `magnat3d_karticka_zaklad.stl` | jen destička (pro tisk ve dvou barvách) |
| `magnat3d_karticka_napisy.stl` | jen vystouplé nápisy, QR kód a rámeček |
| `generuj_karticku.py` | program, který soubory vyrobí (dá se v něm změnit text nebo velikost) |

## Jak tisknout

- Kartičku polož **na plocho** (velkou stranou na podložku). Podpěry nejsou potřeba.
- Výška vrstvy **0,2 mm**, tryska **0,4 mm**, výplň 100 % nebo 20 %, jak chceš.
- Materiál PLA.

### Dvě barvy (doporučeno, jinak mobil QR kód nepřečte)

QR kód se dá naskenovat, jen když jsou **čtverečky tmavé a podklad světlý**.

**Tiskárna s jednou tryskou:** natiskni `magnat3d_karticka.stl` bílým filamentem
a ve **výšce 1,4 mm** nastav ve sliceru **výměnu filamentu** (PrusaSlicer: pravým
tlačítkem na posuvník vrstev → „Add color change“; Cura: Extensions → Post Processing →
„Filament Change“ ve vrstvě 8; Bambu Studio: na posuvníku vrstev „Add pause“).
Tiskárna se zastaví, vyměníš bílý za černý a dotiskne nápisy.

**Tiskárna se dvěma barvami (AMS, MMU):** načti oba soubory `_zaklad` a `_napisy`
najednou jako jeden objekt („Load as single object with multiple parts“) a přiřaď
destičce bílou a nápisům černou.
