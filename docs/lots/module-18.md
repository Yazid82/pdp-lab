# Module 18 : observabilité et incident (tout en local, pas de Sentry)

Branche : `module-18-observabilite`. Source : l'état des lieux du 18/12 (logs, erreurs, logger, sonde, incidents).
Un lot à la fois, avec ton accord avant chacun. On écrit d'abord les tests rouges, puis on s'arrête pour que tu poses
le verrou, puis on écrit le code.

## Décisions [Utilisateur, 18/12]
- **D1, lots** :
  - O1 : logger JSON et traces serveur.
  - O2 réduit : `app/fr/produit/error.tsx` et `app/global-error.tsx`. **Pas** de Web Vitals ni de `/api/vitals`. Ils restent sur papier : chez Rubix, New Relic Browser s'en charge.
  - O3 : sonde locale et procédure des incidents.
- **D2, logger** :
  - autorisé : le code produit ;
  - **modifiée [Utilisateur, 18/12]** : `authenticated` n'est pas autorisé tant qu'aucun critère ne l'exige. Il est retiré de `LogLine` et de la liste blanche, et O1-2 vérifie qu'il est refusé ;
  - interdits, même en local : `customerId`, `error.message`, `error.stack`, en-têtes, cookies.
- **D3, requestId** : seulement dans les logs, jamais dans un en-tête de réponse (cache public). Le lien entre le visiteur et le log passe par le **digest** qu'affiche `error.tsx`.
- **D4, incidents** : chacun sur une branche `incident-N`, jamais fusionnée. Aucune variable de panne permanente dans master.
- **D5, I2** : la lenteur est détectée par `npm run measure` (TTFB). Il n'y a pas de Web Vitals.

## Règles communes
- Pas de `any`, pas de `@ts-ignore`, pas de nouvelle dépendance.
- `e2e/`, `docs/specs/` et `playwright.config.ts` ne sont pas modifiés. Les tests existants ne sont pas modifiés : les nouveaux vont dans de nouveaux fichiers.
- Un test rouge échoue sur son assertion. On crée d'abord un squelette typé qui renvoie une valeur fausse.
- Chaque test est prouvé : casse volontaire → rouge, annulation → vert, `git diff` propre.
- Valeur témoin : `TEMOIN-OBS-7f3a`. Elle ne doit **jamais** apparaître dans une ligne de log.
- Vérification de chaque lot :
  - par moi : `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` ;
  - par toi, en série : `npm run e2e`, `npm run e2e:after`, `npm run e2e:tests`, `npm run check`.

---

## Lot O1 : logger JSON et traces serveur

### Fichiers
- `shared/log/logger.ts` (nouveau, `server-only`) :
  - types fermés `LogLine`, `EventName`, `Outcome` ;
  - `formatLogLine(line, now)`, une fonction pure qui applique la liste blanche ;
  - `log(line)` : stdout, ou stderr si `level: 'error'` ;
  - `errorName(error)` ;
  - `getRequestId()`, qui lit l'en-tête de requête avec `headers()`, sans jamais lever d'erreur.
- `shared/log/requestId.ts` (nouveau, sans `server-only`, car le middleware l'importe) :
  - `REQUEST_ID_HEADER` ;
  - `assignRequestId(headers)` ;
  - `readRequestId(value)`.
- `shared/log/requestError.ts` (nouveau, `server-only`) : `logRequestError(error, request, context)`, branché sur `onRequestError`.
- `middleware.ts` : pose `x-request-id`, toujours réécrit, sur la requête et jamais sur la réponse.
- `features/product/server/actions.ts` : une ligne par appel, avec l'issue et la durée. Le `catch` journalise `errorName`, et la réponse reste `NOT_FOUND` (ACT-4).
- `instrumentation.ts` : `onRequestError`, côté Node seulement, délègue à `logRequestError`.
- `app/api/health/route.ts` : une ligne `health.ko` quand la réponse est 503.
- Tests (nouveaux fichiers) :
  - `shared/log/logger.test.ts`
  - `shared/log/requestId.test.ts`
  - `shared/log/requestError.test.ts`
  - `shared/log/middleware.test.ts`
  - `features/product/server/actions.log.test.ts`
  - `app/api/health/route.log.test.ts`
- `docs/architecture.md` : nouvelle couche `shared/log/`.

### Forme d'une ligne
```json
{"ts":"2026-12-18T10:00:00.000Z","level":"info","event":"action.add_to_cart","requestId":"3f2c…","durationMs":142,"outcome":"ok","code":"G140804400"}
```

### Critères
1. **O1-1** : `formatLogLine` renvoie un JSON sur une ligne, avec `ts` (ISO), `level`, `event` et `requestId`, plus les champs facultatifs fournis.
2. **O1-2** : liste blanche à l'exécution. Une clé hors liste (`message`, `stack`, `customerId`, `headers`, `cookie`), passée par un cast, n'apparaît pas. Un champ autorisé dont la valeur sort de son format (code hors `^[A-Z0-9]{1,32}$`, `errorName` qui n'est pas un identifiant, etc.) est écarté. Le témoin n'apparaît dans aucun de ces cas.
3. **O1-3** : `log()` écrit une seule ligne terminée par `\n`, sur stdout pour `info` et sur stderr pour `error`.
4. **O1-4** : `errorName` renvoie le `name` d'une `Error` (ex. `TypeError`). Il renvoie `Error` si le nom n'est pas un identifiant, et `NonError` pour une valeur qui n'est pas une `Error`. Il ne renvoie jamais le message.
5. **O1-5** : `assignRequestId` pose un UUID dans `x-request-id` et écrase une valeur envoyée par le client. Deux appels donnent deux UUID différents. `readRequestId` accepte un UUID et en génère un nouveau dans tous les autres cas.
6. **O1-6** : sur la PDP, le middleware transmet au rendu un `x-request-id` UUID, et non la valeur du client. La réponse n'a **pas** d'en-tête `x-request-id` (D3).
7. **O1-7** : la server action écrit exactement une ligne `action.add_to_cart` par appel :
   - avec l'issue `ok`, `validation`, `not_found` ou `error` ;
   - avec `durationMs`, un nombre supérieur ou égal à 0 ;
   - avec le `requestId` de l'en-tête, ou un UUID généré s'il est absent ;
   - avec le `code` seulement si l'entrée est valide.
8. **O1-8** : quand le backend lève `new Error('TEMOIN-OBS-7f3a')`, avec un cookie `customerId` et un cookie `cart_count` qui valent le témoin :
   - la réponse reste `{ ok: false, error: 'NOT_FOUND' }` ;
   - une ligne `level: error`, `outcome: error`, `errorName: Error` est écrite ;
   - aucune sortie ne contient le témoin.
9. **O1-9** : `logRequestError` écrit une ligne `request.error` sur stderr, avec `routeType`, `routePath`, `digest`, `errorName` et le `requestId` de l'en-tête. Le message, la pile, le cookie et la query du chemin contiennent le témoin, et il n'apparaît pas dans la ligne. `instrumentation.onRequestError` délègue à cette fonction.
10. **O1-10** : `/api/health` en 503 écrit une ligne `health.ko` (`level: error`) avec `failedChecks` (ex. `["backend"]`), sans le message de l'erreur du backend. En 200, aucune ligne n'est écrite.
11. **O1-11** : les tests existants restent verts sans modification (`actions.test.ts`, `route.test.ts`, `instrumentation.test.ts`), et `npm run check` est vert.

---

## Lot O2 (réduit) : écrans d'erreur

### Fichiers
- `shared/ui/ErrorScreen.tsx` (nouveau, sans `'use client'`, car il n'est importé que par les deux îlots). Props : `digest?`, `onRetry`. **Il ne reçoit jamais l'erreur**, donc son message ne peut pas s'afficher. Contenu :
  - une zone `role="alert"` ;
  - le titre `h1` « Une erreur est survenue » ;
  - un texte générique ;
  - « Référence : `<digest>` » quand le digest existe ;
  - un bouton `type="button"` « Réessayer ».
- `app/fr/produit/error.tsx` (nouveau, `'use client'`) : il garde le layout (StoreProvider, Footer) et passe seulement `error.digest` et `reset` à l'écran.
- `app/global-error.tsx` (nouveau, `'use client'`) : il a ses propres `<html lang="fr">`, `<title>` et `<body>`, avec le même écran.
- Tests composant jsdom (nouveaux fichiers) : `app/fr/produit/error.test.tsx` et `app/global-error.test.tsx`. Celui-ci rend le composant dans `document`.
- `docs/architecture.md`.

### Critères
1. **O2-1** : `error.tsx` affiche le titre `h1` « Une erreur est survenue », « Référence : `<digest>` » quand le digest existe (et rien sans digest), et un bouton « Réessayer » qui appelle `reset` une fois.
2. **O2-2** : `error.message` et `error.stack` ne sont jamais affichés, ni dans le texte ni dans un attribut (valeur témoin dans le message et dans la pile).
3. **O2-3** : `global-error.tsx` applique les mêmes règles (titre, référence, alerte, « Réessayer », pas de valeur témoin) dans son propre document `<html lang="fr">` + `<body>`.
4. **O2-4** : accessibilité. Le message est annoncé (`role="alert"`, qui contient le titre). Le bouton a un nom accessible (« Réessayer »), il est de `type="button"` et marche au clavier (Entrée).
5. **O2-5** : `npm run check` reste vert (payload < 128 kB, aucune fuite). Tu mesures le delta de payload (`npm run measure`, anonyme et `C1`) et tu le notes ici.
   **Mesuré [Utilisateur, 18/12]** :
   - payload anonyme : 33,5 → 33,6 Ko ;
   - payload `C1` : 33,6 → 33,7 Ko ;
   - soit **+0,1 Ko** (la référence client de `error.tsx`) ;
   - Cache-Control inchangé (`public` pour l'anonyme, `private, no-store` pour `C1`) ;
   - aucune fuite. `check`, `e2e`, `e2e:after` et `e2e:tests` sont verts.
6. **O2-6 (essai réel, incident I4, avec npm start)** : une vraie erreur de rendu affiche cet écran avec un digest, et la ligne `request.error` du terminal porte le même `digest`.

## Lot O3 : sonde locale et procédure des incidents

### Fichiers
- `scripts/probe-lib.mjs` (nouveau, fonctions pures) + `scripts/probe-lib.d.mts` (types pour les tests) + `scripts/probe-lib.test.ts` :
  - `PROBE_DEFAULTS` ;
  - `classify(raw)` : essai brut → `{ ok, reason, buildId }`, avec `reason` parmi `ok | http | timeout | network | status` ;
  - `initialState()` ;
  - `step(state, check, threshold)` → `{ state, events }` ;
  - `parseArgs(argv)`.
- `scripts/probe.mjs` (nouveau) : la boucle. Elle utilise `fetch` natif et `AbortSignal.timeout`, sans dépendance, et n'a pas de test unitaire (que des entrées et sorties).
- `package.json` : script `probe`. C'est toi qui le lances : `npm run probe -- --url http://localhost:3000`.
- `docs/architecture.md`.

### Critères
1. **O3-1** : un essai est un succès si le statut est 200 **et** que le corps a `status: "ok"`. Sinon c'est un échec, avec sa raison :
   - `http` : statut différent de 200 (le `buildId` du corps est gardé) ;
   - `status` : statut 200, mais corps illisible ou `status` différent de `"ok"` ;
   - `timeout` : délai dépassé ;
   - `network` : erreur réseau.
2. **O3-2** : machine à états. L'état initial est `{ failures: 0, alerted: false, buildId: null }`. Ensuite :
   - 2 échecs → aucune alerte ;
   - 3e échec consécutif → **une** alerte `probe.alert` (avec `failures`) ;
   - 4e échec → pas de nouvelle alerte ;
   - un succès après une alerte → `probe.recovered`, et le compteur revient à 0 ;
   - un succès avant le seuil remet le compteur à 0, sans `probe.recovered`.
3. **O3-3** : un `buildId` différent du dernier succès produit `probe.build_changed { from, to }`. Il n'y a pas d'événement au premier succès, et un échec ne change pas le `buildId` retenu. Un retour arrière (I3) donne `probe.recovered` **et** `probe.build_changed` sur le même essai.
4. **O3-4** : la sortie est une ligne JSON par essai sur stdout (`probe.check` : `ts`, `ok`, `reason`, statut, `durationMs`, `buildId`, `checks`). `probe.alert`, `probe.recovered` et `probe.build_changed` vont sur stderr, avec un bip `\a` pour l'alerte. Ce critère est vérifié à la main pendant l'exercice.
5. **O3-5** : par défaut, l'URL est `http://localhost:3000`, l'intervalle de 10 s, le délai de 3 s et le seuil de 3. On les change avec `--url`, `--interval` (en secondes), `--timeout` (en secondes) et `--threshold`. Une valeur invalide ou un argument inconnu lève une erreur qui nomme l'argument.

---

## Procédure des incidents (exercice, après O3)
Préparation : `npm run build`, `npm start` (port 3000) et, dans un autre terminal, `npm run probe`. Note aussi le
TTFB de référence avec `npm run measure`.
Chaque incident se fait sur une branche `incident-N` partie de `module-18-observabilite` (master n’a encore ni le logger, ni la sonde, ni `error.tsx`), jamais fusionnée (D4).

Temps à noter pour chaque incident : **T0** provocation, **T1** premier signal vu, **T2** décision prise,
**T3** atténuation lancée, **T4** service rétabli (signal revenu au vert).

### I1 : erreur dans la server action, sur une entrée précise
- **Provoquer** : commit sur `incident-1`, dans le `try` de `addToCart` : `if (qty === 13) throw new Error('TEMOIN-OBS-7f3a')`. Ensuite build, redémarrage, et ajout de 13 au panier sur une PDP.
- **Signal** : dans les logs, `{"event":"action.add_to_cart","outcome":"error","errorName":"Error","level":"error"}`, sans le témoin. La sonde **reste verte**, et c'est l'angle mort à retenir. Le visiteur voit « produit introuvable » (ticket PO T3).
- **Atténuer** : revert (`git revert` du commit + build + redémarrage, D5 du module 17, niveau 3).

| T0 | T1 | T2 | T3 | T4 | Détection (T1−T0) | Retour (T4−T3) |
|---|---|---|---|---|---|---|
| | | | | | | |

#### Post-mortem I1 [Utilisateur, 18/12]
| | |
|---|---|
| **Incident** | I1 : erreur dans l'ajout au panier (`qty = 13`). |
| **Impact** | Le visiteur lit « Ce produit ne peut pas être ajouté au panier. » sous le bouton (zone `aria-live`). Le compteur du panier ne change pas et aucun `add_to_cart` n'est poussé dans le dataLayer. Seule la quantité 13 est touchée ; les autres ajouts marchent. Le message accuse le produit alors que la panne vient du serveur (ticket T3). [Code : `actions.ts` répond `NOT_FOUND`, `AddToCart.tsx` affiche `labels.notFound` = `cart.error.notFound`.] |
| **Cause racine** | Une exception dans la server action `addToCart`. |
| **Détection** | Une ligne `{"level":"error","event":"action.add_to_cart","outcome":"error","code":"G140804400","errorName":"Error"}` dans `tmp/serveur.log` (10:03:18 UTC), et aucune ligne JSON ne contient la valeur témoin (`grep -c` = 0). La sonde ne la voit pas. |
| **Pourquoi pas vu plus tôt** | Aucun test sur cette valeur ; la sonde ne couvre pas l'ajout au panier. |
| **Action** | Alerte sur le taux d'`outcome: "error"` de `action.add_to_cart` (New Relic chez Rubix). |

### I2 : lenteur de 3 s
- **Provoquer** : commit sur `incident-2`. `freeShippingLabels` devient async et attend `await new Promise(r => setTimeout(r, 3000))` quand l'interrupteur est activé. `page.tsx` l'attend avant le rendu. Ensuite build et redémarrage.
- **Signal** : `npm run measure` montre un TTFB supérieur ou égal à la référence + 3 000 ms (D5). La sonde **ne le voit pas** : la santé ne rend pas la PDP.
- **Atténuer** : interrupteur, `FREE_SHIPPING_ENABLED=false` + redémarrage, sans build (module 17, niveau 1). Le TTFB revient à la référence, et le message de livraison disparaît (écart connu D3 du module 17).

| T0 | T1 | T2 | T3 | T4 | Détection (T1−T0) | Retour (T4−T3) |
|---|---|---|---|---|---|---|
| | | | | | | |

### I3 : version cassée
- **Provoquer** : commit « refactor » sur `incident-3`. `toProductView` (`features/product/server/product.ts`) lève pour chaque produit. Ensuite build et redémarrage.
- **Signal** :
  - la sonde voit `/api/health` en 503 avec `checks.backend: "ko"`, puis lance `probe.alert` après 3 essais (30 à 40 s) ;
  - les logs montrent `health.ko` et `request.error` avec `routeType: "middleware"` ;
  - toutes les PDP répondent 500.
- **Atténuer** : revert + build + redémarrage. La sonde affiche ensuite `probe.build_changed`, puis `probe.recovered`.

| T0 | T1 | T2 | T3 | T4 | Détection (T1−T0) | Retour (T4−T3) |
|---|---|---|---|---|---|---|
| | | | | | | |

### I4 : erreur dans le rendu de la page (essai réel d'O2-6) [Utilisateur, 18/12]
- **Provoquer** : branche jetable `incident-4`. Ajouter `throw new Error('TEMOIN-OBS-7f3a')` dans le rendu de `features/product/components/Description.tsx`, puis `npm run build` et `npm start`. **Pas en dev** : `next dev` affiche le message et la pile dans son overlay. Ouvrir ensuite une PDP.
- **Signal** :
  - le visiteur voit l'écran « Une erreur est survenue », avec « Référence : `<digest>` », et pas la valeur témoin ;
  - le terminal montre une ligne `request.error` (`routeType: "render"`, `routePath: "/fr/produit/[slug]/[code]"`) qui porte **le même** `digest`, sans la valeur témoin.
  - La sonde **reste verte** : la santé ne rend pas la PDP.
  - [Hypothèse] `Description` est hors Suspense, avant le premier flush, donc la réponse devrait être un 500. À noter.
- **Atténuer** : supprimer la branche jetable (rien n'est fusionné), puis reconstruire et redémarrer depuis la branche du module.

| T0 | T1 | Digest à l'écran | Digest dans `request.error` | Identiques ? | Statut HTTP | Témoin absent ? |
|---|---|---|---|---|---|---|
| | | | | | | |

Bilan attendu : un signal principal différent par incident (I1 les logs, I2 `measure`, I3 la sonde), chacun avec son angle mort. I4 vérifie le lien entre le visiteur et le log, par le digest.

---

## Tickets (hors module)
- **T1** : retirer `userIp` (et `userAgent`) des props de `pages/_app.tsx`, donc de `__NEXT_DATA__` de l'accueil.
- **T2** : étendre `measure:gate` à l'accueil. Le garde-fou `HTML_LEAKS` ne mesure que la PDP : il ne voit pas T1 aujourd'hui.
- **T3 (PO)** : « produit introuvable » s'affiche pour une panne serveur, ce qui est trompeur. La réponse `NOT_FOUND` sans détail ne change pas dans ce module.
- **T5** : rendre le logger silencieux dans les tests qui ne le vérifient pas (`actions.test.ts`, `route.test.ts`…). Aujourd'hui, ils écrivent des lignes JSON dans la sortie de vitest.
- **T6** : traduire les textes de l'écran d'erreur (`shared/ui/ErrorScreen.tsx`). Le site est multilingue chez Rubix, mais l'îlot client n'a pas accès à `getT` : il faudra passer les libellés par une autre voie.
- **T4** : Web Vitals (sur papier, D1). Chez Rubix, New Relic Browser s'en charge.

## Doutes
- **O2-6** : il est vérifié par I4 et non par I3 [Utilisateur, 18/12]. I3 casse dans le middleware, avant le rendu, donc `error.tsx` n'est pas atteint. I3 reste tel quel.
- [Hypothèse] Une erreur levée dans un Suspense (prix, recommandations) répond en 200 : une sonde qui regarde le statut HTTP ne la voit pas. `onRequestError` (O1) doit quand même la journaliser, à vérifier pendant l'exercice.
- La server action ne lit pas `customerId` (D9 du module 15). `authenticated` est retiré du logger (D2 modifiée) : il reviendra avec un critère qui l'exige.
