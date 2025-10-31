"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CartItem } from "../../lib/types";

type CartDrawerProps = {
  items: CartItem[];
  isOpen: boolean;
  onToggle: () => void;
  onAdded?: () => void;
};

export default function CartPanel({ items, isOpen, onToggle, onAdded }: CartDrawerProps) {
  const totalItems = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Array<{ id: string; name: string; category: string; price: string | number }>>([]);
  const [openSuggest, setOpenSuggest] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPrice, setNewPrice] = useState<number | "">("");
  const [creating, setCreating] = useState(false);
  const debounceRef = useRef<number | null>(null);

  const handleAdd = async () => {
    setError(null);
    const sessionId = typeof window !== "undefined" ? sessionStorage.getItem("chatSessionId") : null;
    if (!sessionId) {
      setError("No session.");
      return;
    }
    if (!name.trim()) {
      setError("Enter a product name.");
      return;
    }
    try {
      setAdding(true);
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, productName: name.trim(), quantity: Math.max(1, qty) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      setName("");
      setQty(1);
      onAdded?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to add");
    } finally {
      setAdding(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      if (!name.trim()) {
        setSuggestions([]);
        setOpenSuggest(false);
        setShowCreate(false);
        return;
      }
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(name.trim())}&limit=8`);
        if (!res.ok) throw new Error("Failed to search");
        const data = (await res.json()) as { products?: Array<{ id: string; name: string; category: string; price: string | number }> };
        const items = (data?.products || []).map((p) => ({ id: p.id, name: p.name, category: p.category, price: p.price }));
        setSuggestions(items);
        setOpenSuggest(true);
        setShowCreate(items.length === 0);
      } catch {
        setSuggestions([]);
        setOpenSuggest(false);
      }
    }, 200);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [name, isOpen]);

  const handleCreate = async () => {
    setError(null);
    if (!name.trim() || !newCategory.trim() || !newDescription.trim() || newPrice === "" || Number(newPrice) <= 0) {
      setError("Fill all fields to create the product.");
      return;
    }
    try {
      setCreating(true);
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          category: newCategory.trim(),
          description: newDescription.trim(),
          price: Number(newPrice),
          status: "ACTIVE",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      // After create, collapse create fields and keep name populated
      setShowCreate(false);
      setSuggestions([{ id: data.product.id, name: data.product.name, category: data.product.category, price: data.product.price }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create product");
    } finally {
      setCreating(false);
    }
  };

  return (
    <aside
      className={
        "pointer-events-auto z-10 select-none text-zinc-200 backdrop-blur-xl transition-[width] duration-300 rounded-2xl bg-white/5 ring-1 ring-white/10 shadow-[0_0_0_1px_rgba(255,255,255,0.06)] " +
        (isOpen ? "w-[360px]" : "w-[64px]")
      }
      aria-label="Shopping cart drawer"
    >
      <div className="flex flex-col">
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            {isOpen && (
              <>
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-white/5 ring-1 ring-white/10">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 text-zinc-300">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l2 12h10l2-8H6" />
                    <circle cx="9" cy="19" r="1.5" />
                    <circle cx="17" cy="19" r="1.5" />
                  </svg>
                </div>
                <h2 className="text-sm font-semibold text-zinc-100">Your Cart</h2>
              </>
            )}
          </div>
          <button
            onClick={onToggle}
            title={isOpen ? "Collapse" : "Expand"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-zinc-300 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-zinc-100 hover:ring-(--accent)/40"
          >
            {isOpen ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            )}
          </button>
        </div>
        <div className="h-px bg-linear-to-r from-transparent via-white/10 to-transparent" />
        <div className={(isOpen ? "px-4" : "px-2") + " pr-1 max-h-[60vh] overflow-auto"}>
          {isOpen && (
            <div className="mb-3 flex items-center gap-2 relative">
              <input
                className="h-8 flex-1 rounded-md bg-white/5 px-2 text-xs text-zinc-100 ring-1 ring-white/10 outline-none placeholder-zinc-500"
                placeholder="Product name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setOpenSuggest(true);
                }}
                onFocus={() => name && setOpenSuggest(true)}
              />
              <input
                type="number"
                min={1}
                className="h-8 w-16 rounded-md bg-white/5 px-2 text-xs text-zinc-100 ring-1 ring-white/10 outline-none"
                value={qty}
                onChange={(e) => setQty(Number(e.target.value) || 1)}
              />
              <button
                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/10 text-xs font-medium text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/20 disabled:opacity-60"
                onClick={handleAdd}
                disabled={adding}
                title="Add to cart"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
                </svg>
              </button>

              {openSuggest && (
                <div className="absolute left-0 top-9 z-10 w-full rounded-md bg-zinc-900/95 ring-1 ring-white/10 shadow-lg backdrop-blur">
                  <ul className="max-h-56 overflow-auto py-1 text-xs">
                    {suggestions.map((s) => (
                      <li key={s.id}>
                        <button
                          type="button"
                          className="flex w-full items-center justify-between px-3 py-1.5 text-left text-zinc-200 hover:bg-white/5"
                          onClick={() => {
                            setName(s.name);
                            setOpenSuggest(false);
                            setShowCreate(false);
                          }}
                        >
                          <span>{s.name}</span>
                          <span className="text-zinc-500">{s.category}</span>
                        </button>
                      </li>
                    ))}
                    {name.trim() && (
                      <li>
                        <button
                          type="button"
                          className="flex w-full items-center justify-between px-3 py-1.5 text-left text-emerald-300 hover:bg-white/5"
                          onClick={() => {
                            setShowCreate(true);
                            setOpenSuggest(false);
                          }}
                        >
                          Create {`"${name.trim()}"`}
                        </button>
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          )}
          {error && isOpen ? (
            <div className="mb-2 text-xs text-red-400">{error}</div>
          ) : null}
          {isOpen && showCreate && (
            <div className="mb-3 space-y-2 rounded-md bg-white/5 p-3 ring-1 ring-white/10">
              <div className="flex items-center gap-2">
                <input
                  className="h-8 flex-1 rounded-md bg-white/5 px-2 text-xs text-zinc-100 ring-1 ring-white/10 outline-none placeholder-zinc-500"
                  placeholder="Category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                />
                <input
                  className="h-8 w-28 rounded-md bg-white/5 px-2 text-xs text-zinc-100 ring-1 ring-white/10 outline-none placeholder-zinc-500"
                  placeholder="Price"
                  inputMode="decimal"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value === "" ? "" : Number(e.target.value))}
                />
              </div>
              <textarea
                className="min-h-16 w-full resize-y rounded-md bg-white/5 px-2 py-1.5 text-xs text-zinc-100 ring-1 ring-white/10 outline-none placeholder-zinc-500"
                placeholder="Description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
              <div className="flex justify-end">
                <button
                  className="inline-flex h-8 items-center justify-center rounded-md bg-white/10 px-3 text-xs font-medium text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/20 disabled:opacity-60"
                  onClick={handleCreate}
                  disabled={creating}
                >
                  Create product
                </button>
              </div>
            </div>
          )}
          {items.length === 0 ? (
            <p className={"mt-8 text-center text-sm text-zinc-500 " + (isOpen ? "block" : "hidden")}>Your cart is empty. Ask the AI to add items.</p>
          ) : (
            <ul className="space-y-2">
              {items.map((item) => (
                <li key={item.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 ring-1 ring-white/10">
                  {isOpen ? (
                    <>
                      <div className="flex flex-col">
                        <span className="text-sm text-zinc-100">{item.title}</span>
                        <span className="text-xs text-zinc-500">Qty {item.quantity}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <InlineEditor id={item.id} initialQty={item.quantity} onChanged={onAdded} />
                        <button
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/20"
                          title="Remove"
                          onClick={async () => {
                            try {
                              await fetch("/api/cart", {
                                method: "DELETE",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ cartItemId: item.id }),
                              });
                              onAdded?.();
                            } catch {}
                          }}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 7h12M10 11v6m4-6v6M9 7l1-2h4l1 2M7 7h10l-1 12a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2L7 7z" />
                          </svg>
                        </button>
                      </div>
                    </>
                  ) : (
                    <span className="text-xs text-zinc-300">{item.quantity}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="h-px bg-linear-to-r from-transparent via-white/10 to-transparent" />
        {isOpen ? (
          <div className="px-4 pb-4 pt-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-400">Total items</span>
              <span className="text-zinc-100">{totalItems}</span>
            </div>
            <button className="mt-3 h-10 w-full rounded-xl bg-white/10 text-sm font-medium text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/20">Checkout (mock)</button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-1 px-2 pb-4 pt-3 text-xs text-zinc-400">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l2 12h10l2-8H6" />
              <circle cx="9" cy="19" r="1.5" />
              <circle cx="17" cy="19" r="1.5" />
            </svg>
            <span>{totalItems}</span>
          </div>
        )}
      </div>
    </aside>
  );
}

function InlineEditor({ id, initialQty, onChanged }: { id: string; initialQty: number; onChanged?: () => void }) {
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(initialQty);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    try {
      setSaving(true);
      await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cartItemId: id, quantity: Math.max(1, qty) }),
      });
      onChanged?.();
      setOpen(false);
    } catch {}
    finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      {open ? (
        <>
          <input
            type="number"
            min={1}
            className="h-7 w-16 rounded-md bg-white/5 px-2 text-xs text-zinc-100 ring-1 ring-white/10 outline-none"
            value={qty}
            onChange={(e) => setQty(Number(e.target.value) || 1)}
          />
          <button
            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-emerald-300 ring-1 ring-white/10 transition hover:bg-white/20 disabled:opacity-60"
            title="Save"
            onClick={save}
            disabled={saving}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </button>
          <button
            className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-red-300 ring-1 ring-white/10 transition hover:bg-white/20"
            title="Cancel"
            onClick={() => {
              setQty(initialQty);
              setOpen(false);
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </>
      ) : (
        <button
          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/10 text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/20"
          title="Edit quantity"
          onClick={() => setOpen(true)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 20h9" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 3.5l4 4L7 21H3v-4L16.5 3.5z" />
          </svg>
        </button>
      )}
    </div>
  );
}


