import { useState, useEffect } from 'react';
import Head from 'next/head';

export default function CurrencyPrices() {
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const currencyPairs = ['USD-SGD', 'USD-MYR', 'USD-JPY'];

  const fetchPrices = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const pricePromises = currencyPairs.map(async (pair) => {
        const response = await fetch(`/api/pyth/currency-price?pair=${pair}`);
        if (!response.ok) {
          throw new Error(`Failed to fetch ${pair}`);
        }
        const data = await response.json();
        return { pair, data };
      });

      const results = await Promise.all(pricePromises);
      const pricesData = {};
      
      results.forEach(({ pair, data }) => {
        pricesData[pair] = data;
      });

      setPrices(pricesData);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message);
      console.error('Error fetching prices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrices();
    
    // Auto-refresh every 10 seconds
    const interval = setInterval(fetchPrices, 10000);
    
    return () => clearInterval(interval);
  }, []);

  const formatPrice = (price, pair) => {
    // Different decimal places for different currencies
    if (pair === 'USD-JPY') {
      return price.toFixed(2);
    }
    return price.toFixed(4);
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  return (
    <div style={styles.container}>
      <Head>
        <title>Currency Prices - Pyth Network</title>
        <meta name="description" content="Real-time currency pair prices from Pyth Network" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main style={styles.main}>
        <h1 style={styles.title}>
          Real-Time Currency Prices
        </h1>

        <p style={styles.description}>
          Live forex prices from <strong>Pyth Network</strong>
        </p>

        {lastUpdated && (
          <p style={styles.lastUpdated}>
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        )}

        <button onClick={fetchPrices} style={styles.refreshButton} disabled={loading}>
          {loading ? '⟳ Updating...' : '↻ Refresh Prices'}
        </button>

        {error && (
          <div style={styles.error}>
            <strong>Error:</strong> {error}
          </div>
        )}

        <div style={styles.grid}>
          {currencyPairs.map((pair) => {
            const priceData = prices[pair];
            
            return (
              <div key={pair} style={styles.card}>
                <h2 style={styles.pairName}>
                  {pair.replace('-', ' / ')}
                </h2>
                
                {loading && !priceData ? (
                  <div style={styles.loading}>Loading...</div>
                ) : priceData ? (
                  <>
                    <div style={styles.priceDisplay}>
                      {formatPrice(priceData.price, pair)}
                    </div>
                    
                    <div style={styles.details}>
                      <div style={styles.detailRow}>
                        <span>Confidence:</span>
                        <span>±{priceData.confidence.toFixed(6)}</span>
                      </div>
                      <div style={styles.detailRow}>
                        <span>Source:</span>
                        <span style={priceData.source === 'fallback' ? styles.badgeFallback : styles.badge}>
                          {priceData.source}
                        </span>
                      </div>
                      {priceData.note && (
                        <div style={styles.note}>
                          ⚠️ {priceData.note}
                        </div>
                      )}
                      {priceData.publishTime && (
                        <div style={styles.detailRow}>
                          <span>Published:</span>
                          <span style={styles.timestamp}>
                            {formatTimestamp(priceData.publishTime)}
                          </span>
                        </div>
                      )}
                      {priceData.timestamp && !priceData.publishTime && (
                        <div style={styles.detailRow}>
                          <span>Updated:</span>
                          <span style={styles.timestamp}>
                            {formatTimestamp(priceData.timestamp)}
                          </span>
                        </div>
                      )}
                    </div>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
      </main>

      <style jsx>{`
        .container {
          min-height: 100vh;
          padding: 0 0.5rem;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }

        .main {
          padding: 3rem 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          max-width: 1200px;
          width: 100%;
        }

        .title {
          margin: 0;
          line-height: 1.15;
          font-size: 3rem;
          text-align: center;
          color: white;
          margin-bottom: 1rem;
        }

        .description {
          text-align: center;
          line-height: 1.5;
          font-size: 1.25rem;
          color: rgba(255, 255, 255, 0.9);
          margin-bottom: 1rem;
        }

        .lastUpdated {
          color: rgba(255, 255, 255, 0.8);
          font-size: 0.9rem;
          margin-bottom: 1.5rem;
        }

        .refreshButton {
          background: white;
          color: #667eea;
          border: none;
          padding: 12px 24px;
          font-size: 1rem;
          font-weight: 600;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.3s ease;
          margin-bottom: 2rem;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }

        .refreshButton:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 12px rgba(0, 0, 0, 0.15);
        }

        .refreshButton:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .error {
          background: #fee;
          border: 2px solid #fcc;
          color: #c33;
          padding: 1rem;
          border-radius: 8px;
          margin-bottom: 2rem;
        }

        .grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 2rem;
          width: 100%;
          max-width: 1000px;
        }

        .card {
          background: white;
          border-radius: 12px;
          padding: 2rem;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
          transition: transform 0.3s ease, box-shadow 0.3s ease;
        }

        .card:hover {
          transform: translateY(-5px);
          box-shadow: 0 15px 40px rgba(0, 0, 0, 0.3);
        }

        .pairName {
          margin: 0 0 1rem 0;
          font-size: 1.5rem;
          color: #333;
          text-align: center;
          border-bottom: 2px solid #667eea;
          padding-bottom: 0.5rem;
        }

        .priceDisplay {
          font-size: 2.5rem;
          font-weight: bold;
          color: #667eea;
          text-align: center;
          margin: 1.5rem 0;
          font-family: 'Courier New', monospace;
        }

        .loading {
          text-align: center;
          color: #999;
          font-style: italic;
          padding: 2rem 0;
        }

        .details {
          border-top: 1px solid #eee;
          padding-top: 1rem;
          margin-top: 1rem;
        }

        .detailRow {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.5rem;
          font-size: 0.9rem;
          color: #666;
        }

        .detailRow span:first-child {
          font-weight: 600;
        }

        .badge {
          background: #667eea;
          color: white;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 0.75rem;
          text-transform: uppercase;
          font-weight: 600;
        }

        .badgeFallback {
          background: #f59e0b;
          color: white;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 0.75rem;
          text-transform: uppercase;
          font-weight: 600;
        }

        .note {
          font-size: 0.75rem;
          color: #f59e0b;
          margin-top: 0.5rem;
          padding: 0.5rem;
          background: #fffbeb;
          border-radius: 4px;
          border-left: 3px solid #f59e0b;
        }

        .timestamp {
          font-size: 0.75rem;
          color: #999;
        }

        @media (max-width: 768px) {
          .title {
            font-size: 2rem;
          }

          .grid {
            grid-template-columns: 1fr;
          }

          .priceDisplay {
            font-size: 2rem;
          }
        }
      `}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    padding: '0 0.5rem',
  },
  main: {
    padding: '3rem 0',
  },
  title: {
    margin: 0,
  },
  description: {
    lineHeight: 1.5,
  },
  lastUpdated: {
    marginBottom: '1.5rem',
  },
  refreshButton: {
    padding: '12px 24px',
  },
  error: {
    padding: '1rem',
  },
  grid: {
    display: 'grid',
  },
  card: {
    padding: '2rem',
  },
  pairName: {
    margin: '0 0 1rem 0',
  },
  priceDisplay: {
    margin: '1.5rem 0',
  },
  loading: {
    padding: '2rem 0',
  },
  details: {
    paddingTop: '1rem',
    marginTop: '1rem',
  },
  detailRow: {
    marginBottom: '0.5rem',
  },
  badge: {
    padding: '2px 8px',
  },
  badgeFallback: {
    padding: '2px 8px',
    background: '#f59e0b',
  },
  note: {
    fontSize: '0.75rem',
    color: '#f59e0b',
    marginTop: '0.5rem',
    padding: '0.5rem',
    background: '#fffbeb',
    borderRadius: '4px',
    borderLeft: '3px solid #f59e0b',
  },
  timestamp: {
    fontSize: '0.75rem',
  },
};

