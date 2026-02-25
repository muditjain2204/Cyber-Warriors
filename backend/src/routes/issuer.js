const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const Commitment = require("../models/Commitment");
const { poseidonHash } = require("../utils/poseidon");

/**
 * POST /api/issuer/register
 * Mock KYC issuance — accepts identity info, generates commitment, returns secret.
 * 
 * Body: { name: string, age: number, nationality: string }
 * Response: { commitmentHash, secret, identityHash, message }
 */
router.post("/register", async (req, res) => {
    try {
        const { name, age, nationality } = req.body;

        // --- Validation ---
        if (!name || !age || !nationality) {
            return res.status(400).json({
                error: "Missing required fields: name, age, nationality",
            });
        }

        if (typeof age !== "number" || age < 18) {
            return res.status(400).json({
                error: "User must be at least 18 years old",
            });
        }

        // --- Generate cryptographic values ---
        // Secret: random 31-byte value (fits in BN128 field)
        const secretBytes = crypto.randomBytes(31);
        const secret = BigInt("0x" + secretBytes.toString("hex"));

        // Identity hash: deterministic from user data (simulates real ID document hash)
        const identityString = `${name.toLowerCase()}:${age}:${nationality.toUpperCase()}`;
        const identityDigest = crypto.createHash("sha256").update(identityString).digest("hex");
        // Truncate to 31 bytes to fit in BN128 field
        const identityHash = BigInt("0x" + identityDigest.slice(0, 62));

        // --- Check if identity is already registered ---
        const existingCommitment = await Commitment.findOne({
            identityDigest: identityDigest,
            isRevoked: false,
        });

        if (existingCommitment) {
            console.log(`⚠️ Duplicate registration attempt for "${name}"`);
            return res.status(409).json({
                error: "You are already verified! This identity has already been registered.",
            });
        }

        // --- Compute Poseidon commitment ---
        const commitmentHash = poseidonHash([secret, identityHash]);

        // --- Store commitment in MongoDB ---
        const userId = crypto.randomUUID();
        const commitment = new Commitment({
            commitmentHash: commitmentHash,
            userId: userId,
            name: name, // stored for demo/admin purposes only
            identityDigest: identityDigest,
        });

        await commitment.save();

        console.log(`✅ KYC Issued for "${name}" | Commitment: ${commitmentHash.slice(0, 20)}...`);

        // --- Return secret + commitment to user ---
        // In production, the secret would be stored in user's device/wallet
        res.status(201).json({
            message: "KYC verified! Save your secret — you'll need it to prove your identity.",
            userId: userId,
            commitmentHash: commitmentHash,
            secret: secret.toString(),
            identityHash: identityHash.toString(),
        });
    } catch (error) {
        console.error("❌ Issuance error:", error);
        if (error.code === 11000) {
            return res.status(409).json({ error: "This identity has already been registered." });
        }
        res.status(500).json({ error: "Internal server error" });
    }
});

/**
 * GET /api/issuer/commitments
 * List all valid (non-revoked) commitments — for admin/demo
 */
router.get("/commitments", async (req, res) => {
    try {
        const commitments = await Commitment.find(
            { isRevoked: false },
            { commitmentHash: 1, userId: 1, name: 1, issuedAt: 1, _id: 0 }
        ).sort({ issuedAt: -1 });

        res.json({ count: commitments.length, commitments });
    } catch (error) {
        console.error("❌ Fetch error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

module.exports = router;
