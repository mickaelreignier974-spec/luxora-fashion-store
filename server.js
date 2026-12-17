
require('dotenv').config();

const express = require('express');
const Stripe = require('stripe');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4242;

const stripeKey = process.env.STRIPE_SECRET_KEY || '';

const stripe =
  stripeKey.startsWith('sk_') && !stripeKey.includes('replace_me')
    ? new Stripe(stripeKey)
    : null;

// Fichiers du site situés à la racine du dépôt
app.use(express.static(__dirname));

// Webhook Stripe : conserver le corps brut pour vérifier la signature
app.post(
  '/api/stripe-webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const secret = process.env.STRIPE_WEBHOOK_SECRET || '';

    if (!stripe || !secret || secret.includes('replace_me')) {
      return res.status(400).send('Webhook non configuré.');
    }

    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        req.headers['stripe-signature'],
        secret
      );
    } catch (err) {
      return res.status(400).send(`Signature webhook invalide : ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
      try {
        const session = await stripe.checkout.sessions.retrieve(
          event.data.object.id,
          { expand: ['line_items'] }
        );

        const customer = session.customer_details || {};

        const lines = (session.line_items?.data || [])
          .map(item => `${item.description} × ${item.quantity}`)
          .join('\n');

        const total = new Intl.NumberFormat('fr-FR', {
          style: 'currency',
          currency: (session.currency || 'eur').toUpperCase()
        }).format((session.amount_total || 0) / 100);

        const apiKey = process.env.RESEND_API_KEY || '';
        const from = process.env.ORDER_FROM_EMAIL || '';

        if (apiKey && from) {
          const emailResponse = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              from,
              to: [
                process.env.ORDER_NOTIFICATION_EMAIL ||
                'goberge352@gmail.com'
              ],
              subject: `Nouvelle commande LUXORA — ${total}`,
              text: `Paiement Stripe confirmé

Client : ${customer.name || ''}
E-mail : ${customer.email || ''}
Téléphone : ${customer.phone || ''}
Adresse : ${JSON.stringify(customer.address || {})}

Articles :
${lines}

Total : ${total}
Référence : ${session.id}`
            })
          });

          if (!emailResponse.ok) {
            console.error(
              'Erreur Resend :',
              await emailResponse.text()
            );
          }
        } else {
          console.log(
            'Paiement confirmé. Configurez RESEND_API_KEY et ORDER_FROM_EMAIL pour recevoir les e-mails.'
          );
        }
      } catch (err) {
        console.error('Erreur de traitement du paiement :', err);
      }
    }

    res.json({ received: true });
  }
);

app.use(express.json());

// Catalogue et prix en centimes
const products = {
  'dior-b30-white': { name: 'Dior B30 blanche', price: 13000 },
  'dior-b30-black': { name: 'Dior B30 noire', price: 13000 },
  'on-cloud-cloudtilt': { name: 'On Cloud Cloudtilt', price: 13000 },
  'asics-gel-nyc-pink': { name: 'Asics Gel NYC rose', price: 13000 },
  'lv-trainer': { name: 'Louis Vuitton LV Trainer', price: 21000 },
  'saucony-omni-9': { name: 'Saucony Omni 9 bleu turquoise', price: 12000 },
  'nike-tn-black': { name: 'Nike TN noire', price: 12000 },
  'nike-tn-white': { name: 'Nike TN blanche', price: 12000 },
  'dior-b22-black': { name: 'Dior B22 noire', price: 13000 },
  'gucci-platform-mules': { name: 'Gucci mules à plateforme', price: 21000 }
};

// Création de la session de paiement Stripe
app.post('/api/create-checkout-session', async (req, res) => {
  try {
    if (process.env.STORE_SALES_ENABLED !== 'true') {
      return res.status(403).json({
        error: 'Les ventes sont désactivées. Configurez et vérifiez la boutique avant de les activer.'
      });
    }

    if (!stripe) {
      return res.status(503).json({
        error: 'Stripe n’est pas encore configuré. Ajoutez une clé secrète Stripe valide.'
      });
    }

    const items = Array.isArray(req.body.items) ? req.body.items : [];

    if (!items.length || items.length > 30) {
      return res.status(400).json({ error: 'Panier invalide.' });
    }

    const line_items = items.map(item => {
      const product = products[item.id];
      const quantity = Math.max(
        1,
        Math.min(10, Number(item.quantity) || 1)
      );

      if (!product) {
        throw new Error('Un article du panier est invalide.');
      }

      const size = Number(item.size);

      if (!Number.isInteger(size) || size < 37 || size > 45) {
        throw new Error('Pointure invalide. Choisissez une pointure de 37 à 45.');
      }

      return {
        quantity,
        price_data: {
          currency: 'eur',
          unit_amount: product.price,
          product_data: {
            name: `${product.name} — Pointure ${size}`
          }
        }
      };
    });

    const base =
      process.env.PUBLIC_BASE_URL ||
      `${req.protocol}://${req.get('host')}`;

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items,
      billing_address_collection: 'required',
      shipping_address_collection: {
        allowed_countries: [
          'FR', 'BE', 'LU', 'DE', 'ES', 'IT', 'NL', 'PT'
        ]
      },
      phone_number_collection: { enabled: true },
      success_url: `${base}/?payment=success`,
      cancel_url: `${base}/?payment=cancelled`,
      metadata: { store: 'LUXORA' }
    });

    res.json({ url: session.url });

  } catch (error) {
    res.status(400).json({
      error: error.message || 'Impossible de créer le paiement.'
    });
  }
});

// Vérification de la configuration
app.get('/api/status', (_req, res) => {
  res.json({
    stripeConfigured: Boolean(stripe),
    salesEnabled: process.env.STORE_SALES_ENABLED === 'true',
    emailConfigured: Boolean(
      process.env.RESEND_API_KEY &&
      process.env.ORDER_FROM_EMAIL
    )
  });
});

// Affichage de la page d'accueil
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`LUXORA running on port ${PORT}`);
});
