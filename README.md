# Mini-projet — API REST de gestion des stages

API REST développée avec FastAPI et SQLite pour gérer les stages des étudiants.

## Démarrage local

```powershell
python -m pip install -r requirements.txt
uvicorn main:app --reload
```

Interface graphique : http://127.0.0.1:8000/

Documentation interactive Swagger : http://127.0.0.1:8000/docs

## Endpoints

| Méthode | URL | Description |
| --- | --- | --- |
| GET | `/health` | Vérifie que l’API fonctionne |
| GET | `/stages` | Liste les stages |
| GET | `/stages/{id}` | Consulte un stage |
| POST | `/stages` | Crée un stage |
| PUT | `/stages/{id}` | Modifie un stage |
| DELETE | `/stages/{id}` | Supprime un stage |

Exemple JSON :

```json
{
  "student_name": "Alice Martin",
  "company": "Cloud Services",
  "title": "Développement d'une API REST",
  "start_date": "2026-04-01",
  "end_date": "2026-06-30"
}
```

## Docker

```powershell
docker build -t stages-api .
docker run --rm -p 8000:8000 stages-api
```

Puis ouvrir http://localhost:8000/docs.

## Déploiement Render

1. Pousser ce dépôt sur GitHub.
2. Dans Render, créer un **New Web Service** depuis le dépôt.
3. Choisir l’environnement **Docker** et le plan gratuit.
4. Render détecte le `Dockerfile` et fournit l’URL publique.

La base SQLite est locale au conteneur : les données peuvent être perdues lors d’un redémarrage sur le plan gratuit.
