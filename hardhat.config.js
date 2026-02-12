import "@nomicfoundation/hardhat-ethers";
import { fileURLToPath } from 'url';
import path from 'path';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import dotenv from "dotenv";
dotenv.config({ path: path.join(__dirname, ".env") });

console.log("DEBUG: Config __dirname:", __dirname);
console.log("DEBUG: .env path:", path.join(__dirname, ".env"));
console.log("DEBUG: RPC_URL =", process.env.RPC_URL);

/** @type import('hardhat/config').HardhatUserConfig */
export default {
    solidity: "0.8.28",
    networks: {
        localhost: {
            url: "http://127.0.0.1:8545"
        },
        amoy: {
            url: process.env.RPC_URL,
            accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
            timeout: 60000
        }
    },
    paths: {
        artifacts: "./src/artifacts",
    }
};
