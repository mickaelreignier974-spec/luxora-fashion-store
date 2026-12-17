require('dotenv').config();

const express = require('express');
const Stripe = require('stripe');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4242;

const stripeKey = process.env.STRIPE_SECRET_KEY || '';
const stripe = stripeKey.startsWith('sk_') &&
  !stripeKey.includes('replace_me')
  ? new Stripe(stripeKey)
  : null;

// Les fichiers du site sont à la racine du dépôt GitHub
app.use(express.static(__dirname));

// Vérification de l'état du paiement Stripe
app.get('/api/status', (req, res) => {
  res.json({
    stripeConfigured: Boolean(stripe),
    salesEnabled: process.env.STORE_SALES_ENABLED === 'true',
    emailConfigured: Boolean(
      process.env.RESEND_API_KEY &&
      process.env.ORDER_FROM_EMAIL
    )
  });
});

// Catalogue LUXORA : prix en centimes
const products = {
  'dior-b30-white': { name: 'Dior B30 blanche', price: 13000 },
  'dior-b30-black': { name: 'Dior B30 noire', price: 13000 },
  'on-cloud-cloudtilt': { name: 'On Cloud Cloudtilt', price: 13000 },
  'asics-gel-nyc-pink': { name: 'Asics Gel NYC rose', price: 13000 },
  'lv-trainer': { name: 'LV Trainer', price: 21000 },
  'saucony-omni-9': { name: 'Saucony Omni 9 turquoise', price: 12000 },
  'nike-tn-black': { name: 'TN noire', price: 12000 },
  'nike-tn-white': { name: 'TN blanche', price: 12000 },
  'dior-b22-black': { name: 'Dior B22 noire', price: 13000 },
  'prada-americas-cup': { name: 'Prada Americas Cup', price: 25000 },
  'gucci-platform-mules': { name: 'Gucci mules plateforme', price: 21000 },
  'fendi-cap': { name: 'Casquette Fendi', price: 24000 },
  'hermes-towels': { name: 'Serviettes Hermès', price: 7000 },
  'gucci-towels': { name: 'Serviettes Gucci', price: 7000 },
  'ralph-lauren-pull': { name: 'Pull Ralph Lauren', price: 6599 },
  'lv-beanie': { name: 'Bonnet Louis Vuitton', price: 4500 },
  'gshock-watch': { name: 'Montre G-Shock', price: 9599 },
  'portugal-shirt': { name: 'Maillot Portugal', price: 4000 },
  'mexico-shirt': { name: 'Maillot Mexique', price: 4000 },
  'france-shirt': { name: 'Maillot France', price: 4000 },
  'morocco-shirt': { name: 'Maillot Maroc', price: 4000 },
  'argentina-shirt': { name: 'Maillot Argentine', price: 4000 },
  'bayern-shirt': { name: 'Maillot Bayern', price: 4000 }
};

// Webhook Stripe : le corps brut doit être conservé
app.post(
  '/api/stripe-webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const secret = process.env.STRIPE_WEBHOOK_SECRET || '';

    if (!stripe || !secret) {
      return res.status(400).send('Webhook non configuré.');
    }

    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        req.headers['stripe-signature'],
        secret
      );
    } catch (error) {
      return res.status(400).send('Signature invalide.');
    }

    if (event.type === 'checkout.session.completed') {
      try {
        const session = await stripe.checkout.sessions.retrieve(
          event.data.object.id,
          { expand: ['line_items'] }
        );

        const customer = session.customer_details || {};
        const lines = (session.line_items?.data || [])
          .map(item => `${item.description} x ${item.quantity}`)
          .join('\n');

        const total = new Intl.NumberFormat('fr-FR', {
          style: 'currency',
          currency: 'EUR'
        }).format((session.amount_total || 0) / 100);

        const apiKey = process.env.RESEND_API_KEY;
        const from = process.env.ORDER_FROM_EMAIL;

        if (apiKey && from) {
          const response = await fetch(
            'https://api.resend.com/emails',
            {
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
                subject: `Nouvelle commande LUXORA - ${total}`,
                text: `
Paiement confirmé

Client : ${customer.name || ''}
Email : ${customer.email || ''}
Téléphone : ${customer.phone || ''}
Adresse : ${JSON.stringify(customer.address || {})}

Articles :
${lines}

Total : ${total}
Référence : ${session.id}
`
              })
            }
          );

          if (!response.ok) {
            console.error('Erreur Resend :', await response.text());
          }
        }
      } catch (error) {
        console.error('Erreur webhook :', error);
      }
    }

    res.json({ received: true });
  }
);

app.use(express.json());

// Création du paiement Stripe
app.post('/api/create-checkout-session', async (req, res) => {
  try {
    if (process.env.STORE_SALES_ENABLED !== 'true') {
      return res.status(403).json({
        error: 'Les ventes sont désactivées.'
      });
    }

    if (!stripe) {
      return res.status(503).json({
        error: 'Stripe doit être configuré dans Render.'
      });
    }

    const items = Array.isArray(req.body.items)
      ? req.body.items
      : [];

    if (!items.length || items.length > 30) {
      return res.status(400).json({
        error: 'Panier invalide.'
      });
    }

    const line_items = items.map(item => {
      const product = products[item.id];
      const quantity = Math.max(
        1,
        Math.min(10, Number(item.quantity) || 1)
      );

      if (!product) {
        throw new Error('Produit invalide.');
      }

      return {
        quantity,
        price_data: {
          currency: 'eur',
          unit_amount: product.price,
          product_data: {
            name: product.name
          }
        }
      };
    });

    const base = process.env.PUBLIC_BASE_URL ||
      `${req.protocol}://${req.get('host')}`;

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items,
      billing_address_collection: 'required',
      shipping_address_collection: {
        allowed_countries: [
          'FR', 'BE', 'LU', 'DE', 'ES',
          'IT', 'NL', 'PT'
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
      error: error.message || 'Erreur de paiement.'
    });
  }
});

// Page d'accueil
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`LUXORA démarré sur le port ${PORT}`);
});
