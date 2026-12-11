# Avancement
État (2026-12-11) : migration terminée (50/50 critères, L16 fait). Bascule préparée dans `docs/bascule.md`, **non exécutée**.
Mesure (port 3100) : ancienne page `__NEXT_DATA__` 640,2 Ko, 4 fuites → nouvelle page payload RSC 33,1 Ko (anonyme) / 33,2 Ko (C1, C2), aucune fuite, TTFB ≈ 256 ms.

Documents : docs/cadrage.md, docs/specs/migration-pdp.md (D1-D12, 50 critères), docs/specs/lots.md, docs/architecture.md (D13, L16), docs/rapport-final.md, docs/bascule.md (L17a-c, retour arrière, décisions B1-B3).

Nouvelle page `/fr/produit-next/[slug]/[code]` : `npm run e2e:new` 28/28 ; `e2e:after` avec `PDP_BASE=…/fr/produit-next` 15/15 ; ancienne page `npm run e2e` 28/28. Lint 0 erreur (31 warnings), 53 tests unitaires, build OK.

Décisions bascule [2026-12-11] : store conservé (l'accueil en dépend ; suppression après migration de l'accueil, chantier séparé) ; redirection `/fr/produit-next/*` → `/fr/produit/*` en 307 pendant l'observation, 308 après confirmation.
Écart de la spec : §10 et lots.md disent le store « inutilisé », c'est faux (accueil, StoreProvider, CartCount).

Écarts connus : le bouton désactivé (§6) n'a ni critère ni filet (vérifié par `scripts/check-l16.mjs`) ; `<img>` au lieu de `next/image`.
À surveiller : pas de `Vary: Cookie` (CDN) ; deux lectures produit par requête ; R2 (`pages/api/*` expose `supplierCost`, fermé en L17b) ; `/api/login` redirige vers `back` sans le vérifier (S6, hors périmètre).
Contrainte : `playwright.config.ts` est interdit en écriture à l'agent (`webServer.url` vise `produit-next`).

Prochaine étape : relecture de `docs/bascule.md`, puis accord pour poser le tag `avant-bascule` et lancer L17a.
