
const cache = require("../services/cacheService");

async function testCache() {
  console.log("===== SMARTCART TTL CACHE TEST =====\n");

  // 1. SET
  cache.set("product_101", "Wireless Headphones", 3000);
  console.log("SET product_101 -> Stored with TTL of 3 seconds");

  // 2. GET - Cache Hit
  console.log("GET product_101 ->", cache.get("product_101"));

  // 3. Wait for TTL expiration
  console.log("\nWaiting 4 seconds for TTL expiration...");

  await new Promise(resolve => setTimeout(resolve, 4000));

  // 4. GET - Cache Miss after expiration
  console.log("GET product_101 ->", cache.get("product_101"));

  // 5. DELETE
  cache.set("product_102", "Running Shoes", 10000);
  console.log("\nSET product_102 -> Stored");
  console.log("DELETE product_102 ->", cache.delete("product_102"));

  // 6. Cache Statistics
  console.log("\n===== CACHE STATISTICS =====");
  console.table(cache.getStats());
}

testCache();
