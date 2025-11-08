/**
 * API Route: Get Real-Time Currency Pair Prices from Pyth Network
 * GET /api/pyth/currency-price
 * 
 * Query params:
 * - pair: Currency pair (USD-SGD, USD-MYR, USD-JPY)
 */

// Pyth price feed IDs for currency pairs
const PYTH_CURRENCY_FEEDS = {
  'USD-SGD': '0x396a969a9c1480fa15ed50bc59149e2c0075a72fe8f458ed941ddec48bdb4918',
  'USD-MYR': '0x6049eac22964b1ac2119e54c98f3caa165817d84273a121ee122fafb664a8094',
  'USD-JPY': '0xef2c98c804ba503c6a707e38be4dfbb16683775f195b091252bf24693042fd52',
};

// Fallback prices for feeds that aren't actively publishing
const FALLBACK_PRICES = {
  'USD-MYR': 4.47, // Update with current rate
};

const HERMES_URL = 'https://hermes.pyth.network';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { pair } = req.query;

    if (!pair) {
      return res.status(400).json({ error: 'Missing pair parameter' });
    }

    // Normalize pair format (accept both USD/SGD and USD-SGD)
    const normalizedPair = pair.toUpperCase().replace('/', '-');

    const priceId = PYTH_CURRENCY_FEEDS[normalizedPair];
    
    if (!priceId) {
      return res.status(400).json({ 
        error: `No price data for ${normalizedPair}`,
        availablePairs: Object.keys(PYTH_CURRENCY_FEEDS),
      });
    }

    // Fetch from Pyth Hermes
    const response = await fetch(
      `${HERMES_URL}/v2/updates/price/latest?ids[]=${priceId}`
    );

    if (!response.ok) {
      throw new Error(`Hermes API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.parsed || data.parsed.length === 0) {
      throw new Error('No price data returned');
    }

    const priceData = data.parsed[0];
    
    // Convert Pyth price format
    // Pyth prices have expo (e.g., -8 means divide by 10^8)
    const price = parseFloat(priceData.price.price) * Math.pow(10, priceData.price.expo);
    const confidence = parseFloat(priceData.price.conf) * Math.pow(10, priceData.price.expo);

    // If price is 0 or publish_time is 0, the feed is not actively publishing
    // Use fallback price if available
    if (price === 0 || priceData.price.publish_time === 0) {
      const fallbackPrice = FALLBACK_PRICES[normalizedPair];
      if (fallbackPrice) {
        console.log(`Pyth feed not publishing for ${normalizedPair}, using fallback: $${fallbackPrice}`);
        return res.status(200).json({
          pair: normalizedPair,
          price: fallbackPrice,
          confidence: 0.01,
          source: 'fallback',
          timestamp: Math.floor(Date.now() / 1000),
          note: `${normalizedPair} feed not actively publishing on Pyth, using fallback price`,
        });
      }
      return res.status(503).json({
        error: `Price feed for ${normalizedPair} is not actively publishing`,
        pair: normalizedPair,
        note: 'The feed exists but is not providing live data',
      });
    }

    return res.status(200).json({
      pair: normalizedPair,
      price,
      confidence,
      expo: priceData.price.expo,
      publishTime: priceData.price.publish_time,
      source: 'pyth',
      priceId,
    });

  } catch (error) {
    console.error('Pyth currency price fetch error:', error);
    return res.status(500).json({
      error: 'Failed to fetch currency price',
      message: error.message,
    });
  }
}

