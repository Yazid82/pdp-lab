# Avancement
État (2026-12-11) : migration terminée (50/50 critères), bascule faite (L17a-c) et L18 livré. La PDP `/fr/produit/[slug]/[code]` est servie par `app/` ; `/fr/produit-next/*` répond 307. Retour arrière de la bascule : tag `avant-bascule`.
Dernières vérifs (L18) : `npm run check` OK (53 tests), `npm run e2e` 28/28, `npm run e2e:after` 15/15, `check-l16.mjs` 18/18 ; payload RSC 33,3 Ko (anonyme) / 33,4 Ko (C1).

Chantier en cours : renfort des tests, d'après `docs/audit-tests.md` (114 tests en sablier : 0 test composant ; 10 critères sans test automatique : SEC-3, PERF-1 à 4, ARCH-1 à 5).
Décisions (2026-12-11) :
- Dépendances accordées : `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `@axe-core/playwright`. Pas de MSW.
- Cache : 404 en `no-store` ; redirection de slug en `public, s-maxage=60`.
- `e2e/` reste figé ; les nouveaux e2e vont dans `tests/e2e/` avec leur propre config Playwright.
- Chaque nouveau test est prouvé : casse volontaire → rouge, annulation → vert, `git diff` propre (règle dans `docs/conventions.md`).
- Lot 4 : option (a), le garde-fou démarre lui-même un serveur de test sur le port 3100.
Lots (un par groupe, OK de l'utilisateur avant chacun, commit proposé à la fin) :
1. **Fait** : composants (vitest + Testing Library + jsdom), 17 tests sur `AddToCart`, `PriceBlock`, `CartCount`, `Gallery` et `MegaMenuToggle` ; 14 casses, toutes vues rouges ; `npm run check` OK (70 tests).
2. Parcours (`tests/e2e/`) : fiche A → recommandation B → Retour.
3. Accessibilité (`@axe-core/playwright`) et clavier.
4. `measure` devient un garde-fou (seuil 128 kB, fuites, code de sortie) dans `npm run check`.
5. Cache-Control des 404 et des redirections de slug.

À surveiller : pas de `Vary: Cookie` (CDN) ; `/api/login` ne contrôle pas `back` (S6) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; vignettes de galerie sans nom accessible (audit R10).
Prochaine étape : lot 2 (parcours), sur OK de l'utilisateur.
