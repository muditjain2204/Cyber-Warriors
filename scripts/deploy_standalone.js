
import { ethers } from "ethers";
import fs from "fs";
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

    console.log("Connecting to RPC:", rpcUrl);
    const provider = new ethers.JsonRpcProvider(rpcUrl);

    // Check connection
    const network = await provider.getNetwork();
    console.log(`Connected to network: ${network.name} (Chain ID: ${network.chainId})`);

    const wallet = new ethers.Wallet(privateKey, provider);
    console.log("Deploying with account:", wallet.address);

    const balance = await provider.getBalance(wallet.address);
    console.log("Account balance:", ethers.formatEther(balance), "MATIC");

    if (balance === 0n) {
        throw new Error("Insufficient funds! Please get MATIC from faucet.");
    }

    // Load Artifacts
    const verifierArtifactPath = path.join(__dirname, "../src/artifacts/contracts/Verifier.sol/Groth16Verifier.json");
    const registryArtifactPath = path.join(__dirname, "../src/artifacts/contracts/KYCRegistry.sol/KYCRegistry.json");

    const verifierArtifact = JSON.parse(fs.readFileSync(verifierArtifactPath, "utf8"));
    const registryArtifact = JSON.parse(fs.readFileSync(registryArtifactPath, "utf8"));

    // Deploy Verifier
    console.log("\nDeploying Groth16Verifier...");
    const VerifierFactory = new ethers.ContractFactory(verifierArtifact.abi, verifierArtifact.bytecode, wallet);
    const verifier = await VerifierFactory.deploy();
    await verifier.waitForDeployment();
    const verifierAddress = await verifier.getAddress();
    console.log("✅ Groth16Verifier deployed to:", verifierAddress);

    // Deploy Registry
    console.log("\nDeploying KYCRegistry...");
    const RegistryFactory = new ethers.ContractFactory(registryArtifact.abi, registryArtifact.bytecode, wallet);
    const registry = await RegistryFactory.deploy(verifierAddress);
    await registry.waitForDeployment();
    const registryAddress = await registry.getAddress();
    console.log("✅ KYCRegistry deployed to:", registryAddress);

    console.log("\nDeployment Complete!");
    console.log("-----------------------------------------");
    console.log(`KYC_REGISTRY_ADDRESS="${registryAddress}"`);
    console.log("-----------------------------------------");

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
