# Avancement
État (2026-12-11) : migration terminée (50/50 critères), bascule faite (L17a-c) et L18 livré. La PDP `/fr/produit/[slug]/[code]` est servie par `app/` ; `/fr/produit-next/*` répond 307. Retour arrière de la bascule : tag `avant-bascule`.
Dernières vérifs (2026-12-12, lot 7) : `npm run check` OK (99 tests, garde-fou measure OK), `npm run e2e` 28/28, `npm run e2e:after` 15/15, `npm run e2e:tests` 14/14 ; payload RSC 33,4 Ko (anonyme) / 33,5 Ko (C1, C2).
Chantier en cours : renfort des tests, d'après `docs/audit-tests.md` (114 tests en sablier : 0 test composant ; 10 critères sans test automatique à l'audit : SEC-3, PERF-1 à 4, ARCH-1 à 5 ; depuis, SEC-3, PERF-1 et PERF-2 couverts par le lot 4, PERF-3 par le lot 6).
Décisions (2026-12-11) :
- Dépendances accordées : `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `@axe-core/playwright`. Pas de MSW.
- Cache : 404 en `no-store` ; redirection de slug en `public, s-maxage=60`.
- `e2e/` reste figé ; les nouveaux e2e vont dans `parcours/` (config `parcours/parcours.config.ts`, `npm run e2e:tests`) : les deny `Edit(./e2e/**)` et `Edit(./playwright.config.ts)` bloquent aussi `tests/e2e/` et tout `playwright.config.ts`.
- Chaque nouveau test est prouvé : casse volontaire → rouge, annulation → vert, `git diff` propre (règle dans `docs/conventions.md`).
Lots (un par groupe, OK de l'utilisateur avant chacun, commit proposé à la fin) :
1. **Fait** : composants (vitest + Testing Library + jsdom), 17 tests sur `AddToCart`, `PriceBlock`, `CartCount`, `Gallery` et `MegaMenuToggle` ; 14 casses, toutes vues rouges ; `npm run check` OK (70 tests).
2. **Fait** : parcours (`parcours/parcours.spec.ts`), PARCOURS-1 (A → B) et PARCOURS-2 (A → B → Retour) ; 5 casses (page_view, product_loaded, compteur, galerie, Header dans le layout), toutes vues rouges.
3. **Fait** : accessibilité (`parcours/accessibilite.spec.ts`, axe WCAG A/AA, `nav` nommées, clavier) et corrections : nom des vignettes, `nav` nommées, Échap du menu, contraste de `.small`, `<title>` de la 404 ; 7 casses vues rouges.
4. **Fait** : garde-fou `measure` (`scripts/measure-gate.mjs` + `measure-lib.mjs`) dans `npm run check` : serveur 3100 démarré puis arrêté, anonyme/C1/C2, seuil 128 000 o, fuites HTML et `.next/static` ; 3 casses vues rouges.
5. **Fait** : 404 en `no-store`, redirection de slug en `public, s-maxage=60`, décidées par le middleware ; slug canonique dans une seule fonction (`domain/canonical.ts`) ; 4 casses vues rouges.
6. **Fait** : PERF-3 dans `measure-lib` (`STORE_SLICE_SIGNATURES`, `storeSlicesOf`) : le garde-fou échoue si une slice du store est dans le payload ; `scripts/measure-lib.test.ts` vérifie que chaque slice de `lib/store.ts` a une signature présente dans son état ; 3 casses vues rouges (slice sans signature, clé renommée, `config` préchargée).
7. **Fait** : `Recommendations.tsx` construit ses liens avec `productPath` (`domain/canonical.ts`) ; `Recommendations.test.tsx` vérifie chaque lien ; 2 casses vues rouges (slug et code inversés, URL `/fr/produit-next/…` à la main).

À surveiller : pas de `Vary: Cookie` (CDN) ; `/api/login` ne contrôle pas `back` (S6) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; l'accueil (`pages/`) n'a pas d'audit axe.
Prochaine étape : lots 1 à 7 faits ; choisir la suite dans `docs/audit-tests.md` (restent à vérifier : PERF-4, ARCH-1 à 5), sur OK de l'utilisateur.
