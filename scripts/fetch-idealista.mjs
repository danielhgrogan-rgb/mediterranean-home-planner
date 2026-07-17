import { mkdir, writeFile } from "node:fs/promises";

const apiKey = process.env.IDEALISTA_API_KEY;
const apiSecret = process.env.IDEALISTA_API_SECRET;
const maxPrice = Number(process.env.MAX_LISTING_PRICE_EUR || 440000);

if (!apiKey || !apiSecret) {
  console.log(
    "Idealista API credentials are not configured; keeping the existing portal-link experience.",
  );
  process.exit(0);
}

const cities = [
  { name: "Barcelona", center: "41.3851,2.1734", distance: 6000 },
  { name: "València", center: "39.4699,-0.3763", distance: 6000 },
  { name: "Alicante", center: "38.3452,-0.4810", distance: 6000 },
];

async function getAccessToken() {
  const credentials = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
  const response = await fetch("https://api.idealista.com/oauth/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
    },
    body: new URLSearchParams({ grant_type: "client_credentials", scope: "read" }),
  });

  if (!response.ok) {
    throw new Error(`Idealista authorization failed (${response.status}).`);
  }

  const data = await response.json();
  return data.access_token;
}

async function searchCity(token, city) {
  const query = new URLSearchParams({
    operation: "sale",
    propertyType: "homes",
    center: city.center,
    distance: String(city.distance),
    maxPrice: String(maxPrice),
    maxItems: "12",
    numPage: "1",
    order: "publicationDate",
    sort: "desc",
    locale: "en",
  });

  const response = await fetch(
    `https://api.idealista.com/3.5/es/search?${query.toString()}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );

  if (!response.ok) {
    throw new Error(`Idealista search failed for ${city.name} (${response.status}).`);
  }

  const data = await response.json();
  return (data.elementList || []).map((item) => ({
    id: String(item.propertyCode),
    title: [item.propertyType, item.address].filter(Boolean).join(" · "),
    city: city.name,
    priceEur: Number(item.price || 0),
    sizeM2: item.size ? Number(item.size) : null,
    rooms: item.rooms ? Number(item.rooms) : null,
    bathrooms: item.bathrooms ? Number(item.bathrooms) : null,
    url: item.url,
    source: "Idealista",
  }));
}

const token = await getAccessToken();
const results = (await Promise.all(cities.map((city) => searchCity(token, city)))).flat();
const listings = [...new Map(results.map((item) => [item.id, item])).values()]
  .filter((item) => item.priceEur > 0 && item.url)
  .sort((a, b) => a.priceEur - b.priceEur)
  .slice(0, 24);

await mkdir("public/data", { recursive: true });
await writeFile(
  "public/data/listings.json",
  `${JSON.stringify({ updatedAt: new Date().toISOString(), listings }, null, 2)}\n`,
  "utf8",
);

console.log(`Saved ${listings.length} authorized Idealista listings.`);
