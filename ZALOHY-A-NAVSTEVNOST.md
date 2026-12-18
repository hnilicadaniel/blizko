# Zálohy a prehľad návštevnosti (dávka 4, 18. 12. 2026)

## Prehľad návštevnosti

V appke: **Viac → Štatistiky → 📈 Návštevnosť a zálohy**. Otvorí ho
moderátorský PIN zo Súboja mozgov (len pre Daniela, PIN sa nikam
neukladá). Ukazuje len súčty bez osobných údajov:

- návštevníkov dnes / za 7 dní / za 30 dní (unikátne zariadenie × deň,
  náhodné ID z telefónu, žiadne meno ani IP),
- hier a hráčov za 7 dní, celkové súčty od začiatku,
- tabuľku posledných 14 dní (návštevy / hry / hráči),
- práve bežiace hry a hráčov (posledné 2 hodiny, bez testovacích),
- dnešné hry podľa režimu.

Testovacie hry (`?test=1`, mená „Zz…“) sa do čísel nerátajú.

## Automatické zálohy servera

Supabase free plán automatické zálohy databázy nemá, preto si ich
robí game-api sama:

- **Kedy:** prvá návšteva dňa zálohu vytvorí, počas dňa sa obnovuje,
  keď je staršia než 3 hodiny; otvorenie prehľadu/exportu ju obnoví
  vždy. Rovnaká snímka sa neukladá dvakrát.
- **Kde:** v databáze v samostatnom zázname `BLIZKO-ZALOHY`
  (rovnaký vzor ako archív Súboja mozgov), drží sa posledných
  14 snímok. Staršie snímky ostávajú, keby sa dáta pokazili.
- **Čo obsahuje:** denné štatistiky (`daily_stats`), počty
  návštevníkov za deň (nie ich ID), denný rebríček a denné výzvy,
  hlásenia chýb a archív Súboja mozgov (história večerov, liga,
  vlastné otázky). Rozohrané hry sa nezálohujú — sú krátkodobé.
- **Stiahnutie mimo Supabase:** v prehľade tlačidlo **⬇️ Stiahnuť**
  pri každej snímke (JSON). Odporúčané raz za čas, napr. po väčšom
  kvízovom večeri — kópia mimo Supabase prežije aj stratu projektu.
- **Obnova:** v prehľade **↩️ Obnoviť** pri snímke + potvrdenie.
  Prepíše súčasné štatistiky, rebríčky, hlásenia a archív Súboja
  tými zo snímky; rozohrané hry sa nedotknú. Počty návštevníkov sa
  obnoviť nedajú (ID zariadení sa nezálohujú), ich história ostáva
  v stiahnutej zálohe.

Kód hry a otázkové balíčky sú zálohované históriou GitHub repozitára
(každý push je snímka, návrat cez revert commitu).

## Automatická záloha zariadenia

Profil, štatistiky, archív hier a nastavenia žijú len v telefóne.
Appka z nich sama ukladá snímky (posledných 7) do samostatného
kľúča v localStorage; keď hlavné dáta chýbajú, obnovia sa samy.
Vo **Viac → Štatistiky → 📱 Záloha tohto zariadenia** sa dá záloha
stiahnuť ako súbor a obnoviť aj na inom telefóne. Session hry
(tokeny) sa nezálohuje.

## Slabý signál

Volania na server majú časový limit (čítanie 8 s, akcia 12 s),
čítanie sa po výpadku raz zopakuje, akcie sa automaticky
neopakujú (mohli prejsť, len odpoveď nedorazila) — namiesto toho
sa dotiahne čerstvý stav. Pri výpadku ostáva posledný stav hry na
obrazovke s bannerom „Nemáš spojenie / Slabé spojenie“, polling
sa spomalí (2 → 8 s) a po návrate signálu sa hra obnoví sama
vrátane Realtime kanála. Session v telefóne prežije aj zatvorenie
appky (návrat do hry do 2 hodín nečinnosti).
