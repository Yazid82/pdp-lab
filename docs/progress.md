# Avancement
État (2026-12-14) : migration terminée (50/50 critères), bascule faite (L17a-c) et L18 livré. La PDP `/fr/produit/[slug]/[code]` est servie par `app/` ; `/fr/produit-next/*` répond 307. Retour arrière de la bascule : tag `avant-bascule`.
Renfort des tests clos (2026-12-12) : pyramide et trous restants dans `docs/audit-tests.md`. PERF-4 indicatif ; ARCH-1 à 5 reportés.
Module 10, tester les tests (2026-12-14) :
- Lot 0 **fait** : Stryker sur `features/*/domain/` et `shared/http/cacheControl.ts` (`npm run mutation`, break à 80 %, hors `check`). Départ : 93,33 % (42/45), 3 survivants dans `cacheControl.ts` (l. 3, 4, 18).
- Lot A **fait** : valeurs D1 figées dans `cacheControl.test.ts` → 97,78 % (44/45). Seul survivant : mutant équivalent `outcome = 'page'` → `""` (l. 18), qu'aucun test ne peut tuer.
- Lot B **fait** : 3 propriétés fast-check (`*.property.test.ts`) : client connecté jamais `public` ; idempotence de `canonicalProductPath` ; « Votre prix client » si et seulement si `personalized`. 3 casses vues rouges.
- Lot C **fait côté code** : `scripts/hooks/protect-tests.mjs` + `protect-tests.test.ts` (48 tests, 3 casses vues rouges). **En attente** : l'utilisateur ajoute le hook et `Edit(./scripts/hooks/**)` en deny dans `.claude/settings.json`, puis l'essai en conditions réelles (pose de `.claude/phase-impl`, tentative d'Edit d'un test → refus).
Décisions (2026-12-11 à 14) :
- Dépendances accordées : Testing Library, jsdom, `@axe-core/playwright`, `@stryker-mutator/core`, `@stryker-mutator/vitest-runner`, `fast-check`. Pas de MSW.
- Cache : 404 en `no-store` ; redirection de slug en `public, s-maxage=60`.
- `e2e/` reste figé ; les nouveaux e2e vont dans `parcours/` (`npm run e2e:tests`).
- Chaque nouveau test est prouvé : casse volontaire → rouge, annulation → vert, `git diff` propre.
À surveiller : pas de `Vary: Cookie` (CDN) ; `/api/login` ne contrôle pas `back` (S6) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; l'accueil (`pages/`) n'a pas d'audit axe.
Prochaine étape : essai réel du verrou (lot C) une fois le hook déclaré.
