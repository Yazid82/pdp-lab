# Module 17 : mise en production

Branche : `module-17-prod`. Source : l'état des lieux du 17/12 (variables d'env, santé, interrupteurs,
cookie panier, retour arrière). Un lot à la fois, avec ton accord avant chacun. Les tests rouges
d'abord, puis un arrêt pour que tu poses le verrou, puis le code.

## Décisions [Utilisateur, 17/12]
- **D1, lots retenus** : P1 (env.ts + instrumentation + interrupteur `FREE_SHIPPING_ENABLED`), P2
  (route de santé : une route, deux sondes, `BUILD_ID` exposé), P3 (cookie : E1 lecture double et E2
  écriture double, en deux commits séparés, accueil compris). E3 et E4 restent sur papier (voir plus bas).
- **D2, interrupteur** : une variable d'env, prise en compte au redémarrage. Seules valeurs acceptées :
  `"true"` ou `"false"`. Pas de `z.coerce.boolean`, qui transforme `"false"` en `true`. Un test pour
  `"false"`. Activé par défaut (variable absente).
- **D3, espace vide** : quand la livraison est coupée, la place réservée par `PriceSkeleton` reste vide.
  C'est accepté comme écart connu, à revoir avec le PO.
- **D4, preuve du démarrage** : P1 prouve par un essai réel qu'une valeur invalide empêche le démarrage
  (`instrumentation.ts`). Si ce n'est pas le cas : arrêt, et je te le signale.
- **D5, retour arrière** : niveau 1 (interrupteur + redémarrage) et niveau 3 (`git revert` + build +
  redémarrage), chronométrés par toi à la main. Pas de script, pas de niveau 2 (artefact N-1).

## Règles communes
- Pas de `any`, pas de `@ts-ignore`, pas de nouvelle dépendance (zod est déjà installé).
- `e2e/`, `docs/specs/`, `playwright.config.ts` ne sont pas modifiés. Les nouveaux e2e vont dans `parcours/`.
- Chaque test est prouvé : casse volontaire → rouge, annulation → vert, `git diff` propre.
- Vérification de chaque lot (par moi) : `npm run lint`, `npm run typecheck`, `npm test`,
  `npm run build`. Par toi, en série : `npm run e2e`, `npm run e2e:after`, `npm run e2e:tests`,
  `npm run check`.
- `docs/architecture.md` est mis à jour dans le lot qui ajoute une forme de fichier (P1 :
  `shared/config/`, `instrumentation.ts` ; P2 : `app/api/` ; P3 : `shared/cart/`).

---

## Lot P1 : configuration validée au démarrage + interrupteur de la livraison offerte

### Fichiers
- `shared/config/env.ts` (nouveau, `server-only`) : schéma zod, `parseEnv(raw)` (pure) et `getEnv()`
  (lit `process.env` une seule fois).
- `shared/config/env.test.ts` (nouveau).
- `instrumentation.ts` (nouveau, à la racine) : `register()` appelle `getEnv()` côté Node
  (`process.env.NEXT_RUNTIME === 'nodejs'`).
- `features/product/server/shipping.ts` (nouveau, `server-only`) : `freeShippingLabels(t, env)` renvoie
  les libellés, ou `undefined` si l'interrupteur est coupé.
- `features/product/server/shipping.test.ts` (nouveau).
- `app/fr/produit/[slug]/[code]/page.tsx` : passe `freeShippingLabels(t, getEnv())` à `PriceBlock`.
- `docs/architecture.md`.

### Critères
1. **P1-1** : variable absente → livraison offerte activée.
2. **P1-2** : `"true"` → activée.
3. **P1-3** : `"false"` → coupée (test exigé par D2).
4. **P1-4** : toute autre valeur (`""`, `"1"`, `"0"`, `"TRUE"`, `"False"`, `"yes"`, `" true"`) →
   erreur de configuration (valeur vide comprise [Utilisateur, 17/12]). Le message nomme la variable
   et les valeurs permises.
5. **P1-5** : `next start` avec une valeur invalide : le processus sort en erreur **et** son message
   contient `FREE_SHIPPING_ENABLED` (essai réel sur le port 3100, serveur arrêté par son PID, D4).
6. **P1-6** : interrupteur coupé → la PDP n'affiche aucun message de livraison. Ni le HTML ni le
   payload RSC ne contiennent « livraison offerte ». Le reste de la page est inchangé (prix, bouton,
   compteur).
7. **P1-7** : interrupteur activé → comportement actuel, `parcours/livraison.spec.ts` et les captures
   visuelles sont inchangés.
8. **P1-8** : la variable n'est pas en `NEXT_PUBLIC_`. Ni son nom ni sa valeur ne sont dans
   `.next/static`.
9. **P1-9** : `npm run check` est vert (payload < 128 kB, aucune fuite).

### Résultats P1 [Essai, 2026-12-17]
- T1 à T8 (14 cas) : vus rouges sur leur assertion (squelettes), puis 11 casses du code de production,
  chacune rouge sur le test visé, puis verte après annulation, avec `git diff` propre.
- **P1-5** : 1er essai en échec. Next 15.5.29 attrape l'erreur de `register()`, le processus reste
  vivant et sert des 500 (PDP et accueil). Correction choisie (A) : `process.exit(1)` dans
  `instrumentation.ts`. 2e essai : `FREE_SHIPPING_ENABLED=oui` → code 1, message nommant la
  variable, rien sur 3100, aucun processus restant ; même résultat avec une valeur vide.
- **P1-6** : produit G140804408 (119,99 €), port 3100. Avec `false`, « livraison offerte » apparaît
  0 fois dans le HTML et dans le RSC, en anonyme comme en C1. Le prix et le bouton sont présents, le
  payload RSC fait 33,5 Ko, `public` en anonyme et `private, no-store` en C1, aucune fuite. Témoin avec
  la variable absente : 3 occurrences dans le HTML, 2 dans le RSC.
- **P1-8** : `FREE_SHIPPING_ENABLED`, `FREE_SHIPPING`, `freeShippingEnabled`, « Configuration
  invalide » : 0 fichier sur 21 dans `.next/static`.
- P1-7 et P1-9 : à lancer par toi (`npm run e2e:tests`, `npm run e2e:visuel`, `npm run check`).

---

## Lot P2 : route de santé

### Fichiers
- `shared/health/health.ts` (nouveau, `server-only`) : `checkHealth(deps)` pure (dépendances
  injectées : lecture produit, traductions, `BUILD_ID`), avec un délai maximal par vérification.
- `shared/health/health.test.ts` (nouveau).
- `app/api/health/route.ts` (nouveau) : `GET`, route fine qui branche les vraies dépendances.
- `lib/backend.ts` : `backend.catalogSize()` (nombre de produits), pour que la santé passe par le même chemin que l'application [Utilisateur, 17/12].
- `shared/health/catalogSize.test.ts` (nouveau, B1) : dans `shared/`, car vitest n'inclut pas `lib/`.
- `app/api/health/route.test.ts` (nouveau) : la route sur le vrai faux-backend (R1, R2), puis `lib/backend` remplacé pour simuler une panne (R3).
- `parcours/sante.spec.ts` (nouveau).
- `docs/architecture.md`.

### Critères
1. **P2-1, vivacité** : `GET /api/health?probe=live` → 200 `{status:'ok', buildId}`, sans appel au backend.
2. **P2-2, disponibilité** : `GET /api/health` → 200 `{status:'ok', buildId, checks:{backend:'ok',
   translations:'ok', catalog:'ok'}}`. `backend` lit un produit connu (`G140804400`), `translations`
   vérifie la présence de `product.shipping.free`, `catalog` vérifie que le catalogue n'est pas vide (`backend.catalogSize()`).
3. **P2-3** : une vérification échoue (exception ou délai dépassé) → 503, avec la vérification en
   `'ko'`. Le corps ne contient ni message d'erreur, ni pile, ni donnée interne.
4. **P2-4** : `Cache-Control: no-store` sur toutes les réponses (200 et 503).
5. **P2-5** : `buildId` est le contenu de `.next/BUILD_ID`, ou `'unknown'` si on ne peut pas le lire.
   Il sert à vérifier, après un retour arrière, quelle version répond.
6. **P2-6** : la route est hors du matcher du middleware (`/fr/produit/:path*`). Aucun cookie n'est lu
   ni posé.
7. **P2-7** : `?probe=` avec une autre valeur → traitée comme une demande de disponibilité. La query
   est validée par zod.

### Résultats P2 [Essai, 2026-12-17]
- B1, H1 à H9, R1 à R3 (18 cas) : vus rouges sur leur assertion (squelettes), puis 16 casses du code de
  production. Chacun des 18 cas a été vu rouge au moins une fois, puis vert après annulation, avec
  `git diff` propre.
- Suite complète : 278 tests sur 278, lint 0 erreur, typecheck et build verts (`ƒ /api/health`).
- Essai réel, port 3100 : `?probe=live` → 200 en 61 ms. Disponibilité → 200 avec trois `ok`, en 127 ms
  (avec les délais simulés du faux backend). Avec les cookies `customerId=C1; cartCount=3` → même
  réponse. `?probe=autre` → disponibilité. Partout : `Cache-Control: no-store`, aucun `Set-Cookie`,
  `buildId` égal à `.next/BUILD_ID`. Témoin : la PDP garde `public, s-maxage=3600, …` (middleware
  inchangé).

---

## Lot P3 : cookie `cartCount` → `cart_count` (étendre)

Deux commits séparés : E1 puis E2. Chaque commit doit pouvoir être déployé et annulé seul.

### Fichiers
- `shared/cart/cookie.ts` (nouveau, sans `server-only` : lu par le serveur, le navigateur et l'accueil)
  : `CART_COOKIE = 'cart_count'`, `LEGACY_CART_COOKIE = 'cartCount'`,
  `pickCartCount(nouveau, ancien)`.
- `shared/cart/cookie.test.ts` (nouveau).
- `features/product/server/cartCountRule.test.ts` (nouveau) : une seule table de cas « entier ≥ 0 », lancée contre `toCartCount` et `parseCartCount`, pour que les deux règles restent d'accord (`'1e3'` → 1000 des deux côtés, comportement actuel figé) [Utilisateur, 17/12].
- `features/product/server/cartSchema.ts` (`parseCartCount` réutilise la règle commune),
  `features/product/server/actions.ts`, `features/product/server/actions.test.ts`.
- `shared/ui/CartCount.tsx`, `shared/ui/CartCount.test.tsx`.
- `lib/initApp.ts` (accueil).
- `parcours/cookie-panier.spec.ts` (nouveau).
- `docs/architecture.md`.

### Critères E1 (lecture double, écriture inchangée)
1. **P3-1** : seulement `cartCount=3` → compteur 3 (PDP et accueil). Les filets e2e/ sont verts sans
   être modifiés.
2. **P3-2** : seulement `cart_count=5` → compteur 5 (PDP et accueil).
3. **P3-3** : les deux cookies (`cart_count=5`, `cartCount=3`) → 5 : le nouveau l'emporte.
4. **P3-4** : valeur invalide (`abc`, `-4`, `2.5`, vide) → 0, quel que soit le cookie (S5). Si
   `cart_count` est présent mais invalide, il l’emporte quand même (→ 0) [Utilisateur, 17/12].
5. **P3-5** : l'action lit avec la même règle (`pickCartCount`). À cette étape, elle écrit encore
   seulement `cartCount`.
6. **P3-6** : l'accueil (`lib/initApp.ts`) suit la même règle. Une valeur invalide donne 0, alors
   qu'aujourd'hui elle donne `NaN` [Code] `lib/initApp.ts:16`.

### Critères E2 (écriture double)
7. **P3-7** : un ajout de `qty` écrit `cart_count` et `cartCount` avec la même valeur
   (`pickCartCount + qty`) et les mêmes attributs (`path=/`, `sameSite=lax`, `httpOnly:false`, sans `maxAge`).
8. **P3-8** : un visiteur qui n'a que `cartCount=3` ajoute 2 → les deux cookies valent 5.
9. **P3-9** : un retour au code d'avant E1 (seule lecture `cartCount`) affiche le bon compte : prouvé
   par P3-7.
10. **P3-10** : `npm run check` vert, et aucun nom de cookie de plus dans le HTML ou le RSC.

### Résultats P3 [Essai, 2026-12-17]
- E1 : 15 casses du code de production (règle de choix, revalidation, action, îlot, et `parseCartCount`
  pour la table commune). Chacune rouge sur le test visé, puis verte après annulation. Les 8 cas E1 du
  parcours `cookie-panier` sont verts (lancés par toi). Les filets `e2e/` sont verts sans modification.
- E2 : deux tests existants renforcés (deux écritures, même valeur, mêmes attributs, ni `maxAge` ni
  `expires`) et A5 ajouté. 6 casses (une seule écriture, ordre inversé, valeurs différentes, `httpOnly`,
  `maxAge`) : chacune rouge, puis verte après annulation. Le parcours E2 a été vu rouge par toi avant le code.
- **P3-10**, port 3100 : en anonyme, en anonyme avec `cart_count=5; cartCount=3` et en C1 avec les deux
  cookies, `cart_count` et `cartCount` apparaissent 0 fois dans le HTML et dans le RSC, ni « Panier (5) »
  ni « (3) », aucun `Set-Cookie`. Cache-Control inchangé (`public` en anonyme, `private, no-store` en C1).
  `measure` : payload RSC de 33,5 à 33,6 Ko, aucune fuite, aucune slice.

---

## Sur papier : E3 et E4 (non retenus pour ce module)
| Étape | Déployé | Visiteur avec `cartCount` seul | Visiteur avec `cart_count` |
|---|---|---|---|
| E3 Migration | l'action écrit `cart_count` et expire `cartCount` (`maxAge: 0`) ; la lecture double reste | compteur affiché grâce à la lecture de secours ; migré au prochain ajout | seul cookie |
| E4 Contraction | suppression de la lecture de `cartCount` (`LEGACY_CART_COOKIE` et sa branche) | s'il n'a rien ajouté depuis E3 : compteur à 0, perte acceptée | nominal |

- **E3 est le point de non-retour** : un retour à un code d'avant E1 ferait perdre le compte des
  visiteurs migrés. Un retour à E1 ou E2 reste sans perte.
- **Délai E3 → E4** : `cartCount` est un cookie de session (sans `maxAge`) [Code]
  `features/product/server/actions.ts:31`. [Hypothèse] la restauration de session des navigateurs peut
  le garder indéfiniment : on fixe une durée (par exemple 14 jours) au lieu d'attendre qu'il n'en reste
  plus aucun.
- **E4 bloqué par les filets** : `e2e/after-migration/cache-isolation.spec.ts` (CACHE-4),
  `e2e/after-migration/html-initial.spec.ts`, `e2e/hydratation.spec.ts` et `e2e/cache.spec.ts` posent
  `cartCount=3` [Code]. E4 casse CACHE-4. Il faut ta décision : soit tu adaptes toi-même ces filets,
  soit on garde la lecture de secours. La spec protégée (`docs/specs/migration-pdp.md`, D2, CACHE-4,
  ACT-3, R5) nomme aussi `cartCount`.
- Tests prévus : E3 (l'action expire `cartCount`, le compteur est conservé), E4 (seulement `cartCount` → 0).

## Point CDN
`PUBLIC_CACHE` vaut `public, s-maxage=3600, stale-while-revalidate=3600` [Code]
`shared/http/cacheControl.ts:3`. Derrière un CDN, une coupure par l'interrupteur (ou un retour arrière)
n'est visible sur les pages anonymes qu'**après une purge du CDN**. Sans purge, il faut attendre
jusqu'à 2 h (1 h fraîche plus 1 h périmée servie). Les pages connectées (`private, no-store`) changent
tout de suite. Il n'y a pas de CDN dans le labo [Hypothèse] : la coupure y est visible dès le redémarrage.

## Retour arrière (D5), chronométré par toi
- **Niveau 1, interrupteur** : arrêter `npm start`, relancer avec `FREE_SHIPPING_ENABLED=false
  npm start`. Chrono : de la décision jusqu'à une PDP sans message de livraison
  (`npm run measure`, ou `/api/health` 200 puis la page).
- **Niveau 3, code** : `git revert --no-edit <commit>` (ou la plage `avant-bascule..HEAD`,
  `docs/bascule.md:139`), `npm run build`, puis redémarrage. Chrono : de la décision jusqu'à
  `/api/health` 200 avec le nouveau `buildId` (P2-5), puis `npm run measure`.
- Les temps mesurés sont consignés dans cette fiche.

## Tickets
- **Lockfile du dossier personnel** : au démarrage, Next affiche « inferred your workspace root » et
  prend `/Users/yazidhassani/package-lock.json` comme racine, au lieu de celui du dépôt [Essai,
  2026-12-17]. Ça ne vient pas de P1. Deux corrections possibles : `outputFileTracingRoot` dans
  `next.config.js`, ou supprimer ce lockfile s'il ne sert pas (ta décision, hors dépôt).
