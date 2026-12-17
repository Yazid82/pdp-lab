# Avancement
État (2026-12-17) : migration terminée (50/50 critères), bascule faite, PDP servie par `app/`. Modules 10, 11, 13 (PR #6) et 14 (PR #7) fusionnés.
Module 15, multi-agents en worktrees : branche `prep-module-15`, lots A, B, C décrits dans `docs/lots/` (non commité).
- Hooks (`.claude/settings.json`) : protect-tests, lint-file, verify-before-stop (si `.claude/phase-impl`). Relecteur : commiter, `npm run review:diff`, puis l'appeler.
Décisions :
- [Utilisateur, 17/12] D1 : lots A (écart 8 sans « ▾ »), B (écarts 7 et 9), C (S6 `/api/login`) ; écart 5 au tour suivant.
- [Utilisateur, 17/12] D2 : dans un worktree, seulement lint, typecheck, test, build ; e2e:tests, check, measure et dev lancés par moi, en série (ports 3000/3100).
- [Utilisateur, 17/12] D3 : lot C, customer invalide → 400 sans cookie ; back invalide → redirection vers `/` (safeBackPath).
- [Utilisateur, 17/12] D4 : `docs/progress.md` et `docs/architecture.md` interdits aux agents des lots, mis à jour par moi après chaque fusion.
- [Utilisateur, 17/12] Ordre de fusion : C, A, B ; captures de référence régénérées (CI) après B.
- [PO, 16/12] écart 4 gardé (rupture commandable) ; V1 : hauteur d'image mobile réduite, ordre des blocs inchangé.
- Rappels : `e2e/` figé, nouveaux e2e dans `parcours/` ; chaque test prouvé (rouge, annulation, vert, `git diff` propre) ; commande refusée mais action autorisée → la découper, le signaler.
Tickets à venir :
- Port Playwright paramétrable (variable d'environnement) dans `parcours.config.ts`, `visuel.config.ts` et `measure-gate.mjs`, filets e2e/ sur 3100 : permettrait les e2e en parallèle.
- Écart 5 (lien d'évitement) ; écart 6 et format du prix fr-FR (bloqués par des filets e2e/ verrouillés).
- Filet erreurs-panier `[aria-live]` + `.first()` ; hook protect-tests : faux positif écriture prod + lecture test ; relecteur : diff commité seulement.
À surveiller : pas de `Vary: Cookie` ; `/api/login` ne contrôle pas `back` (S6, lot C) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; `requireUser()` n'existe pas encore.
