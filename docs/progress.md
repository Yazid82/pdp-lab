# Avancement
État : étape 5, L1 (investigation D1) et L2 (outillage qualité) faits. La PDP réelle est toujours en Pages Router.
Mesure de référence (ancienne page) : __NEXT_DATA__ 640 Ko, 3 fuites (clientSecret, données internes produit, userIp), TTFB anonyme 409 ms.

Documents : docs/cadrage.md, docs/specs/migration-pdp.md (D1-D12, 50 critères), docs/specs/lots.md (15 lots).

Fait :
- L1 : `middleware.ts` pose le Cache-Control sur `/fr/produit-next/*`, `public` en anonyme et `private, no-store` en C1 (CACHE-1, CACHE-2, H9 vérifiée). La nouvelle page reste un h1 de test.
- L2 : zod, eslint, eslint-config-next et vitest sont installés. Scripts `lint`, `test` et `check`. ARCH-1, ARCH-2, ARCH-6 et SEC-5 sont garantis par le lint, et chaque violation a été provoquée exprès puis annulée (docs/architecture.md).

Vérification : `npm run check` (lint : 0 erreur et 29 warnings, tous dans l'ancien code ; test : 3 verts ; build OK).
Filets : `npm run e2e` (28 verts, ancienne page) ; `npm run e2e:after` (15 rouges attendus).
Les filets lancent leur propre serveur sur le port 3100 (webServer Playwright). Nouvelle page : `PDP_BASE=http://localhost:3100/fr/produit-next npm run e2e` (seuls CACHE-1 et CACHE-2 visés pour l'instant).

À surveiller :
- H4 (préchargement vide du store, L11).
- Pas de `Vary: Cookie` : un CDN doit contourner son cache si `customerId` est présent.
- L14 : `AddToCart` (components/) ne peut pas importer l'action (ARCH-1). Il faut la passer en prop depuis la page.

Prochaine étape : L3 (measure étendu + secret) ou L4 (domaine + i18n serveur), au choix ; les deux sont débloqués.
