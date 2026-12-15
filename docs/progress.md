# Avancement
État (2026-12-14) : migration terminée (50/50 critères), bascule faite (L17a-c), L18 livré. La PDP `/fr/produit/[slug]/[code]` est servie par `app/` ; `/fr/produit-next/*` répond 307. Retour arrière : tag `avant-bascule`.
Module 10 clos : mutation (`npm run mutation`, 97,78 %), propriétés fast-check, verrou des tests (hook PreToolUse actif).
Module 11, CI bloquante (branche `ci-bloquante`, commitée, **non poussée**) :
- `.github/workflows/ci.yml` : jobs `quality`, `e2e`, `secrets` (gitleaks), `dependencies` (PR seulement) ; `mutation.yml` chaque nuit. `CODEOWNERS` et modèle de PR.
- ESLint, en erreur : `next/router` dans `app/**`, `cookies`/`headers` dans `app/**/layout.tsx`, `as any` partout ; règle sur mesure `local/require-auth-in-actions` (15 tests RuleTester, tous vus rouges).
- Exceptions accordées : `addToCart` (panier anonyme, D9) ; `as any` dans `pages/_app.tsx` et `lib/store.ts` (4 casts).
- `npm run typecheck` ajouté. `npm run check` vert, 166 tests unitaires (151 avant).
- **Non vérifié** : gitleaks n'a pas tourné en local (Docker arrêté, binaire absent) ; ni la CI elle-même (rien de poussé).
À faire côté GitHub (utilisateur) : pousser, déclarer les 4 jobs « required » et « Require review from Code Owners » sur master, vérifier le premier passage du job `secrets`.
Décisions (2026-12-11 à 14) :
- Dépendances accordées : Testing Library, jsdom, `@axe-core/playwright`, Stryker (core, vitest-runner), `fast-check`. Pas de MSW.
- Cache : 404 en `no-store` ; redirection de slug en `public, s-maxage=60`.
- `e2e/` reste figé ; les nouveaux e2e vont dans `parcours/` (`npm run e2e:tests`).
- Chaque nouveau test est prouvé : casse volontaire → rouge, annulation → vert, `git diff` propre.
- Exceptions ESLint : dans `eslint.config.mjs` (CODEOWNERS), fichier exact. Les commentaires `eslint-disable` sont ignorés (`noInlineConfig`, branche `lint-sans-contournement`, commitée, non poussée).
À surveiller : pas de `Vary: Cookie` (CDN) ; `/api/login` ne contrôle pas `back` (S6) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; `requireUser()` n'existe pas encore.
