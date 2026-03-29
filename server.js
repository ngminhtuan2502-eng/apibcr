const express = require("express");
const axios = require("axios");

const app = express();
const PORT = process.env.PORT || 3000;

// API gốc chỉ bàn 1
const API_URL = "http://36.50.55.230:5916/bcr/table/199";

// config
const TIMEOUT = 5000;
const CACHE_TTL = 5000; // 5 giây

// cache
let cacheData = null;
let cacheExpire = 0;

// fetch retry
async function fetchData(retry = 3) {
    for (let i = 0; i < retry; i++) {
        try {
            const res = await axios.get(API_URL, { timeout: TIMEOUT });
            return res.data;
        } catch (err) {
            if (i === retry - 1) throw err;
            console.log(`Retry ${i + 1}...`);
        }
    }
}

// route API của bạn
app.get("/bcr/table/1", async (req, res) => {
    try {
        // dùng cache nếu còn hạn
        if (cacheData && Date.now() < cacheExpire) {
            return res.json(cacheData);
        }

        const data = await fetchData();

        // lưu cache
        cacheData = data;
        cacheExpire = Date.now() + CACHE_TTL;

        return res.json(data);

    } catch (error) {
        console.error("API ERROR:", error.message);

        return res.status(500).json({
            status: false,
            message: "Không lấy được dữ liệu API gốc",
            error: error.message
        });
    }
});

// test
app.get("/", (req, res) => {
    res.send("🚀 API bàn 1 đang chạy!");
});

// start
app.listen(PORT, () => {
    console.log(`Server chạy port ${PORT}`);
});
