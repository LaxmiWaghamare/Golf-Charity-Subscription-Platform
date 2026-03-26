import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import Stripe from "stripe";
import dotenv from "dotenv";
import admin from "firebase-admin";
import firebaseConfig from "./firebase-applet-config.json" assert { type: "json" };

dotenv.config();

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    projectId: firebaseConfig.projectId
  });
}
const adminDb = admin.firestore();
adminDb.settings({ databaseId: firebaseConfig.firestoreDatabaseId });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let stripeClient: Stripe | null = null;

function getStripe(): Stripe {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error('STRIPE_SECRET_KEY environment variable is required');
    }
    if (key.startsWith('AIza')) {
      throw new Error('Invalid Stripe Key: You have provided a Google API key instead of a Stripe Secret Key. Please update STRIPE_SECRET_KEY in the Settings menu with a key starting with "sk_".');
    }
    stripeClient = new Stripe(key);
  }
  return stripeClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());

  // Webhook needs raw body
  app.post("/api/webhook", express.raw({ type: "application/json" }), async (req, res) => {
    const sig = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!sig || !webhookSecret) {
      return res.status(400).send("Webhook Error: Missing signature or secret");
    }

    try {
      const stripe = getStripe();
      const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);

      // Handle the event
      switch (event.type) {
        case "checkout.session.completed":
          const session = event.data.object as Stripe.Checkout.Session;
          const userId = session.client_reference_id;
          const amount = session.amount_total ? session.amount_total / 100 : 0;
          const plan = session.metadata?.plan || 'monthly';

          if (userId) {
            const userRef = adminDb.collection('users').doc(userId);
            await userRef.update({
              subscriptionStatus: 'active',
              renewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // Simplified for now
              paymentHistory: admin.firestore.FieldValue.arrayUnion({
                amount,
                date: new Date().toISOString(),
                plan: plan
              })
            });
          }
          console.log("Checkout session completed:", session.id);
          break;
        // ... other events
      }

      res.json({ received: true });
    } catch (err: any) {
      console.error("Webhook Error:", err.message);
      res.status(400).send(`Webhook Error: ${err.message}`);
    }
  });

  app.use(express.json());

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/create-checkout-session", async (req, res) => {
    const { priceId, userId, email } = req.body;

    try {
      const stripe = getStripe();
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        mode: "subscription",
        success_url: `${process.env.APP_URL}/dashboard?success=true`,
        cancel_url: `${process.env.APP_URL}/dashboard?canceled=true`,
        client_reference_id: userId,
        customer_email: email,
        metadata: {
          plan: priceId === process.env.STRIPE_MONTHLY_PRICE_ID ? 'monthly' : 'yearly'
        }
      });

      res.json({ url: session.url });
    } catch (err: any) {
      console.error("Stripe Error:", err.message);
      res.status(500).json({ error: err.message });
    }
  });

  // Mock Draw Execution (Admin only in real app)
  app.post("/api/admin/run-draw", async (req, res) => {
    // In a real app, verify admin role here
    const winningNumbers = Array.from({ length: 5 }, () => Math.floor(Math.random() * 45) + 1);
    res.json({ winningNumbers });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
