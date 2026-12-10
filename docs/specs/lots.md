# Découpage en lots — migration de la PDP vers App Router

Statut : validée · Source : `docs/specs/migration-pdp.md` (D1-D12, §3) · Date : 2026-12-10

Tags : [Spec] critère ou §, [Code] fichier:ligne · [Décision, date] · [Conv] · [Tech] · [Hypothèse]

## Règles du découpage

- Le risque passe d'abord : le lot 1 est l'investigation D1, et si elle échoue, la spec revient à l'utilisateur [Spec §8].
- Le squelette passe ensuite : une route qui répond, puis les bons statuts, puis le contenu, puis les îlots.
- Un lot correspond à un commit, porte 2 à 5 critères et touche environ 10 fichiers. Ses tests doivent être rouges avant le code et verts après.
- Chaque lot passe par la vérification commune : `npm run build`, `npm run lint` et `npm test` (à partir de L2), les filets `e2e/` sur l'ancienne URL et la nouvelle, puis `npm run measure` en anonyme et en C1 sur `/fr/produit-next/…` dès qu'il touche à ce qui part au client.
- Les filets `e2e/` et la spec ne sont jamais modifiés [CLAUDE.md].
- Ces étapes sont faites avant L1 : étape 4 (filets `e2e/` verts sur l'ancienne page, `e2e/after-migration/` écrits et rouges). L'étape 4 installe `@playwright/test` et le script `e2e` (D5).

## Critères transverses (vérifiés à chaque lot, clos à l'étape 6)

| Critère | Garde |
|---|---|
| PERF-1, PERF-2 | À partir de L6 : un lot qui fait passer le payload RSC au-dessus de 128 kB (anonyme ou C1) n'est pas commité. |
| PERF-4 | Le TTFB est noté à chaque mesure (indicatif). |
| ARCH-5 | Chaque îlot créé est relu (props minimales, `'use client'` le plus bas possible). |
| ARCH-6 | Pas de `any` ni de `@ts-ignore` : grep à chaque lot. |
| FONC-14 | Le filet d'hydratation est relancé à chaque lot qui ajoute un îlot. |

## Lots

### L1 — Investigation D1 : cache public sur une route dynamique (risque fort)
- **But** : prouver qu'une page App Router qui lit `cookies()` peut répondre `public, s-maxage=3600, stale-while-revalidate=3600` sans cookie `customerId`, et `private, no-store` avec ce cookie [Spec D1, R1, cadrage M3].
- **Critères** : CACHE-1, CACHE-2 (en-têtes seulement, sur une page minimale).
- **Fichiers** : `app/layout.tsx` (minimal), `app/fr/produit-next/[slug]/[code]/page.tsx` (h1 de test, lit `cookies()`), `middleware.ts` (matcher `/fr/produit-next/:path*`), éventuellement `next.config.js`, `docs/architecture.md`.
- **À vérifier aussi** : H9 [Hypothèse] `import 'server-only'` se compile sans installer de paquet, grâce à l'alias interne de Next. Sinon, il faut ajouter la dépendance `server-only`, qui n'est pas listée en D5 : arrêt obligatoire.
- **Vérif** : `npm run measure -- http://localhost:3000/fr/produit-next/x/G140804400` en anonyme et avec `--cookie "customerId=C1"`.
- **Sortie** : le résultat est noté dans `docs/architecture.md` (mécanisme retenu). En cas d'échec, on s'arrête et on propose les replis : `private` sur la route temporaire, ou PPR / `use cache`, qui sont expérimentaux en 15.5.

### L2 — Outillage qualité
- **Critères** : ARCH-1, ARCH-2 (chaque import interdit est ajouté une fois exprès, on constate l'échec, puis on l'annule), ARCH-6 (strict + grep), SEC-5 (règle `no-restricted-imports` sur `lib/http` depuis `app/`, `features/` et `shared/`, plus un grep de `headers.host`).
- **Fichiers** : `package.json`, `package-lock.json` (zod, eslint, eslint-config-next, vitest [D5]), `eslint.config.mjs`, `vitest.config.ts` (alias `@/`, neutralisation de `server-only` pour les tests), `docs/architecture.md`.
- **Scripts** : `lint`, `test`, `check` (`lint` + `test` + `build`), ce qui comble le manque M7 de la règle `.claude/settings.json`.
- **Dépend de** : L1.

### L3 — `measure` étendu et secret retiré du bundle (D12)
- **Critères** : SEC-3 ; SEC-1 (partie `measure` : les motifs `erpPayload`, `margin"` et `userIp` dans le HTML).
- **Fichiers** : `scripts/measure.mjs` (scan de `.next/static` pour `sk_live_` et `supplierCost`), `lib/initApp.ts:15` (suppression du `clientSecret` en dur).
- **Décision** [Décision, 2026-12-10] : le secret est retiré de l'ancienne page dès maintenant, sinon SEC-3 resterait rouge jusqu'à la bascule (constat 5). Cette correction ne touche pas `pages/api`, donc D11 reste respectée.
- **Vérif** : `npm run build`, puis `measure`, qui ne signale plus aucune fuite dans `.next/static`. Les filets restent verts sur l'ancienne page.
- **Dépend de** : L1. Aucun fichier de code en commun avec L4.

### L4 — Domaine et i18n serveur
- **Critères** : ARCH-8, ARCH-7, FONC-5 (partie U), et la règle `isSellable` (D9).
- **Fichiers** : `features/product/domain/price.ts` (+ `.test.ts`), `stock.ts` (+ test), `sellable.ts` (+ test), `features/product/domain/types.ts` (types publics `ProductView`, `PriceView`), `shared/i18n/server.ts` (`getT`, `server-only`) (+ test).
- **Dépend de** : L2 (vitest et lint du domaine).

### L5 — Accès serveur au backend
- **Critères** : STAT-4 (partie U : schéma des paramètres), ARCH-4, ARCH-3 (un import `server-only` est ajouté une fois exprès dans un composant client, le build casse, puis on l'annule).
- **Fichiers** : `features/product/server/params.ts` (schéma zod `{slug, code}`) (+ test), `features/product/server/product.ts` (`getProduct`, `getMedias`, `getPrice`, `getRecommendations` : accès direct à `lib/backend`, sans `internal` dans les DTO [D4]), `shared/session/server.ts` (`getCustomer()` via `cookies()`, sans `account` [SEC-4]), `docs/architecture.md` (nouvelle forme `shared/session`).
- **Dépend de** : L4.

### L6 — Statuts HTTP de la nouvelle page
- **Critères** : STAT-1, STAT-2, STAT-3, STAT-4 (e2e), STAT-5.
- **Fichiers** : `app/fr/produit-next/[slug]/[code]/page.tsx` (paramètres validés → `getProduct` → `notFound()` / `redirect()` vers `/fr/produit-next/…` avant tout `Suspense` [D7, D10]), `app/fr/produit-next/[slug]/[code]/not-found.tsx`, `features/product/components/NotFound.tsx`.
- **Vérif** : filets STAT avec `PDP_BASE=…/fr/produit-next`, et cache toujours conforme à L1.
- **Dépend de** : L5.

### L7 — Contenu serveur de la fiche
- **Critères** : FONC-1, FONC-12, SEC-1 (e2e et `measure` sur la nouvelle URL).
- **Fichiers** : `features/product/components/ProductHeading.tsx` (h1, « marque · Réf. »), `Breadcrumb.tsx` (liens vers `/fr/produit/…` [D7]), `Description.tsx` (HTML de confiance [D6]), `Attributes.tsx`, `page.tsx` (`generateMetadata`), `app/layout.tsx` (`<html lang="fr">`, script `dataLayer`, `globals.css` [cadrage M5]).
- **Dépend de** : L6.

### L8 — Prix public et stock
- **Critères** : FONC-2, FONC-5 (e2e), CACHE-3.
- **Fichiers** : `features/product/components/PriceBlock.tsx` (Server Component asynchrone, rendu via `domain/price`), `StockLabel.tsx`, `PriceSkeleton.tsx` (fallback), `page.tsx` (`<Suspense>`).
- **Dépend de** : L7.

### L9 — Prix connecté en streaming (risque fort : isolation C1/C2)
- **Critères** : FONC-3, FONC-4, CACHE-5.
- **Fichiers** : `PriceBlock.tsx` (client lu par `getCustomer()`, mention « Votre prix client »), `page.tsx`, éventuellement `middleware.ts` si l'en-tête doit être ajusté.
- **Vérif** : `measure` en C1 et en C2. Le filet CACHE-2 doit rester vert.
- **Dépend de** : L8.

### L10 — Header et Footer serveur
- **Critères** : FONC-8, FONC-9, CACHE-6, SEC-4.
- **Fichiers** : `shared/ui/Header.tsx`, `shared/ui/Footer.tsx`, `shared/ui/MegaMenuToggle.tsx` (îlot, `children` = 40 liens), `shared/ui/menu.server.ts` (8 × 5 et 6 × 4 extraits côté serveur), `app/fr/produit-next/layout.tsx`, `docs/architecture.md`.
- **Notes** : l'ancien `components/Header.tsx` reste intact [D3]. Le compteur panier est un emplacement statique « Panier » jusqu'à L11.
- **Dépend de** : L7 (layout racine). Aucun fichier en commun avec L8 et L9.

### L11 — Store client et compteur panier
- **Critères** : FONC-13, CACHE-4, PERF-3, FONC-14.
- **Fichiers** : `shared/ui/StoreProvider.tsx` (îlot, préchargement vide [Spec §5]), `shared/ui/CartCount.tsx` (îlot qui lit le cookie au montage et dispatch `SET_CART_COUNT`), `shared/ui/Header.tsx`, `app/fr/produit-next/layout.tsx`.
- **Risque** : H4 [Hypothèse], `getOrCreateStore` accepte-t-il un préchargement vide sans modifier `lib/store.ts` ? Le store ne change pas [Conv]. Si ce n'est pas le cas, arrêt obligatoire.
- **Dépend de** : L10.

### L12 — Galerie et recommandations
- **Critères** : FONC-7, FONC-10, FONC-11, SEC-2.
- **Fichiers** : `features/product/components/Gallery.tsx` (îlot, `{url, alt}[]`), `Recommendations.tsx` (Server Component, DTO `{code, slug, name}`, lien vers `/fr/produit/…` [D7]), `RecommendationsSkeleton.tsx` (hauteur fixe), `page.tsx`.
- **Dépend de** : L7. Aucun fichier en commun avec L10 et L11 (sauf `page.tsx` avec L8 et L9).

### L13 — Server action `addToCart`
- **Critères** : ACT-1, ACT-2, ACT-3 (partie U), ACT-4.
- **Fichiers** : `features/product/server/actions.ts` (`'use server'` + `server-only`, schéma zod, revalidation du cookie [Spec §4]), `actions.test.ts`, `features/product/server/cartSchema.ts` si le schéma est partagé.
- **Dépend de** : L5. Aucun fichier en commun avec L6 à L12.

### L14 — Îlot `AddToCart`
- **Critères** : FONC-6, ACT-5, TRACK-3.
- **Fichiers** : `features/product/components/AddToCart.tsx` (îlot ; props `code` et `labels` ; `aria-describedby` et `aria-live`), `PriceBlock.tsx` (bouton désactivé tant que le prix est absent [Spec §6]), `shared/tracking.ts` (nouveau, `push` seulement, sans `Router.events` ; `lib/tracking.ts` reste pour `pages/`).
- **Dépend de** : L11 (store), L13 (action), L9.

### L15 — Tracking
- **Critères** : TRACK-1, TRACK-2.
- **Fichiers** : `shared/ui/PageViewTracker.tsx` (îlot, `usePathname`), `features/product/components/ProductLoadedTracker.tsx` (îlot dans le Suspense du prix), `PriceBlock.tsx`, `app/fr/produit-next/layout.tsx`.
- **Dépend de** : L14 (`shared/tracking.ts`).

## Dépendances

```
L1 → L2 → L4 → L5 → L6 → L7 → L8 → L9 ─┐
L1 → L3                     L7 → L10 → L11 ─┼→ L14 → L15
                            L7 → L12        │
                  L5 → L13 ─────────────────┘
```

Lots dont le code peut avancer en parallèle (aucun fichier de code en commun) : L3 avec L2 et L4, L13 avec L6 à L12, L10 et L11 avec L8 et L9. En pratique, `/suite` traite un lot par invocation et `docs/progress.md` est commun à tous les lots : les lots s'enchaînent.

## Couverture des critères

| Lot | Critères |
|---|---|
| L1 | CACHE-1, CACHE-2 |
| L2 | ARCH-1, ARCH-2, ARCH-6, SEC-5 |
| L3 | SEC-3, SEC-1 (M) |
| L4 | ARCH-7, ARCH-8, FONC-5 (U) |
| L5 | STAT-4 (U), ARCH-3, ARCH-4 |
| L6 | STAT-1 à 5 |
| L7 | FONC-1, FONC-12, SEC-1 |
| L8 | FONC-2, FONC-5, CACHE-3 |
| L9 | FONC-3, FONC-4, CACHE-5 |
| L10 | FONC-8, FONC-9, CACHE-6, SEC-4 |
| L11 | FONC-13, FONC-14, CACHE-4, PERF-3 |
| L12 | FONC-7, FONC-10, FONC-11, SEC-2 |
| L13 | ACT-1 à 4 |
| L14 | FONC-6, ACT-5, TRACK-3 |
| L15 | TRACK-1, TRACK-2 |
| Étape 6 | PERF-1, 2, 4, ARCH-5, et tous les filets sur les deux URLs |

Les 50 critères de la spec §3 sont tous couverts.

## Après la mission (hors lots, spec §10)

C'est la bascule : `app/fr/produit/[slug]/[code]`, suppression de l'ancienne page, du store inutilisé et des `pages/api` devenues inutiles, et correction de S3 et S5 [D11]. **S6 reste hors périmètre** (risque accepté R4) [Décision, 2026-12-10 : la contradiction entre D11 et §10 est tranchée en faveur de §10].
