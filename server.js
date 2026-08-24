const express = require('express');
const dotenv = require('dotenv');

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.set('view engine', 'ejs');

// PayPal Credentials from .env
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const base = 'https://api-m.sandbox.paypal.com';

// 1. Get Access Token from PayPal
async function generateAccessToken() {
    const auth = Buffer.from(CLIENT_ID + ":" + CLIENT_SECRET).toString("base64");
    const response = await fetch(`${base}/v1/oauth2/token`, {
        method: "POST",
        body: "grant_type=client_credentials",
        headers: {
            Authorization: `Basic ${auth}`,
        },
    });
    const data = await response.json();
    return data.access_token;
}

// Home Page - Show Fixed Amount
app.get('/', (req, res) => {
    res.render('index', { amount: '50.00' });
});

// Create Order
app.post('/create-order', async (req, res) => {
    try {
        const accessToken = await generateAccessToken();
        const url = `${base}/v2/checkout/orders`;
        
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
                intent: "CAPTURE",
                purchase_units: [
                    {
                        amount: {
                            currency_code: "USD",
                            value: "50.00",
                        },
                    },
                ],
                application_context: {
                    return_url: "http://localhost:3000/success",
                    cancel_url: "http://localhost:3000/cancel",
                },
            }),
        });

        const orderData = await response.json();
        
       
        console.log("PayPal Response:", orderData);

        if (!orderData.links) {
            return res.status(500).send("PayPal Error: " + JSON.stringify(orderData));
        }

        const approvalUrl = orderData.links.find(link => link.rel === 'approve').href;
        res.redirect(approvalUrl);

    } catch (error) {
        console.error("Failed to create order:", error);
        res.status(500).send("Error generating PayPal order");
    }
});

// Success Page
app.get('/success', (req, res) => {
    res.send("<h1>Payment Successful! </h1><a href='/'>Go Back</a>");
});

// Cancel Page
app.get('/cancel', (req, res) => {
    res.send("<h1>Payment Cancelled! </h1><a href='/'>Try Again</a>");
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:3000`);
});