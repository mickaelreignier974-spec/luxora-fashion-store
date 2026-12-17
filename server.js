require('dotenv').config();
const express = require('express');
const Stripe = require('stripe');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 4242;
const stripeKey = process.env.STRIPE_SECRET_KEY || '';
const stripe = stripeKey.startsWith('sk_') && !stripeKey.includes('replace_me') ? new Stripe(stripeKey) : null;

app.use(express.static(path.join(__dirname, 'public')));

// Stripe webhooks must receive the untouched raw request body for signature verification.
app.post('/api/stripe-webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET || '';
  if (!stripe || !secret || secret.includes('replace_me')) return res.status(400).send('Webhook non configuré.');
  let event;
  try { event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], secret); }
  catch (err) { return res.status(400).send(`Signature webhook invalide : ${err.message}`); }
  if (event.type === 'checkout.session.completed') {
    try {
      const session = await stripe.checkout.sessions.retrieve(event.data.object.id, { expand: ['line_items'] });
      const customer = session.customer_details || {};
      const lines = (session.line_items?.data || []).map(x => `${x.description} × ${x.quantity}`).join('\n');
      const total = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: (session.currency || 'eur').toUpperCase() }).format((session.amount_total || 0) / 100);
      const apiKey = process.env.RESEND_API_KEY || '';
      const from = process.env.ORDER_FROM_EMAIL || '';
      if (apiKey && from) {
        await fetch('https://api.resend.com/emails', { method: 'POST', headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [process.env.ORDER_NOTIFICATION_EMAIL || 'goberge352@gmail.com'], subject: `Nouvelle commande LUXORA — ${total}`, text: `Paiement Stripe confirmé\nClient : ${customer.name || ''}\nE-mail : ${customer.email || ''}\nTéléphone : ${customer.phone || ''}\nAdresse : ${JSON.stringify(customer.address || {})}\nArticles :\n${lines}\nTotal : ${total}\nRéférence : ${session.id}` }) });
      } else { console.log('Paiement confirmé. Configurez RESEND_API_KEY et ORDER_FROM_EMAIL pour recevoir l’e-mail de commande.'); }
    } catch (err) { console.error('Erreur de traitement du paiement confirmé:', err); }
  }
  res.json({ received: true });
});

app.use(express.json());

// Product prices are validated server-side; never trust totals sent by the browser.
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
  'gucci-platform-mules': { name: 'Gucci mules à plateforme', price: 21000 },
  'fendi-cap': { name: 'Casquette Fendi lunettes intégrées', price: 24000 },
  'hermes-towels': { name: 'Serviettes de bain Hermès orange', price: 7000 },
  'gucci-towels': { name: 'Serviettes de bain Gucci grises', price: 7000 },
  'ralph-lauren-pull': { name: 'Pull Polo Ralph Lauren noir', price: 6599 },
  'lv-beanie': { name: 'Bonnet Louis Vuitton gris', price: 4500 },
  'gshock-watch': { name: 'Montre Casio G-Shock transparente', price: 9599 },
  'portugal-shirt': { name: 'Maillot du Portugal', price: 4000 },
  'mexico-shirt': { name: 'Maillot du Mexique', price: 4000 },
  'france-shirt': { name: 'Maillot de France', price: 4000 },
  'morocco-shirt': { name: 'Maillot du Maroc', price: 4000 },
  'argentina-shirt': { name: "Maillot d'Argentine", price: 4000 },
  'bayern-shirt': { name: 'Maillot du Bayern Munich', price: 4000 }
};

app.post('/api/create-checkout-session', async (req, res) => {
  try {
    if (process.env.STORE_SALES_ENABLED !== 'true') {
      return res.status(403).json({ error: "Les ventes sont désactivées. Vérifiez l'authenticité et les droits de revente des articles, puis activez les ventes dans la configuration." });
    }
    if (!stripe) return res.status(503).json({ error: 'Stripe n’est pas encore configuré. Ajoutez une clé secrète Stripe valide dans les variables du serveur.' });
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    if (!items.length || items.length > 30) return res.status(400).json({ error: 'Panier invalide.' });
    const line_items = items.map(item => {
      const p = products[item.id];
      const quantity = Math.max(1, Math.min(10, Number(item.quantity) || 1));
      if (!p) throw new Error('Un article du panier est invalide.');
      return { quantity, price_data: { currency: 'eur', unit_amount: p.price, product_data: { name: p.name } } };
    });
    const base = process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items,
      billing_address_collection: 'required',
      shipping_address_collection: { allowed_countries: ['FR', 'BE', 'LU', 'DE', 'ES', 'IT', 'NL', 'PT'] },
      phone_number_collection: { enabled: true },
      success_url: `${base}/?payment=success`,
      cancel_url: `${base}/?payment=cancelled`,
      metadata: { store: 'LUXORA' }
    });
    res.json({ url: session.url });
  } catch (error) {
    res.status(400).json({ error: error.message || 'Impossible de créer le paiement.' });
  }
});

app.get('/api/status', (_req, res) => res.json({
  stripeConfigured: Boolean(stripe),
  salesEnabled: process.env.STORE_SALES_ENABLED === 'true',
  emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.ORDER_FROM_EMAIL)
}));

app.get('*', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, () => console.log(`LUXORA running on http://localhost:${PORT}`));
