# Avancement
État : mission atteinte (étape 6) puis lot L16 fait (2026-12-11). Rapport : `docs/rapport-final.md` (section L16 et « À retenir »).
Mesure (port 3100) : ancienne page `__NEXT_DATA__` 640,2 Ko, 4 fuites → nouvelle page payload RSC 33,1 Ko (anonyme) / 33,2 Ko (C1, C2), aucune fuite, TTFB ≈ 256 ms.

Documents : docs/cadrage.md, docs/specs/migration-pdp.md (D1-D12, 50 critères), docs/specs/lots.md (15 lots), D13 et L16 dans docs/architecture.md, docs/rapport-final.md.

Nouvelle page `/fr/produit-next/[slug]/[code]` :
- `npm run e2e:new` 28/28 ; `e2e:after` avec `PDP_BASE=…/fr/produit-next` 15/15 ; ancienne page `npm run e2e` 28/28.
- lint 0 erreur (31 warnings), 53 tests unitaires, build OK.
- L16 : bouton désactivé dans le squelette du prix (§6), `back` après connexion/déconnexion, « Quantité » et erreurs traduits.

Écarts connus : le bouton désactivé (§6) n'a ni critère ni filet (spec protégée, vérifié par `scripts/check-l16.mjs`) ; `<img>` au lieu de `next/image`.
À surveiller : pas de `Vary: Cookie` (un CDN doit contourner son cache si `customerId`) ; deux lectures produit par requête ; R2 (`pages/api/*` expose `supplierCost`) ; `/api/login` redirige vers `back` sans le vérifier.
Outillage : `npm run serve:test` (port 3100, tâche de fond), `npm run e2e:new`, `node scripts/check-l16.mjs`.

Prochaine étape : la bascule (hors mission, à décider).
