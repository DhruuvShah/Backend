import { useEffect, useRef, useState } from "react";
import PaymentButton from "./PaymentButton";
import Telephone from "./Telephone";
import "./App.css";

const telephoneId = "69496cda8fefe1d31755ce23";

function Help() {
  const dialog = useRef(null);
  return <>
    <button className="help" onClick={() => dialog.current.showModal()}>
      <span aria-hidden="true">?</span> Checkout help
    </button>
    <dialog ref={dialog} aria-labelledby="help-title">
      <h2 id="help-title">Checkout help</h2>
      <p>This store uses Razorpay in test mode. Choose Pay now to open checkout and use test payment details.</p>
      <p>Keep this page open until verification finishes. If confirmation fails, check your payment status before trying again.</p>
      <button className="action" onClick={() => dialog.current.close()}>Got it</button>
    </dialog>
  </>;
}

function Product({ product }) {
  const telephone = product._id === telephoneId && product.title === "Telephone";
  const currency = product.price.currency || "INR";
  const price = new Intl.NumberFormat("en-IN", {
    style: "currency", currency, minimumFractionDigits: 0,
  }).format(product.price.amount / 100);

  return <article>
    {telephone ? <Telephone /> : <figure><img className="product-image" src={product.image} alt={product.title} /></figure>}
    <section>
      <span className="tag"><span aria-hidden="true">✦</span> Featured item</span>
      <h1>{product.title}{telephone && <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M6 23 12 5M16 30 36 12M24 40 43 36"/>
      </svg>}</h1>
      <strong>{price}</strong>
      <p>{telephone ? "Pick up, dial in, and settle into a good conversation. A little old-school charm for your desk or bedside table." : product.description}</p>
      <PaymentButton product={product} />
      {telephone && <details>
        <summary>Product details</summary>
        <p>{product.description}</p>
      </details>}
    </section>
  </article>;
}

export default function App() {
  const [product, setProduct] = useState();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort("timeout"), 10000);
    fetch("http://localhost:3000/api/products/get-item", { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(data => {
        const items = data.products ?? data.data ?? data;
        const item = Array.isArray(items) ? items[0] : items;
        if (!item?.title || !Number.isFinite(item.price?.amount)) {
          setError("No product is available right now.");
        } else setProduct(item);
      })
      .catch(() => {
        if (controller.signal.reason !== "unmounted") setError("We couldn’t load the product.");
      })
      .finally(() => clearTimeout(timeout));
    return () => controller.abort("unmounted");
  }, [attempt]);

  return <>
    <header>
      <div className="brand"><img src="/mark.svg" alt="" />Dialtone</div>
      <Help />
    </header>
    <main>
      {product ? <Product product={product} /> :
        <div className="notice" role="status">
          {error ? <>{error}<button className="action" onClick={() => {
            setError("");
            setAttempt(attempt + 1);
          }}>Try again</button></> : <><img src="/mark.svg" alt="" />Preparing the store…</>}
        </div>}
    </main>
  </>;
}
