# Avancement
État (2026-12-17) : migration terminée (50/50 critères), bascule faite, PDP servie par `app/`. Modules 10, 11, 13 (PR #6) fusionnés.
Module 14, automatisation : commité sur `module-14-automatisation` (non fusionné), `setup/` supprimé, épreuves 0 à 4 faites, `npm test` 243/243.
- Hooks (`.claude/settings.json`, `node "$CLAUDE_PROJECT_DIR"/scripts/hooks/…`) : protect-tests (PreToolUse, toute erreur → 2), lint-file (PostToolUse Edit|Write|MultiEdit), verify-before-stop (Stop, seulement si `.claude/phase-impl` existe).
- Relecteur (`.claude/agents/relecteur.md`, Read/Grep/Glob) : commiter, `npm run review:diff` (écrit `tmp/relecture.diff`), puis l'appeler.
Décisions :
- [Utilisateur, 16/12] fichiers .claude/settings.json, .claude/agents/relecteur.md et scripts/hooks/ installés par moi (module 14).
- [Utilisateur, 16/12] lint-file et verify-before-stop laissent passer sur entrée illisible ; seul protect-tests bloque sur erreur.
- [PO, 16/12] écart 4 : message de livraison gardé sur un produit en rupture (commandable) ; ticket à revoir.
- [PO, 16/12] V1 : on peut réduire la hauteur de l'image principale sur mobile, pas changer l'ordre des blocs.
- Rappels : `e2e/` figé, nouveaux e2e dans `parcours/` ; chaque test prouvé (rouge, annulation, vert, `git diff` propre) ; commande refusée mais action autorisée → la découper, le signaler.
Tickets à venir :
- Module 13 : références visuelles à commiter (`parcours/visuel/__references__/`) ; écarts 4 à 9 (docs/revue-visuelle-pdp.md).
- Format du prix « 313.99 € » (point) vs fr-FR ; filet erreurs-panier `[aria-live]` + `.first()` à cibler.
- Hook protect-tests : faux positif quand une commande mêle écriture en production et lecture d'un chemin de test.
- Relecteur : ne voit que le diff commité.
À surveiller : pas de `Vary: Cookie` ; `/api/login` ne contrôle pas `back` (S6) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; `requireUser()` n'existe pas encore.
