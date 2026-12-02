import { useEffect, useRef, useState } from "react";
import { requestCart } from "../api/cart";

const cacheKey = (id) => `hardwarehub-cart-${id}`;

function readCache(id) {
  try {
    const entries = Object.entries(JSON.parse(localStorage.getItem(cacheKey(id)) || "{}"));
    return Object.fromEntries(entries.filter(([key, quantity]) =>
      /^[1-9]\d*$/.test(key) && Number.isSafeInteger(Number(key)) &&
      Number.isInteger(quantity) && quantity > 0 && quantity <= 100).slice(0, 50));
  } catch {
    return {};
  }
}

function writeCache(id, items) {
  try {
    localStorage.setItem(cacheKey(id), JSON.stringify(items));
  } catch {
    // The server copy remains available if browser storage is full or blocked.
  }
}

export function useCustomerCart(session, enabled, online) {
  const id = enabled ? session?.user?.id : null;
  const token = session?.access_token;
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState("");
  const pending = useRef(null);
  const owner = useRef(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id || owner.current?.id === id) return;
    owner.current = { id, version: 0 };
    setSnapshot({ id, items: readCache(id), synced: false });
    setSaving(false);
    setError("");
  }, [id]);

  useEffect(() => {
    if (!id) {
      owner.current = null;
      pending.current = null;
      return;
    }
    if (!online || !token) return;

    const controller = new AbortController();
    const account = owner.current;
    let loading = false;

    async function refresh() {
      if (loading || pending.current?.account === account) return;
      loading = true;
      const version = account.version;
      try {
        let current = await requestCart(token, null, controller.signal);
        const cached = readCache(id);
        if (current.revision === null && Object.keys(cached).length) {
          try {
            current = await requestCart(token, { items: cached, revision: null }, controller.signal);
          } catch (error) {
            const latest = await requestCart(token, null, controller.signal);
            if (latest.revision === null) throw error;
            current = latest;
          }
        }
        if (!controller.signal.aborted && owner.current === account && account.version === version) {
          writeCache(id, current.items);
          setSnapshot({ id, ...current, synced: true });
          setError("");
        }
      } catch {
        if (!controller.signal.aborted && owner.current === account && account.version === version) {
          setError("Unable to sync your cart. Reopen this tab or refresh to retry.");
          setSnapshot((value) => value?.id === id ? { ...value, synced: false } : value);
        }
      } finally {
        loading = false;
      }
    }

    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
    };
  }, [id, online, token]);

  const current = id && snapshot?.id === id ? snapshot : null;
  const ready = Boolean(current?.synced && online && !saving);

  async function save(items) {
    const account = owner.current;
    if (!ready || pending.current?.account === account) {
      throw new Error("Wait for your cart to sync and try again.");
    }
    account.version++;
    const operation = { account };
    pending.current = operation;
    setSaving(true);
    setSnapshot({ ...current, items });
    try {
      const saved = await requestCart(token, { items, revision: current.revision });
      if (owner.current === account) {
        writeCache(id, saved.items);
        setSnapshot({ id, ...saved, synced: true });
      }
    } catch (error) {
      if (owner.current === account) {
        let latest = null;
        try {
          latest = await requestCart(token);
        } catch {
          // Keep the last confirmed cart available for viewing.
        }
        if (owner.current === account) {
          if (latest) writeCache(id, latest.items);
          setSnapshot(latest ? { id, ...latest, synced: true } : { ...current, synced: false });
          if (!latest) setError("Unable to sync your cart. Refresh to retry.");
        }
      }
      throw error;
    } finally {
      if (pending.current === operation) pending.current = null;
      if (owner.current === account) setSaving(false);
    }
  }

  return { items: current?.items ?? {}, ready, error, save };
}
