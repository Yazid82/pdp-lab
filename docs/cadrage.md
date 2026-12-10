# Cadrage — migration de la PDP vers App Router

## Contexte
PDP en Pages Router (`pages/fr/produit/[slug]/[code].tsx`) : 640 Ko de `__NEXT_DATA__` et 3 fuites. Cible : App Router sur la route temporaire `/fr/produit-next/[slug]/[code]`, moins de 128 kB, aucune fuite, filets verts sans modification. Ce document est un cadrage : rien n'a été codé.

## 0. Mesures de référence [Mesure]
| | Anonyme | Connecté C1 |
|---|---|---|
| Statut / Cache-Control | 200 · `public, s-maxage=3600, swr=3600` | 200 · `private, no-cache, no-store…` |
| TTFB médian (5 passes) | **409 ms** | 249 ms |
| HTML / `__NEXT_DATA__` | 653,0 / **640,3 Ko** | 653,1 / 640,3 Ko |
| Slices | root 195,0 · config 195,0 · menus 143,7 · header 95,4 · products 9,8 · reste < 0,5 | identique |
| Fuites | clientSecret, données internes, userIp | identiques |

- Données : 2 216 clés de traduction (196 Ko) pour **14 clés utilisées** ; menu de 12 L1 × 10 L2 × 10 L3 (146 Ko) ; produit avec `internal: {erpPayload, supplierCost, margin}`.
- Le connecté répond plus vite que l'anonyme parce que l'anonyme attend `/api/price` côté serveur (150 ms), alors que le connecté charge son prix plus tard, côté client.

## 1. Tes constats
| # | Constat | Verdict | Preuves |
|---|---|---|---|
| 1 | config monté deux fois, envoyé en entier | **Confirmé** | [Code] `lib/store.ts:68-69` (`config` puis `root: combineReducers({ config, … })`). [Mesure] root et config pèsent tous deux 195 Ko, soit ~390 Ko sur 640. |
| 2 | Arbre du menu envoyé en entier, copié en partie dans header | **Confirmé, et c'est pire** | [Code] `store.ts:31-32` : l'arbre entier va dans `menus` (143,7 Ko). `store.ts:36` : `slice(0, 8)` garde **8 sous-arbres complets** avec les L3, `image` et `promo` (95,4 Ko). Affichage : `Footer.tsx:11-13`, 6 × (1 + 4) = 30 éléments ; `Header.tsx:32-35`, 8 × 5 = 40 liens. Les L3 ne sont jamais affichés. |
| 3 | Toutes les traductions envoyées, peu sont utilisées | **Confirmé** | [Code] `initApp.ts:9,13`, `store.ts:16`, `i18n.ts:4`. [Mesure] 14 clés sur 2 216, et le tout est envoyé deux fois (constat 1). |
| 4 | userIp dans `__NEXT_DATA__` sur une page en cache public | **Confirmé** | [Code] `_app.tsx:32,35` : la valeur est renvoyée par `getInitialProps`, donc sérialisée dans `props`. `[code].tsx:47` : la page est publique. Le CDN sert donc **l'IP du premier visiteur à tout le monde**. Même chose pour `userAgent` (`_app.tsx:33`). Le `x-forwarded-for` est falsifiable. |
| 5 | clientSecret et données internes dans le HTML | **Confirmé, et le secret est aussi dans le JS** | [Code] `initApp.ts:15` → `store.ts:17` (secret présent deux fois). [Mesure] `sk_live_` se trouve aussi dans `.next/static/chunks/pages/_app-*.js` : `initApp` est importé par `_app`, donc envoyé dans le bundle client. `measure` ne regarde que le HTML et ne le voit pas. Données internes : `pages/api/product.ts:6` renvoie tout, puis `[code].tsx:40` les met dans le store. |
| 6 | Prix connecté chargé dans un useEffect | **Confirmé** | [Code] `ProductAside.tsx:16-19`. Conséquences : le HTML connecté affiche un squelette sans prix (`:31`) et le bouton panier reste désactivé jusqu'au chargement (`:36`). |
| 7 | Tracking basé sur Router.events | **Confirmé** | [Code] `tracking.ts:9`, `_app.tsx:14`. `next/router` n'existe pas en App Router. `product_loaded` attend le prix (`ProductView.tsx:16-19`). |
| 8 | Traduction manquante sans erreur | **Confirmé** | [Code] `i18n.ts:5`. [Mesure] Les 14 clés utilisées existent aujourd'hui : le défaut est latent, rien n'est cassé à l'écran. |

## 2. Ce que tu as raté
### Sécurité
- **S1. Host header → SSRF et vol de session** (fort). [Code] `lib/http.ts:6,12-13` : l'URL du backend est construite avec `req.headers.host`, et le cookie de session est relayé. Avec `Host: evil.com`, le serveur envoie le cookie à evil.com.
- **S2. Les recommandations fuient les données internes, sans que `measure` le voie.** [Code] `backend.ts:35` renvoie des produits complets (avec `internal`) ; `Recommendations.tsx:13` les charge côté client. La fuite passe par le réseau, pas par le HTML.
- **S3. Les routes `/api/*` restent publiques.** `/api/product` exposera toujours `supplierCost` même quand la PDP sera propre (`api/product.ts:6`).
- **S4. Le nombre d'articles du panier se retrouve dans le cache public.** [Code] `initApp.ts:16` lit le cookie `cartCount`. Un visiteur anonyme qui a `cartCount=3` produit une page publique avec « Panier (3) », servie à tous. Même chose pour `config.history` (`_app.tsx:30`, `store.ts:18`), qui contient le chemin du premier visiteur.
- **S5. `/api/cart` ne valide rien** (`api/cart.ts:3-5`). Une quantité négative, décimale ou `NaN` passe ; le code produit n'est même pas envoyé (`ProductAside.tsx:22`) ; il n'y a pas de contrôle de méthode ; le cookie n'est pas HttpOnly et le client peut le modifier.
- **S6. Redirection ouverte** : `api/login.ts:4,7` accepte n'importe quel `back`. De plus, `customer` est libre : l'identité n'est qu'un cookie que n'importe qui peut fixer à `C2`. [Hypothèse] C'est voulu (connexion simulée), mais c'est hors périmètre et à signaler.
- **S7. XSS possible** : `Description.tsx:9` utilise `dangerouslySetInnerHTML` sur le HTML du backend, sans assainissement. [Mesure] Aucun `<script>` ni `onerror` dans les données actuelles.
- **S8. Paramètre non encodé dans la requête** : `[code].tsx:26-27`, `ProductAside.tsx:18`, `Recommendations.tsx:13` (`?code=${code}`).
- **S9. Données client dans le store** : `user.account` (ACC-001) est envoyé au navigateur (`store.ts:23`). C'est sans risque de cache (la page connectée est privée), mais c'est une donnée interne. [Hypothèse]

### Performance
- **P1. Cascade de requêtes** : `_app.tsx:27-29` attend `initApp` (user, traductions, menu), puis le produit et les médias, puis le prix (`[code].tsx:46`). Chaque appel fait en plus un aller-retour HTTP vers le serveur lui-même (`http.ts`). TTFB anonyme : 409 ms.
- **P2. Recommandations après l'hydratation** (`Recommendations.tsx:12-14`) : absentes du HTML (SEO), décalage de mise en page (CLS), requête supplémentaire.
- **P3. `initApp` se relance à chaque navigation client** (`_app.tsx:24-27`, `getInitialProps` dans `_app`) : `/api/user` est appelé à chaque fois. Les données de 30 Ko (menu, traductions) sont aussi présentes dans le bundle client.
- **P4. Titre générique** (`[code].tsx:15`) : pas de metadata par produit. L'image LCP n'a pas de priorité (`Gallery.tsx:10`).

### Ce qui cassera pendant la migration
- **M1. `Header` utilise `next/router`** (`Header.tsx:2,9,15`). Réutilisé tel quel dans `app/`, il plante (« NextRouter was not mounted »). Il faut `usePathname` ou un Header dédié à `app/`.
- **M2. Tous les composants lisent Redux et `useT`.** Aucun ne devient Server Component sans réécriture : il faut lui passer ses props.
- **M3. Cache-Control public et rendu dynamique sont incompatibles.** Dès qu'un Server Component lit `cookies()`, la route devient dynamique et Next met `private, no-store`. Garder une PDP anonyme en cache CDN, tout en streamant le prix connecté, est **la vraie difficulté de la migration**. Peut-on forcer un header via middleware ou `next.config headers()` sur une page dynamique ? [Hypothèse] Ce n'est pas certain en Next 15.5, à vérifier par `measure`.
- **M4. Statuts HTTP** : 404 et 302 doivent venir de `notFound()` et `redirect()` avant le premier `Suspense`. Aujourd'hui, le 302 ne se déclenche pas en navigation client (`[code].tsx:34`, `&& res`), et le rendu continue après `res.end()` (`_app.tsx:30`). Pendant la phase de route temporaire, la redirection doit pointer vers `/fr/produit-next/…`.
- **M5. `next/head`, `_document` (`dataLayer`, `_document.tsx:7`), `globals.css` importé dans `_app`** : tout est à refaire dans `app/layout.tsx` et via `generateMetadata`.
- **M6. Liens internes** : le fil d'Ariane et les recommandations pointent vers `/fr/produit/…`, donc vers l'ancienne page pendant la phase temporaire. C'est acceptable, mais c'est à décider.
- **M7. Outillage absent** : ni `e2e/`, ni Playwright, ni ESLint (pas de script `lint`), ni zod (seul zod est déjà autorisé). La règle `.claude/settings.json` vise `npm run check`, qui n'existe pas.
- **M8. Ce que `measure` ne voit pas** : le JS client (S2, constat 5), les réponses `/api/*` et la règle « C2 ne voit jamais le prix de C1 ». Il faut des filets dédiés.
- **M9. `any` partout** (`_app.tsx:26`, `store.ts:5,31,34,43`, `[code].tsx:26`…) : le nouveau code doit typer `Product` et les DTO publics.

## 3. Inventaire
| Élément actuel | Devient en App Router | Risque |
|---|---|---|
| `_app.getInitialProps` + `initApp` | Disparaît. Le user est lu dans `features/…/server` (`cookies()`), menu et traductions dans `shared/` côté serveur (`server-only`). | Fort (cache, M3) |
| `_app` `<Provider>` + `getOrCreateStore` | Îlot client `StoreProvider` dans le layout `app/fr/produit-next/`, préchargé avec la liste blanche ci-dessous | Moyen |
| `_app` `startPageTracking` (Router.events) | Îlot client `PageViewTracker` (`usePathname` + `useEffect`) | Moyen |
| `_app` userIp / userAgent | Supprimés | Faible |
| `_document` (dataLayer) | `app/layout.tsx` : `<html lang="fr">` + script inline | Faible |
| `Layout` | Layout serveur | Faible |
| `Header` | Server Component (logo, login/logout via `cookies()`), avec deux îlots : `MegaMenuToggle` (les 40 liens rendus côté serveur et passés en `children`) et `CartCount` (Redux `root.cart`) | Moyen (M1) |
| `Footer` | Server Component, sans menu dans le store | Faible |
| `NotFound` | `not-found.tsx` + `notFound()` | Faible |
| page `getInitialProps` (produit, 404, 302) | `page.tsx` : `getProduct` dans `server/`, puis `notFound()` / `redirect()` **avant** le Suspense | Moyen |
| `ProductView` | Server Component (h1, réf.) | Faible |
| `Breadcrumb`, `Description`, `Attributes` | Server Components, avec traductions côté serveur (`Description` : décider l'assainissement, S7) | Faible |
| `Gallery` | Îlot client, props `{url, alt}[]` | Faible |
| `ProductAside` – prix | Server Component asynchrone dans un `<Suspense>` : prix public (anonyme) ou personnalisé (cookie). Calcul de l'affichage dans `domain/`. | **Fort** (cache C1/C2) |
| `ProductAside` – quantité + bouton | Îlot client `AddToCart` : props `{code, labels}` ; appelle la server action ; dispatch `SET_CART_COUNT` | Moyen |
| `/api/cart` | **Server action** `features/product/server/actions.ts` (zod, identification, autorisation, réponse typée) | Moyen |
| `product_loaded` | Petit îlot client rendu **dans** le Suspense du prix, props `{code, price}` | Moyen (filet) |
| `add_to_cart` | Envoyé par l'îlot `AddToCart` | Faible |
| `Recommendations` | Server Component dans son propre `<Suspense>`, DTO `{code, slug, name}` | Faible |
| `/api/product`, `/api/recommendations` | Restent pour `pages/` jusqu'à la bascule, puis on les restreint ou les supprime (S2, S3) | Moyen |
| `/api/price`, `/api/medias`, `/api/menu`, `/api/translations`, `/api/user` | Inutiles pour `app/` (accès backend direct) ; suppression à la bascule | Faible |
| `/api/login` | Inchangée (hors périmètre), sauf décision sur S6 | Faible |
| `lib/http.ts` | `shared/http`, plus d'appel HTTP vers soi-même (S1) ; `server-only` pour l'accès backend | Moyen |
| `lib/i18n.ts` | `shared/i18n` serveur `getT(keys)`, qui lève une erreur en dev/test sur une clé manquante ; les îlots reçoivent leurs textes en props | Faible |
| `lib/backend.ts` | Importé par `features/product/server/*` avec `server-only`, plus des DTO publics sans `internal` | Faible |
| middleware | Seulement si besoin, pour Cache-Control (décision D1) | Fort |

**Liste blanche Redux** (store inchangé, préchargement partiel ; `combineReducers` remplit les clés absentes avec leur valeur initiale) :
- `root.cart` (`{count}`) : lu par `CartCount` et modifié par `AddToCart`. **Seule slice nécessaire.**
- `root.user` : seulement si un îlot client en a besoin (le Header serveur n'en a pas besoin). Recommandation : **ne pas précharger**.
- Exclus : `config` (deux fois), `menus`, `header`, `products`, et toutes les autres slices.

## 4. À la fin
### a) Décisions à prendre
1. **D1 Cache anonyme vs dynamique.** Recommandation [Tech] : route dynamique, puis Cache-Control public posé quand il n'y a pas de cookie `customerId` (middleware ou en-tête), vérifié par `measure`. Rien de propre à un visiteur dans la réponse anonyme (pas de cartCount serveur). Alternative : PPR / `use cache` (expérimental en 15.5), ou accepter `private` sur la route temporaire.
2. **D2 Compteur panier dans une page publique.** Recommandation : lu côté client (îlot `CartCount`) depuis le cookie ou après hydratation, jamais rendu côté serveur en anonyme. Alternative : `cartCount` dans le store préchargé, seulement en connecté.
3. **D3 Header partagé `pages/` et `app/`.** Recommandation : un Header pour `app/` (dans `shared/ui`), l'ancien reste intact jusqu'à la bascule. Alternative : le rendre compatible avec les deux routeurs (`usePathname` existe dans `next/navigation` pour `pages/`).
4. **D4 Accès backend.** Recommandation : appel direct à `lib/backend` depuis `server/` (supprime S1 et la cascade HTTP). Alternative : garder `/api/*` via HTTP avec un hôte fixe.
5. **D5 Outillage.** Recommandation : installer zod (autorisé) ; demander l'accord pour `@playwright/test` et `eslint` + `eslint-config-next` (nécessaires au README, mais ce sont de nouvelles dépendances).
6. **D6 Description HTML.** Recommandation : HTML considéré de confiance, rendu côté serveur, en le notant. Alternative : un assainisseur (nouvelle dépendance).
7. **D7 Liens pendant la route temporaire.** Recommandation : liens vers `/fr/produit/…` (l'ancienne page) jusqu'à la bascule, et 302 de slug vers `/fr/produit-next/…`.

### b) Questions
1. Le seuil de 128 kB porte-t-il sur le seul payload RSC (comme l'affiche `measure`) ou sur le HTML entier ?
2. Filet « prix dans le HTML » : anonyme seulement ? Aujourd'hui, le prix connecté n'est **pas** dans le HTML, donc ce filet serait rouge sur la page actuelle.
3. Server action, « autorisation : le produit est-il vendable à cet utilisateur » : aucune règle n'existe dans les données. Faut-il en inventer une (par exemple `stock > 0`) ou accepter tout produit existant ?
4. Les filets de la partie B sont-ils écrits par toi ou par moi, et ciblent-ils les deux URLs (ancienne et temporaire) ?
5. Faut-il corriger S3, S5 et S6 dans `pages/api` maintenant, ou seulement à la bascule ?
6. `measure` doit-il être étendu (JS client, réponses `/api`) ? C'est un script, pas un filet, mais c'est la mesure de référence.

### c) Hypothèses
- H1 La connexion simulée (`api/login`, cookie libre) est volontaire et hors périmètre.
- H2 Les données `descriptions` sont du HTML de confiance (aucun script trouvé aujourd'hui).
- H3 `root.user` n'a pas besoin d'être côté client une fois le Header passé côté serveur.
- H4 Un préchargement partiel de `root` (sans `config`) est accepté par Redux sans modifier les reducers.
- H5 La possibilité de forcer Cache-Control public sur une page App Router dynamique reste à vérifier en Next 15.5.
- H6 Un Header compatible avec les deux routeurs est faisable, mais il vaut mieux l'éviter (D3).
- H7 `user.account` est une donnée interne à ne pas envoyer.
- H8 Le 302 de slug reste en 302 (attendu par le filet), et non en 308.

## Vérification (pour les lots suivants)
`npm run build`, `npm run measure` (anonyme et C1) sur `/fr/produit-next/…`, grep de `sk_live_` / `supplierCost` dans `.next/static`, filets Playwright verts, test unitaire de la server action (0, -5, 1.5, code inconnu), import interdit qui fait échouer le lint.
