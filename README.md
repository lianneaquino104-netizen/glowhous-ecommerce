# GLOWHOUS Skincare Store

GLOWHOUS is a full-stack skincare e-commerce storefront built with HTML, CSS, JavaScript, Python Flask, and SQLite. It features a responsive blush pink, white, and burgundy design, product search and category filters, a local-storage cart, and a checkout form that saves orders to SQLite.

## Features

- Product catalog with ratings, prices, and category browsing
- Live product search and category filtering
- Cart drawer with quantity controls and subtotal
- Checkout API that stores customer and order details in SQLite
- Database seeding for the GLOWHOUS catalog on first startup

## Run locally

1. Install Python 3.10 or newer.
2. From the project directory, install dependencies:

   ```bash
   python -m pip install -r requirements.txt
   ```

3. Start the Flask development server:

   ```bash
   python app.py
   ```

4. Open [http://127.0.0.1:8080](http://127.0.0.1:8080).

The app creates and seeds `glowhous.db` automatically when it starts. Checkout orders are saved in the same database.

## Project structure

```text
app.py
glowhous.db
requirements.txt
templates/
  index.html
static/
  css/style.css
  js/script.js
  images/
```
