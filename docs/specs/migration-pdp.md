# Spec — migration de la PDP vers App Router

Statut : à valider · Source : `docs/cadrage.md` (constats 1-8, S1-S9, P1-P4, M1-M9) · Date : 2026-12-10

Tags : [Code] fichier:ligne · [Mesure] · [Décision, date] · [Conv] `docs/conventions.md` · [Tech] · [Hypothèse] · [README]

## 1. Objectif et décisions

**Objectif** [README] : servir la PDP en App Router sur `/fr/produit-next/[slug]/[code]`. Les filets de la partie B doivent rester verts sans modification, le payload RSC doit faire moins de 128 kB (contre 640,3 Ko de `__NEXT_DATA__` au départ [Mesure]), sans aucune fuite, et C2 ne doit jamais voir le prix de C1.

| # | Décision | Source |
|---|---|---|
| D1 | Route dynamique. Sans cookie `customerId` : `Cache-Control: public, s-maxage=3600, stale-while-revalidate=3600` (posé par middleware ou en-tête). Avec le cookie : `private, no-store`. La faisabilité est vérifiée par le **lot 1** (investigation). | [Décision, 2026-12-10] |
| D2 | Le compteur panier est un îlot client (`CartCount`) qui lit le cookie `cartCount` après l'hydratation. Il n'est jamais rendu côté serveur. | [Décision, 2026-12-10] |
| D3 | Un Header dédié à `app/` dans `shared/ui/`. L'ancien `components/Header.tsx` reste intact jusqu'à la bascule. | [Décision, 2026-12-10] |
| D4 | L'accès backend se fait directement par `lib/backend` depuis `features/product/server/` (`server-only`), sans appel HTTP vers le serveur lui-même. Cela corrige S1 et P1. | [Décision, 2026-12-10] |
| D5 | Dépendances autorisées : `zod`, `@playwright/test`, `eslint` + `eslint-config-next`, `vitest`. Aucune autre. | [Décision, 2026-12-10] |
| D6 | Le HTML de description est considéré comme de confiance (H2). Il est rendu côté serveur sans assainisseur. | [Décision, 2026-12-10] |
| D7 | Pendant la phase temporaire, les liens internes (fil d'Ariane, recommandations) pointent vers `/fr/produit/…`. La redirection de slug de la nouvelle page pointe vers `/fr/produit-next/…`. | [Décision, 2026-12-10] |
| D8 | Le seuil de 128 kB porte sur la ligne « Payload RSC » de `measure` (l'équivalent de `__NEXT_DATA__`). | [Décision, 2026-12-10] |
| D9 | « Vendable » signifie : le produit existe. La règle est isolée dans `domain/` (`isSellable`) pour pouvoir être durcie plus tard. Un produit en rupture (stock 0, `G140804413`) reste ajoutable. | [Décision, 2026-12-10] |
| D10 | Les filets de statut acceptent une redirection de slug en **302 ou 307** : l'ancienne page répond 302 [Code] `[code].tsx:35`, et `redirect()` répond 307 [Tech]. | [Décision, 2026-12-10] |
| D11 | S3, S5 et S6 (`pages/api`) sont corrigées à la bascule, pas pendant les lots (voir §9). | [Décision, 2026-12-10] |
| D12 | `measure` est étendu : en plus du HTML, il cherche `sk_live_` et `supplierCost` dans les fichiers de `.next/static` (build local) et signale toute occurrence comme une fuite (constat 5, M8). Les réponses réseau (S2) restent couvertes par les filets e2e. | [PO, 2026-12-10] |

## 2. Contrat de page

URL : `/fr/produit-next/[slug]/[code]` (temporaire, jusqu'à la bascule [README]). Les filets reçoivent la base en variable : `PDP_BASE` = `http://localhost:3000/fr/produit` (ancienne page) ou `…/fr/produit-next` (nouvelle).

Produit de référence : `G140804400`, slug `coffret-coupe-moteur-pompe-1`. Prix public 313.99, C1 257.47 (−18 %), C2 213.51 (−32 %) [Code] `backend.ts:11-14,30`.

| Cas | Statut | Cache-Control | Corps |
|---|---|---|---|
| `code` invalide (schéma zod) ou inconnu | 404 | (celui de Next) | h1 « Produit introuvable » |
| Slug différent du slug canonique | 302 ou 307 (D10) | — | `Location: <base>/<slug canonique>/<code>` |
| Anonyme (pas de `customerId`) | 200 | `public, s-maxage=3600, stale-while-revalidate=3600` | Page complète avec le prix public dans le HTML |
| Connecté (`customerId=C1|C2`) | 200 | contient `private` et `no-store` | Page complète. Le prix personnalisé est streamé dans le HTML (Suspense). |

Contenu de la page : fil d'Ariane (Accueil + `categoryPath`), galerie (6 médias), h1 = `name`, ligne « marque · Réf. code », bloc prix + stock + quantité + bouton, description, caractéristiques, 4 recommandations. Header : logo, bouton « Produits ▾ » (méga-menu 8 × 5 liens), connexion/déconnexion, compteur panier. Footer : 6 colonnes × 4 liens + mentions légales [Code] `Header.tsx`, `Footer.tsx`, `ProductView.tsx:22-36`.

## 3. Critères d'acceptation

Chaque critère correspond à un comportement testable. **Vérif** indique où il est vérifié : filet e2e (`N` = vert dès maintenant sur l'ancienne page, `A` = `e2e/after-migration/`), unitaire (`U`), build, lint, `measure` (`M`) ou script.

### Statuts et routage
| # | Critère | Vérif |
|---|---|---|
| STAT-1 | La PDP du produit de référence répond 200. | e2e N |
| STAT-2 | Un code inconnu (`/x/NOPE`) répond 404 et affiche h1 « Produit introuvable ». | e2e N |
| STAT-3 | Un mauvais slug (`/x/G140804400`) répond 302 ou 307 avec `Location` = `<base>/coffret-coupe-moteur-pompe-1/G140804400` (chemin relatif à la base). | e2e N |
| STAT-4 | Un code qui ne respecte pas le schéma zod des paramètres (ex. `/x/%3Cscript%3E`) répond 404, sans appel au backend. | e2e N (404) + U (schéma) |
| STAT-5 | Le statut (404, redirection) est décidé avant le premier `Suspense` : la réponse porte le vrai code HTTP, pas un 200 suivi d'un contenu d'erreur. [Conv] | e2e N (STAT-2/3 sur la nouvelle URL) |

### Fonctionnel
| # | Critère | Vérif |
|---|---|---|
| FONC-1 | Le HTML (sans JS) contient `<h1>Coffret coupe moteur pompe 1</h1>` et « Réf. G140804400 ». | e2e N |
| FONC-2 | En anonyme, le HTML (sans JS) contient le prix public `313.99 €`. | e2e N |
| FONC-3 | En connecté C1, le HTML streamé (sans JS) contient `257.47 €` et « Votre prix client ». | e2e A |
| FONC-4 | En connecté C1, après hydratation, `[data-testid=price]` affiche `257.47`. | e2e N |
| FONC-5 | Stock affiché : « En stock (27) » pour le produit de référence ; « Rupture » pour `G140804413`. | e2e N + U (domain) |
| FONC-6 | Ajouter au panier avec une quantité de 2 fait passer `[data-testid=cart-count]` de N à N+2, et le compteur persiste après rechargement. | e2e N |
| FONC-7 | La galerie affiche 6 vignettes ; un clic sur la vignette k remplace l'image principale par le média k. | e2e N |
| FONC-8 | Le bouton « Produits ▾ » ouvre un méga-menu de 8 colonnes × 5 liens. Le footer affiche 6 colonnes × 4 liens. | e2e N |
| FONC-9 | En connecté C1, le header affiche « Bonjour Garage Martin » et un lien de déconnexion ; en anonyme, le lien « Se connecter (client test) ». | e2e N |
| FONC-10 | 4 recommandations sont visibles après chargement, avec des liens vers `/fr/produit/<slug>/<code>` (D7). | e2e N |
| FONC-11 | Les 4 recommandations sont présentes dans le HTML initial (sans JS) (P2). | e2e A |
| FONC-12 | Le `<title>` contient le nom du produit (P4). | e2e A |
| FONC-13 | Avant hydratation (HTML sans JS), `[data-testid=cart-count]` affiche exactement « Panier », sans aucun nombre, pas même `(0)`. Testé en anonyme et en C1, avec et sans cookie `cartCount=3` (D2). | e2e A |
| FONC-14 | Aucune erreur d'hydratation dans la console (messages `error` contenant « hydrat » ou erreur React #418/#423/#425) pendant le chargement de la PDP, dans les 4 cas : anonyme, C1, chacun avec et sans cookie `cartCount=3`. | e2e N (à confirmer à l'étape 4 ; s'il est rouge sur l'ancienne page, il va en A) |

### Cache et isolation
| # | Critère | Vérif |
|---|---|---|
| CACHE-1 | En anonyme : `Cache-Control` = `public, s-maxage=3600, stale-while-revalidate=3600`. | e2e N + M |
| CACHE-2 | En connecté (C1) : `Cache-Control` contient `private` et `no-store`. | e2e N + M |
| CACHE-3 | Une réponse `public` ne contient jamais de prix personnalisé (`257.47`, `213.51`, « Votre prix client »). | e2e N |
| CACHE-4 | Requête anonyme avec le cookie `cartCount=3` : la réponse est `public` et son HTML ne contient pas `(3)` (S4, D2). Après hydratation, le compteur affiche 3. | e2e A |
| CACHE-5 | C2 ne voit jamais le prix de C1 : avec `customerId=C2`, ni le HTML ni la page hydratée ne contiennent `257.47`, et le prix affiché est `213.51`. | e2e N |
| CACHE-6 | Une réponse `public` ne contient aucune donnée propre au visiteur : pas de nom client, pas d'historique de navigation (`config.history`, S4), pas d'IP ni de user-agent. | e2e A |

### Sécurité (fuites)
| # | Critère | Vérif |
|---|---|---|
| SEC-1 | Le HTML, en anonyme comme en connecté, ne contient ni `sk_live_`, ni `supplierCost`, ni `erpPayload`, ni `margin"`, ni `userIp`. | e2e A + M (« ✓ Aucune fuite ») |
| SEC-2 | Aucune réponse réseau reçue par le navigateur pendant le chargement de la PDP et un ajout au panier ne contient `supplierCost`, `erpPayload` ou `sk_live_` (S2). | e2e A |
| SEC-3 | Après `npm run build`, aucun fichier de `.next/static` ne contient `sk_live_` ni `supplierCost` (constat 5) : `measure` étendu (D12) n'y signale aucune fuite. | M |
| SEC-4 | `user.account` (`ACC-`) n'est jamais envoyé au client (S9, H7). | e2e A |
| SEC-5 | Le code de `app/`, `features/` et `shared/` ne construit aucune URL à partir de `req.headers.host` (S1) : l'accès backend est direct (D4). | lint/grep (lot) |

### Performance
| # | Critère | Vérif |
|---|---|---|
| PERF-1 | `npm run measure` sur la nouvelle URL : « Payload RSC » < 128 kB en anonyme. | M |
| PERF-2 | Idem en connecté C1. | M |
| PERF-3 | Le store client est préchargé uniquement avec la liste blanche du §5 (aujourd'hui vide) : aucune slice `config`, `menus`, `header`, `products` dans le payload. | M + revue |
| PERF-4 | TTFB anonyme médian ≤ celui de l'ancienne page (409 ms [Mesure]), sans attente de cascade HTTP (P1). Critère indicatif, non bloquant. | M |

### Tracking
| # | Critère | Vérif |
|---|---|---|
| TRACK-1 | `window.dataLayer` reçoit `page_view` avec `{path}` au chargement. | e2e N |
| TRACK-2 | `product_loaded` est envoyé une seule fois par affichage, avec `{code: 'G140804400', price: 313.99}` en anonyme et `price: 257.47` en C1. | e2e N |
| TRACK-3 | `add_to_cart` est envoyé avec `{code, qty}` après un ajout réussi, et pas en cas d'échec. | e2e N |

### Server action (voir §4)
| # | Critère | Vérif |
|---|---|---|
| ACT-1 | Les quantités 0, -5, 1.5, 1000, `"abc"` et l'absence de quantité → `{ok:false, error:'VALIDATION', fieldErrors:{qty}}`. | U |
| ACT-2 | Code produit inconnu → `{ok:false, error:'NOT_FOUND'}`. Code invalide (schéma) → `VALIDATION` avec `fieldErrors.code`. | U |
| ACT-3 | Entrée valide (anonyme ou connecté) → `{ok:true, count}`. Le cookie `cartCount` est incrémenté de `qty`. | U + e2e N (FONC-6) |
| ACT-4 | La réponse ne contient aucun détail interne (pas de stack, pas de message zod brut hors `fieldErrors`, pas de champ produit). | U |
| ACT-5 | L'UI affiche l'erreur de champ associée au champ (`aria-describedby`) et l'erreur globale annoncée (`aria-live`). [Conv] | e2e A |

### Architecture
| # | Critère | Vérif |
|---|---|---|
| ARCH-1 | `npm run lint` échoue si `features/**/components/**` importe `features/**/server/**`. | lint (vérifié une fois exprès, puis annulé) |
| ARCH-2 | `npm run lint` échoue si `features/**/domain/**` importe `react`, `next/*` ou `server/**`. | lint (idem) |
| ARCH-3 | `npm run build` échoue si un composant client importe un fichier `server-only`. | build (idem) |
| ARCH-4 | Tout fichier de `features/product/server/` et `shared/**/server*` commence par `import 'server-only'`. | revue + ARCH-3 |
| ARCH-5 | `'use client'` seulement sur les îlots du §5. Aucun îlot ne reçoit l'objet produit entier. [Conv] | revue |
| ARCH-6 | Pas de `any` ni de `@ts-ignore` dans le nouveau code ; `npm run build` passe en mode strict. [CLAUDE.md] | build + grep |
| ARCH-7 | `getT` côté serveur lève une erreur sur une clé manquante en dev/test, et renvoie la clé en prod (constat 8). | U |
| ARCH-8 | `domain/` est testé : prix affiché (format `313.99 €`, mention personnalisée), libellé de stock, `isSellable`. | U |

## 4. Server action `addToCart`

Fichier : `features/product/server/actions.ts` (`'use server'`, `import 'server-only'`) [README].

- **Entrée** (zod) : `{ code: string /^[A-Z0-9]{1,32}$/, qty: int 1..999 }` [README].
- **Identification** : `customerId` lu dans `cookies()` ; l'anonyme est accepté.
- **Autorisation** : `backend.product(code)` existe et `isSellable(product, customer)` (D9 : toujours vrai si le produit existe).
- **Effet** : `cartCount = cartCount courant + qty`, écrit dans le cookie (`Path=/; SameSite=Lax`). Il reste lisible par le client, ce qu'exige D2.
- **Sortie** [Conv] : `{ ok: true, count: number } | { ok: false, error: 'VALIDATION', fieldErrors: Record<string, string> } | { ok: false, error: 'NOT_FOUND' }`. Jamais d'exception vers l'UI.
- Le cookie `cartCount` lu côté serveur est revalidé (entier ≥ 0, sinon 0) : il est modifiable par le client (S5).

## 5. Ce qui part au client

| Îlot (`'use client'`) | Props | Raison |
|---|---|---|
| `StoreProvider` (layout `app/fr/produit-next/`) | `children` | Le même store Redux est conservé [Conv]. Préchargement : **liste blanche vide** (conséquence de D2 : `root.cart` est rempli après l'hydratation depuis le cookie ; `root.user` n'est pas nécessaire, H3). |
| `CartCount` | `label` | Lit `root.cart.count`. Au montage, dispatch `SET_CART_COUNT` depuis le cookie. |
| `MegaMenuToggle` | `label`, `children` (les 40 liens rendus côté serveur) | Ouvre et ferme le menu. Aucun arbre de menu en props. |
| `Gallery` | `medias: {url, alt}[]` | Change l'image principale. |
| `AddToCart` | `code`, `labels` (bouton, quantité, erreurs) | Appelle la server action, dispatch `SET_CART_COUNT`, push `add_to_cart`. |
| `ProductLoadedTracker` | `code`, `price` | Rendu dans le Suspense du prix ; push `product_loaded` une fois. |
| `PageViewTracker` | aucune | `usePathname` + push `page_view` (constat 7). |

Tout le reste est rendu par des Server Components : Header (sauf ses îlots), Footer, fil d'Ariane, h1, prix et stock, description, caractéristiques, recommandations. Ce qui n'est jamais envoyé : `internal`, `basePrice` brut d'un autre client, `account`, `clientSecret`, IP, user-agent, l'arbre de menu complet et les traductions non utilisées [Conv].

## 6. États d'interface

| Zone | État | Rendu |
|---|---|---|
| Prix | en attente (connecté, streaming) | Squelette dans le fallback du Suspense ; bouton panier désactivé |
| Prix | prêt | `313.99 € HT`, plus « — Votre prix client » si personnalisé |
| Prix | indisponible (`price` null) | Pas de prix ; bouton désactivé ; pas de `product_loaded` |
| Stock | > 0 / 0 | « En stock (n) » / « Rupture » (bouton actif, D9) |
| Ajout panier | envoi | Bouton désactivé pendant l'appel |
| Ajout panier | erreur `VALIDATION` | Message sous le champ quantité (`aria-describedby`) |
| Ajout panier | erreur `NOT_FOUND` ou réseau | Message global (`aria-live`) |
| Compteur panier | avant hydratation | Libellé « Panier » seul, sans aucun nombre, pas même `(0)` (FONC-13). Le nombre apparaît après l'hydratation, sans erreur d'hydratation (FONC-14). |
| Recommandations | en attente | Fallback de Suspense de hauteur fixe (pas de CLS) |
| Page | produit inconnu | `not-found.tsx` : h1 « Produit introuvable » (404) |

## 7. Filets (étape 4)

Playwright, dans `e2e/`, avec la base en `PDP_BASE`. Ils sont écrits et rendus verts sur l'ancienne page **avant** tout lot de code, puis ne sont plus modifiés [CLAUDE.md].

- `e2e/` (verts maintenant) : STAT-1 à 5, FONC-1, 2, 4 à 10, 14, CACHE-1, 2, 3, 5, TRACK-1 à 3.
- `e2e/after-migration/` (rouges sur l'ancienne page par construction) : FONC-3, 11, 12, 13, CACHE-4, 6, SEC-1, 2, 4, ACT-5.
- Hors e2e : ACT-1 à 4, ARCH-7, 8 (vitest) ; SEC-5 et ARCH-1 à 3, 6 (lint, build, dans les lots) ; SEC-3 et PERF (`measure`).

Le filet de redirection compare le `Location` relatif à la base (STAT-3), ce qui permet le même test sur les deux URLs. Le filet du compteur panier (FONC-6) part de l'état réel du compteur : il ne suppose pas un compteur à 0.

## 8. Dépendances

- Dépendances npm autorisées : D5 (`zod`, `@playwright/test`, `eslint`, `eslint-config-next`, `vitest`). Toute autre dépendance demande un accord.
- Scripts à ajouter : `lint`, `test` (vitest), `e2e` (Playwright). La règle `.claude/settings.json` vise `npm run check`, qui n'existe pas (M7) : à créer (`lint` + `test` + `build`) ou à signaler.
- `scripts/measure.mjs` est étendu (D12) dans un lot dédié. Ce n'est pas un filet : la règle « ne jamais modifier les filets » ne s'applique pas.
- Ordre : lot 1 = investigation D1 (cache public sur une route dynamique). Si l'investigation échoue, la spec revient à l'utilisateur (repli : `private` sur la route temporaire).
- Serveur : l'utilisateur lance `npm run build && npm start` ; l'agent ne lance jamais `npm start`.

## 9. Risques acceptés

- **R1** H5 non vérifiée : forcer `public` sur une route dynamique est peut-être impossible proprement en Next 15.5. C'est couvert par le lot 1, avec un repli à décider.
- **R2** Pendant la phase temporaire, `/api/product`, `/api/recommendations` et `/api/cart` (ancienne page) continuent d'exposer `supplierCost` et d'accepter n'importe quelle quantité (S3, S5). Correction à la bascule (D11).
- **R3** Description HTML non assainie (D6, S7).
- **R4** Identité simulée : n'importe qui peut fixer `customerId=C2` (S6, H1).
- **R5** Le cookie `cartCount` n'est pas HttpOnly (D2) : le client peut le modifier. L'action le revalide (§4).
- **R6** Les deux routeurs coexistent : CSS global chargé deux fois, ancien Header conservé (D3), liens vers l'ancienne page (D7).

## 10. Hors périmètre

- La bascule de l'URL `/fr/produit/…` et la suppression de l'ancienne page, de `pages/api/*` et du store inutilisé (fin de mission, après tous les critères).
- Correction de `/api/login` (S6) et de la connexion simulée.
- Priorité de l'image LCP (P4, `Gallery.tsx:10`), refonte visuelle, autres pages (accueil, catégories).
