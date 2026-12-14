## Quoi et pourquoi

<!-- Le changement en deux ou trois phrases, et le critère ou le lot qu'il sert. -->

## Vérifications

- [ ] `npm run check` vert en local (lint, tests, build, garde-fou measure)
- [ ] `npm run typecheck` vert
- [ ] Nombre de tests unitaires : avant … → après … (il ne baisse pas)
- [ ] Chaque nouveau test a été vu rouge (casse volontaire), puis vert après annulation, et `git diff` est propre
- [ ] Aucun filet modifié (`e2e/`, tests existants) ; sinon, dire pourquoi
- [ ] Aucun secret ni donnée interne envoyé au client ; pas de nouveau faux secret (sinon, une exception précise dans `.gitleaks.toml`)
- [ ] Pas de nouvelle dépendance, ou dépendance accordée : …

## Docs

- [ ] `docs/architecture.md` à jour si une couche, une frontière ou une forme de fichier change
- [ ] `docs/progress.md` à jour

## Non testé, doutes

<!-- Ce qui n'a pas pu être vérifié, et pourquoi. -->
