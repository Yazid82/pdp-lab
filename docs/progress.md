# Avancement
État : étape 5 terminée. Lots L1 à L15 commités (série AUTO depuis `auto-avant-L3`). Prochaine étape : 6 (rapport final, critères cochés).
Mesure (port 3100) : ancienne page `__NEXT_DATA__` 640,2 Ko, 4 fuites HTML, TTFB 405 ms → nouvelle page payload RSC 32,6 Ko (anonyme) / 32,7 Ko (C1), aucune fuite, TTFB ≈ 256 ms.

Documents : docs/cadrage.md, docs/specs/migration-pdp.md (D1-D12, 50 critères), docs/specs/lots.md (15 lots), D13 dans docs/architecture.md.

Nouvelle page `/fr/produit-next/[slug]/[code]` :
- Filets `npm run e2e:new` : 28/28 verts. Objectifs `e2e/after-migration` sur la nouvelle URL : 15/15 verts.
- Ancienne page : `npm run e2e` 28 verts, `npm run e2e:after` 15 rouges (attendu, ils visent la nouvelle page).
- `npm run check` vert : lint 0 erreur (31 warnings : 29 dans l'ancien code, 2 `no-img-element` dans `Gallery`), 42 tests unitaires, build.

Décisions prises pendant la série : D13 (404 par middleware), squelette du prix sans `data-testid`, liens vers pages/ sans prefetch.
Écarts connus : liens connexion/déconnexion sans `back` (retour à `/`) ; squelette du prix sans bouton désactivé (§6) ; libellés « Quantité » et messages d'erreur en dur (pas de clé de traduction) ; `<img>` au lieu de `next/image`.
À surveiller : pas de `Vary: Cookie` (CDN) ; deux lectures produit par requête (middleware + page).
Outillage : `npm run serve:test` (port 3100, tâche de fond), `npm run e2e:new` (filets sur la nouvelle page).
`.claude/settings.json` : modification de l'utilisateur non commitée.

Prochaine étape : étape 6, rapport final avec `measure` avant / après et critères cochés ; puis la bascule (hors mission).
