const CONTRACT_ADDRESS = "0xa20E7088859A369e2797b84f7d500473e1F34ab8";
const INSTITUTION_CODE = "cdbe216a";
const VERIFICATION_FEE = "100000000000000";
const SEPOLIA_CHAIN_ID = 11155111n;

const ABI = [
    "function institutionName() view returns (string)",
    "function institutionCode() view returns (string)",
    "function assignedProgram() view returns (string)",
    "function institutionOwner() view returns (address)",
    "function verificationFee() view returns (uint256)",

    "function issueCredential(bytes32 credentialID, bytes32 credentialHash, address holder, bytes signature)",
    "function revokeCredential(bytes32 credentialID)",

    "function verifyCredential(bytes32 credentialID, bytes32 presentedHash) view returns (bool exists, bool active, bool hashMatches)",

    "function verifyCredentialSignature(bytes32 credentialID) view returns (address signer, bool valid)",

    "function verifyCredentialWithFee(bytes32 credentialID, bytes32 presentedHash) payable returns (bool exists, bool active, bool hashMatches)",

    "function verifyByQRCode(bytes32 qrCredentialID, bytes32 presentedHash) view returns (bool exists, bool active, bool hashMatches)",

    "function getCredentialDetails(bytes32 credentialID) view returns (bytes32 credentialHash, bytes signature, address holder, address issuer, uint256 issueDate, bool revoked, bool exists)",

    "function generateCredentialHash(string rawData) view returns (bytes32)",
    "function setVerificationFee(uint256 _fee)"
];

let provider;
let account;

function showMessage(elementId, message, success = true) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.style.color = success ? "#15803d" : "#b91c1c";
}

function isConfigured() {
    return CONTRACT_ADDRESS !== "" &&
           ethers.isAddress(CONTRACT_ADDRESS);
}

function getProvider() {
    if (!window.ethereum) {
        throw new Error("MetaMask is not installed.");
    }

    return new ethers.BrowserProvider(window.ethereum);
}

async function checkSepolia() {
    const network = await provider.getNetwork();

    if (network.chainId !== SEPOLIA_CHAIN_ID) {
        throw new Error("Please switch MetaMask to Sepolia network.");
    }
}

async function connectWallet() {
    try {
        provider = getProvider();

        await provider.send("eth_requestAccounts", []);
        await checkSepolia();

        const signer = await provider.getSigner();
        account = await signer.getAddress();

        document.getElementById("networkStatus").textContent =
            "Connected: " + account.slice(0, 6) + "..." + account.slice(-4);

        document.getElementById("connectWalletBtn").textContent =
            "Wallet Connected";

    } catch (error) {
        document.getElementById("networkStatus").textContent =
            error.message;
    }
}

function getReadContract() {
    if (!isConfigured()) {
        throw new Error("Contract address is not configured yet.");
    }

    return new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
}

async function getWriteContract() {
    if (!provider) {
        await connectWallet();
    }

    await checkSepolia();

    const signer = await provider.getSigner();

    return new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
}

function convertToBytes32(value) {
    value = value.trim();

    if (/^\d+$/.test(value)) {
        return ethers.zeroPadValue(
            ethers.toBeHex(BigInt(value)),
            32
        );
    }

    return ethers.zeroPadValue(value, 32);
}

function generateLocalHash(rawData) {
    return ethers.keccak256(
        ethers.toUtf8Bytes(INSTITUTION_CODE + rawData)
    );
}

document.getElementById("connectWalletBtn")
    .addEventListener("click", connectWallet);

document.getElementById("generateIssueHashBtn")
    .addEventListener("click", () => {
        const rawData = document
            .getElementById("issueRawData")
            .value
            .trim();

        if (!rawData) {
            showMessage("issueResult", "Enter credential data first.", false);
            return;
        }

        const hash = generateLocalHash(rawData);

        document.getElementById("issueCredentialHash").value = hash;

        showMessage(
            "issueResult",
            "Credential hash generated successfully."
        );
    });

document.getElementById("issueCredentialBtn")
    .addEventListener("click", async () => {
        try {
            const credentialId = convertToBytes32(
                document.getElementById("issueCredentialId").value
            );

            const rawData = document
                .getElementById("issueRawData")
                .value
                .trim();

            const holder = document
                .getElementById("holderAddress")
                .value
                .trim();

            if (!rawData || !holder) {
                throw new Error("Enter all credential information.");
            }

            const hash = generateLocalHash(rawData);

            document.getElementById("issueCredentialHash").value = hash;

            const contract = await getWriteContract();
            const signer = await provider.getSigner();

            showMessage(
                "issueResult",
                "Please approve the signature request in MetaMask."
            );

            const signature = await signer.signMessage(
                ethers.getBytes(hash)
            );

            showMessage(
                "issueResult",
                "Signature created. Waiting for transaction approval."
            );

            const transaction = await contract.issueCredential(
                credentialId,
                hash,
                holder,
                signature
            );

            await transaction.wait();

            document.getElementById("issueResult").innerHTML =
                "Credential issued successfully.<br><br>" +
                "Institution signature:<br>" +
                "<small>" + signature + "</small>";

        } catch (error) {
            showMessage(
                "issueResult",
                error.reason || error.message,
                false
            );
        }
    });

document.getElementById("revokeCredentialBtn")
    .addEventListener("click", async () => {
        try {
            const credentialId = convertToBytes32(
                document.getElementById("revokeCredentialId").value
            );

            const contract = await getWriteContract();

            showMessage("revokeResult", "Waiting for transaction...");

            const transaction = await contract.revokeCredential(
                credentialId
            );

            await transaction.wait();

            showMessage(
                "revokeResult",
                "Credential revoked successfully."
            );

        } catch (error) {
            showMessage(
                "revokeResult",
                error.reason || error.message,
                false
            );
        }
    });

document.getElementById("verifyCredentialBtn")
    .addEventListener("click", async () => {
        try {
            const credentialId = convertToBytes32(
                document.getElementById("verifyCredentialId").value
            );

            const rawData = document
                .getElementById("verifyRawData")
                .value
                .trim();

            const hash = generateLocalHash(rawData);
            const contract = getReadContract();

            const result = await contract.verifyCredential(
                credentialId,
                hash
            );

            const signatureResult =
                await contract.verifyCredentialSignature(
                    credentialId
                );

            document.getElementById("verificationResult").innerHTML =
                "Exists: " + result[0] + "<br>" +
                "Active: " + result[1] + "<br>" +
                "Hash Matches: " + result[2] + "<br><br>" +
                "Signature Signer: " + signatureResult[0] + "<br>" +
                "Signature Valid: " + signatureResult[1];

        } catch (error) {
            document.getElementById("verificationResult").textContent =
                error.reason || error.message;
        }
    });

document.getElementById("paidVerifyBtn")
    .addEventListener("click", async () => {
        try {
            const credentialId = convertToBytes32(
                document.getElementById("verifyCredentialId").value
            );

            const rawData = document
                .getElementById("verifyRawData")
                .value
                .trim();

            const hash = generateLocalHash(rawData);
            const contract = await getWriteContract();

            const tx = await contract.verifyCredentialWithFee(
                credentialId,
                hash,
                {
                    value: VERIFICATION_FEE
                }
            );

            await tx.wait();

            const result = await contract.verifyCredential(
                credentialId,
                hash
            );

            document.getElementById("verificationResult").innerHTML =
                "Paid verification completed.<br>" +
                "Transaction confirmed.<br>" +
                "Exists: " + result[0] + "<br>" +
                "Active: " + result[1] + "<br>" +
                "Hash Matches: " + result[2];

            document.getElementById("verificationResult").innerHTML =
                "Paid verification completed.<br>" +
                "Exists: " + result[0] + "<br>" +
                "Active: " + result[1] + "<br>" +
                "Hash Matches: " + result[2];

        } catch (error) {
            document.getElementById("verificationResult").textContent =
                error.reason || error.message;
        }
    });

document.getElementById("getDetailsBtn")
    .addEventListener("click", async () => {
        try {
            const credentialId = convertToBytes32(
                document.getElementById("detailsCredentialId").value
            );

            const contract = getReadContract();

            const details = await contract.getCredentialDetails(
                credentialId
            );

            const issueDate = new Date(
                Number(details[4]) * 1000
            ).toLocaleString();

            document.getElementById("detailsResult").innerHTML =
                "Credential Hash: " + details[0] + "<br>" +
                "Institution Signature: " + details[1] + "<br>" +
                "Holder: " + details[2] + "<br>" +
                "Issuer: " + details[3] + "<br>" +
                "Issue Date: " + issueDate + "<br>" +
                "Revoked: " + details[5] + "<br>" +
                "Exists: " + details[6];

        } catch (error) {
            document.getElementById("detailsResult").textContent =
                error.reason || error.message;
        }
    });

document.getElementById("qrVerifyBtn")
    .addEventListener("click", async () => {
        try {
            const credentialId = convertToBytes32(
                document.getElementById("qrCredentialId").value
            );

            const credentialHash =
                document.getElementById("qrCredentialHash")
                .value
                .trim();

            const contract = getReadContract();

            const result = await contract.verifyByQRCode(
                credentialId,
                credentialHash
            );

            document.getElementById("qrResult").innerHTML =
                "Exists: " + result[0] + "<br>" +
                "Active: " + result[1] + "<br>" +
                "Hash Matches: " + result[2];

        } catch (error) {
            document.getElementById("qrResult").textContent =
                error.reason || error.message;
        }
    });

    document.getElementById("generateQrBtn")
    .addEventListener("click", () => {
        try {
            const credentialId = convertToBytes32(
                document.getElementById("qrCredentialId").value
            );

            const credentialHash = document
                .getElementById("qrCredentialHash")
                .value
                .trim();

            if (!credentialHash) {
                throw new Error("Enter the credential hash first.");
            }

            const qrData = JSON.stringify({
                credentialID: credentialId,
                credentialHash: credentialHash
            });

            const qrContainer = document.getElementById("qrCode");

            qrContainer.innerHTML = "";

            new QRCode(qrContainer, {
                text: qrData,
                width: 180,
                height: 180,
                colorDark: "#123c69",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });

            showMessage(
                "qrResult",
                "QR Code generated successfully."
            );

        } catch (error) {
            showMessage(
                "qrResult",
                error.message,
                false
            );
        }
    });