const express = require("express");
const axios = require("axios");

const app = express();
const PORT = process.env.PORT || 3000;

// ===== CONFIG =====
const BASE_API = "http://36.50.55.230:5916/bcr/table";
const CACHE_TTL = 5000; // cache 5 giây
const MAX_RETRY = 3;
const TIMEOUT = 5000;

// ===== CACHE =====
const cache = new Map();

// ===== FUNCTION FETCH RETRY =====
async function fetchWithRetry(url, retries = MAX_RETRY) {
    for (let i = 0; i < retries; i++) {
        try {
            const res = await axios.get(url, { timeout: TIMEOUT });
            return res.data;
        } catch (err) {
            if (i === retries - 1) throw err;
            console.log(`Retry ${i + 1}: ${url}`);
        }
    }
}

// ===== GET CACHE =====
function getCache(key) {
    const data = cache.get(key);
    if (!data) return null;

    if (Date.now() > data.expire) {
        cache.delete(key);
        return null;
    }

    return data.value;
}

// ===== SET CACHE =====
function setCache(key, value) {
    cache.set(key, {
        value,
        expire: Date.now() + CACHE_TTL
    });
}

// ===== ROUTE SINGLE TABLE =====
app.get("/bcr/table/:id", async (req, res) => {
    const { id } = req.params;
    const cacheKey = `table_${id}`;

    try {
        // Check cache
        const cached = getCache(cacheKey);
        if (cached) {
            return res.json(cached);
        }

        const data = await fetchWithRetry(`${BASE_API}/${id}`);

        setCache(cacheKey, data);

        return res.json(data);

    } catch (error) {
        console.error("API ERROR:", error.message);

        return res.status(500).json({
            status: false,
            message: "API gốc lỗi",
            error: error.message
        });
    }
});

// ===== ROUTE MULTI TABLE =====
app.get("/bcr/all", async (req, res) => {
    const tables = [1, 2, 3, 4, 5, 6]; // chỉnh tùy bạn

    try {
        const results = await Promise.all(
            tables.map(async (id) => {
                const cacheKey = `table_${id}`;
                const cached = getCache(cacheKey);

                if (cached) return cached;

                const data = await fetchWithRetry(`${BASE_API}/${id}`);
                setCache(cacheKey, data);

                return data;
            })
        );

        return res.json({
            status: true,
            data: results
        });

    } catch (error) {
        console.error("ALL ERROR:", error.message);

        return res.status(500).json({
            status: false,
            message: "Lỗi khi lấy nhiều bàn",
            error: error.message
        });
    }
});

// ===== HEALTH CHECK =====
app.get("/", (req, res) => {
    res.send("🚀 BCR API Server đang chạy!");
});

// ===== START =====
app.listen(PORT, () => {
    console.log(`✅ Server chạy tại port ${PORT}`);
});
