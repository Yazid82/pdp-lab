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

## Lot L16 (après le rapport, 2026-12-11)

Trois écarts du premier rapport, corrigés hors des 15 lots de la spec :

| Écart | Correction | Preuve |
|---|---|---|
| §6 « Prix en attente : bouton panier désactivé » | `PriceSkeleton` affiche le formulaire, champ et bouton `disabled` | contrôle HTTP (C1) : le fallback streamé contient `<button type="submit" disabled="">Ajouter au panier</button>` |
| Retour après connexion / déconnexion | `back` = chemin demandé (en-tête posé par le middleware), chemin local seulement | `backPath.test.ts` ; contrôle HTTP anonyme, C1, 404 ; `/api/login?…&back=` → 302 vers la PDP ; en-tête client forgé écrasé |
| « Quantité » et messages d'erreur en dur | clés `product.quantity`, `cart.error.*` ; l'action traduit ses `fieldErrors` | `actions.test.ts` (messages = traductions) ; filets ACT-5 et FONC-6 verts |

Vérifications : `npm run lint` 0 erreur (31 warnings, inchangé), `npm test` 53 tests sur 8 fichiers, `npm run build` OK, `e2e:new` 28/28, `e2e:after` (nouvelle page) 15/15, `e2e` (ancienne page) 28/28. `measure` (port 3100) : payload RSC 33,1 Ko anonyme, 33,2 Ko C1 et C2 (+0,5 Ko), aucune fuite, TTFB ≈ 256 ms.

Le bouton désactivé n'est couvert par aucun des 50 critères du §3 : c'est un état du §6 sans critère ni filet. Il est vérifié par un contrôle HTTP (`scripts/check-l16.mjs`), pas par un filet. La spec et `lots.md` ne sont pas modifiés (fichiers protégés) : un critère dédié reste à ajouter si on veut le garder sous filet.

## Écarts et risques restants
- `<img>` au lieu de `next/image`.
- Pas de `Vary: Cookie` (voir « À retenir »).
- `/api/login` redirige vers `back` sans le vérifier (redirection ouverte dans `pages/api`, à corriger à la bascule) ; la nouvelle page ne lui passe qu'un chemin local.
- Deux lectures produit par requête (middleware D13 + page).
- Risques acceptés R2 à R6 de la spec, en particulier R2 (`pages/api/*` expose encore `supplierCost` jusqu'à la bascule, D11).

## À retenir
- **La réponse publique ne varie pas selon le cookie.** Sans `customerId`, la page est la même pour tous les visiteurs : pas de prix personnalisé, pas de nom, pas de compteur panier (lu après l'hydratation), et `Cache-Control: public`. Avec `customerId`, la réponse est `private, no-store`. Mais l'en-tête `Vary` ne contient pas `Cookie` : un cache partagé ne distingue donc pas les deux cas par lui-même.
- **Un CDN devant le site doit ignorer son cache quand `customerId` est présent** : pas de lecture ni d'écriture en cache pour ces requêtes (règle de contournement sur le cookie, configuration hors du dépôt). Sinon, un client connecté peut recevoir la page publique (prix public au lieu du sien), et un `private` mal respecté peut exposer le prix d'un client à un autre.

- **Le bouton désactivé pendant le chargement du prix n'a ni critère ni filet.** C'est un état du §6 de la spec, vérifié seulement par `scripts/check-l16.mjs` (contrôle HTTP lancé à la main, serveur de test requis). À ajouter (critère dans la spec et filet e2e) si la page est reprise.

## Bascule (L17a à L17c, 2026-12-11)
Faite selon `docs/bascule.md`, tag de retour arrière `avant-bascule` (`705b729`).
- L17a (`1e4f052`) : `/fr/produit/[slug]/[code]` servi par `app/`, ancienne page supprimée, `/fr/produit-next/*` en 307 vers `/fr/produit/*` (B3).
- L17b (`e9d3a40`) : `components/product/*`, `components/NotFound.tsx` et `pages/api/{product,price,medias,recommendations,cart}` supprimés : S3, S5 et R2 fermés. Store conservé (B1) ; la spec le disait « inutilisé » à tort (B2).
- L17c : `e2e:new` supprimé, `check-l16.mjs` et `backPath.test.ts` sur l'URL finale, prefetch réactivé sur les liens des recommandations. `playwright.config.ts` non modifié (B4).

| Vérification (URL finale, port 3100) | Résultat |
|---|---|
| `npm run check` | lint 0 erreur (18 warnings, contre 31), 53 tests, build OK |
| `npm run e2e` (sans `PDP_BASE`) | 28/28 |
| `npm run e2e:after` (sans `PDP_BASE`) | 15/15 |
| `measure` anonyme / C1 / C2 | 200, `public` / `private, no-store`, payload RSC 33,0 / 33,1 / 33,1 Ko, HTML ≈ 51,8 Ko, TTFB ≈ 255 ms, aucune fuite (HTML et `.next/static`) |
| `node scripts/check-l16.mjs` | 12/12 |
| `git diff avant-bascule -- e2e/` | vide |

Restent ouverts : `/api/login` (S6), `lib/http.ts` et `Host` (S1), `account` dans le store de l'accueil via `/api/user`, passage de la redirection en 308 après confirmation. Détail : `docs/bascule.md` §5.
