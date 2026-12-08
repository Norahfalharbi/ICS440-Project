// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract AcademicCredential {
    string public institutionName;
    string public institutionCode;
    string public assignedProgram;
    address public institutionOwner;
    uint256 public verificationFee;

    struct Credential {
        bytes32 credentialHash;
        address holder;
        address issuer;
        uint256 issueDate;
        bool revoked;
        bool exists;
    }

    mapping(bytes32 => Credential) private credentials;

    event CredentialIssued(
        bytes32 indexed credentialID,
        bytes32 credentialHash,
        address indexed holder
    );

    event CredentialRevoked(bytes32 indexed credentialID);
    event VerificationPaid(address indexed verifier,bytes32 indexed credentialID,uint256 amount);

    modifier onlyInstitution() {
        require(msg.sender == institutionOwner, "Only institution can perform this action");
        _;
    }

    constructor(
        string memory _institutionName,
        string memory _institutionCode,
        string memory _assignedProgram
    ) {
        institutionName = _institutionName;
        institutionCode = _institutionCode;
        assignedProgram = _assignedProgram;
        institutionOwner = msg.sender;
    }

    function issueCredential(
        bytes32 credentialID,
        bytes32 credentialHash,
        address holder
    ) external onlyInstitution {
        require(credentialID != bytes32(0), "Invalid credential ID");
        require(credentialHash != bytes32(0), "Invalid credential hash");
        require(holder != address(0), "Invalid holder address");
        require(!credentials[credentialID].exists, "Credential already exists");

        credentials[credentialID] = Credential({
            credentialHash: credentialHash,
            holder: holder,
            issuer: msg.sender,
            issueDate: block.timestamp,
            revoked: false,
            exists: true
        });

        emit CredentialIssued(credentialID, credentialHash, holder);
    }

    function revokeCredential(bytes32 credentialID)
        external
        onlyInstitution
    {
        require(credentials[credentialID].exists, "Credential does not exist");
        require(!credentials[credentialID].revoked, "Credential already revoked");

        credentials[credentialID].revoked = true;

        emit CredentialRevoked(credentialID);
    }

    function verifyCredential(
        bytes32 credentialID,
        bytes32 presentedHash
    )
        external
        view
        returns (
            bool exists,
            bool active,
            bool hashMatches
        )
    {
        Credential memory credential = credentials[credentialID];

        exists = credential.exists;
        active = credential.exists && !credential.revoked;
        hashMatches = credential.exists &&
            credential.credentialHash == presentedHash;
    }

    function getCredentialDetails(bytes32 credentialID)
        external
        view
        returns (
            bytes32 credentialHash,
            address holder,
            address issuer,
            uint256 issueDate,
            bool revoked,
            bool exists
        )
    {
        Credential memory credential = credentials[credentialID];

        return (
            credential.credentialHash,
            credential.holder,
            credential.issuer,
            credential.issueDate,
            credential.revoked,
            credential.exists
        );
    }

    function generateCredentialHash(string memory rawData)
        public
        view
        returns (bytes32)
    {
        return keccak256(
            abi.encodePacked(institutionCode, rawData)
        );
    }
    function setVerificationFee(uint256 _fee)
    external
    onlyInstitution
{
    verificationFee = _fee;
}

function verifyCredentialWithFee(
    bytes32 credentialID,
    bytes32 presentedHash
)
    external
    payable
    returns (
        bool exists,
        bool active,
        bool hashMatches
    )
{
    require(msg.value >= verificationFee, "Insufficient verification fee");

    (bool success, ) = institutionOwner.call{value: msg.value}("");
    require(success, "Fee transfer failed");

    Credential memory credential = credentials[credentialID];

    exists = credential.exists;
    active = credential.exists && !credential.revoked;
    hashMatches = credential.exists &&
        credential.credentialHash == presentedHash;

    emit VerificationPaid(
        msg.sender,
        credentialID,
        msg.value
    );
}

function verifyByQRCode(
    bytes32 qrCredentialID,
    bytes32 presentedHash
)
    external
    view
    returns (
        bool exists,
        bool active,
        bool hashMatches
    )
{
    Credential memory credential = credentials[qrCredentialID];

    exists = credential.exists;
    active = credential.exists && !credential.revoked;
    hashMatches = credential.exists &&
        credential.credentialHash == presentedHash;
}

    
}