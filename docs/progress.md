# Avancement
État (2026-12-16) : migration terminée (50/50 critères), bascule faite, PDP servie par `app/`. Modules 10, 11, 13 (PR #6) fusionnés.
Module 14, automatisation (branche `module-14-automatisation`, non commitée) : installé par l'utilisateur depuis `setup/proposition/`, `npm test` 243/243 (205 + 38 nouveaux).
- Hooks (`.claude/settings.json`, commandes `node "$CLAUDE_PROJECT_DIR"/scripts/hooks/…`) : protect-tests (PreToolUse), lint-file (PostToolUse Edit|Write|MultiEdit), verify-before-stop (Stop). Chemins tirés de `CLAUDE_PROJECT_DIR`.
- protect-tests : try/catch, toute erreur → 2 (refus par prudence). verify-before-stop : seulement si `.claude/phase-impl` existe ; entrée illisible → avertissement et 0 (la garantie, c'est la CI) ; `stop_hook_active` lu.
- Relecteur (`.claude/agents/relecteur.md`, Read/Grep/Glob) : commiter, `npm run review:diff` (écrit `tmp/relecture.diff` : sha, --stat, diff), puis l'appeler.
- Chaque correction prouvée par une casse (rouge, annulation, vert, fichier identique au `cmp`).
- Reste (utilisateur) : supprimer `setup/`, commiter.
Décisions :
- [Utilisateur, 16/12] lint-file et verify-before-stop laissent passer sur entrée illisible ; seul protect-tests bloque sur erreur.
- [PO, 16/12] écart 4 : message de livraison gardé sur un produit en rupture (commandable) ; ticket à revoir.
- [PO, 16/12] V1 : on peut réduire la hauteur de l'image principale sur mobile, pas changer l'ordre des blocs.
- Rappels : `e2e/` figé, nouveaux e2e dans `parcours/` ; chaque test prouvé (rouge, annulation, vert, `git diff` propre) ; commande refusée mais action autorisée → la découper, le signaler.
Tickets à venir :
- Module 13 : références visuelles à commiter (`parcours/visuel/__references__/`) ; écarts 4 à 9 (docs/revue-visuelle-pdp.md).
- Format du prix « 313.99 € » (point) vs fr-FR ; filet erreurs-panier `[aria-live]` + `.first()` à cibler.
- Hook protect-tests : faux positif quand une commande mêle écriture en production et lecture d'un chemin de test.
- Relecteur : ne voit que le diff commité ; hooks pas encore observés en session réelle de Claude Code.
À surveiller : pas de `Vary: Cookie` ; `/api/login` ne contrôle pas `back` (S6) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; `requireUser()` n'existe pas encore.
