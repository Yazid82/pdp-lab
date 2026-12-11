# Avancement
État : étape 6 terminée, mission atteinte. Les 50 critères de la spec sont vérifiés ; le rapport est dans `docs/rapport-final.md` (2026-12-11).
Mesure (port 3100) : ancienne page `__NEXT_DATA__` 640,2 Ko, 4 fuites HTML, TTFB 412 ms → nouvelle page payload RSC 32,6 Ko (anonyme) / 32,7 Ko (C1, C2), aucune fuite, TTFB ≈ 260 ms.

Documents : docs/cadrage.md, docs/specs/migration-pdp.md (D1-D12, 50 critères), docs/specs/lots.md (15 lots), D13 dans docs/architecture.md, docs/rapport-final.md.

Nouvelle page `/fr/produit-next/[slug]/[code]` :
- `npm run e2e:new` 28/28 verts ; `e2e:after` avec `PDP_BASE=…/fr/produit-next` 15/15 verts.
- Ancienne page : `npm run e2e` 28 verts, `npm run e2e:after` 15 rouges (attendu).
- `npm run check` vert : lint 0 erreur (31 warnings), 42 tests unitaires, build.

Écarts connus : squelette du prix sans bouton désactivé (§6) ; liens connexion/déconnexion sans `back` ; libellés « Quantité » et erreurs en dur ; `<img>` au lieu de `next/image`.
À surveiller : pas de `Vary: Cookie` (CDN) ; deux lectures produit par requête (middleware + page) ; R2 (`pages/api/*` expose `supplierCost` jusqu'à la bascule).
Outillage : `npm run serve:test` (port 3100, tâche de fond), `npm run e2e:new` (filets sur la nouvelle page).

Prochaine étape : la bascule (hors mission, à décider) : servir `/fr/produit/…` depuis `app/`, supprimer l'ancienne page, `pages/api/*` et le store inutilisé.
