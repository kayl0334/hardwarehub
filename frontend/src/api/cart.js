const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api/v1";

export async function requestCart(token, cart, signal) {
  const response = await fetch(`${baseUrl}/cart`, {
    method: cart ? "PUT" : "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(cart && { "Content-Type": "application/json" }),
    },
    body: cart ? JSON.stringify(cart) : undefined,
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000),
  });
  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.error?.message || "Unable to sync your cart.");
  }
  return result.data;
}
