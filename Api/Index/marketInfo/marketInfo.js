// ======================================== // PAPER EXCHANGE MARKET INFO // File: Api/Index/marketInfo.js // Pure JavaScript - No Node.js // BTC Price: CoinGecko API // DXBE_USDT: Fixed at 1 USD // USDI_USDT: Fixed at 1 USD // ========================================

(function () {

const CONFIG = {

    COINGECKO_API:
        "https://api.coingecko.com/api/v3/coins/markets",

    API_KEY: "",

    REFRESH_INTERVAL: 60000,

    SPREAD_PERCENT: 0.05

};

let cachedMarketData = null;

let lastUpdated = 0;

// ========================================
// HELPER FUNCTIONS
// ========================================

function formatPrice(value) {
    return Number(value).toFixed(8);
}

function calculateSpread(price) {

    const spread =
        price * (CONFIG.SPREAD_PERCENT / 100);

    return {

        buy: price - spread,

        sell: price + spread

    };

}

// ========================================
// FETCH BTC PRICE FROM COINGECKO
// ========================================

async function fetchBitcoin() {

    const url =
        CONFIG.COINGECKO_API +
        "?vs_currency=usd&ids=bitcoin" +
        "&price_change_percentage=24h";

    const headers = {
        "Accept": "application/json"
    };

    if (CONFIG.API_KEY) {

        headers["x-cg-demo-api-key"] =
            CONFIG.API_KEY;

    }

    const response = await fetch(url, {
        method: "GET",
        headers: headers
    });

    if (!response.ok) {

        throw new Error(
            "CoinGecko API Error: " + response.status
        );

    }

    const result = await response.json();

    if (!result.length) {

        throw new Error("Bitcoin data unavailable");

    }

    return result[0];

}

// ========================================
// BUILD MARKET OBJECT
// ========================================

function createMarket(
    id,
    ticker,
    price,
    high,
    low,
    change,
    volume
) {

    const spread = calculateSpread(price);

    return {

        id: String(id),

        ticker: ticker,

        lastprice: formatPrice(price),

        buy_price: formatPrice(spread.buy),

        sell_price: formatPrice(spread.sell),

        "24hlaw": formatPrice(low),

        "24hHigh": formatPrice(high),

        change: Number(change.toFixed(2)),

        volume: Number(volume.toFixed(8))

    };

}

// ========================================
// MARKET INFO FUNCTION
// ========================================

async function marketInfo(forceRefresh = false) {

    try {

        // Use cached data between requests

        if (
            cachedMarketData &&
            !forceRefresh &&
            Date.now() - lastUpdated <
                CONFIG.REFRESH_INTERVAL
        ) {

            return cachedMarketData;

        }

        // Fetch live BTC market information

        const btc = await fetchBitcoin();

        const btcPrice = btc.current_price;

        // BTC MARKET

        const btcMarket = createMarket(

            22,

            "btc_usdt",

            btcPrice,

            btc.high_24h || btcPrice,

            btc.low_24h || btcPrice,

            btc.price_change_percentage_24h || 0,

            btc.total_volume || 0

        );

        // DXBE MARKET - FIXED PRICE

        const dxbeMarket = createMarket(

            176,

            "dxbe_usdt",

            1,

            1,

            1,

            0,

            0

        );

        // USDI MARKET - FIXED PRICE

        const usdiMarket = createMarket(

            177,

            "usdi_usdt",

            1,

            1,

            1,

            0,

            0

        );

        // FINAL JSON RESPONSE

        cachedMarketData = {

            status: 1,

            data: {

                market: [

                    btcMarket,

                    dxbeMarket,

                    usdiMarket

                ]

            }

        };

        lastUpdated = Date.now();

        return cachedMarketData;

    }

    catch (error) {

        console.error(
            "Market Info Error:",
            error
        );

        // Return previous successful data if available

        if (cachedMarketData) {

            return cachedMarketData;

        }

        return {

            status: 0,

            message: error.message,

            data: {

                market: []

            }

        };

    }

}

// ========================================
// PUBLIC JAVASCRIPT API
// ========================================

window.PaperExchange =
    window.PaperExchange || {};

window.PaperExchange.marketInfo =
    marketInfo;

window.PaperExchange.refreshMarket =
    () => marketInfo(true);


})();
