# Bascule de la PDP vers App Router : préparation (non exécutée)

Date : 2026-12-11. Ce document prépare la bascule de `/fr/produit/…` vers `app/`. Rien n'est exécuté : aucun fichier n'est supprimé ni déplacé tant que l'utilisateur n'a pas donné son accord.

Tags : **[Code]** constaté dans le dépôt · **[Spec]** écrit dans `README.md`, `CLAUDE.md`, `docs/specs/*` ou `docs/conventions.md` · **[Décision]** proposé ici, à valider · **[Hypothèse]** non vérifié, à confirmer pendant le lot. **[Décision, 2026-12-11]** tranché par l'utilisateur.

## Décisions

| # | Décision | Conséquence | Tag |
|---|---|---|---|
| B1 | **Le store est conservé.** L'accueil (`pages/_app.tsx`, `pages/index.tsx`, `lib/initApp.ts`) en dépend. Sa suppression demandera d'abord de migrer l'accueil : c'est un chantier séparé, hors bascule. | L17b ne touche ni `lib/store.ts` ni ses slices. | [Décision, 2026-12-11] |
| B2 | **Écart de la spec** : `docs/specs/migration-pdp.md` (§10) et `docs/specs/lots.md` (« Après la mission ») parlent d'un « store inutilisé ». C'est faux : l'accueil et `shared/ui/StoreProvider.tsx` / `CartCount.tsx` l'utilisent. La spec est protégée et n'est pas modifiée : l'écart est noté ici et dans `docs/progress.md`. | La consigne « supprimer le store » de la spec ne s'applique pas à la bascule. | [Décision, 2026-12-11] |
| B3 | **Redirection `/fr/produit-next/*` → `/fr/produit/*`** : 307 (`permanent: false`) pendant l'observation, puis 308 (`permanent: true`) une fois la bascule confirmée. | L17a pose la 307 ; le passage à 308 est un petit changement séparé de `next.config.js`, fait après confirmation par l'utilisateur. | [Décision, 2026-12-11] |
| B4 | **On garde la redirection, pas de patch de `playwright.config.ts`.** `webServer.url` continue de viser `/fr/produit-next/x/G140804400` ; la redirection 307 suffit à Playwright pour reconnaître le serveur (constaté en L17a : `npm run e2e` 28/28 et `e2e:after` 15/15). | L17c ne propose plus de patch de `playwright.config.ts` ; la redirection ne peut pas être retirée tant que la config vise `produit-next`. | [Décision, 2026-12-11] |

---

## 1. Préconditions

Toutes doivent être vraies avant L17a. Si une seule manque, on ne commence pas.

| # | Condition | Comment la vérifier | Tag |
|---|---|---|---|
| P1 | Les 50 critères de la spec sont verts | `docs/rapport-final.md`, tableau « Critères (50/50) » | [Spec] |
| P2 | Le check passe | `npm run check` : lint 0 erreur, tests unitaires verts, build OK | [Spec] (CLAUDE.md, lots.md) |
| P3 | Les filets sont verts sur les deux URL, sans modification | `npm run e2e` (ancienne page) 28/28, `npm run e2e:new` 28/28, `PDP_BASE=http://localhost:3100/fr/produit-next npm run e2e:after` 15/15 | [Spec] (§7) |
| P4 | Les filets n'ont pas changé depuis l'étape 4 | `git diff <commit de l'étape 4> -- e2e/` est vide | [Spec] (CLAUDE.md) |
| P5 | Les objectifs de `measure` sont tenus sur la nouvelle page | `npm run measure -- http://localhost:3000/fr/produit-next/coffret-coupe-moteur-pompe-1/G140804400` en anonyme, puis avec `--cookie "customerId=C1"` et `"customerId=C2"` : payload RSC < 128 kB, « ✓ Aucune fuite », `public` en anonyme et `private, no-store` en connecté | [Spec] (README, D8) |
| P6 | Le contrôle manuel L16 passe | `node scripts/check-l16.mjs` (serveur de test sur 3100) | [Code] |
| P7 | L'arbre git est propre et sur la bonne branche | `git status` sans modification | [Décision] |
| P8 | Ce document a été relu par l'utilisateur | relecture humaine, remarques intégrées | [Décision] |
| P9 | Accord explicite pour lancer L17a | message de l'utilisateur ; la bascule est hors mission (spec §10, progress.md) | [Spec] |
| P10 | Le tag de retour arrière est posé | `git tag avant-bascule`, puis `git tag -l avant-bascule` le liste | [Décision] |

État au 2026-12-11 : P1, P2, P3, P5 et P6 sont vérifiés dans `docs/progress.md` et `docs/rapport-final.md` [Code]. Il faut les relancer le jour de la bascule [Décision]. P8 à P10 restent à faire.

---

## 2. Étapes

Chaque lot est supervisé : l'agent s'arrête à la fin du lot, présente le diff et le résultat des vérifications, et attend l'accord avant le lot suivant [Décision]. La vérification commune (`npm run build`, `npm run lint`, `npm test`, puis les filets et `measure`) s'applique à chaque lot [Spec] (lots.md). `npm start` est lancé par l'utilisateur, jamais par l'agent [Spec] (CLAUDE.md).

### L17a : servir `/fr/produit/…` depuis `app/`

**Contrainte** : une même URL ne peut pas exister à la fois dans `pages/` et dans `app/` [Spec] (README, partie C.1). La suppression de l'ancienne page fait donc partie de ce lot, sinon le build casse [Hypothèse] (le comportement exact du build, erreur ou conflit, sera constaté pendant le lot). Le reste du nettoyage attend L17b.

**Fichiers**

- `app/fr/produit-next/` est déplacé vers `app/fr/produit/` (`layout.tsx`, `introuvable/page.tsx`, `[slug]/[code]/page.tsx`, `[slug]/[code]/not-found.tsx`) avec `git mv` [Décision].
- `pages/fr/produit/[slug]/[code].tsx` est supprimé (`git rm`) [Décision].
- `middleware.ts` : `BASE = '/fr/produit'`, `NOT_FOUND_PATH = '/fr/produit/introuvable'`, `matcher: '/fr/produit/:path*'` [Code] (l. 7, 8 et 41 aujourd'hui sur `produit-next`). `introuvable` n'a qu'un segment et ne peut donc pas être pris pour une PDP, qui en a deux (`isUnknownProduct`) [Code].
- `app/fr/produit/[slug]/[code]/page.tsx` : la redirection de slug (STAT-3) pointe vers `/fr/produit/${slug}/${code}` [Code] (l. 51 aujourd'hui). Cela met fin à la seconde moitié de D7 [Spec].
- `features/product/server/params.ts` : commentaire de la l. 7 [Code].
- `next.config.js` : ajout de `redirects()` pour `/fr/produit-next/:path*` vers `/fr/produit/:path*`, `permanent: false` (307) pendant l'observation, 308 une fois la bascule confirmée [Décision, 2026-12-11] (B3). Pourquoi garder l'URL temporaire :
  - `playwright.config.ts` démarre les filets en attendant `http://localhost:3100/fr/produit-next/x/G140804400` (`webServer.url`, l. 21) [Code]. Ce fichier est interdit en écriture à l'agent (deny de `.claude/settings.json`) [Code]. Playwright considère le serveur prêt sur une réponse 2xx ou 3xx, mais pas sur un 404 [Hypothèse] (comportement documenté par Playwright, à constater au premier `npm run e2e`) : la redirection garde les filets utilisables sans toucher la config.
  - Les liens ou favoris vers l'URL temporaire continuent de fonctionner [Décision].
  - Les redirections de `next.config.js` passent avant le middleware [Hypothèse] (ordre documenté par Next, à vérifier avec `measure` sur l'ancienne URL temporaire).
- `docs/architecture.md` : la route change et `next.config.js` gagne une redirection, c'est une frontière modifiée [Spec] (CLAUDE.md, « Fin de tâche »).

**Vérifications**

1. `npm run build` OK, et la sortie liste `/fr/produit/[slug]/[code]` sous App Router, sans route `pages/` à ce chemin [Décision].
2. `npm run lint` 0 erreur et `npm test` vert. `shared/http/backPath.test.ts` utilise des chemins `produit-next`, ce qui reste valide puisque `backPath` ne vérifie que la forme du chemin [Code].
3. `npm run e2e` (sans `PDP_BASE`, donc `…:3100/fr/produit`) : 28/28. C'est désormais la nouvelle page qui est testée [Code] (défaut de `playwright.config.ts`, l. 8).
4. `npm run e2e:after` (sans `PDP_BASE`) : 15/15 [Code].
5. `npm run measure` (URL par défaut) en anonyme, C1 et C2 : payload RSC < 128 kB, aucune fuite, et les en-têtes `public` / `private, no-store` comme en P5 [Spec].
6. `npm run measure -- http://localhost:3000/fr/produit-next/coffret-coupe-moteur-pompe-1/G140804400` : statut 307 vers `/fr/produit/…` [Décision].
7. Pages 404 et 302 vues à la main : `/fr/produit/x/NOPE` (404, h1 « Produit introuvable ») et `/fr/produit/x/G140804400` (302 vers le bon slug) [Spec] (README, « Lancer »).

**Arrêt** si un filet est rouge : on ne modifie jamais un filet pour le faire passer [Spec]. On corrige le code ou on revient en arrière (§3).

### L17b : supprimer l'ancien code

**Constat sur le store** : le store n'est **pas** inutilisé. `pages/_app.tsx` et la page d'accueil `pages/index.tsx` l'utilisent avec `lib/initApp.ts`, qui appelle `/api/user`, `/api/translations` et `/api/menu` [Code]. Côté `app/`, `shared/ui/StoreProvider.tsx` et `shared/ui/CartCount.tsx` l'importent aussi [Code]. Le supprimer demanderait de migrer l'accueil et de remplacer le compteur panier, ce qui sort du périmètre de la bascule (spec §10 : « autres pages (accueil, catégories) » hors périmètre) [Spec]. **On garde le store** (B1), et la mention « store inutilisé » de la spec est un écart (B2) [Décision, 2026-12-11].

**Fichiers supprimés** (`git rm`)

- `components/product/*` : `Attributes.tsx`, `Breadcrumb.tsx`, `Description.tsx`, `Gallery.tsx`, `ProductAside.tsx`, `ProductView.tsx`, `Recommendations.tsx`. Seule l'ancienne page les utilise [Code] ; `app/` a ses équivalents dans `features/product/components/` [Code].
- `components/NotFound.tsx` : seule l'ancienne page l'importe [Code] (`app/` utilise `features/product/components/NotFound`).
- `pages/api/product.ts`, `pages/api/price.ts`, `pages/api/medias.ts`, `pages/api/recommendations.ts` : appelés seulement par l'ancienne page et ses composants [Code]. Leur suppression corrige S3 (`supplierCost` exposé) et clôt R2 [Spec] (D11).
- `pages/api/cart.ts` : appelé seulement par `components/product/ProductAside.tsx` [Code]. L'ajout au panier passe par la server action [Code]. Sa suppression corrige S5 (quantité non validée) [Spec] (D11).
- Les slices et actions du store propres à la PDP (`SET_PRICE`, `SET_RECOMMENDATIONS`, produit) restent : le store n'est pas touché par la bascule (B1) [Décision, 2026-12-11] et ne change pas pendant la migration [Spec] (conventions.md).

**Fichiers conservés**

- `pages/api/login.ts` : utilisé par le Header de `app/` (`shared/http/backPath.ts`) [Code]. Sa redirection ouverte (S6) reste hors périmètre [Spec] (§10, R4).
- `pages/api/products.ts` (accueil), `pages/api/user.ts`, `pages/api/translations.ts`, `pages/api/menu.ts` (`lib/initApp.ts`) [Code].
- `components/Header.tsx`, `components/Footer.tsx`, `components/Layout.tsx` : utilisés par `_app` et l'accueil [Code].
- `lib/backend.ts` : utilisé par `features/` et `shared/` [Code]. Son commentaire « Utilisé UNIQUEMENT par les routes pages/api/* » (l. 2) est faux depuis L5 : on le corrige [Code].
- `lib/store.ts`, `lib/initApp.ts`, `lib/http.ts`, `lib/i18n.ts`, `lib/tracking.ts` : utilisés par `_app` ou l'accueil [Code]. Un grep pendant le lot le confirme fichier par fichier [Décision].

**Vérifications**

1. Aucun import orphelin : `grep -rn "components/product\|components/NotFound\|/api/product\|/api/price\|/api/medias\|/api/recommendations\|/api/cart" app features shared pages components lib` ne renvoie rien [Décision].
2. `npm run build`, `npm run lint` (0 erreur ; les 31 warnings doivent baisser, car 29 venaient de l'ancien code [Code] (rapport-final)) et `npm test` [Spec].
3. `npm run e2e` 28/28 et `npm run e2e:after` 15/15 [Spec].
4. `npm run measure` en anonyme, C1 et C2 : chiffres inchangés à ±1 Ko près par rapport à L17a [Décision].
5. L'accueil `/` s'affiche et ses liens mènent à la nouvelle PDP [Code] (`pages/index.tsx`, l. 14).
6. `/api/product?code=G140804400` et `/api/cart` renvoient 404 [Décision].

### L17c : liens internes (D7), filets et measure sur l'URL finale

**Liens (D7)** : pendant la phase temporaire, les liens internes pointaient vers `/fr/produit/…` [Spec] (D7). Ils sont donc déjà corrects : `features/product/components/Recommendations.tsx` (l. 23) et `pages/index.tsx` (l. 14) [Code]. La redirection de slug a été traitée en L17a. Ce qui reste :

- `prefetch={false}` sur les liens des recommandations : il avait été posé parce que le prefetch RSC d'une page de `pages/` ne se termine jamais [Code] (architecture.md, L9/L10). La cible étant désormais dans `app/`, on peut le retirer [Hypothèse]. À ne faire que si `measure` et les filets (attente `networkidle`) restent verts ; sinon on le garde [Décision]. Les liens vers `/` gardent `prefetch={false}`, car l'accueil reste dans `pages/` [Code].
- Fil d'Ariane, méga-menu et footer : leurs liens viennent du backend (`c.url`, `link.url`) et ne visent pas la PDP [Code].

**Fichiers**

- `package.json` : `e2e:new` est supprimé, puisque `npm run e2e` teste désormais la nouvelle page. Le garder sur `produit-next` rendrait STAT-1 rouge (307 au lieu de 200) [Décision]. `package.json` n'est pas un filet [Code].
- `scripts/check-l16.mjs` : `BASE` et `PATH` (l. 4-5, 41) passent sur `/fr/produit`. Ce n'est pas un filet [Code] (architecture.md).
- `shared/http/backPath.test.ts` : exemples passés sur `/fr/produit` pour la lisibilité. Facultatif, le comportement ne change pas [Décision].
- `playwright.config.ts` : l'agent n'a pas le droit d'y écrire [Code]. Il **propose** à l'utilisateur ce patch : `webServer.url` vers `/fr/produit/x/G140804400`, et le commentaire de la l. 5 [Décision].
- `docs/architecture.md`, `docs/progress.md` (état courant, 20 lignes max), et une section bascule dans `docs/rapport-final.md` [Spec] (CLAUDE.md).

**Vérifications**

1. `npm run check` vert [Spec].
2. `npm run e2e` 28/28 et `npm run e2e:after` 15/15 sur `http://localhost:3100/fr/produit`, sans `PDP_BASE`. C'est le critère « filets verts sans modification » sur l'URL finale [Spec] (README).
3. `npm run measure`, puis avec `--cookie "customerId=C1"` et `--cookie "customerId=C2"` : < 128 kB, aucune fuite, aucune fuite dans `.next/static` [Spec] (README, D12).
4. `node scripts/check-l16.mjs` vert [Code].
5. `git diff avant-bascule -- e2e/` vide [Spec].

---

## 3. Retour arrière

**Avant L17a** : l'arbre doit être propre (P7). On pose le tag :

```bash
git tag avant-bascule
```

[Décision] (`git tag` est autorisé à l'agent [Code] (`.claude/settings.json`)).

**Retour arrière, commande exacte** : on annule les commits de L17a à L17c sans réécrire l'historique.

```bash
git revert --no-edit avant-bascule..HEAD
```

[Décision]. On choisit `git revert` parce que `git reset` et `git checkout` sont interdits à l'agent [Code] (deny de `.claude/settings.json`). Il ne détruit rien et marche aussi sur une branche déjà partagée [Décision]. Si l'utilisateur préfère une remise à zéro locale, à faire lui-même et seulement sans travail non commité : `git reset --hard avant-bascule` [Décision].

**Vérifications après retour arrière**

1. `git diff avant-bascule` est vide (hors fichiers non suivis) [Décision].
2. `npm run build` OK, puis l'utilisateur relance `npm start` [Spec].
3. `npm run e2e` (ancienne page) 28/28 et `npm run e2e:new` 28/28 [Spec].
4. `npm run measure` (URL par défaut) affiche de nouveau `__NEXT_DATA__` (ancienne page), et `/fr/produit-next/…` répond 200 avec un payload RSC < 128 kB [Code].
5. `pages/api/*` est revenu, avec R2 de nouveau ouvert : à noter dans `docs/progress.md` [Spec].

---

## 4. Ce qui change pour les filets et pour measure

Les fichiers `e2e/` ne changent pas [Spec] (CLAUDE.md, conventions.md). Seule la base testée change.

| Élément | Avant la bascule | Après L17c | Tag |
|---|---|---|---|
| `PDP_BASE` par défaut (`playwright.config.ts`) | `http://localhost:3100/fr/produit`, ancienne page | même valeur, mais c'est la nouvelle page | [Code] |
| `npm run e2e` | ancienne page, 28/28 | nouvelle page, 28/28 attendu | [Code] / [Hypothèse] |
| `npm run e2e:after` | rouge sur l'ancienne page par construction ; vert avec `PDP_BASE=…/produit-next` | vert sans variable, 15/15 attendu | [Spec] (§7) / [Hypothèse] |
| `npm run e2e:new` | `PDP_BASE=…/fr/produit-next`, 28/28 | supprimé (il viserait la redirection) | [Décision] |
| `webServer.url` | `/fr/produit-next/x/G140804400` (302 de slug) | inchangé par l'agent : 307 puis 302, accepté comme « prêt » ; patch proposé à l'utilisateur | [Code] / [Hypothèse] |
| Défaut de `e2e/helpers.ts` (`…:3000/fr/produit`) | inutilisé (la config fixe `PDP_BASE`) | inchangé, et pointe désormais vers la nouvelle page | [Code] |
| `npm run measure` (URL par défaut) | `http://localhost:3000/fr/produit/…`, ancienne page, `__NEXT_DATA__` 640 Ko | même URL, nouvelle page, payload RSC ≈ 33 Ko | [Code] / [Hypothèse] |
| `npm run measure -- …/fr/produit-next/…` | nouvelle page | 307, plus de corps à mesurer | [Décision] |

`scripts/measure.mjs` n'a rien à changer : son URL par défaut est déjà l'URL finale [Code] (l. 4).

---

## 5. Risques et ce qu'on surveille après la bascule

| Risque | Origine | Ce qu'on surveille | Tag |
|---|---|---|---|
| Le CDN met en cache une réponse connectée | pas de `Vary: Cookie` ; le contournement par `customerId` se configure hors du dépôt | `Cache-Control` `private, no-store` dès qu'il y a un cookie `customerId` (CACHE-6, `measure` C1/C2) ; C2 ne voit jamais 257.47 | [Code] (architecture.md, L1) |
| Le TTFB monte | deux lectures produit par requête (middleware D13, puis page) | TTFB médian de `measure`, ≈ 256 ms aujourd'hui | [Code] (progress.md) |
| Un 404 sans contenu | `notFound()` de Next 15.5.29 rend un HTML vide, d'où D13 qui décide le 404 dans le middleware | `/fr/produit/x/NOPE` : 404 avec le h1 dans le HTML brut (STAT-2) | [Code] (architecture.md, D13) |
| Le matcher du middleware oublie un chemin | changement de `BASE` et du matcher | `Cache-Control` présent sur `/fr/produit/…` en anonyme, `introuvable` en 404 | [Décision] |
| Redirection ouverte via `/api/login?back=` | S6, hors périmètre | la nouvelle page ne passe que des chemins locaux (`safeBackPath`) ; à corriger dans un lot dédié | [Spec] (§10, R4) |
| Une description HTML non assainie | R3 (D6) | inchangé par la bascule | [Spec] |
| CSS global chargé deux fois | R6 : deux routeurs tant que l'accueil reste dans `pages/` | taille du HTML dans `measure` | [Spec] |
| Le store est conservé | utilisé par l'accueil et `CartCount` | suppression après migration de l'accueil, chantier séparé (B1) | [Code] / [Décision, 2026-12-11] |
| L'URL du backend dépend de l'en-tête `Host` (S1) | `lib/http.ts` est conservé pour l'accueil (`pages/index.tsx`, `lib/initApp.ts`) et construit encore l'URL du backend à partir de `req.headers.host` (`baseUrl`) | à corriger quand l'accueil sera migré ; le code migré ne l'importe pas (SEC-5, lint) | [Code] / [Décision, 2026-12-11] |
| Le numéro de compte part au navigateur sur l'accueil | `pages/api/user.ts`, conservé pour l'accueil, renvoie `backend.user()` en entier, avec `account` ; `lib/initApp.ts` le met dans le store (`SET_USER`), sérialisé dans `__NEXT_DATA__` de l'accueil (même famille que SEC-4, qui ne couvre que la PDP) | à corriger avec la migration de l'accueil (DTO sans `account`, comme `getCustomer()`) ; la PDP n'est pas concernée | [Code] / [Décision, 2026-12-11] |
| Retour après connexion périmé après une navigation entre deux PDP | depuis L17a, un lien de recommandation vers `/fr/produit/…` est une navigation client dans le même layout ; le Header (qui lit `x-pdp-pathname`) n'est pas rejoué | **constaté** (A → B → connexion ramenait sur A), **corrigé en L18** : Header rendu par la page ; parcours vérifié par `scripts/check-l16.mjs` (section 6), pas par un filet | [Code] / [Décision, 2026-12-11] |
| Des liens externes vers `/fr/produit-next/…` | URL temporaire déjà diffusée (tests, favoris) | réponses 307, puis 308 après confirmation (B3) ; garder la redirection tant qu'elle est appelée | [Hypothèse] / [Décision, 2026-12-11] |
| L'image principale n'est pas optimisée | `<img>` au lieu de `next/image`, P4 hors périmètre | LCP | [Code] (progress.md) / [Spec] (§10) |

---

## 6. Ce qui serait différent sur un vrai site

Le labo bascule d'un coup, sur un seul serveur, sans trafic réel. Sur un site en production [Hypothèse] pour toute cette section, faute de mesure possible ici :

- **Bascule progressive** : les deux pages restent déployées. Un flag (configuration distante ou cookie) et un pourcentage de trafic (1 %, 10 %, 50 %, 100 %) décident, dans le middleware, d'une réécriture (`rewrite`) de `/fr/produit/…` vers la route `app/` (l'URL publique ne change pas). L'affectation est collante par visiteur, pour éviter qu'il passe d'une page à l'autre en cours de session. L'ancienne page n'est supprimée (L17b) qu'après plusieurs jours à 100 % sans régression.
- **Observation** : taux d'erreurs 5xx et 404 par version, erreurs JS côté client (hydratation), Core Web Vitals (LCP, CLS, INP) en données réelles, TTFB au CDN et à l'origine. Côté métier : taux d'ajout au panier, conversion, panier moyen, comparés entre les deux groupes. Côté tracking : volumes de `page_view`, `product_loaded` et `add_to_cart`, pour qu'aucun événement ne se perde ni ne soit doublé. Seuils de retour arrière fixés à l'avance.
- **CDN** : purge des `/fr/produit/*` au passage, sinon l'ancienne page (640 Ko) reste servie jusqu'à l'expiration (`s-maxage=3600` plus `stale-while-revalidate=3600`). Règle de contournement du cache quand le cookie `customerId` est présent (ou `Vary: Cookie`), à vérifier avant la bascule. Les payloads RSC (`RSC: 1`) sont mis en cache séparément du HTML.
- **URL temporaire** : redirection 301 (ou 308) de `/fr/produit-next/*` vers `/fr/produit/*` une fois le retour arrière exclu. Cette URL n'aurait jamais dû être indexée (`noindex`, absente du sitemap) ; on vérifie le `canonical` de la page finale.
- **Retour arrière** : couper le flag (instantané, sans déploiement), plutôt qu'un `git revert` qui suppose un nouveau build et un nouveau déploiement. Le tag git reste le filet de dernier recours.
- **API** : avant de supprimer `pages/api/*`, vérifier dans les journaux d'accès qu'aucun client externe (application mobile, partenaire) ne l'appelle encore.
- **Coordination** : fenêtre de bascule hors pic de trafic, équipe d'astreinte prévenue, communication au support et au marketing (URL, tracking).
