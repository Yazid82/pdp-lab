# Avancement
État : étape 5, série AUTO depuis `auto-avant-L3`. L1 à L8 commités. Prochain lot : L9 (prix connecté en streaming).
Référence (ancienne page) : __NEXT_DATA__ 640 Ko, TTFB anonyme ≈ 400 ms. Nouvelle page après L8 : payload RSC 17,8 Ko, TTFB ≈ 257 ms, aucune fuite.

Documents : docs/cadrage.md, docs/specs/migration-pdp.md (D1-D12, 50 critères), docs/specs/lots.md (15 lots), D13 dans docs/architecture.md.

Fait :
- L1 Cache-Control par middleware ; L2 outillage (zod, eslint, vitest, `npm run check`) ; L3 `measure` étendu, secret retiré.
- L4 domaine (prix, stock, `isSellable`) et `getT` ; L5 accès serveur (params zod, DTO sans `internal`, `getCustomer` sans `account`).
- L6 statuts : le 404 est décidé par `middleware.ts` (runtime nodejs, réécriture vers `/fr/produit-next/introuvable`, D13) ; redirection de slug dans la page.
- L7 h1, fil d'Ariane, description, caractéristiques, `<title>`, layout racine (dataLayer, CSS).
- L8 `PriceBlock` (Suspense, prix public pour tous pour l'instant), `StockLabel`, `PriceSkeleton`.

Vérification (L8) : `npm run check` vert (25 tests). Ancienne page : `npm run e2e` 28 verts, `npm run e2e:after` 15 rouges.
Nouvelle URL (`PDP_BASE=http://localhost:3100/fr/produit-next`) : 15 verts / 28 rouges sur 43, les rouges appartiennent à L9-L15.
Serveur de test : `npm run serve:test` en tâche de fond, à démarrer après le build et à arrêter avant le build suivant.

À surveiller : H4 (préchargement vide du store, L11) ; pas de `Vary: Cookie` (CDN) ; L14 : action passée en prop à `AddToCart` (ARCH-1).
`.claude/settings.json` : modification de l'utilisateur (permissions `serve:test`) non commitée.

Prochaine étape : L9 → L15.
