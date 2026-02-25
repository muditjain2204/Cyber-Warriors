require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDB = require("./db");
const { initPoseidon } = require("./utils/poseidon");

const app = express();
const PORT = process.env.PORT || 3001;

// --- Middleware ---
app.use(cors());
app.use(express.json());

// --- Serve frontend static files ---
app.use(express.static(path.join(__dirname, "..", "..", "frontend")));
app.use("/artifacts", express.static(path.join(__dirname, "..", "..", "build")));

// --- Routes ---
app.use("/api/issuer", require("./routes/issuer"));
app.use("/api/verify", require("./routes/verify"));

// --- Health check ---
app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "Cyber Warriors Backend", timestamp: new Date().toISOString() });
});

// --- Start server ---
async function start() {
    try {
        // Initialize Poseidon hash function
        await initPoseidon();
        console.log("✅ Poseidon hash initialized");

        // Connect to MongoDB
        await connectDB();

        // Start Express only if not in Vercel (Vercel handles it via export)
        if (require.main === module) {
            app.listen(PORT, () => {
                console.log(`\n🚀 Cyber Warriors Backend running on http://localhost:${PORT}`);
                console.log(`   📋 API:      http://localhost:${PORT}/api/health`);
                console.log(`   🌐 Frontend: http://localhost:${PORT}\n`);
            });
        }
    } catch (error) {
        console.error("❌ Failed to start server:", error);
        process.exit(1);
    }
}

start();

module.exports = app;
