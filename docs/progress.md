# Avancement
État (2026-12-16) : migration terminée (50/50 critères), bascule faite, PDP servie par `app/`. Modules 10, 11, 13 (PR #6) fusionnés.
Module 14, automatisation (branche `module-14-automatisation`, non commitée) : tout est préparé dans `setup/proposition/`, à copier par l'utilisateur (Claude n'écrit ni dans `.claude/` ni dans `scripts/hooks/`).
- `scripts/hooks/lint-file.mjs` (PostToolUse Edit|Write|MultiEdit) et `scripts/hooks/verify-before-stop.mjs` (Stop), avec leurs tests : 19/19 verts, chaque hook prouvé par une casse (rouge puis vert, fichiers revenus à l'identique au checksum).
- `settings-hooks.json` : bloc `hooks` complet (verrou, lint, Stop) à reporter dans `.claude/settings.json`.
- Relecteur : `setup/proposition/agents/relecteur.md` → `.claude/agents/`. Read, Grep, Glob seulement ; lit `tmp/relecture.diff` (procédure dans CLAUDE.md, `tmp/` dans .gitignore).
- Reste (utilisateur) : copier, remplacer le bloc `hooks`, lancer `npm test` (les tests passent alors dans `scripts/**`), supprimer `setup/`, commiter.
Décisions :
- [PO, 16/12] écart 4 : message de livraison gardé sur un produit en rupture (commandable) ; ticket à revoir.
- [PO, 16/12] V1 : on peut réduire la hauteur de l'image principale sur mobile, pas changer l'ordre des blocs.
- Rappels : `e2e/` figé, nouveaux e2e dans `parcours/` ; chaque test prouvé (rouge, annulation, vert, `git diff` propre) ; commande refusée mais action autorisée → la découper, le signaler.
Tickets à venir :
- Module 13 : références visuelles à commiter (`parcours/visuel/__references__/`) ; écarts 4 à 9 (docs/revue-visuelle-pdp.md).
- Format du prix « 313.99 € » (point) vs fr-FR ; filet erreurs-panier `[aria-live]` + `.first()` à cibler.
- Hook protect-tests : faux positif quand une commande mêle écriture en production et lecture d'un chemin de test.
- Relecteur : ne voit que le diff commité (pas le travail en cours) ; diff périmé si l'agent principal oublie de le régénérer.
À surveiller : pas de `Vary: Cookie` ; `/api/login` ne contrôle pas `back` (S6) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; `requireUser()` n'existe pas encore.
