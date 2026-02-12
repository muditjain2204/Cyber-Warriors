pragma circom 2.0.0;

include "../backend/node_modules/circomlib/circuits/poseidon.circom";

template KYC() {
    // Private inputs
    signal input secret;
    signal input identityHash;

    // Public output
    signal output commitmentHash;

    // Poseidon hash of (secret, identityHash)
    component poseidon = Poseidon(2);
    poseidon.inputs[0] <== secret;
    poseidon.inputs[1] <== identityHash;

    commitmentHash <== poseidon.out;
}

component main = KYC();
