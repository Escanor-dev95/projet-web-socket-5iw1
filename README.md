# Enchères en direct

Projet de Web en Temps Réel (ESGI) : un site d'enchères en direct.

## Membres du groupe

| Nom       | Prénom        | Classe |
| --------- | ------------- | ------ |
| DELAPORTE | Alexy         | 5IWA   |
| BARROSO   | Florian       | 5IWA   |
| EL HADRI  | Youssef Nadir | 5IWA   |

## Prérequis

- Docker et Docker Compose

## Installation et lancement en local

1. Cloner le dépôt :

   ```bash
   git clone https://github.com/Escanor-dev95/projet-web-socket-5iw1.git
   cd projet-web-socket-5iw1
   ```

2. Créer le fichier `.env` à partir de l'exemple :

   ```bash
   cp .env.example .env
   ```

   Les valeurs de `.env.example` fonctionnent en local sans modification.

   | Variable            | Rôle                               | Valeur en local |
   | ------------------- | ---------------------------------- | --------------- |
   | `PORT`              | Port du site sur votre machine     | `3000`          |
   | `POSTGRES_USER`     | Utilisateur de la base PostgreSQL  | `auction`       |
   | `POSTGRES_PASSWORD` | Mot de passe de la base PostgreSQL | `auction`       |
   | `POSTGRES_DB`       | Nom de la base PostgreSQL          | `auction`       |

3. Lancer le projet (site + base de données) :

   ```bash
   docker compose up --build -d
   ```

4. Ouvrir http://localhost:3000

## Charger les fixtures

Une fois le projet lancé :

```bash
docker compose exec app npm run seed
```

Cette commande crée les comptes de test, trois lots en vente et une actualité. Elle peut être relancée à tout moment pour remettre les données à zéro.

## Comptes de test

| Rôle                        | Identifiant | Mot de passe |
| --------------------------- | ----------- | ------------ |
| Admin (commissaire-priseur) | `admin`     | `admin123`   |
| User (enchérisseur)         | `alice`     | `user123`    |
| User (enchérisseur)         | `bob`       | `user123`    |

## Site déployé

URL : https://encheres.escanordev.fr
