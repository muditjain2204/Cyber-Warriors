
import { ethers } from "ethers";
import path from "path";
import { fileURLToPath } from 'url';
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from root
dotenv.config({ path: path.join(__dirname, "../.env") });

async function main() {
    const rpcUrl = process.env.RPC_URL;
    const privateKey = process.env.PRIVATE_KEY;

    if (!rpcUrl || !privateKey) {
        throw new Error("Missing RPC_URL or PRIVATE_KEY in .env");
    }

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);

    // Get current nonce (transaction count)
    const nonce = await provider.getTransactionCount(wallet.address);
    console.log(`Current Nonce: ${nonce}`);

    // Assuming the last 2 transactions were:
    // 1. Deploy Verifier (nonce - 2)
    // 2. Deploy Registry (nonce - 1)

    if (nonce < 2) {
        console.log("Not enough transactions to find contracts.");
        return;
    }

    const verifierNonce = nonce - 2;
    const registryNonce = nonce - 1;

    const verifierAddress = ethers.getCreateAddress({ from: wallet.address, nonce: verifierNonce });
    const registryAddress = ethers.getCreateAddress({ from: wallet.address, nonce: registryNonce });

    console.log("Recalculated Addresses:");
    console.log(`Verifier (nonce ${verifierNonce}): ${verifierAddress}`);
    console.log(`KYCRegistry (nonce ${registryNonce}): ${registryAddress}`);

    // Verify code exists at these addresses
    const codeV = await provider.getCode(verifierAddress);
    const codeR = await provider.getCode(registryAddress);

    if (codeV === "0x") console.warn("WARNING: No code at Verifier address!");
    else console.log("✅ Code found at Verifier address.");

    if (codeR === "0x") console.warn("WARNING: No code at Registry address!");
    else console.log("✅ Code found at Registry address.");

    const importFs = await import('fs');
    const fs = importFs.default;
    const addresses = {
        kycRegistry: registryAddress,
        verifier: verifierAddress,
        network: "amoy",
        chainId: 80002
    };
    fs.writeFileSync(path.join(__dirname, "../deployed_addresses.json"), JSON.stringify(addresses, null, 2));
    console.log("Addresses saved to deployed_addresses.json");
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
