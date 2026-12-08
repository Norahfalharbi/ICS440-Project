# ICS 440 Academic Credential Verification

Blockchain-based academic credential issuance and verification system for Group 6. The application uses Solidity, Ethereum Sepolia, MetaMask, ethers.js, and a local browser frontend.

## Group parameters

- Group: 6
- Members: 202249220 and 202268600
- Institution code: `cdbe216a`
- Institution name: `KFUPM-cdbe216a`
- Assigned program: `Information Systems`
- Network: Ethereum Sepolia
- Chain ID: `11155111`
- Deployed contract: `0xa20E7088859A369e2797b84f7d500473e1F34ab8`
- Institution wallet: `0x6EC07924677c74e222E2Ce346da40828Da198657`
- Verification fee: `0.0001 ETH` (`100000000000000` wei)

## Project files

- `AcademicCredential.sol` — Solidity smart contract.
- `AcademicCredential.json` — compiled contract artifact containing the ABI and bytecode.
- `index.html` — frontend interface.
- `style.css` — frontend styling.
- `app.js` — MetaMask connection, hashing, signing, transactions, verification, QR verification, and paid verification.

## Requirements

- MetaMask browser extension
- A Sepolia testnet account with test ETH
- A local web server
- A modern browser such as Chrome or Edge

The frontend expects MetaMask to be connected to Ethereum Sepolia. Never record or share a private key or recovery phrase.

## Running the frontend

1. Place `index.html`, `style.css`, and `app.js` in the same folder.
2. Start a local web server in that folder. For example, with Python:

   ```bash
   python -m http.server 5500
   ```

3. Open `http://localhost:5500` in the browser.
4. Connect MetaMask and switch to Ethereum Sepolia.
5. Confirm that the frontend shows the connected wallet and the contract address above.

## Credential data format

Use the format:

```text
StudentID|Program|GraduationDate|GPA
```

Example:

```text
202249220|Information Systems|2026-06-01|3.80
```

The frontend prepends `cdbe216a` to this raw value before computing the Keccak-256 credential hash. Raw academic data is not stored on-chain.

## Main test workflow

### Issue a credential

1. Connect the authorized institution wallet.
2. Enter a credential ID, raw credential data, and holder address.
3. Generate the credential hash.
4. Select **Issue Credential**.
5. Approve the signature request and the Sepolia transaction in MetaMask.

### Verify successfully

Enter the same credential ID and unchanged raw data, then select **Verify Credential**. The expected result is:

```text
Exists: true
Active: true
Hash Matches: true
Signature Valid: true
```

### Test tampering

Change one field, such as GPA `3.80` to `3.90`, while keeping the same credential ID. The expected result is `Hash Matches: false`.

### Test an unknown credential

Use an unused credential ID. The expected result is `Exists: false`, with inactive and invalid verification values.

### Test access control

Switch to an unauthorized wallet and attempt to issue or revoke a credential. The contract should reject both actions with an institution-only permission error.

### Revoke and verify again

Switch back to the institution wallet, revoke the credential, and verify it again using the original data. The record should remain accessible, but `Active` should become `false`.

## Extensions

- **QR verification:** generate a QR code containing the credential ID and hash, then verify it through the QR section.
- **Credential details:** retrieve the stored hash, signature, holder, issuer, issue date, revocation state, and existence flag.
- **Paid verification:** select **Verify With Fee** and approve the `0.0001 ETH` Sepolia payment. Wait for transaction confirmation before reading the result.

## Security notes

- Only the configured institution wallet may issue or revoke credentials.
- The institution signs the credential hash with MetaMask.
- Only the hash and credential metadata are stored on-chain; raw academic fields remain off-chain.
- Sepolia is a test network. Do not use real credentials or real funds.
