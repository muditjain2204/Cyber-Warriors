import hre from "hardhat";
import { ethers } from "ethers";

async function main() {
    try {
        console.log("Initializing provider...");
        // Use localhost provider
        const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");

        // Get signer (first account)
        const signer = await provider.getSigner();
        console.log("Deploying contracts with the account:", await signer.getAddress());

        // 1. Deploy Verifier
        console.log("Reading Groth16Verifier artifact...");
        const verifierArtifact = await hre.artifacts.readArtifact("Groth16Verifier");

        console.log("Creating Verifier factory...");
        const VerifierFactory = new ethers.ContractFactory(verifierArtifact.abi, verifierArtifact.bytecode, signer);

        console.log("Deploying Groth16Verifier...");
        const verifier = await VerifierFactory.deploy();
        console.log("Waiting for deployment transaction...");
        await verifier.waitForDeployment();
        const verifierAddress = await verifier.getAddress();
        console.log(`Verifier deployed to: ${verifierAddress}`);

        // 2. Deploy KYCRegistry
        console.log("Reading KYCRegistry artifact...");
        const registryArtifact = await hre.artifacts.readArtifact("KYCRegistry");

        console.log("Creating KYCRegistry factory...");
        const RegistryFactory = new ethers.ContractFactory(registryArtifact.abi, registryArtifact.bytecode, signer);

        console.log("Deploying KYCRegistry...");
        const registry = await RegistryFactory.deploy(verifierAddress);
        console.log("Waiting for deployment transaction...");
        await registry.waitForDeployment();
        const registryAddress = await registry.getAddress();
        console.log(`KYCRegistry deployed to: ${registryAddress}`);

    } catch (error) {
        console.error("----- DEPLOYMENT ERROR DETAILS -----");
        console.error(error);
        process.exitCode = 1;
    }
}

main().catch((error) => {
    console.error("UNHANDLED ERROR:", error);
    process.exitCode = 1;
});
