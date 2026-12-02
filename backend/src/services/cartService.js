const { randomUUID } = require("node:crypto");
const supabase = require("../config/supabase");

async function getCart(userId) {
  const { data, error } = await supabase.from("customer_carts")
    .select("items, revision").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data ?? { items: {}, revision: null };
}

async function saveCart(userId, items, revision) {
  const next = { items, revision: randomUUID() };
  const carts = supabase.from("customer_carts");
  const write = revision === null
    ? carts.upsert({ user_id: userId, ...next }, { onConflict: "user_id", ignoreDuplicates: true })
    : carts.update(next).eq("user_id", userId).eq("revision", revision);
  const { data, error } = await write.select("items, revision").maybeSingle();
  if (error) throw error;
  return data;
}

module.exports = { getCart, saveCart };
