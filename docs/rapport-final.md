# Rapport final — migration de la PDP vers App Router (étape 6)

Date : 2026-12-11 · Commit vérifié : `3d5f8fe` · Serveur de test : `npm run serve:test` (port 3100, build du jour).
Spec : `docs/specs/migration-pdp.md` (50 critères). Lots : `docs/specs/lots.md` (L1 à L15).

## Mesure avant / après [Mesure, 2026-12-11]

| Page | Visiteur | Statut | Cache-Control | TTFB méd. | HTML | Données client | Fuites HTML | Fuites `.next/static` |
|---|---|---|---|---|---|---|---|---|
| `/fr/produit/…` (avant) | anonyme | 200 | `public, s-maxage=3600, swr=3600` | 412 ms | 653,2 Ko | `__NEXT_DATA__` 640,2 Ko | 4 (interne, ERP, marge, IP) | aucune |
| | C1 | 200 | `private, no-cache, no-store…` | 251 ms | 653,2 Ko | 640,2 Ko | 4 | aucune |
| | C2 | 200 | `private, no-cache, no-store…` | 249 ms | 653,2 Ko | 640,2 Ko | 4 | aucune |
| `/fr/produit-next/…` (après) | anonyme | 200 | `public, s-maxage=3600, swr=3600` | 262 ms | 51,0 Ko | payload RSC **32,6 Ko** | **aucune** | aucune |
| | C1 | 200 | `private, no-store` | 261 ms | 51,1 Ko | **32,7 Ko** | **aucune** | aucune |
| | C2 | 200 | `private, no-store` | 259 ms | 51,1 Ko | **32,7 Ko** | **aucune** | aucune |

Les données envoyées au client passent de 640,2 Ko à 32,6 Ko (−95 %), sous le seuil de 128 kB (D8).

## Vérifications du jour

| Commande | Résultat |
|---|---|
| `npm run check` | lint 0 erreur (31 warnings : 29 dans l'ancien code, 2 `no-img-element` dans `Gallery`), 42 tests unitaires sur 7 fichiers, build OK |
| `npm run e2e` (ancienne page) | 28/28 verts |
| `npm run e2e:new` (nouvelle page) | 28/28 verts |
| `npm run e2e:after` (ancienne page) | 15 rouges (attendu : ils visent la nouvelle page) |
| `PDP_BASE=…/fr/produit-next npm run e2e:after` | 15/15 verts |
| `npm run measure` (6 cas ci-dessus) | aucune fuite sur la nouvelle page |
| `npx eslint --stdin` (4 imports interdits, sans fichier créé) | 4 erreurs `no-restricted-imports`, comme attendu |

## Critères (50/50)

| Critère | État | Preuve |
|---|---|---|
| STAT-1 à 5 | ✅ | `e2e:new` ; STAT-4 aussi en unitaire (schéma `params.ts`) ; 404 décidé par le middleware (D13) |
| FONC-1, 2, 4 à 10, 14 | ✅ | `e2e:new` 28/28 ; FONC-5 aussi en unitaire (`stock.ts`) |
| FONC-3, 11, 12, 13 | ✅ | `e2e:after` sur la nouvelle page, 15/15 |
| CACHE-1, 2, 3, 5 | ✅ | `e2e:new` + `measure` (en-têtes ci-dessus ; C2 voit 213.51 et jamais 257.47) |
| CACHE-4, 6 | ✅ | `e2e:after` nouvelle page |
| SEC-1, 2, 4 | ✅ | `e2e:after` nouvelle page ; SEC-1 aussi `measure` « ✓ Aucune fuite » |
| SEC-3 | ✅ | `measure` : rien dans `.next/static` |
| SEC-5 | ✅ | règle lint `no-restricted-syntax` + grep `headers.host` / `lib/http` vide |
| PERF-1, 2 | ✅ | 32,6 Ko / 32,7 Ko < 128 kB |
| PERF-3 | ✅ | plus de `__NEXT_DATA__` ni de slice ; `StoreProvider` sans préchargement |
| PERF-4 | ✅ (indicatif) | 262 ms contre 412 ms |
| TRACK-1 à 3 | ✅ | `e2e:new` |
| ACT-1 à 4 | ✅ | vitest (`actions.test.ts`, `cartSchema`) |
| ACT-5 | ✅ | `e2e:after` nouvelle page |
| ARCH-1, 2 | ✅ | eslint du jour : composant → `server/`, domaine → `react`, `next/navigation`, `../server` refusés |
| ARCH-3 | ✅ | vérifié en L5 (build cassé par une sonde, puis sonde retirée) ; pas relancé aujourd'hui |
| ARCH-4 | ✅ | `import 'server-only'` en tête des 9 fichiers serveur |
| ARCH-5 | ✅ | 7 îlots, exactement ceux du §5 ; props conformes (`medias`, `code`, `price`, `labels`, `action`, `disabled`, `label`) |
| ARCH-6 | ✅ | grep `any` / `@ts-ignore` / `eslint-disable` vide dans le nouveau code ; build strict |
| ARCH-7, 8 | ✅ | vitest |

## Écarts et risques restants
- §6 : le squelette du prix n'a pas de bouton panier désactivé pendant le streaming (le bouton est rendu dans le Suspense).
- Liens connexion et déconnexion sans paramètre `back` : on revient à `/`.
- Libellés « Quantité » et messages d'erreur en dur, sans clé de traduction ; `<img>` au lieu de `next/image`.
- Pas de `Vary: Cookie` : un CDN doit contourner son cache quand `customerId` est présent.
- Deux lectures produit par requête (middleware D13 + page).
- Risques acceptés R2 à R6 de la spec, en particulier R2 (`pages/api/*` expose encore `supplierCost` jusqu'à la bascule, D11).

## Suite (hors mission)
Bascule : servir `/fr/produit/…` depuis `app/`, supprimer l'ancienne page, `pages/api/*` (S3, S5, S6, D11) et le store inutilisé, remettre les liens internes (D7), puis relancer `npm run e2e` sur l'URL finale.
