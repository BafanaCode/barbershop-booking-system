// src/components/customer/Shop.js
import React, { useCallback, useEffect, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { FileDown, ShoppingBag, Trash2 } from "lucide-react";
import { db, isFirebaseAvailable } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import { formatZAR, parseAmount } from "../../utils/currency";
import { generateOrderReceiptPdf } from "../../utils/pdfReceipt";
import {
  Alert,
  Button,
  EmptyState,
  Img,
  PageHeader,
  Spinner,
} from "../ui";

export default function Shop() {
  const { user, profile } = useAuth();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    if (!isFirebaseAvailable || !db) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [prodSnap, ordSnap] = await Promise.all([
        getDocs(collection(db, "products")),
        user
          ? getDocs(
              query(collection(db, "orders"), where("customerId", "==", user.uid))
            )
          : Promise.resolve({ docs: [] }),
      ]);

      const activeProducts = prodSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((p) => p.active !== false && p.archived !== true);
      setProducts(activeProducts);

      const loadedOrders = ordSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          const ta = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.orderDate || 0).getTime();
          const tb = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.orderDate || 0).getTime();
          return tb - ta;
        });
      setOrders(loadedOrders);
    } catch (err) {
      console.error("Error loading shop:", err);
      setError("Could not load shop products or orders.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addToCart = (product) => {
    const hasStockLimit = typeof product.stock === "number";
    if (hasStockLimit && product.stock <= 0) {
      setError(`${product.name} is currently out of stock.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        if (hasStockLimit && existing.quantity >= product.stock) {
          setError(`Only ${product.stock} units of ${product.name} are available.`);
          return prev;
        }
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: parseAmount(product.price),
          stock: hasStockLimit ? product.stock : null,
          quantity: 1,
        },
      ];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.id !== id) return i;
          const nextQty = i.quantity + delta;
          if (typeof i.stock === "number" && nextQty > i.stock) {
            setError(`Only ${i.stock} units of ${i.name} are available.`);
            return i;
          }
          return { ...i, quantity: nextQty };
        })
        .filter((i) => i.quantity > 0)
    );
  };

  const cartTotal = cart.reduce(
    (sum, item) => sum + parseAmount(item.price) * item.quantity,
    0
  );

  const placeOrder = async () => {
    if (!user || cart.length === 0) return;
    setPlacing(true);
    setError("");
    setNotice("");
    try {
      const orderNumber = `BZ-${Date.now().toString().slice(-6)}`;
      const customerName =
        profile?.fullName || user.displayName || user.email || "Customer";
      const payload = {
        orderNumber,
        customerId: user.uid,
        customerName,
        customerEmail: user.email,
        items: cart.map((i) => ({
          productId: i.id,
          name: i.name,
          price: parseAmount(i.price),
          quantity: i.quantity,
        })),
        total: cartTotal,
        status: "pending",
        paymentStatus: "unpaid",
        orderDate: new Date().toISOString(),
        createdAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, "orders"), payload);
      const savedSnap = await getDoc(doc(db, "orders", ref.id));
      const savedOrder = savedSnap.exists()
        ? { id: savedSnap.id, ...savedSnap.data() }
        : { id: ref.id, ...payload };

      setOrders((prev) => [savedOrder, ...prev]);
      setCart([]);
      setNotice(`Order ${orderNumber} placed. Download your PDF receipt below.`);
    } catch (err) {
      console.error("Order failed:", err);
      setError("Could not place your order. Please try again.");
    } finally {
      setPlacing(false);
    }
  };

  const downloadReceipt = async (order) => {
    setError("");
    try {
      const snap = await getDoc(doc(db, "orders", order.id));
      const saved = snap.exists() ? { id: snap.id, ...snap.data() } : order;
      generateOrderReceiptPdf(saved);
    } catch (err) {
      console.error("PDF error:", err);
      setError("Could not generate order PDF receipt.");
    }
  };

  if (loading) return <Spinner label="Loading grooming shop" />;

  return (
    <div className="stack">
      <PageHeader
        title="Grooming Shop"
        subtitle="Reserve barber-approved grooming products for collection at the shop."
      />

      <Alert tone="error">{error}</Alert>
      <Alert tone="ok">{notice}</Alert>

      <div className="grid-main">
        <div>
          {products.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={ShoppingBag}
                title="No products available"
                children="Check back soon for BarberZ grooming essentials."
              />
            </div>
          ) : (
            <div className="products">
              {products.map((p) => (
                <article key={p.id} className="product">
                  <div className="product__img">
                    <Img
                      src={p.imageUrl}
                      alt={p.name}
                      fallbackLabel={p.name}
                    />
                  </div>
                  <div className="product__body">
                    <h3>{p.name}</h3>
                    <div className="product__price">
                      {formatZAR(p.price)}
                    </div>
                    {typeof p.stock === "number" && (
                      <div className="cell-sub">
                        {p.stock <= 0
                          ? "Out of stock"
                          : p.stock <= 5
                          ? `Low stock (${p.stock} left)`
                          : `${p.stock} in stock`}
                      </div>
                    )}
                    <Button
                      variant="dark"
                      size="sm"
                      block
                      disabled={typeof p.stock === "number" && p.stock <= 0}
                      onClick={() => addToCart(p)}
                    >
                      {typeof p.stock === "number" && p.stock <= 0
                        ? "Out of stock"
                        : "Add to cart"}
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card">
            <div className="card__head">
              <h2>Your cart</h2>
              <span className="cell-sub">
                {cart.reduce((s, i) => s + i.quantity, 0)} items
              </span>
            </div>
            {cart.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="Cart is empty"
                children="Add grooming products to place a collection order."
              />
            ) : (
              <>
                <div>
                  {cart.map((item) => (
                    <div key={item.id} className="list-row">
                      <div className="list-row__main">
                        <div className="cell-main">{item.name}</div>
                        <div className="cell-sub">
                          {formatZAR(item.price)} each
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <div className="qty">
                          <button
                            type="button"
                            aria-label={`Decrease ${item.name} quantity`}
                            onClick={() => updateQty(item.id, -1)}
                          >
                            -
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Increase ${item.name} quantity`}
                            onClick={() => updateQty(item.id, 1)}
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => updateQty(item.id, -item.quantity)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="summary__total">
                  <span>Total</span>
                  <strong>{formatZAR(cartTotal)}</strong>
                </div>
                <div className="card__body" style={{ paddingTop: 0 }}>
                  <Button
                    variant="primary"
                    block
                    loading={placing}
                    onClick={placeOrder}
                  >
                    Place order
                  </Button>
                </div>
              </>
            )}
          </div>

          <div className="card">
            <div className="card__head">
              <h2>Order history</h2>
            </div>
            {orders.length === 0 ? (
              <EmptyState
                title="No orders yet"
                children="Your past shop orders and PDF receipts will appear here."
              />
            ) : (
              <div>
                {orders.map((order) => (
                  <div key={order.id} className="list-row">
                    <div className="list-row__main">
                      <div className="cell-main">
                        Order {order.orderNumber || order.id}
                      </div>
                      <div className="cell-sub">
                        {formatZAR(order.total)} •{" "}
                        {Array.isArray(order.items)
                          ? order.items
                              .map((i) => `${i.name} x${i.quantity}`)
                              .join(", ")
                          : "Items"}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={FileDown}
                      onClick={() => downloadReceipt(order)}
                    >
                      PDF
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
