# Avancement
État : étape 4 (filets) faite, en attente de commit. Rien n'est migré : la PDP est toujours en Pages Router.
Mesure de référence : __NEXT_DATA__ 640 Ko, 3 fuites (clientSecret, données internes produit, userIp), TTFB anonyme 409 ms.

Documents : docs/cadrage.md, docs/specs/migration-pdp.md (D1-D12, 50 critères), docs/specs/lots.md (15 lots).

Filets (Playwright, `@playwright/test` installé, D5) :
- `npm run e2e` : 28 tests verts sur l'ancienne page (STAT-1-5, FONC-1, 2, 4-10, 14, CACHE-1-3, 5, TRACK-1-3), stables sur 2 passes.
- `npm run e2e:after` : 15 tests rouges pour la bonne raison (FONC-3, 11-13, CACHE-4, 6, SEC-1, 2, 4, ACT-5).
- Nouvelle page : `PDP_BASE=http://localhost:3000/fr/produit-next npm run e2e`.

Décisions de l'étape 4 (2026-12-10) :
- CACHE-3 : on cherche les prix 257.47 et 213.51 dans tout le HTML, mais le libellé « Votre prix client » seulement hors `<script>`, car l'ancienne page sérialise tout le dictionnaire de traductions.
- Sélecteurs par rôle, libellé ou texte. Deux data-testid ajoutés à l’ancienne page (`gallery-thumb`, `recommendations`), listés dans docs/architecture.md.

Points à surveiller : H9 (`server-only` sans paquet, à vérifier en L1), H4 (préchargement vide du store, L11).

Prochaine étape : L1, l'investigation D1 (cache public sur une route App Router dynamique).
