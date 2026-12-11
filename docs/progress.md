# Avancement
État (2026-12-11) : migration terminée (50/50 critères) et **bascule faite** (L17a à L17c, `docs/bascule.md`). La PDP `/fr/produit/[slug]/[code]` est servie par `app/` ; `/fr/produit-next/*` répond 307 vers `/fr/produit/*`.
Retour arrière : tag `avant-bascule` (`705b729`), `git revert --no-edit avant-bascule..HEAD`.

Mesure (port 3100, URL finale) : payload RSC 33,0 Ko (anonyme) / 33,1 Ko (C1, C2), contre 640,2 Ko de `__NEXT_DATA__` au départ ; aucune fuite ; TTFB ≈ 255 ms.
Vérifs : `npm run check` (lint 0 erreur, 18 warnings ; 53 tests ; build OK), `npm run e2e` 28/28 et `npm run e2e:after` 15/15 sans `PDP_BASE`, `node scripts/check-l16.mjs` 12/12, `e2e/` inchangé.

Documents : docs/cadrage.md, docs/specs/ (D1-D12, 50 critères, lots), docs/architecture.md, docs/rapport-final.md (section Bascule), docs/bascule.md (décisions B1-B4, risques).
Décisions : store conservé pour l'accueil (B1) ; la spec le disait « inutilisé » à tort (B2) ; 307 puis 308 après confirmation (B3) ; `playwright.config.ts` non modifié, `webServer.url` passe par la redirection (B4).

Restent dans `pages/` : l'accueil, `_app`, `components/{Header,Footer,Layout}`, `lib/{store,initApp,http,i18n,tracking}`, `pages/api/{login,products,user,translations,menu}`.
À surveiller : pas de `Vary: Cookie` (CDN) ; deux lectures produit par requête ; `/api/login` sans contrôle de `back` (S6) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; `/api/user` met `account` dans le store de l'accueil ; `back` du Header peut-être périmé après navigation entre deux PDP (non vérifié).
Écarts connus : bouton désactivé du §6 sans critère ni filet ; `<img>` au lieu de `next/image`.

Prochaine étape : observation, puis passage de la redirection en 308 (`next.config.js`, `permanent: true`) sur accord ; migration de l'accueil (chantier séparé).
