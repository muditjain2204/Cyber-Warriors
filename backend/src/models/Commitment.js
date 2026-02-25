const mongoose = require("mongoose");

const commitmentSchema = new mongoose.Schema({
    commitmentHash: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    userId: {
        type: String,
        required: true,
    },
    name: {
        type: String,
        required: true,
    },
    identityDigest: {
        type: String,
        index: true,
    },
    isRevoked: {
        type: Boolean,
        default: false,
    },
    issuedAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model("Commitment", commitmentSchema);
