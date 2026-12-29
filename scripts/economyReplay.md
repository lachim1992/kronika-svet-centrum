# Lokální přehrání ekonomiky

Vstupem je soukromá kopie objektu `snapshot` z uloženého tahu nebo výsledek obsahující tento objekt. Soubor ponech mimo repozitář. Pro přehrání není potřeba přístup k serveru. Skript vypisuje jeden JSON záznam za krok a neukládá jednotlivá hlášení hráčů.

```sh
deno test scripts/economyReplay_test.ts
deno run --allow-read=/tmp/snapshot.json scripts/economyReplay.ts /tmp/snapshot.json 10 baseline
deno run --allow-read=/tmp/snapshot.json scripts/economyReplay.ts /tmp/snapshot.json 10 no_roads
```

První krok počítá vstupní tah. Další kroky přenášejí skladové šarže, ceny, proslulost, podíly spotřeby a rozpočtové ukazatele. Každý nový běh začíná z původního vstupu. Varianty `no_roads`, `no_rivers` a `isolated` odstraňují ze vstupního grafu postupně silniční hrany, říční hrany nebo všechny hrany. Přípojky zůstávají v prvních dvou variantách. Skript nepřepočítá pokrytí parcel ani výrobní možnosti po změně sítě.

## Interpretace

- `elapsedMs` měří pouze výpočet zboží v paměti. První běh zahrnuje zahřátí prostředí.
- `blocked` a `blockers` počítají zablokované výrobní položky. Jedna budova může mít několik položek.
- `minCoverage` a `below85` vycházejí z fyzického pokrytí potřeb domácností. `needs` sleduje zvlášť základní potraviny a pitnou vodu přes poptávku a neuspokojené množství v bilancích. Města bez poptávky do tohoto ukazatele nevstupují.
- `flows` počítá uskutečněné toky. Jejich počet nevypovídá o celkové hodnotě obchodu.

Tento nástroj je určen pro porovnání krátkých scénářů. Nemění populaci, investice, stav surovinových ložisek, výrobní kapacity, vojenské rozkazy ani fiskální vypořádání. Při delším běhu se výsledky mohou výrazně odchýlit od živé hry.

## Srovnání obchodníků

```sh
deno run --allow-read=/tmp/snapshot.json scripts/economyReplay.ts /tmp/snapshot.json 100 legacy
deno run --allow-read=/tmp/snapshot.json scripts/economyReplay.ts /tmp/snapshot.json 100 merchants
```

Varianta `legacy` vypíná obchodníky. Varianta `merchants` nasadí obchodníky na všechny dosažitelné trhy všech hráčských měst a vyhradí 70 % nákladu domácím nákupům. Neutrální města vybírají partnery sama. Když není dostupná žádná hráčská trasa, zůstane původní režim. Varianta `baseline` zachovává uložená nastavení.

Sleduj `needs[].unmet` pro každý koš zvlášť. V `merchantTrade` znamená `assignments` počet hráčských příkazů, `domesticPurchases` počet domácích nákupů a `resales` počet dokončených přeprodejů včetně neutrálních měst. Každý přeprodej se počítá jednou. Ukazatel `margin` odečítá nákup, dopravu, mýto a cla obou úseků, `expected` navíc zohledňuje riziko. Obě částky jsou před tržní daní a nepředstavují příjem státní pokladny.

## Zpracování místních zásob

S aktivními příkazy obchodníků dostanou v rámci zajištění základních potřeb přednost výroby, na které město má vstupy nebo navazující místní výrobu. Jde o předběžnou volbu pracovníků. Skutečné množství, kvalitu a průchodnost dopravy dál kontroluje výrobní výpočet.

Neutrální provoz s objednávkou `prefer` může pro stejný výrobek využít více místní suroviny. Tři čtvrtiny podílu receptů bez plné dávky na skladě přejdou na recepty s dostupnou dávkou. Původní podíly se uchovají, aby se změna při opakovaném výpočtu nesčítala. Hráčské objednávky a uzamčené recepty si zachovají původní podíly.
