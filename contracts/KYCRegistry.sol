// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IVerifier {
    function verifyProof(
        uint[2] memory a,
        uint[2][2] memory b,
        uint[2] memory c,
        uint[1] memory input
    ) external view returns (bool);
}

contract KYCRegistry {
    IVerifier public verifier;

    // Mapping from identity commitment to boolean (is verified)
    mapping(uint256 => bool) public commitments;
    
    // Mapping from wallet address to boolean (is verified)
    // In a real system, you might map address -> commitment or allow multiple addresses per identity
    mapping(address => bool) public isAddressVerified;

    event IdentityRegistered(uint256 indexed commitment, address indexed wallet);

    constructor(address _verifier) {
        verifier = IVerifier(_verifier);
    }

    /**
     * @dev Register a new identity + wallet using a ZK proof.
     * @param a - Proof component a
     * @param b - Proof component b
     * @param c - Proof component c
     * @param input - Public signals. input[0] MUST be the commitment hash.
     */
    function registerIdentity(
        uint[2] memory a,
        uint[2][2] memory b,
        uint[2] memory c,
        uint[1] memory input
    ) public {
        // 1. Verify the proof
        require(verifier.verifyProof(a, b, c, input), "Invalid ZK Proof");

        uint256 commitment = input[0];

        // 2. Check if commitment is already used (optional, depends on use case)
        // If we want to prevent multiple wallets from using the same ID:
        require(!commitments[commitment], "Identity already registered");

        // 3. Register the commitment and the sender's wallet
        commitments[commitment] = true;
        isAddressVerified[msg.sender] = true;

        emit IdentityRegistered(commitment, msg.sender);
    }

    function isVerified(address _user) external view returns (bool) {
        return isAddressVerified[_user];
    }
}
