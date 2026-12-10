# Avancement
État : étape 2 (spec) commitée. Rien n'est migré : la PDP est toujours en Pages Router.
Mesure de référence : __NEXT_DATA__ 640 Ko, 3 fuites (clientSecret, données internes produit, userIp), TTFB anonyme 409 ms.

Documents :
- docs/cadrage.md (commité)
- docs/specs/migration-pdp.md : décisions D1-D12, critères STAT/FONC/CACHE/SEC/PERF/TRACK/ACT/ARCH, filets au §7

Décisions clés (2026-12-10) : cache public sans cookie (D1, à vérifier au lot 1), compteur panier en îlot client (D2),
accès backend direct (D4), dépendances zod, Playwright, eslint et vitest autorisées (D5), seuil = payload RSC (D8),
redirection de slug en 302 ou 307 (D10), pages/api corrigées à la bascule (D11),
measure étendu à .next/static (D12).

Prochaine étape : découpage en lots (docs/specs/lots.md), lot 1 = investigation D1.
