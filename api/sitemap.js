"use strict";

const { createClient } = require("@supabase/supabase-js");

const CANONICAL_ORIGIN = "https://rafnainvestment.store";
const PAGE_SIZE = 1000;
const MAX_URLS = 50000;
const STATIC_PATHS = ["/", "/shop.html", "/contact.html"];

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function canonicalQueryUrl(pathname, key, value) {
  const url = new URL(pathname, CANONICAL_ORIGIN);
  url.searchParams.set(key, value);
  return url.toString();
}

function buildSitemapXml(locations) {
  const canonicalPrefix = `${CANONICAL_ORIGIN}/`;
  const uniqueLocations = [...new Set(locations)]
    .filter((location) => typeof location === "string" && location.startsWith(canonicalPrefix))
    .slice(0, MAX_URLS);
  const entries = uniqueLocations.map((location) => `  <url><loc>${escapeXml(location)}</loc></url>`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
    ""
  ].join("\n");
}

function hasServiceRoleKey(value) {
  if (/^(sb_secret_|service_role)/i.test(value)) return true;
  const payload = value.split(".")[1];
  if (!payload) return false;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))?.role === "service_role";
  } catch {
    return false;
  }
}

function createPublicSupabaseClient() {
  const env = process.env;
  const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL || "";
  const key = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || "";
  if (!url || !key || hasServiceRoleKey(key)) return null;

  try {
    return createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });
  } catch {
    return null;
  }
}

async function fetchPublicIds(client, table, filterColumn, filterValue, maximum) {
  const ids = [];
  for (let start = 0; start < maximum; start += PAGE_SIZE) {
    const end = Math.min(start + PAGE_SIZE, maximum) - 1;
    const { data, error } = await client
      .from(table)
      .select("id")
      .eq(filterColumn, filterValue)
      .order("id", { ascending: true })
      .range(start, end);
    if (error) throw error;

    const rows = Array.isArray(data) ? data : [];
    for (const row of rows) {
      const id = typeof row?.id === "string" ? row.id.trim() : String(row?.id || "").trim();
      if (id) ids.push(id);
    }
    if (rows.length < end - start + 1) break;
  }
  return ids;
}

async function getSitemapLocations() {
  const locations = STATIC_PATHS.map((pathname) => new URL(pathname, CANONICAL_ORIGIN).toString());
  const client = createPublicSupabaseClient();
  if (!client) return locations;

  try {
    const categoryIds = await fetchPublicIds(client, "categories", "is_visible", true, MAX_URLS - locations.length);
    for (const id of categoryIds) {
      locations.push(canonicalQueryUrl("/shop.html", "category", id));
    }
  } catch (error) {
    console.warn("Could not add published RAFNA categories to the sitemap.", error?.message || error);
  }

  const remaining = Math.max(0, MAX_URLS - new Set(locations).size);
  if (remaining) {
    try {
      const productIds = await fetchPublicIds(client, "products", "status", "published", remaining);
      for (const id of productIds) {
        locations.push(canonicalQueryUrl("/product.html", "id", id));
      }
    } catch (error) {
      console.warn("Could not add published RAFNA products to the sitemap.", error?.message || error);
    }
  }

  return locations;
}

module.exports = async function sitemapHandler(request, response) {
  const method = String(request.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    response.setHeader("Allow", "GET, HEAD");
    return response.status(405).send("Method Not Allowed");
  }

  response.setHeader("Content-Type", "application/xml; charset=utf-8");
  response.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  response.setHeader("X-Content-Type-Options", "nosniff");

  const locations = await getSitemapLocations();
  const xml = buildSitemapXml(locations);
  return response.status(200).send(method === "HEAD" ? "" : xml);
};

module.exports.buildSitemapXml = buildSitemapXml;
module.exports.getSitemapLocations = getSitemapLocations;
module.exports.CANONICAL_ORIGIN = CANONICAL_ORIGIN;
