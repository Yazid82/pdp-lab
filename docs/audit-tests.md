# Audit des tests

Date : 2026-12-11 · État audité : `32cca70` (L18, après la bascule) · Audit en lecture seule : aucun test lancé, aucun fichier modifié hormis celui-ci.
Mise à jour : 2026-12-12, pyramide finale après le renfort (section suivante) ; les §0 à §5 restent l'état audité.

Sources : `features/**/*.test.ts`, `shared/**/*.test.ts`, `e2e/**`, `scripts/check-l16.mjs`, `scripts/measure.mjs`, `playwright.config.ts`, `vitest.config.ts`, `eslint.config.mjs`, `docs/specs/migration-pdp.md` (§3, §6), code de `app/`, `features/product/`, `shared/`, `middleware.ts`, `lib/backend.ts`.

## Pyramide finale (2026-12-12, après les lots 1 à 7 du renfort, état `8b5da29`)

Les §0 à §5 ci-dessous gardent l'état audité le 2026-12-11 (114 tests, en sablier). Cette section donne l'état à la clôture du renfort [Décision, 2026-12-12] : PERF-4 reste indicatif, ARCH-1 à 5 sont reportés. Mêmes conventions de classement (§0) : un `it.each` ou une boucle compte pour autant de cas. Comptes relevés avec `vitest --reporter=json` et `playwright --list`.

### Nombre de tests par étage

| Étage | vitest | `e2e/` | `after-migration/` | `parcours/` | `measure:gate` | `check-l16` (manuel) | Total | Audit initial |
|---|---|---|---|---|---|---|---|---|
| Domaine | 35 | | | | | | 35 | 25 |
| Schéma | 9 | | | | | | 9 | 9 |
| Composant | 19 | | | | | | **19** | 0 |
| Intégration | 19 | 6 | 7 | | | 12 | 44 | 44 |
| Bout en bout | | 14 | 2 | 10 | | 6 | 32 | 22 |
| Transverse | 17 | 8 | 6 | 4 | 10 | | 45 | 14 |
| **Total** | **99** | 28 | 15 | 14 | 10 | 18 | **184** | 114 |

Détail des ajouts :
- **Domaine** (+10) : `canonical.test.ts` 5 (slug canonique, `productPath`), `cacheControl.test.ts` +5 (404 et redirection, lot 5).
- **Composant** (+19) : `AddToCart` 8, `CartCount` 5, `MegaMenuToggle` 2, `PriceBlock` 2, `Gallery` 1, `Recommendations` 1 (lots 1, 3 et 7).
- **Bout en bout** (+10) : `parcours.spec.ts` 2 (PARCOURS-1 et 2), `accessibilite.spec.ts` 8 (axe sur 5 écrans, `nav` nommées, 2 parcours clavier).
- **Transverse** (+31) : `cache.spec.ts` (`parcours/`) 4 (404 et redirection, anonyme et C1) ; `measure:gate` 10 contrôles (`.next/static`, puis payload, slices et fuites HTML en anonyme, C1 et C2) ; `scripts/measure-lib.test.ts` 17 (les signatures de PERF-3 suivent `lib/store.ts`).

### La forme

Ce n'est plus un sablier. L'étage composant est rempli, et 99 tests sur 184 (54 %) tournent dans vitest, sans serveur, en quelques secondes. Le haut reste épais : 67 tests demandent le serveur buildé (`e2e/`, `after-migration/`, `parcours/`, `measure:gate`), plus les 18 contrôles manuels de `check-l16`. Les filets `e2e/` sont figés : on ne peut pas descendre leurs cas d'un étage.

Qui lance quoi : `npm run check` (lint, 99 tests vitest, build, `measure:gate`) ; `npm run e2e` (28), `npm run e2e:after` (15), `npm run e2e:tests` (14). `scripts/check-l16.mjs` reste manuel ; ses sections 6 et 7 sont reprises dans un runner par PARCOURS-1 et 2.

### Ce que chaque étage attrape

| Étage | Il attrape | Il ne voit pas |
|---|---|---|
| Domaine | Règles pures : prix affiché, libellé de stock, vendable en rupture (D9), `back` local seulement, politique de `Cache-Control` (page, 404, redirection), slug canonique et chemin d'une fiche, traductions. | Le câblage : qui appelle la règle, et avec quoi. |
| Schéma | Paramètres d'URL et entrées de l'action refusés ou acceptés par zod. | Ce que la page fait d'un refus (404, message). |
| Composant | États du §6 dans l'UI : prix indisponible, rupture avec bouton actif, envoi en cours (bouton désactivé, un seul appel au double clic), messages `NOT_FOUND`, `VALIDATION` et réseau, `aria-invalid` et `aria-describedby`, `SET_CART_COUNT` et `add_to_cart` au succès, aucun événement à l'échec ; compteur sans nombre au rendu serveur puis lu au montage ; `aria-expanded` et Échap du menu ; vignette → image principale ; liens des recommandations par `productPath`. | Le vrai serveur, la vraie server action, l'hydratation, le réseau. |
| Intégration | Action + zod + backend réel (validation, `NOT_FOUND`, quantité, cookie panier) ; statuts HTTP (200, 404, redirection de slug), contenu du HTML initial, rendu sans JS. | Le comportement dans un navigateur avec JS. |
| Bout en bout | Parcours réels : ajout au panier, galerie, menu, tracking au chargement ; navigation client A → B et Retour (h1, prix, `page_view`, `product_loaded` une fois, compteur conservé, galerie remise à « Vue 1 », `back`) ; erreurs du panier affichées ; axe WCAG A/AA sur la PDP anonyme et C1, le menu ouvert, l'erreur de champ et la 404 ; clavier et focus visible. | Les pannes du backend, le rendu visuel, la performance. |
| Transverse | Cache (public en anonyme, privé connecté, 404 en `no-store`, redirection en `public, s-maxage=60`, isolation des clients) ; hydratation sans erreur ; fuites (HTML, réponses, `.next/static`) ; payload RSC < 128 kB ; aucune slice du store dans le payload ; une slice ajoutée ou une clé renommée dans `lib/store.ts` sans mise à jour des signatures. | PERF-4 (TTFB), les règles d'architecture (ARCH-1 à 5). |

Chaque test ajouté pendant le renfort a été vu rouge sur une casse volontaire, puis vert une fois la casse annulée (`docs/conventions.md`).

### Ce qui reste non couvert

Critères de la spec sans test automatique (6) :
- **PERF-4** (TTFB) : indicatif, affiché par `npm run measure`, sans seuil ni test [Décision, 2026-12-12].
- **ARCH-1 à 5** : reportés [Décision, 2026-12-12]. ARCH-1 et 2 reposent sur les règles de lint (rejouées par `npm run check`, mais rien ne vérifie qu'un import interdit échoue encore) ; ARCH-3 à 5 sur une revue faite une fois. Risque R22 ouvert.

Partiels, inchangés depuis l'audit : STAT-4 (« sans appel au backend »), FONC-14 (produit de référence seulement), SEC-2 (pas de test unitaire des DTO de `product.ts`), SEC-4 (`getCustomer` sans test unitaire), TRACK-1 et 2 au premier chargement (la navigation client est couverte par PARCOURS-1 et 2), ACT-3 (borne 999), ACT-4 (branche `catch`).

État du §6 sans test : recommandations en attente sans décalage de mise en page (CLS).

Risques du §3 encore ouverts : R3 (payload `RSC: 1` et son `Cache-Control`), R4 (307 de `/fr/produit-next/*`, seulement via `webServer.url`), R5 (backend en panne pendant le rendu, pas d'`error.tsx`, décision produit à prendre), R6 (`catch` de l'action), R8 et R9 (images externes, hors ligne), R14 (régression visuelle), R15 (CLS), R17 (`Vary: Cookie`, à décider côté CDN), R18 (encodage d'URL invalide), R19 en partie (le double clic est couvert, pas la saisie « abc »), R20 (`customerIdSchema`, `getCustomer`), R22 (configuration de lint ou de build).

Risques fermés par le renfort : R1 et R2 (lot 2), R7 et R13 (lot 1), R10 à R12 (lots 1 et 3), R16 (lot 5), R21 (lots 4 et 6).

Fiabilité (§4) : inchangée pour `e2e/` (filets figés, `networkidle` et attentes fixes). Les tests de `parcours/` attendent des signaux du `dataLayer` et testent un build neuf à chaque exécution (`reuseExistingServer: false`).

## 0. Conventions de classement

| Niveau | Définition retenue |
|---|---|
| Domaine | Fonction pure, sans I/O ni framework. |
| Schéma | Validation zod seule. |
| Composant | Un composant React rendu isolément. |
| Intégration | Plusieurs couches réelles ensemble : vitest (action + schéma + backend en mémoire), ou HTTP brut sur le serveur buildé, sans navigateur ou sans JS. |
| Bout en bout | Navigateur avec JS, parcours utilisateur. |
| Transverse | Propriété non fonctionnelle vérifiée sur plusieurs cas : cache, isolation, fuites, hydratation. |

Un test correspond à un cas exécuté : les `it.each` et les boucles `for` sont dépliés. Totaux : vitest 53 (comme dans `docs/progress.md`), `e2e/` 28, `e2e/after-migration/` 15, `check-l16.mjs` 18 contrôles, soit **114**.

## 1. Classement par niveau

### Détail

| Fichier | Tests | Niveau |
|---|---|---|
| `features/product/domain/price.test.ts` | 3 | Domaine |
| `features/product/domain/stock.test.ts` | 3 | Domaine |
| `features/product/domain/sellable.test.ts` | 3 | Domaine |
| `shared/http/backPath.test.ts` | 10 | Domaine |
| `shared/http/cacheControl.test.ts` | 3 | Domaine |
| `shared/i18n/server.test.ts` (`makeT`) | 3 | Domaine |
| `features/product/server/params.test.ts` | 9 | Schéma |
| `features/product/server/actions.test.ts` | 18 | Intégration (action + zod + backend réel, `cookies()` simulé) |
| `shared/i18n/server.test.ts` (`getT`) | 1 | Intégration (backend réel) |
| `e2e/statuts.spec.ts` (STAT-1 à 4) | 4 | Intégration HTTP |
| `e2e/contenu.spec.ts` FONC-1, FONC-2 | 2 | Intégration HTTP |
| `e2e/contenu.spec.ts` FONC-4, FONC-5 ×2, FONC-7, FONC-8, FONC-9 ×2, FONC-10 | 8 | Bout en bout |
| `e2e/panier.spec.ts` (FONC-6, TRACK-3 ×2) | 3 | Bout en bout |
| `e2e/tracking.spec.ts` (TRACK-1, TRACK-2 ×2) | 3 | Bout en bout |
| `e2e/cache.spec.ts` (CACHE-1, 2, 3 en HTTP ; CACHE-5 en HTTP et navigateur) | 4 | Transverse |
| `e2e/hydratation.spec.ts` (FONC-14 ×4) | 4 | Transverse |
| `e2e/after-migration/html-initial.spec.ts` FONC-3, 11, 12 | 3 | Intégration HTTP |
| `e2e/after-migration/html-initial.spec.ts` FONC-13 ×4 (navigateur sans JS) | 4 | Intégration (rendu serveur) |
| `e2e/after-migration/erreurs-panier.spec.ts` (ACT-5 ×2) | 2 | Bout en bout |
| `e2e/after-migration/cache-isolation.spec.ts` (CACHE-4, CACHE-6) | 2 | Transverse |
| `e2e/after-migration/fuites.spec.ts` (SEC-1 ×2, SEC-2, SEC-4) | 4 | Transverse |
| `scripts/check-l16.mjs` sections 1 à 5 | 12 | Intégration HTTP |
| `scripts/check-l16.mjs` sections 6 et 7 (A → B → connexion / déconnexion) | 6 | Bout en bout |

### Synthèse

| Niveau | vitest | `e2e/` | `after-migration/` | `check-l16` | Total | Part |
|---|---|---|---|---|---|---|
| Domaine | 25 | | | | 25 | 22 % |
| Schéma | 9 | | | | 9 | 8 % |
| Composant | 0 | | | | **0** | 0 % |
| Intégration | 19 | 6 | 7 | 12 | 44 | 39 % |
| Bout en bout | | 14 | 2 | 6 | 22 | 19 % |
| Transverse | | 8 | 6 | | 14 | 12 % |
| **Total** | 53 | 28 | 15 | 18 | 114 | |

### La forme est-elle une pyramide ?

Non, c'est un **sablier**.
- La base est saine : 34 tests purs (domaine et schéma), rapides et déterministes.
- L'étage composant est **vide**. Aucun îlot client (`AddToCart`, `CartCount`, `Gallery`, `MegaMenuToggle`, trackers) n'est testé isolément. Tous leurs états passent par le navigateur, ou ne sont pas testés du tout (voir §2).
- Le haut est lourd : 61 tests sur 114 (54 %) exigent le serveur de production buildé (intégration HTTP, bout en bout, transverse). Chacun paie les délais simulés du backend (120 à 200 ms par appel).
- `check-l16.mjs` (18 contrôles) n'est dans aucun runner ni dans `npm run check`. Il est lancé à la main contre un serveur démarré à part, et on peut l'oublier.
- `scripts/measure.mjs` n'est pas un test : il affiche des chiffres sans seuil et sort toujours avec le code 0.
- Les vérifications de lint et de build (ARCH-1 à 3) ont été faites une fois à la main ; elles ne sont pas rejouées.

## 2. Couverture des critères de la spec

Légende : D = domaine, S = schéma, C = composant, I = intégration (vitest ou HTTP), E = bout en bout, T = transverse, L = lint permanent, M = `measure` (manuel, non bloquant), ✗ = aucun test.

### Critères (§3)

| Critère | Test(s) | Niveau | Remarque |
|---|---|---|---|
| STAT-1 | `statuts.spec` STAT-1 | I | |
| STAT-2 | `statuts.spec` STAT-2 | I | |
| STAT-3 | `statuts.spec` STAT-3 | I | |
| STAT-4 | `statuts.spec` STAT-4 + `params.test` | I + S | **Partiel** : « sans appel au backend » n'est pas vérifié. |
| STAT-5 | STAT-2 et STAT-3 (vrai code HTTP) | I | Indirect. |
| FONC-1 | `contenu.spec` FONC-1 | I | |
| FONC-2 | `contenu.spec` FONC-2 | I | |
| FONC-3 | `html-initial.spec` FONC-3 | I | |
| FONC-4 | `contenu.spec` FONC-4 | E | |
| FONC-5 | `contenu.spec` FONC-5 ×2 + `stock.test` | E + D | |
| FONC-6 | `panier.spec` FONC-6 | E | |
| FONC-7 | `contenu.spec` FONC-7 | E | |
| FONC-8 | `contenu.spec` FONC-8 | E | |
| FONC-9 | `contenu.spec` FONC-9 ×2 | E | |
| FONC-10 | `contenu.spec` FONC-10 | E | |
| FONC-11 | `html-initial.spec` FONC-11 | I | |
| FONC-12 | `html-initial.spec` FONC-12 | I | |
| FONC-13 | `html-initial.spec` FONC-13 ×4 | I | |
| FONC-14 | `hydratation.spec` ×4 | T | **Partiel** : produit de référence seulement (ni rupture, ni 404, ni après une navigation). |
| CACHE-1 | `cache.spec` + `cacheControl.test` | T + D | M en plus. |
| CACHE-2 | `cache.spec` + `cacheControl.test` | T + D | |
| CACHE-3 | `cache.spec` | T | |
| CACHE-4 | `cache-isolation.spec` | T | |
| CACHE-5 | `cache.spec` | T | |
| CACHE-6 | `cache-isolation.spec` | T | |
| SEC-1 | `fuites.spec` ×2 | T | M en plus. |
| SEC-2 | `fuites.spec` | T | **Partiel** : seulement au niveau e2e ; les DTO de `features/product/server/product.ts` n'ont aucun test unitaire. |
| SEC-3 | `measure` seulement | M | **✗ automatique** : manuel, sans code de sortie. |
| SEC-4 | `fuites.spec` | T | `getCustomer` n'a pas de test unitaire. |
| SEC-5 | règle `no-restricted-syntax` / `no-restricted-imports` | L | Rien ne vérifie que la règle se déclenche toujours (voir ARCH-1). |
| PERF-1 | `measure` | M | **✗ automatique** : pas de seuil. |
| PERF-2 | `measure` | M | **✗ automatique**. |
| PERF-3 | `measure` + revue | M | **✗ automatique**. |
| PERF-4 | `measure` | M | **✗** (indicatif, accepté par la spec). |
| TRACK-1 | `tracking.spec` | E | **Partiel** : premier chargement seulement, pas après une navigation client. |
| TRACK-2 | `tracking.spec` ×2 | E | **Partiel** : idem. |
| TRACK-3 | `panier.spec` ×2 | E | |
| ACT-1 | `actions.test` | I | |
| ACT-2 | `actions.test` | I | L'affichage de `NOT_FOUND` dans l'UI n'est pas testé. |
| ACT-3 | `actions.test` + FONC-6 | I + E | **Partiel** : la borne haute acceptée (999) n'est jamais testée. |
| ACT-4 | `actions.test` | I | Le chemin `catch` (backend en panne) n'est pas testé. |
| ACT-5 | `erreurs-panier.spec` ×2 | E | `aria-invalid` n'est pas vérifié. |
| ARCH-1 | règle de lint | L | **✗** : la règle existe, mais aucun test ne vérifie qu'un import interdit échoue encore. |
| ARCH-2 | règle de lint | L | **✗** : idem. |
| ARCH-3 | vérifié une fois à la main (L5) | — | **✗**. |
| ARCH-4 | revue | — | **✗**. |
| ARCH-5 | revue | — | **✗**. |
| ARCH-6 | lint + build strict | L | Couvert par `npm run check`. |
| ARCH-7 | `server.test` (`makeT`) | D | |
| ARCH-8 | `price.test`, `stock.test`, `sellable.test` | D | |

**Aucun test automatique** pour : SEC-3, PERF-1 à 4, ARCH-1 à 5 (soit 10 critères sur 50). Les critères « verts » du rapport final reposent pour ces 10 sur une exécution manuelle ou une revue faite une fois.

### États d'interface (§6)

| Zone / état | Test(s) | Niveau | Statut |
|---|---|---|---|
| Prix en attente (squelette, bouton désactivé) | `check-l16` §1 (regex sur le HTML) | I manuel | **Partiel** : hors runner, et la regex casse au moindre changement de balisage. |
| Prix prêt | FONC-2, FONC-4, `price.test` | I + E + D | Couvert. |
| Prix indisponible (`price` null : pas de prix, bouton désactivé, pas de `product_loaded`) | — | — | **✗** |
| Stock > 0 / 0 | FONC-5, `stock.test` | E + D | Couvert. « Bouton actif en rupture » n'est vérifié que côté action (`actions.test`, D9), pas dans l'UI. |
| Ajout panier : envoi (bouton désactivé) | — | — | **✗** |
| Ajout panier : erreur `VALIDATION` | ACT-5 (quantité 0) | E | Couvert. |
| Ajout panier : erreur `NOT_FOUND` | — | — | **✗** |
| Ajout panier : erreur réseau | ACT-5 (`failPosts`) | E | Couvert. |
| Compteur avant hydratation | FONC-13, CACHE-4, FONC-14 | I + T | Couvert. |
| Recommandations en attente (hauteur fixe, pas de CLS) | — | — | **✗** |
| Page produit inconnu (404) | STAT-2 | I | Couvert. |

**États sans aucun test** : prix indisponible, envoi en cours, erreur `NOT_FOUND`, fallback des recommandations sans CLS.

## 3. Risques que les tests actuels ne verraient pas

| # | Risque | Pourquoi il passe aujourd'hui | Niveau le plus bas qui l'attraperait |
|---|---|---|---|
| **Parcours** | | | |
| R1 | Navigation client A → B (lien de recommandation) : h1 ou prix de A affiché sur B, `product_loaded` absent ou en double sur B, `page_view` sans le chemin de B, galerie pas remise à « Vue 1 », compteur panier perdu (`CartCount` se remonte, L18). | Tous les filets chargent une seule page ; `check-l16` §6/7 ne vérifie que l'URL, un `page_view` de plus et le lien de session, et il est manuel. | Bout en bout |
| R2 | Bouton Retour (B → A), y compris après une connexion sur B : cache du routeur client, header ou prix périmé, tracking en double ou absent. | Aucun test n'utilise `goBack`. | Bout en bout |
| R3 | Payload RSC d'une navigation client (`RSC: 1`) : son `Cache-Control` et l'absence de prix personnalisé en anonyme. Le middleware le gère d'après `docs/architecture.md` (mesuré en L1), mais rien ne le rejoue. | Les filets ne font que des requêtes de document. | Intégration HTTP |
| R4 | Redirection `/fr/produit-next/*` → `/fr/produit/*` (307, B3) : elle n'est testée qu'indirectement, par `webServer.url`. | Si elle casse, Playwright ne démarre plus, mais le message ne dit pas pourquoi. | Intégration HTTP |
| **Erreurs réseau et backend** | | | |
| R5 | Backend en panne pendant le rendu (`getPrice`, `getRecommendations` qui lèvent). Le segment n'a pas d'`error.tsx` : on ne sait pas si toute la page tombe ou seulement le bloc. | Le faux backend ne tombe jamais, et les filets ne peuvent pas l'injecter (il tourne dans le processus du serveur). | Intégration (vitest, backend simulé), après une décision produit |
| R6 | Server action avec un backend qui lève : la branche `catch` doit renvoyer `NOT_FOUND` sans détail (ACT-4). | Jamais exécutée. | Intégration (vitest, `vi.spyOn(backend, 'product')`) |
| R7 | Affichage du message `NOT_FOUND` et du message `VALIDATION` sans `fieldErrors.qty` (branche `labels.notFound`). | Pas de test composant ; l'e2e ne peut pas produire ces réponses. | Composant |
| R8 | Images externes `picsum.photos` lentes, cassées ou bloquées : image principale vide, pas de dimensions, LCP dégradé. | Aucun test ne vérifie que les images chargent ; les filets dépendent pourtant de ce réseau via `networkidle` (§4). | Bout en bout (`page.route` vers une image locale ou en erreur). **Module 13 (V0)** : images locales (`public/img/produits`), plus de réseau externe ; chargement vérifié par `parcours/mise-en-page.spec.ts` (V1). |
| R9 | Navigation client hors ligne (requête RSC qui échoue) : Next bascule en navigation pleine page ou affiche une erreur. | Non testé. | Bout en bout |
| **Accessibilité** | | | |
| R10 | **Vignettes de la galerie : des boutons sans nom accessible** (`<img alt="">` seul, sans `aria-label`), visible dans `features/product/components/Gallery.tsx`. axe le signalerait (`button-name`). | Le filet FONC-7 les sélectionne par `data-testid` : le défaut est invisible. | Composant (rôle et nom) ou bout en bout avec axe |
| R11 | Deux landmarks `navigation` sans libellé (méga-menu et fil d'Ariane), section des recommandations sans nom. | Aucun contrôle a11y. | Composant / bout en bout avec axe |
| R12 | Méga-menu : `aria-expanded`, fermeture avec Échap, focus, navigation au clavier (exigée par `docs/conventions.md`) ; focus visible. | FONC-8 clique à la souris. | Composant (état ARIA) ; bout en bout (clavier, focus) |
| R13 | Champ quantité en erreur : `aria-invalid`, annonce de l'erreur, focus remis sur le champ. | ACT-5 ne vérifie que `aria-describedby` et `aria-live`. | Composant |
| **Rendu visuel** | | | |
| R14 | Régression visuelle : CSS global, menu positionné par `top: 56` codé en dur, grille de la PDP, footer. | Aucune capture d'écran. | Bout en bout (`toHaveScreenshot`) |
| R15 | Décalage de mise en page (CLS) quand les squelettes du prix et des recommandations sont remplacés. | Aucune mesure. | Bout en bout (PerformanceObserver `layout-shift`) |
| **Divers** | | | |
| R16 | Le middleware pose `Cache-Control: public, s-maxage=3600` sur les **404** (réécriture) et sur la **redirection de slug** : un CDN garderait un 404 une heure, même après la création du produit. | STAT-2 et STAT-3 ne lisent pas l'en-tête. Le comportement voulu n'est pas décidé. | Intégration HTTP, après décision |
| R17 | Pas de `Vary: Cookie` (connu, `docs/progress.md`) : sans configuration du CDN, un client connecté recevrait la page anonyme en cache. | Hors dépôt ; aucun test ne fige la politique. | Intégration HTTP (assertion d'en-tête si une décision est prise) |
| R18 | Encodage d'URL invalide (`%E0%A4%A`) : le middleware renvoie 404 (`catch`). | Non testé. | Intégration HTTP |
| R19 | Quantité non numérique saisie (« abc » → `Number` donne `NaN`), double clic sur « Ajouter au panier ». | Seule la quantité 0 est testée dans l'UI. | Composant |
| R20 | `customerIdSchema` et `getCustomer` (cookie invalide, minuscules, client inconnu). | Pas de test unitaire ; couvert seulement par les chemins C1/C2 en e2e. | Schéma / intégration |
| R21 | Taille du payload qui repasse au-dessus de 128 kB, ou fuite dans `.next/static`. | `measure` n'est ni seuillé ni lancé automatiquement. | Transverse (script avec code de sortie) |
| R22 | Configuration de lint ou de build modifiée : ARCH-1/2 ne se déclenchent plus, ou un fichier serveur perd `import 'server-only'`. | Vérifiés une seule fois, à la main. | Transverse (vitest + API ESLint ; vitest qui lit les fichiers) |

## 4. Fiabilité des tests e2e (échecs au hasard)

### Facteurs communs

- **Isolation des données : bonne.** Chaque test a son propre contexte, donc ses propres cookies. Le panier vit dans un cookie, et le faux backend est en lecture seule. Les 4 workers en `fullyParallel` ne partagent aucun état.
- **Réseau externe** (corrigé au module 13, lot V0 : les médias sont désormais locaux, `/img/produits/…`). Les 6 médias venaient de `https://picsum.photos` (`lib/backend.ts`). Tous les tests qui attendent `networkidle` dépendent donc d'Internet et de la latence de ce service. S'y ajoute le prefetch RSC des 4 liens de recommandations (réactivé en L17c). Playwright déconseille `networkidle` pour cette raison.
- **Attentes fixes** (`waitForTimeout`) : elles servent à prouver une absence. Elles produisent plutôt des **faux verts** (l'événement arrive après la fenêtre) que des faux rouges, et elles rallongent la suite.
- **`reuseExistingServer`** (hors CI) : un serveur resté sur le port 3100 avec un ancien build est réutilisé. Le résultat est alors faux, mais pas aléatoire.
- Signaux d'attente sains : `page_view` et `product_loaded` dans le `dataLayer`, `expect.poll`, et des assertions qui réessaient d'elles-mêmes.

### Test par test

| Test | Risque | Cause |
|---|---|---|
| STAT-1, 2, 3, 4 | Faible | HTTP brut, déterministe. |
| FONC-1, FONC-2 | Faible | HTTP brut. |
| FONC-4 | Faible | Assertion qui réessaie (`toContainText`). |
| FONC-5 ×2 | Faible | Idem. |
| FONC-6 | Faible | `waitReady` avant l'action, `expect.poll` ensuite ; contexte neuf, donc N = 0. |
| FONC-7 | Faible | `waitHydrated` ; la galerie est hors Suspense. |
| FONC-8 | Faible | `waitHydrated` ; assertions de comptage qui réessaient. |
| FONC-9 ×2 | Faible | Rendu serveur, assertions qui réessaient. |
| FONC-10 | Faible | `waitReady`, puis comptage qui réessaie. |
| FONC-14 ×4 | **Moyen** | `networkidle` (picsum + prefetch) : risque de timeout à 30 s si le réseau externe traîne. |
| CACHE-1, 2, 3 | Faible | HTTP brut. |
| CACHE-5 | **Moyen** | `networkidle`. |
| TRACK-1 | Faible | Lu juste après le premier `page_view`. Faux vert possible si un second arrivait plus tard. |
| TRACK-2 ×2 | **Moyen** | `networkidle` + `waitForTimeout(500)` : dépend du réseau ; la fenêtre fixe peut manquer un doublon tardif (faux vert). |
| TRACK-3 succès | Faible | `expect.poll`. |
| TRACK-3 échec | **Moyen** (faux vert) | `waitForTimeout(1500)` : un événement plus tardif ne serait pas vu ; 1,5 s de perdue à chaque exécution. |
| FONC-3, 11, 12 | Faible | HTTP brut, corps lu en entier. |
| FONC-13 ×4 | Faible | JS désactivé, déterministe. |
| CACHE-4 | Faible | HTTP puis `expect.poll`. |
| CACHE-6 | Faible | HTTP brut. |
| SEC-1 ×2 | Faible | HTTP brut. |
| SEC-2 | **Moyen** | `networkidle` ; lit le corps de toutes les réponses, images externes comprises. |
| SEC-4 | **Moyen** | `networkidle`. |
| ACT-5 ×2 | Faible | `waitReady`, assertions qui réessaient. |
| `check-l16` §1 à 5 | Faible (aléa), **fragile** | Regex sur le balisage exact (`<aside class="aside" aria-busy="true">`…) : casse au moindre changement de markup. Port 3100 codé en dur. |
| `check-l16` §6, 7 | **Moyen** | Timeouts de 5 s (`waitForFunction`, `waitFor`) sur une machine chargée ; prefetch ; serveur démarré à la main. |

Aucun test n'est classé « élevé ». Pour objectiver : `npx playwright test --project=filets --repeat-each=10`, une fois en ligne et une fois avec picsum bloqué.

## 5. Tests à ajouter, par priorité

**Contraintes du dépôt.**
- `e2e/**` et `playwright.config.ts` sont interdits en écriture (filets, `.claude/settings.json`). Les nouveaux tests Playwright iraient donc dans un autre dossier (par exemple `tests/e2e/`), avec une config séparée (par exemple `playwright.extra.config.ts`), qui réutilise `e2e/helpers.ts` en import.
- Toute nouvelle dépendance demande un accord (CLAUDE.md, D5).

| Prio | Niveau | Outil | Ce qu'il vérifie | Risques / trous couverts |
|---|---|---|---|---|
| P1 | Composant | vitest + Testing Library + jsdom | `AddToCart` avec une action factice en prop et le vrai store : bouton désactivé pendant l'envoi ; double clic = un seul appel ; `NOT_FOUND` → message dans `aria-live` ; action rejetée → message réseau ; « abc » → erreur de champ, `aria-invalid` et `aria-describedby` ; succès → `SET_CART_COUNT` et `add_to_cart` ; échec → aucun événement. | §6 envoi et NOT_FOUND, R7, R13, R19 |
| P1 | Composant | idem | `PriceBlock` (composant async attendu puis rendu) : `price` null → pas de prix, bouton désactivé, pas de `product_loaded` ; stock 0 → « Rupture » et bouton actif. | §6 prix indisponible, D9 dans l'UI |
| P1 | Composant | idem (+ `react-dom/server`) | `CartCount` : rendu serveur « Panier » seul ; après montage, cookie `3` → « Panier (3) » ; cookie invalide → 0. `Gallery` : nom accessible des vignettes, changement d'image. `MegaMenuToggle` : `aria-expanded`, `hidden`. | FONC-13 au plus bas, R10, R12 |
| P1 | Bout en bout | Playwright (config séparée) | Parcours A → recommandation B : URL, h1 et prix de B, `page_view {path: B}` ajouté, `product_loaded` de B une seule fois, compteur conservé, galerie sur « Vue 1 », lien de session avec `back` = B. Puis Retour → A cohérent. Reprend `check-l16` §6/7 dans un runner. | R1, R2 |
| P1 | Bout en bout / transverse | `@axe-core/playwright` | Aucune violation axe (niveau A et AA) sur : PDP anonyme, PDP C1, menu ouvert, erreur de champ affichée, 404. Plus un parcours clavier : Tab jusqu'au bouton, Entrée sur le menu, Échap, focus visible. | R10 à R13 |
| P2 | Intégration | vitest | DTO de `product.ts` : liste blanche exacte des clés (`getProduct`, `getPrice`, `getRecommendations`, `getMedias`). Ramène SEC-2 au plus bas niveau. | SEC-2 |
| P2 | Intégration | vitest | Server action avec un backend qui lève → `NOT_FOUND` sans détail ; quantité 999 acceptée ; `getCustomer` avec cookie invalide, minuscules ou client inconnu → null, jamais `account`. | R6, R20, ACT-3 |
| P2 | Intégration HTTP | Playwright `request` (config séparée) | Requête `RSC: 1` : C1 → `private, no-store` ; anonyme → `public`, sans prix personnalisé. 307 de `/fr/produit-next/…` avec le bon `Location`. Encodage invalide → 404. `Cache-Control` des 404 et des redirections, une fois la règle décidée. | R3, R4, R16, R18 |
| P2 | Transverse | script Node (sans dépendance) | Gate `measure` : code de sortie non nul si le payload RSC ≥ 128 kB, ou si une fuite est trouvée dans le HTML ou dans `.next/static`, en anonyme, C1 et C2 ; à brancher en CI après le build. | PERF-1 à 3, SEC-3, R21 |
| P2 | Transverse | vitest + API ESLint (déjà installée) | `ESLint.lintText` sur des sources fictives placées sous `features/x/components/` et `features/x/domain/` avec un import interdit → erreur attendue. Un test qui parcourt `features/*/server/` et `shared/**/server*` et exige `import 'server-only'` en tête. | ARCH-1, 2, 4, R22 |
| P3 | Bout en bout | Playwright `toHaveScreenshot` (intégré) | Captures de la PDP (desktop et mobile), du menu ouvert et du 404, avec les images routées vers un fichier local pour la stabilité. | R14 |
| P3 | Bout en bout | Playwright + PerformanceObserver | CLS < 0,1 au chargement en C1 (squelette du prix) et pour les recommandations. | §6 recommandations en attente, R15 |
| P3 | Intégration | vitest (backend simulé) | Après une décision sur `error.tsx` : prix ou recommandations en panne → bloc de repli, reste de la page rendu. | R5 |
| P3 | Bout en bout | Playwright `context.setOffline` / `page.route` | Navigation client hors ligne ; images en erreur. | R8, R9 |
| P3 | Hygiène | — | Dans les nouveaux tests : pas de `networkidle`, images routées en local, pas de `waitForTimeout` (attendre un signal). Les filets existants restent tels quels. | §4 |

### Outils

| Outil | État | Usage | Recommandation |
|---|---|---|---|
| `@testing-library/react`, `@testing-library/user-event` | **À installer** (accord requis) | Tests composant. | Oui, P1. |
| `jsdom` (ou `happy-dom`) | **À installer** (accord requis) | Environnement DOM de vitest, par fichier (`// @vitest-environment jsdom`), sans toucher aux tests node existants. | Oui, avec Testing Library. |
| `@testing-library/jest-dom` | À installer | Matchers (`toBeDisabled`…). | Facultatif. |
| `@axe-core/playwright` | **À installer** (accord requis) | Audit a11y dans le navigateur. | Oui, P1. |
| MSW | Non installé | Simuler des API HTTP. | **Non recommandé** : le backend est en processus (`lib/backend`), sans HTTP à intercepter ; l'action est une prop dans les tests composant ; `page.route` couvre les pannes réseau dans le navigateur. |
| Playwright `toHaveScreenshot`, PerformanceObserver, ESLint API | Déjà disponibles | Visuel, CLS, lint testé. | Rien à installer. |
