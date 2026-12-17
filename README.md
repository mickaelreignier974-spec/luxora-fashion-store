# LUXORA Fashion Store

Boutique catalogue responsive en français : Chaussures, Textile, Maillots, Casquettes et Montres. Les photos envoyées et les prix communiqués ont été intégrés. Les marques sont filtrables depuis la page catalogue.

## Lancer en local

1. Installer Node.js 18 ou plus récent.
2. Dans ce dossier : `npm install`
3. Copier `.env.example` vers `.env`.
4. Lancer `npm start` puis ouvrir `http://localhost:4242`.

## Stripe — activation à faire par le titulaire du compte

- Créer/ouvrir un compte Stripe au nom de l'entreprise ou du vendeur réel.
- Récupérer une clé secrète de test depuis le Dashboard Stripe et la placer dans `STRIPE_SECRET_KEY` côté serveur uniquement.
- Définir `PUBLIC_BASE_URL` avec l'URL HTTPS du site déployé.
- Tester les paiements en mode test avant toute mise en production.
- Ajouter dans Stripe le webhook `https://votre-domaine/api/stripe-webhook` pour l’événement `checkout.session.completed`, puis copier sa clé de signature dans `STRIPE_WEBHOOK_SECRET`. Le serveur vérifie la signature et traite uniquement les paiements confirmés.
- Pour recevoir les notifications à `goberge352@gmail.com`, configurer Resend avec `RESEND_API_KEY` et une adresse expéditrice de ton domaine vérifié dans `ORDER_FROM_EMAIL`.
- Le compte bancaire et l'IBAN se renseignent directement dans Stripe ; ne jamais les mettre dans le code ou le site public.

**Sécurité commerciale :** `STORE_SALES_ENABLED=false` par défaut. Ne pas l'activer avant d'avoir vérifié l'authenticité des produits, les droits de revente, les informations légales du vendeur, les conditions de vente et la conformité du compte marchand. Le serveur bloque les sessions de paiement tant que cette variable n'est pas explicitement activée.

Le modèle Prada America’s Cup est affiché avec « Prix à confirmer » car aucun prix n'a été communiqué. Il ne peut pas être ajouté au panier tant que le tarif n'est pas renseigné.

## E-mail de commande

L'adresse de notification demandée est `goberge352@gmail.com`. L'envoi n'est pas encore activé : il faut connecter un fournisseur d'e-mail transactionnel, définir une adresse expéditrice vérifiée, et traiter les événements Stripe côté serveur. Ne pas considérer une commande comme payée sur la seule base de la page de retour : seule la confirmation serveur Stripe fait foi.
