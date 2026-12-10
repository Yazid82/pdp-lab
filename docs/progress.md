# Avancement
État : étape 5, série AUTO depuis `auto-avant-L3`. L1 à L5 commités. **ARRÊT en L6** (statuts HTTP), changements non commités.
Mesure de référence (ancienne page) : __NEXT_DATA__ 640 Ko, TTFB anonyme ≈ 400 ms. Nouvelle page : payload RSC 4,9 Ko, aucune fuite.

Documents : docs/cadrage.md, docs/specs/migration-pdp.md (D1-D12, 50 critères), docs/specs/lots.md (15 lots).

Fait :
- L1 : Cache-Control public/private par `middleware.ts` (CACHE-1, CACHE-2). L2 : zod, eslint, vitest, `npm run check` (ARCH-1, 2, 6, SEC-5).
- L3 : `measure` scanne `.next/static` et les motifs SEC-1 ; `clientSecret` retiré de `lib/initApp.ts` (SEC-3).
- L4 : `features/product/domain/` (prix, stock, `isSellable`) et `shared/i18n/server.ts` (`getT`, ARCH-7, ARCH-8).
- L5 : `features/product/server/` (params zod, accès direct au backend, DTO sans `internal`) et `shared/session/server.ts` (sans `account`). ARCH-3 prouvé.

Blocage L6 : avec Next 15.5.29, `notFound()` dans une page répond bien 404, mais le HTML est le squelette d'erreur `<html id="__next_error__">` (body vide) ; le h1 « Produit introuvable » n'arrive qu'en RSC. Le filet STAT-2 (h1 dans le HTML brut) reste rouge sur la nouvelle URL. STAT-1, 3, 4 sont verts. Décision demandée à l'utilisateur.

Vérification : `npm run check` vert (25 tests unitaires). Filets ancienne page : `npm run e2e` 28 verts, `npm run e2e:after` 15 rouges (inchangé).
Serveur de test : `npm run serve:test` (port 3100), lancé en tâche de fond puis arrêté ; Playwright le réutilise.

À surveiller : H4 (préchargement vide du store, L11) ; pas de `Vary: Cookie` (CDN) ; L14 : l'action passe en prop à `AddToCart` (ARCH-1).
`.claude/settings.json` : modification de l'utilisateur (permissions `serve:test`) non commitée.

Prochaine étape : trancher le blocage L6, puis reprendre L6 → L15.
