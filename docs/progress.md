# Avancement
État : étape 3 (découpage) écrite, en attente de commit. Rien n'est migré : la PDP est toujours en Pages Router.
Mesure de référence : __NEXT_DATA__ 640 Ko, 3 fuites (clientSecret, données internes produit, userIp), TTFB anonyme 409 ms.

Documents :
- docs/cadrage.md, docs/specs/migration-pdp.md (D1-D12, 50 critères, filets au §7)
- docs/specs/lots.md : 15 lots (L1 investigation D1 → L15 tracking), couverture des critères, dépendances

Décisions du découpage (2026-12-10) :
- Le secret en dur est retiré de lib/initApp.ts dans L3 (sinon SEC-3 reste rouge jusqu'à la bascule).
- S6 (/api/login) reste hors périmètre, y compris à la bascule (§10 prime sur D11).

Points à surveiller : H9 (`server-only` sans paquet, vérifié en L1), H4 (préchargement vide du store, L11).

Prochaine étape : étape 4, filets Playwright (e2e/ verts sur l'ancienne page, e2e/after-migration/ rouges).
Il faudra que tu lances `npm run build && npm start` dans un autre terminal.
