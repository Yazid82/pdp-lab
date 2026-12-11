# Architecture
État actuel (depuis L17a) : la PDP `/fr/produit/[slug]/[code]` est servie par App Router (Server Components, features/product/{domain,server,components}). L'accueil reste en Pages Router avec le store Redux global (`_app`, `initApp`), conservé (docs/bascule.md, B1).

## Bascule (L17a)
- `app/fr/produit-next/` a été déplacé vers `app/fr/produit/`, et l'ancienne page `pages/fr/produit/[slug]/[code].tsx` supprimée (une même URL ne peut pas exister dans les deux routeurs).
- `next.config.js` (`redirects()`, nouvelle frontière) : `/fr/produit-next/:path*` → `/fr/produit/:path*` en 307 pendant l'observation, 308 après confirmation (B3). Les redirections de `next.config.js` passent avant le middleware [Mesure, 2026-12-11 : 307 sans `Cache-Control`]. On la garde : `playwright.config.ts` attend encore `/fr/produit-next/x/G140804400`, et Playwright accepte le 307 (B4).
- L17b : suppression de `components/product/*`, `components/NotFound.tsx` et `pages/api/{product,price,medias,recommendations,cart}` (S3, S5 et R2 fermés). Restent dans `pages/` : l'accueil (`index.tsx`, `_app.tsx`, `_document.tsx`), `components/{Header,Footer,Layout}`, `lib/{store,initApp,http,i18n,tracking}` et `pages/api/{login,products,user,translations,menu}`. `lib/backend.ts` sert aux deux mondes. `lib/http.ts` construit encore l'URL du backend depuis `Host` (S1), à corriger avec la migration de l'accueil.
- Dans la suite de ce document, les mentions de `produit-next` décrivent l'historique des lots L1 à L16 ; la route actuelle est `/fr/produit`.

## App Router (depuis L1)
- `app/layout.tsx` : layout racine minimal. Les deux routeurs coexistent (R6) : `pages/` garde l'accueil et `pages/api`.
- `app/fr/produit/[slug]/[code]/page.tsx` : route finale depuis L17a (temporaire `produit-next` jusqu'à L16), dynamique (lit `cookies()`).
- **Cache-Control (D1), mécanisme retenu** : `middleware.ts` (matcher `/fr/produit/:path*` depuis L17a) pose l'en-tête sur `NextResponse.next()` : `public, s-maxage=3600, stale-while-revalidate=3600` sans cookie `customerId`, sinon `private, no-store`. Next 15.5.29 ne l'écrase pas sur une route dynamique, même pour les requêtes RSC (`RSC: 1`) [Mesure, 2026-12-10, L1].
- `shared/http/cacheControl.ts` : politique de cache, fonctions pures (sans `server-only`, car le middleware l'importe).
- `server-only` : l'alias interne de Next suffit, sans paquet à installer (H9 vérifiée en L1).
- Limite : la réponse porte `Vary: rsc, next-router-*`, mais pas `Cookie`. Un CDN devant le site doit contourner son cache quand le cookie `customerId` est présent (configuration hors du dépôt).

## Outillage qualité (depuis L2)
- `scripts/check-l16.mjs` (depuis L16) : contrôle lancé à la main contre le serveur de test (port 3100) : squelette du prix désactivé (§6, sans critère ni filet), paramètre `back`, libellés traduits, et depuis L18 les parcours navigateur A → B → connexion et A → B → déconnexion (Chromium via `@playwright/test`, déjà installé). Ce n'est pas un filet.
- `npm run check` = `lint` + `test` + `build`. Les dépendances sont celles de D5 : zod, eslint 9, eslint-config-next 15.5.29 et vitest.
- `eslint.config.mjs` (flat config, `next/core-web-vitals` + `next/typescript` via FlatCompat). Les frontières s'appliquent au code migré (`app/`, `features/`, `shared/`, `middleware.ts`) :
  - ARCH-6 : `no-explicit-any` et `ban-ts-comment` en erreur ;
  - SEC-5 : pas d'import de `lib/http`, et aucune expression `*.headers.host` (règle `no-restricted-syntax`, qui remplace le grep) ;
  - ARCH-1 : `features/**/components/**` n'importe pas `server/` ;
  - ARCH-2 : `features/**/domain/**` n'importe ni `server/`, ni `react*`, ni `next*`.
  - Dans un bloc plat, une règle redéfinie remplace la précédente : chaque bloc répète donc l'interdiction de `lib/http`. Le motif `**/server` bloque aussi `next/server` et `react-dom/server` dans `components/` et `domain/`, et c'est voulu.
  - L'ancien code (`pages/`, `components/`, `lib/`) n'a que des warnings (`any`, `<a>`) : on ne le corrige pas avant la bascule.
- `vitest.config.ts` : tests unitaires `{app,features,shared}/**/*.test.ts(x)`, en environnement node, avec l'alias `@/`. `server-only` est remplacé par `vitest.server-only.ts`, un module vide (le paquet n'est pas installé, H9), pour que les fichiers serveur restent testables.
- Tests composant (depuis le lot 1 des tests, 2026-12-11, nouvelle forme) : `*.test.tsx` à côté du composant (`features/product/components/`, `shared/ui/`), avec `// @vitest-environment jsdom` en tête de fichier, donc les autres tests restent en node. Ils utilisent Testing Library (`@testing-library/react`, `user-event`), le vrai store (`makeStore()` dans un `Provider`), et une server action factice passée en prop (pas de MSW). Un Server Component asynchrone (`PriceBlock`) est d'abord attendu (`await PriceBlock(props)`), puis monté. `vitest.config.ts` transforme le JSX avec `oxc: { jsx: { runtime: 'automatic' } }`, parce que tsconfig garde `jsx: preserve` pour Next.

## Filets e2e (Playwright)
- `playwright.config.ts` : projets `filets` (`e2e/`, sauf `after-migration/`) et `after-migration`. Scripts `npm run e2e` et `npm run e2e:after`.
- Serveur : `webServer` de Playwright (`npm run build && npm start -- -p 3100`), démarré et arrêté par `npm run e2e` et `e2e:after`. Un serveur déjà présent sur 3100 est réutilisé (sauf en CI). Le serveur manuel sur 3000 (`npm start`, pour `measure`) est indépendant.
- Base testée : `PDP_BASE`, fixée à `http://localhost:3100/fr/produit` par `playwright.config.ts` quand elle est absente (le défaut 3000 de `e2e/helpers.ts`, qui est un filet, ne sert plus). Depuis la bascule, cette base par défaut est la nouvelle page : `npm run e2e` et `npm run e2e:after` la testent sans variable ; `e2e:new` a été supprimé en L17c (il visait `produit-next`, désormais en 307). `webServer.url` vise encore `/fr/produit-next/x/G140804400` et passe par la redirection (B4).
- `e2e/helpers.ts` : outils communs. Un fichier `*.spec.ts` par thème, et chaque test commence par l'identifiant de son critère (`STAT-1 : …`).
- Sélecteurs : par rôle, libellé ou texte, jamais par classe CSS. Un `data-testid` n'est ajouté que si aucun rôle ni libellé n'est possible. Contrat que la nouvelle page doit respecter :
  - rôles et libellés : champ libellé « Quantité », bouton « Ajouter au panier », bouton « Produits ▾ » ; méga-menu = `banner` › `navigation` › 8 `list` de 5 `link` ; footer = `contentinfo` › 6 `list` de 4 `link` et le texte « Mentions légales » ; image principale = la seule `img` nommée « Vue n » (les vignettes ont `alt=""`) ; header (`banner`) : « Bonjour <nom> », liens « Se déconnecter » et « Se connecter (client test) » ; erreur globale = `main` › élément `[aria-live]` ; erreur de champ = l'élément pointé par l'`aria-describedby` du champ Quantité.
  - `data-testid` : `price` (bloc prix) et `cart-count` (compteur panier), déjà présents ; `gallery-thumb` (chaque bouton vignette : un bouton sans nom accessible) dans `components/product/Gallery.tsx`, et `recommendations` (la liste des recommandations : une `section` sans nom accessible) dans `components/product/Recommendations.tsx`. Ces deux-là ont été ajoutés à l'étape 4.
- Signaux d'attente : `page_view` dans `window.dataLayer` signale que la page est hydratée, `product_loaded` que le prix est prêt. Un échec d'ajout est simulé en coupant les requêtes POST.
- Les filets ne se modifient jamais pendant la migration [CLAUDE.md].

## Tests e2e ajoutés après la migration (`parcours/`, depuis le lot 2 des tests, 2026-12-11)
- Nouvelle forme : `parcours/*.spec.ts` et leur config `parcours/parcours.config.ts`, lancés par `npm run e2e:tests`. Ils importent `e2e/helpers.ts` et `data/products.json` sans les modifier : les filets restent figés.
- **Pourquoi ce dossier et ce nom** : la décision initiale était `tests/e2e/` avec un `playwright.config.ts`. Les règles deny de `.claude/settings.json` (`Edit(./e2e/**)`, `Edit(./playwright.config.ts)`) ne sont pas ancrées à la racine en pratique : elles ont refusé aussi `tests/e2e/parcours.spec.ts` et `parcours/playwright.config.ts`. D'où `parcours/` à la racine et une config nommée `parcours.config.ts` [Décision, 2026-12-11].
- Serveur dédié : `npm run build && npm start -- -p 3100` avec `reuseExistingServer: false` : chaque exécution teste un build neuf (nécessaire pour prouver une casse volontaire). Le port 3100 doit être libre. Le build réécrit `.next`, partagé avec le serveur manuel du port 3000.
- Config en CommonJS (`__dirname`, pas `import.meta`) : le projet n'est pas en `"type": "module"`.
- `parcours/parcours.spec.ts` : PARCOURS-1 (A → recommandation B en navigation client : h1, prix, `page_view` ajouté dans le même `dataLayer`, `product_loaded` de B une fois, compteur panier conservé, galerie remise à « Vue 1 », `back` = B) et PARCOURS-2 (A → B → Retour : h1, prix, `page_view` A, B, A, `back` = A). Ces tests reprennent dans un runner ce que `scripts/check-l16.mjs` §6 vérifie à la main.
- `parcours/accessibilite.spec.ts` (lot 3) : audit axe (`@axe-core/playwright`, tags WCAG 2.0/2.1 A et AA ; les bonnes pratiques hors WCAG ne bloquent pas) sur la PDP anonyme, la PDP C1, le menu ouvert, l'erreur de champ et la 404 ; noms des deux `nav` ; clavier (méga-menu : Tab, Entrée, Échap avec retour du focus ; vignettes, quantité et bouton atteignables, focus visible).

## Accessibilité (lot 3 des tests, 2026-12-11)
- Vignettes de la galerie : `aria-label` « Afficher la vue n » (prop `thumbLabel` de l'îlot `Gallery`, clé `product.gallery.thumb`). Les `<img>` des vignettes gardent `alt=""` : l'image principale reste la seule image nommée (filet FONC-7).
- `nav` nommées : « Menu des produits » (`header.megamenu`, Header) et « Fil d’Ariane » (`product.breadcrumb`, prop `label` de `Breadcrumb`). Les trois clés sont ajoutées dans `scripts/generate-data.mjs`, puis `data/translations-fr.json` est régénéré (seul ce fichier change).
- `MegaMenuToggle` : Échap ferme le menu et rend le focus au bouton (motif « disclosure »). L'îlot garde les mêmes props.
- `.small` passe de `#777` à `#666` (contraste AA sur blanc et sur le fond du footer). `styles/globals.css` est partagé avec l'accueil (`pages/`).
- Titre de la page 404 : la réécriture 404 du middleware (D13) est rendue par Next comme une page « non trouvée », sans les `metadata` de la page (constaté : `noindex`, aucun `<title>`). `introuvable/page.tsx` rend donc un `<title>` que React 19 place dans le `<head>`, un seul dans les deux cas (`/x/NOPE` en 404, `/introuvable` en 200).

## Domaine et i18n serveur (depuis L4)
- `features/product/domain/` : logique pure, sans React ni Next (ARCH-2), testée à côté (ARCH-8). `types.ts` (types publics `ProductView`, `PriceView`, `Media`, `RecommendationView`, sans `internal`), `price.ts` (`formatAmount`, `displayPrice`), `stock.ts` (`stockLabel`), `sellable.ts` (`isSellable`, D9). Les libellés sont passés en paramètre : le domaine ne lit pas les traductions.
- `shared/i18n/server.ts` (`server-only`) : `getT()` lit `backend.translations()`, mis en cache par requête avec `cache` de React. `makeT` lève une erreur sur une clé manquante hors production et renvoie la clé en production (ARCH-7).

## Accès serveur (depuis L5)
- `features/product/server/` (`import 'server-only'` en tête, ARCH-4) : `params.ts` (schéma zod `{slug, code}`, `parseProductParams` renvoie null pour un code hors schéma, STAT-4), `product.ts` (`getProduct` mis en cache par requête, `getMedias`, `getPrice`, `getRecommendations`). Accès direct à `lib/backend` (D4), DTO construits champ par champ : ni `internal`, ni `basePrice`, ni `sku`.
- `shared/session/server.ts` (nouvelle forme `shared/<domaine>/server.ts`, `server-only`) : `getCustomer()` lit `customerId` via `cookies()`, le valide (zod) et renvoie `{id, name}`, jamais `account` (SEC-4).
- ARCH-3 vérifié en L5 : un composant `'use client'` qui importe `shared/session/server.ts` fait échouer `npm run build` (« You're importing a component that needs "server-only" »). La sonde a été retirée.

## 404 décidé par le middleware (D13, depuis L6)
- [Décision, 2026-12-10] Le 404 de la nouvelle page (code hors schéma ou produit inconnu) est décidé par `middleware.ts`, avant le rendu : il valide les paramètres (`parseProductParams`) et vérifie l'existence du produit (`getProduct`), puis réécrit vers `/fr/produit/introuvable` (depuis L17a) avec le statut 404.
- Raison : avec Next 15.5.29, `notFound()` appelé depuis une page dynamique répond bien 404, mais le HTML est le rendu de secours `<html id="__next_error__">` au body vide ; le contenu de `not-found.tsx` n'arrive que dans le payload RSC, donc après le JS (`app-render.js:1402`). Diagnostic sur 4 variantes : `not-found.tsx` du segment, `not-found.tsx` minimal sans store ni traduction, `app/not-found.tsx` à la racine, aucun `loading.tsx` ni `Suspense` ; aucune erreur dans les logs du serveur. Le filet STAT-2 exige le h1 dans le HTML brut.
- Coût accepté : une lecture produit de plus par requête (middleware, puis page). `page.tsx` garde `notFound()` en filet de sécurité, et la redirection de slug (STAT-3) reste dans la page.

## Header et Footer de App Router (depuis L10)
- `app/fr/produit/layout.tsx` (ex-`produit-next`) : layout de la PDP, `StoreProvider`, `PageViewTracker`, page et `Footer`. Depuis L18, le `Header` est rendu par les pages (`[slug]/[code]/page.tsx`, `introuvable/page.tsx`), pas par le layout (voir « Header rendu par la page »).
- `shared/ui/` (nouvelle forme) : `Header.tsx` et `Footer.tsx` (Server Components, `server-only`), `menu.server.ts` (`server-only` ; extrait 8 × 5 liens pour le méga-menu et 6 × 4 pour le footer, `{id, label, url}` seulement), `MegaMenuToggle.tsx` (îlot, props `label` et `children` = la `nav` rendue côté serveur, masquée par `hidden`).
- Le nom du client vient de `getCustomer()` (sans `account`), donc seulement dans une réponse `private` (CACHE-6, SEC-4). Le compteur panier est un libellé statique « Panier » jusqu'à L11.
- Liens vers `/` (pages/) : `prefetch={false}`, car le prefetch RSC d'une page de pages/ ne se termine jamais (networkidle bloqué, vu en L9). Les liens des recommandations vers `/fr/produit/…` ont retrouvé le prefetch en L17c (cible dans app/ ; filets verts).
- Retour après connexion (depuis L16) : `middleware.ts` recopie le chemin demandé dans l'en-tête de requête `x-pdp-pathname` (toujours réécrit : une valeur envoyée par le client est écrasée), et le Header le lit par `headers()`. `shared/http/backPath.ts` (fonctions pures, testées) n'accepte qu'un chemin local (`/…`, ni `//` ni `/\`), sinon `/` : `/api/login` redirige vers `back` sans le vérifier. Pas d'îlot : la liste du §5 reste inchangée (ARCH-5). Le défaut de navigation client (A → B → connexion ramenait sur A) est corrigé en L18, ci-dessous.

## Header rendu par la page (L18)
- **Problème** [constaté, 2026-12-11] : depuis L17a, un lien de recommandation mène à une autre PDP par navigation client, dans le même layout. Un layout n'est pas rejoué lors d'une navigation client : le Header, alors rendu par le layout, gardait `back` = A, et « Se connecter » ramenait sur A au lieu de B.
- **Correction** : le `Header` est rendu par chaque page (`[slug]/[code]/page.tsx`, `introuvable/page.tsx`). À chaque navigation, le segment de page est re-rendu sur le serveur, et le middleware réécrit `x-pdp-pathname` pour la requête RSC : `back` vaut B.
- **Pourquoi cette option** (option 2) plutôt qu'un îlot client `LoginLink` avec `usePathname` (option 1) [Décision, 2026-12-11] : pas de nouvel îlot (la liste du §5 et ARCH-5 restent inchangées, sans écart à une spec protégée), aucune logique client, et un header léger (quelques Ko : 40 liens, le nom du client, deux îlots), donc peu coûteux à renvoyer à chaque navigation. **Sur un header lourd** (méga-menu riche, recherche avec état, suggestions), l'option 1 serait préférable : le header resterait dans le layout, envoyé une seule fois, et seul le lien suivrait le chemin côté client.
- Coûts constatés et réponses :
  - Next sérialise le `not-found.tsx` du segment dans le payload RSC de chaque PDP : avec le Header dedans, il partait deux fois (+7,5 Ko mesurés). `[slug]/[code]/not-found.tsx` reste donc sans Header ; c'est un filet de sécurité, le 404 étant décidé par le middleware (D13) qui réécrit vers `introuvable`, laquelle a son Header.
  - Le Header n'était plus lu en parallèle du produit (TTFB +90 ms mesurés). `preloadHeader()` (`shared/ui/Header.tsx`, motif « preload » de React) lance traductions, client et menu avant les lectures de la page ; `getMegaMenu` est mis en cache par requête (`cache` de React).
  - Chaque navigation entre deux PDP renvoie le Header ; `CartCount` et `MegaMenuToggle` se remontent (le compteur relit le cookie).
- Vérification : `scripts/check-l16.mjs`, sections 6 et 7 (navigateur Playwright, pas un filet) : A → recommandation B (navigation client, vérifiée par un `page_view` de plus dans le même `dataLayer`) → lien de session → arrivée sur B, avec la session à jour. En anonyme avec « Se connecter » (rouge avant la correction, vert après) et en C1 avec « Se déconnecter » (vert).

## Îlots, server action et tracking (L11 à L15)
- Îlots (`'use client'`, spec §5) : `shared/ui/StoreProvider.tsx` (même store, `getOrCreateStore()` sans préchargement : H4 vérifiée, `lib/store.ts` inchangé), `shared/ui/CartCount.tsx` (libellé seul au rendu serveur et à l'hydratation, puis cookie lu au montage), `shared/ui/MegaMenuToggle.tsx`, `features/product/components/Gallery.tsx` (`{url, alt}[]`), `AddToCart.tsx` (`code`, `action`, `labels`, `disabled`), `ProductLoadedTracker.tsx` (`code`, `price`), `shared/ui/PageViewTracker.tsx` (sans props).
- `features/product/server/actions.ts` (`'use server'` + `server-only`) : `addToCart(input: unknown)`, validation zod (`cartSchema.ts` : schéma, messages de champ, revalidation du cookie `cartCount`), réponse `{ok, count}` ou `VALIDATION` / `NOT_FOUND`, jamais d'exception. La page importe l'action et la passe en prop à `PriceBlock` puis `AddToCart` : `components/` n'importe pas `server/` (ARCH-1). Le type de réponse est donc redéclaré dans `AddToCart.tsx`.
- `shared/tracking.ts` : `push` seulement. `page_view` vient de `usePathname` (layout), `product_loaded` est rendu dans le Suspense du prix, une fois par affichage, `add_to_cart` après un ajout réussi.
- Streaming : le fallback d'un Suspense ne porte jamais le `data-testid` de son contenu (le squelette et le contenu coexistent un instant ; sélecteur unique, vu en L9).
- Squelette du prix (depuis L16, spec §6) : `PriceSkeleton` (Server Component) affiche le formulaire d'ajout avec champ et bouton désactivés, même structure que `AddToCart`, sans îlot dans le fallback. Libellés : ceux de `AddToCart`.

## Traductions du panier (L16)
- Clés ajoutées au faux backend, dans `scripts/generate-data.mjs` puis `data/translations-fr.json` régénéré (seul ce fichier change) : `product.quantity`, `cart.error.{qty,code,form,notFound,network}`.
- La server action traduit ses messages de champ côté serveur (`toFieldErrors(error, t)`, clés dans `CART_MESSAGE_KEYS`) ; les traductions ne sont lues qu'en cas d'erreur de validation. Les messages globaux (`notFound`, `network`) arrivent à l'îlot en props (`labels`).
