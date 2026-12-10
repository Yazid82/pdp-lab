# Avancement
État : étape 5, L1 (investigation D1) faite et commitée. La PDP réelle est toujours en Pages Router.
Mesure de référence (ancienne page) : __NEXT_DATA__ 640 Ko, 3 fuites (clientSecret, données internes produit, userIp), TTFB anonyme 409 ms.

Documents : docs/cadrage.md, docs/specs/migration-pdp.md (D1-D12, 50 critères), docs/specs/lots.md (15 lots).

L1 : D1 est faisable. `middleware.ts` pose le Cache-Control sur `/fr/produit-next/*`, et Next 15.5 ne l'écrase pas (docs/architecture.md).
- La nouvelle page est minimale : h1 de test, lit `cookies()`. CACHE-1 et CACHE-2 sont verts sur la nouvelle URL ; `measure` donne public en anonyme et private, no-store en C1, avec 4,8 Ko de RSC et aucune fuite.
- H9 est vérifiée : `import 'server-only'` compile sans paquet.
- 28 filets verts sur l'ancienne page.

Filets : `npm run e2e` (28 verts, ancienne page), `npm run e2e:after` (15 rouges attendus).
Nouvelle page : `PDP_BASE=http://localhost:3000/fr/produit-next npm run e2e` (seuls CACHE-1 et CACHE-2 visés à ce stade).

Points à surveiller : H4 (préchargement vide du store, L11). Il n'y a pas de `Vary: Cookie` : un CDN doit contourner son cache quand `customerId` est présent.

Prochaine étape : L2 (outillage qualité : zod, eslint, vitest, scripts lint/test/check) ou L3 (measure étendu + secret), au choix ; les deux ne dépendent que de L1.
