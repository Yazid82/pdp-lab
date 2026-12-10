# PDP-LAB
App Next (Pages Router) + TypeScript strict : site e-commerce avec des fiches produit et des listes produit.


## Commandes
- npm run dev | build | measure | -- --cookie "customerId=C1"

## Règles non négociables
- Pas de any dans le nouveau code, pas de @ts-ignore. Pas de nouvelle dépendance sans accord.
- Toute entrée serveur est validée par un schéma zod (zod est autorisé pour la server action tu pourras l'installer).
- Pas de secret ni de donnée interne au client
- 'use client' le plus bas possible
- Ne jamais modifier les filets de tests
- Une route temporaire avant la bascule

## Où trouver quoi (lis avant d'agir)
- Conventions : docs/conventions.md
- Avancement : docs/progress.md (à mettre à jour en fin de session)

## Mission
- migrer la PDP vers App Router, objectif : moins de 128 kB de données envoyées au client, mesurées par npm run measure

## Fin de tâche
Résume : fichiers modifiés, commandes lancées et leur résultat, ce qui n'est pas testé, doutes.
Si tu as ajouté une couche, changé une frontière ou créé une nouvelle forme de fichier,
mets à jour docs/architecture.md dans le même changement.
docs/progress.md décrit seulement l'état courant (20 lignes maximum) : remplace son contenu, n'ajoute pas d'historique.
