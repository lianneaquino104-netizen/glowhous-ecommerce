import json
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, jsonify, render_template, request

BASE_DIR = Path(__file__).resolve().parent
DATABASE = BASE_DIR / "glowhous.db"
app = Flask(__name__)
app.config["JSON_SORT_KEYS"] = False

SEED_PRODUCTS = [
    ("Gentle Facial Cleanser", "A fresh start for your daily routine", "Cleansers", 399, 4.8, 124, "images/facial cleanser-glowhous copy.jpeg", 1),
    ("Glow Serum", "A lightweight boost for radiant-looking skin", "Serums", 599, 4.9, 98, "images/Serum.jpeg", 1),
    ("Daily Moisturizer", "Comforting hydration for every day", "Moisturizers", 499, 4.8, 76, "images/moisturizer.jpeg", 1),
    ("Daily Sunscreen", "Everyday sun care for your routine", "Sunscreen", 449, 4.7, 63, "images/sunscreen.jpeg", 1),
    ("Soft Foam Cleanser", "A gentle cleanse with a soft, fresh finish", "Cleansers", 349, 4.7, 52, "images/facial cleanser-glowhous copy.jpeg", 0),
    ("Hydrating Serum", "Light hydration for a dewy-looking glow", "Serums", 549, 4.8, 41, "images/Serum.jpeg", 0),
    ("Barrier Comfort Cream", "Daily moisture to leave skin feeling comfortable", "Moisturizers", 529, 4.6, 35, "images/moisturizer.jpeg", 0),
    ("Sheer Sun Shield", "Lightweight sunscreen for everyday wear", "Sunscreen", 469, 4.8, 29, "images/sunscreen.jpeg", 0),
]


def get_db():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db():
    with get_db() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                subtitle TEXT NOT NULL,
                category TEXT NOT NULL,
                price REAL NOT NULL CHECK(price >= 0),
                rating REAL NOT NULL CHECK(rating >= 0 AND rating <= 5),
                reviews_count INTEGER NOT NULL DEFAULT 0,
                image_path TEXT NOT NULL,
                is_bestseller INTEGER NOT NULL DEFAULT 0
            )
        """)
        db.execute("""
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                customer_name TEXT NOT NULL,
                customer_email TEXT NOT NULL,
                shipping_address TEXT NOT NULL,
                items_json TEXT NOT NULL,
                total_amount REAL NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        count = db.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        if count == 0:
            db.executemany("""
                INSERT INTO products (name, subtitle, category, price, rating, reviews_count, image_path, is_bestseller)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, SEED_PRODUCTS)


init_db()


@app.get("/")
def home():
    with get_db() as db:
        products = [dict(row) for row in db.execute("SELECT * FROM products ORDER BY id")]
    categories = list(dict.fromkeys(product["category"] for product in products))
    category_images = {
        category: next(product["image_path"] for product in products if product["category"] == category)
        for category in categories
    }
    category_counts = {
        category: sum(1 for product in products if product["category"] == category)
        for category in categories
    }
    return render_template(
        "index.html",
        products=products,
        categories=categories,
        category_images=category_images,
        category_counts=category_counts,
    )


@app.post("/api/checkout")
def checkout():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify(error="Send checkout details as JSON."), 400

    name = str(payload.get("customer_name", "")).strip()
    email = str(payload.get("customer_email", "")).strip()
    address = str(payload.get("shipping_address", "")).strip()
    items = payload.get("items")
    if not name or not email or "@" not in email or not address:
        return jsonify(error="Enter a valid name, email, and shipping address."), 400
    if not isinstance(items, list) or not items:
        return jsonify(error="Your cart is empty."), 400

    quantities = {}
    try:
        for item in items:
            product_id = int(item["id"])
            quantity = int(item["quantity"])
            if product_id < 1 or quantity < 1 or quantity > 99:
                raise ValueError
            quantities[product_id] = quantities.get(product_id, 0) + quantity
    except (KeyError, TypeError, ValueError):
        return jsonify(error="Cart items are invalid."), 400

    with get_db() as db:
        product_rows = db.execute(
            f"SELECT id, name, price, image_path FROM products WHERE id IN ({','.join('?' for _ in quantities)})",
            tuple(quantities),
        ).fetchall()
        if len(product_rows) != len(quantities):
            return jsonify(error="One or more products are unavailable."), 400
        order_items = [
            {
                "id": row["id"],
                "name": row["name"],
                "price": float(row["price"]),
                "image": row["image_path"],
                "quantity": quantities[row["id"]],
            }
            for row in product_rows
        ]
        total = round(sum(item["price"] * item["quantity"] for item in order_items), 2)
        cursor = db.execute(
            "INSERT INTO orders (customer_name, customer_email, shipping_address, items_json, total_amount, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (name, email, address, json.dumps(order_items), total, datetime.now(timezone.utc).isoformat()),
        )
        order_id = cursor.lastrowid

    return jsonify(message="Order received. Thank you!", order_id=order_id, total_amount=total), 201


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 8080)), debug=True)
