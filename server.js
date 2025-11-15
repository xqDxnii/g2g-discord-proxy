import express from "express";
import crypto from "crypto";
import fetch from "node-fetch";

const app = express();
app.use(express.json());

const G2G_SECRET = process.env.G2G_SECRET;
const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;

function verifySignature(req) {
    const signature = req.headers["g2g-signature"];
    const body = JSON.stringify(req.body);
    const hmac = crypto.createHmac("sha256", G2G_SECRET);
    hmac.update(body);
    const expected = hmac.digest("hex");
    return expected === signature;
}

app.get("/", (req, res) => {
    res.send("G2G → Discord Proxy läuft ✓");
});

app.get("/test", async (req, res) => {
    await fetch(DISCORD_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: "Testnachricht vom Proxy!" }),
    });
    res.send("Test gesendet ✓");
});

app.post("/callback", async (req, res) => {
    if (!verifySignature(req)) {
        return res.status(401).json({ error: "Invalid signature" });
    }

    const order = req.body;

    await fetch(DISCORD_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            content: `📦 **Neue Bestellung eingegangen!**\n\n**Produkt:** ${order.product}\n**Kunde:** ${order.buyer}\n**Order ID:** ${order.order_id}`
        })
    });

    res.json({ ok: true });
});

app.listen(3000, () => console.log("Proxy läuft auf Port 3000"));
