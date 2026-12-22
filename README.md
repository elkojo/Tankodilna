# Tankodílna

Hra v prohlížeči: postav si vlastní vozidlo a jdi s ním do boje, sám proti botům nebo s přáteli.

**Hrát: https://elkojo.github.io/Tankodilna/**

*A browser game (in Czech): build your own vehicle and take it into battle, solo against bots or online with friends. No install, no accounts.*

## Hra s přáteli

Jeden hráč založí hru (👥 Hra s přáteli) a pošle ostatním odkaz, QR kód nebo pětimístný kód. Funguje na stejné wifi i na dálku. Prohlížeče se spojují přímo (WebRTC); veřejný server PeerJS slouží jen k navázání spojení. Ke spojení je potřeba internet, i na stejné wifi. Některé firemní a mobilní sítě přímé spojení blokují a hra zatím nemá záložní přenosový server (TURN), v takové síti se hráči nespojí.

## Offline

Po prvním načtení jde hra proti botům hrát i bez internetu. V Chrome na telefonu ji přidáš na plochu přes ⋮ → Přidat na plochu.

## Vývoj

Bez sestavování, stačí libovolný statický server:

```
python3 -m http.server 8000
```

| Soubor | Obsah |
|---|---|
| `js/core.js`, `js/data.js` | pomocné funkce, vozidla, zbraně, pravidla kompatibility |
| `js/models.js`, `js/garage.js` | 3D modely tanků, dílna |
| `js/world.js` | mapy a ničitelné objekty |
| `js/ships.js`, `js/planes.js` | lodě, letadla |
| `js/battle.js` | bitva, fyzika, AI, HUD |
| `js/multiplayer.js` | spojení hráčů, režimy, hlasování |
| `js/account.js`, `js/input.js`, `js/main.js` | profil, ovládání, hlavní smyčka |

Skripty sdílejí globální rozsah a záleží na jejich pořadí v `index.html`. Při změně síťového protokolu zvyš číslo v `roomId` (`js/multiplayer.js`). Nový soubor přidej i do seznamu v `sw.js`. Před každým zveřejněním spusť `python3 tools/release.py`, označí soubory verzí, aby prohlížeče nemíchaly staré s novými.

## Použité knihovny

Viz [THIRD_PARTY.md](THIRD_PARTY.md).
