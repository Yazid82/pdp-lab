# PDP-LAB
App Next (Pages Router) + TypeScript strict : site e-commerce avec des fiches produit (PDP).


## Commandes
- npm run build : obligatoire après chaque lot (vérifie aussi server-only)
- npm start : lancé par moi dans un autre terminal, ne le lance pas toi-même
- npm run measure : mesure la PDP anonyme (serveur démarré requis)
- npm run measure -- --cookie "customerId=C1" : mesure la PDP connectée
- npm run measure:gate : garde-fou (lancé par npm run check après le build) ; démarre lui-même un serveur sur le port 3100 (qui doit être libre), échoue si payload RSC ≥ 128 kB ou fuite

## Règles non négociables
- Pas de any dans le nouveau code, pas de @ts-ignore. Pas de nouvelle dépendance sans accord.
- Toute entrée serveur est validée par un schéma zod (zod est autorisé pour la server action tu pourras l'installer).
- Pas de secret ni de donnée interne au client
- 'use client' le plus bas possible
- Ne jamais modifier les filets de tests
- Un test rouge doit échouer sur son assertion, jamais sur un import ou un module absent : créer d'abord un squelette typé à valeur fausse.
- Une route temporaire avant la bascule
- Jamais de `git commit --amend` : toujours un nouveau commit. On ne réécrit pas l'historique, pour la même raison que `git reset` et `git rebase`.
- Si une commande est refusée, ne la remplace jamais par une commande équivalente : arrête-toi et demande.
  Contourner, c'est obtenir par un autre moyen un effet qui a été refusé (ex. modifier un test verrouillé). Si l'action que tu veux faire est autorisée et que seule ta commande a été refusée, découpe-la en commandes simples, fais-le sans me demander, et signale-le dans ton rapport.

## Où trouver quoi (lis avant d'agir)
- Conventions : docs/conventions.md
- Avancement : docs/progress.md (à mettre à jour en fin de session)

## Mission
- Migrer la PDP vers App Router, objectif : moins de 128 kB de données envoyées au client, mesurées par npm run measure.
- Route temporaire : /fr/produit-next/[slug]/[code], jusqu'à la bascule.
- Exercice et critères de réussite : README.md

## Relecture
- Le sous-agent relecteur (.claude/agents/relecteur.md) n'a que Read, Grep et Glob : il ne lance aucune commande.
- Pour une relecture : commiter, puis npm run review:diff, puis appeler le relecteur.

## Fin de tâche
Résume : fichiers modifiés, commandes lancées et leur résultat, ce qui n'est pas testé, doutes.
Si tu as ajouté une couche, changé une frontière ou créé une nouvelle forme de fichier,
mets à jour docs/architecture.md dans le même changement.
docs/progress.md décrit seulement l'état courant (20 lignes maximum) : remplace son contenu, n'ajoute pas d'historique.
