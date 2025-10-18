# ICM Contract Architecture

## Overview

This document provides a comprehensive view of the Interchain Messaging (ICM) contract architecture, including Teleporter messaging protocol and Interchain Token Transfer (ICTT) system.

## 1. High-Level ICM Architecture

```mermaid
graph TB
    subgraph "Blockchain A"
        A1[dApp Contract A]
        A2[ITeleporterReceiver Implementation]
        A3[TeleporterMessenger A]
        A4[TeleporterRegistry A]
        A5[Warp Precompile A]
    end
    
    subgraph "Blockchain B"
        B1[dApp Contract B]
        B2[ITeleporterReceiver Implementation]
        B3[TeleporterMessenger B]
        B4[TeleporterRegistry B]
        B5[Warp Precompile B]
    end
    
    A1 -->|sendCrossChainMessage| A3
    A3 -->|getLatestTeleporter| A4
    A3 -->|Warp Message| A5
    A5 -.->|Cross-Chain Message| B5
    B5 -->|receiveCrossChainMessage| B3
    B3 -->|receiveTeleporterMessage| B2
    B2 -->|Execute Logic| B1
    
    B1 -->|Response Message| B3
    B3 -.->|Cross-Chain Response| A3
    A3 -->|receiveTeleporterMessage| A2
    A2 -->|Execute Logic| A1
    
    style A3 fill:#4a90e2
    style B3 fill:#4a90e2
    style A4 fill:#50c878
    style B4 fill:#50c878
```

## 2. Core Teleporter Components

```mermaid
classDiagram
    class ITeleporterMessenger {
        <<interface>>
        +sendCrossChainMessage(TeleporterMessageInput) bytes32
        +receiveCrossChainMessage(uint32, address)
        +retryMessageExecution(bytes32, TeleporterMessage)
        +addFeeAmount(bytes32, address, uint256)
        +redeemRelayerRewards(address)
        +getMessageHash(bytes32) bytes32
        +messageReceived(bytes32) bool
    }
    
    class ITeleporterReceiver {
        <<interface>>
        +receiveTeleporterMessage(bytes32, address, bytes)
    }
    
    class TeleporterMessenger {
        -messageNonces mapping
        -sentMessageInfo mapping
        -receivedMessageInfo mapping
        -relayerRewards mapping
        -receiptQueues mapping
        +initialize()
    }
    
    class TeleporterRegistry {
        +latestVersion uint256
        +blockchainID bytes32
        -versionToAddress mapping
        -addressToVersion mapping
        +addProtocolVersion(uint32)
        +getLatestTeleporter() ITeleporterMessenger
        +getTeleporterFromVersion(uint256) ITeleporterMessenger
    }
    
    class IWarpMessenger {
        <<precompile>>
        +sendWarpMessage(bytes) bytes32
        +getVerifiedWarpMessage(uint32) WarpMessage
        +getBlockchainID() bytes32
    }
    
    TeleporterMessenger ..|> ITeleporterMessenger
    TeleporterMessenger --> IWarpMessenger
    TeleporterRegistry --> ITeleporterMessenger
```

## 3. Teleporter Message Structures

```mermaid
classDiagram
    class TeleporterMessageInput {
        +bytes32 destinationBlockchainID
        +address destinationAddress
        +TeleporterFeeInfo feeInfo
        +uint256 requiredGasLimit
        +address[] allowedRelayerAddresses
        +bytes message
    }
    
    class TeleporterMessage {
        +uint256 messageNonce
        +address originSenderAddress
        +bytes32 destinationBlockchainID
        +address destinationAddress
        +uint256 requiredGasLimit
        +address[] allowedRelayerAddresses
        +TeleporterMessageReceipt[] receipts
        +bytes message
    }
    
    class TeleporterFeeInfo {
        +address feeTokenAddress
        +uint256 amount
    }
    
    class TeleporterMessageReceipt {
        +uint256 receivedMessageNonce
        +address relayerRewardAddress
    }
    
    TeleporterMessageInput --> TeleporterFeeInfo
    TeleporterMessage --> TeleporterFeeInfo
    TeleporterMessage --> TeleporterMessageReceipt
```

## 4. ICTT (Interchain Token Transfer) Architecture

```mermaid
graph TB
    subgraph "ICTT Token Transfer Components"
        subgraph "Token Home (Source Chain)"
            TH[TokenHome Base]
            ETH[ERC20TokenHome]
            NTH[NativeTokenHome]
            WTNH[WrappedNativeTokenHome]
        end
        
        subgraph "Token Remote (Destination Chain)"
            TR[TokenRemote Base]
            ETR[ERC20TokenRemote]
            NTR[NativeTokenRemote]
        end
        
        subgraph "Interfaces"
            ITT[ITokenTransferrer]
            IERC[IERC20TokenTransferrer]
            INAT[INativeTokenTransferrer]
            ISCR[IERC20SendAndCallReceiver]
            INSCR[INativeSendAndCallReceiver]
        end
        
        TH -->|implements| ITT
        ETH -->|extends| TH
        NTH -->|extends| TH
        WTNH -->|extends| NTH
        
        TR -->|implements| ITT
        ETR -->|extends| TR
        NTR -->|extends| TR
        
        ETH -.->|implements| IERC
        NTH -.->|implements| INAT
        ETR -.->|implements| IERC
        NTR -.->|implements| INAT
    end
    
    style TH fill:#ff9999
    style TR fill:#99ccff
    style ITT fill:#99ff99
```

## 5. ICTT Token Transfer Flow

```mermaid
sequenceDiagram
    participant User
    participant TokenHome
    participant TeleporterA as Teleporter (Chain A)
    participant WarpA as Warp Precompile A
    participant WarpB as Warp Precompile B
    participant TeleporterB as Teleporter (Chain B)
    participant TokenRemote
    participant Recipient
    
    User->>TokenHome: send(amount, destinationChain, recipient)
    activate TokenHome
    
    alt ERC20 Token
        TokenHome->>TokenHome: transferFrom(user, this, amount)
    else Native Token
        TokenHome->>TokenHome: lock native tokens
    end
    
    TokenHome->>TokenHome: calculate scaled amount
    TokenHome->>TeleporterA: sendCrossChainMessage(messageInput)
    activate TeleporterA
    
    TeleporterA->>WarpA: send Warp message
    TeleporterA-->>TokenHome: messageID
    deactivate TeleporterA
    deactivate TokenHome
    
    WarpA-.->WarpB: Cross-chain Warp message
    
    Note over TeleporterB: Relayer calls receiveCrossChainMessage
    
    TeleporterB->>WarpB: getVerifiedWarpMessage()
    WarpB-->>TeleporterB: verified message
    
    TeleporterB->>TokenRemote: receiveTeleporterMessage(sourceChain, sender, message)
    activate TokenRemote
    
    TokenRemote->>TokenRemote: decode transfer data
    TokenRemote->>TokenRemote: calculate scaled amount
    
    alt Mint Wrapped Token
        TokenRemote->>TokenRemote: mint(recipient, amount)
    else Release Native Token
        TokenRemote->>TokenRemote: unlock native tokens
    end
    
    TokenRemote->>Recipient: transfer tokens
    TokenRemote-->>TeleporterB: success
    deactivate TokenRemote
    
    TeleporterB->>TeleporterB: queue receipt
```

## 6. Token Home Contract Hierarchy

```mermaid
classDiagram
    class TokenHome {
        <<abstract>>
        #ITeleporterMessenger teleporterMessenger
        #bytes32 blockchainID
        #mapping registeredRemotes
        +registerRemote(settings)
        +collateralizeTokens(remoteBlockchainID, amount)
        #_sendTokens(input, amount, fee)
        #_processSingleHopSendAndCall()
        #_handleInitialCollateral()
    }
    
    class ERC20TokenHome {
        #address tokenAddress
        #uint8 tokenDecimals
        #uint256 tokenMultiplier
        +send(input) messageID
        +collateralizeTokens(remoteBlockchainID, amount)
    }
    
    class NativeTokenHome {
        #address wrappedTokenAddress
        +send(input) messageID
        #_deposit(amount)
        #_withdraw(amount, recipient)
    }
    
    class WrappedNativeTokenHome {
        +send(input) messageID
    }
    
    class ITeleporterReceiver {
        <<interface>>
        +receiveTeleporterMessage(sourceChain, sender, message)
    }
    
    class TeleporterOwnerUpgradeable {
        #address teleporterManager
        +updateTeleporterAddress(teleporterAddress)
    }
    
    TokenHome ..|> ITeleporterReceiver
    TokenHome --|> TeleporterOwnerUpgradeable
    ERC20TokenHome --|> TokenHome
    NativeTokenHome --|> TokenHome
    WrappedNativeTokenHome --|> NativeTokenHome
```

## 7. Token Remote Contract Hierarchy

```mermaid
classDiagram
    class TokenRemote {
        <<abstract>>
        #bytes32 tokenHomeBlockchainID
        #address tokenHomeAddress
        #uint8 tokenHomeDecimals
        #uint256 multiplyOnRemote
        +send(input) messageID
        +receiveTeleporterMessage(sourceChain, sender, message)
        #_withdraw(recipient, amount)
        #_handleSendAndCall()
    }
    
    class ERC20TokenRemote {
        -string name
        -string symbol
        -uint8 decimals
        -mapping balances
        +mint(account, amount)
        +burn(amount)
        #_sendTokens(input, amount, primaryFee)
        #_withdraw(recipient, amount)
    }
    
    class NativeTokenRemote {
        #address wrappedTokenAddress
        +send(input) messageID
        #_burn(amount)
        #_deposit(amount)
        #_withdraw(recipient, amount)
    }
    
    class ITeleporterReceiver {
        <<interface>>
    }
    
    class TeleporterOwnerUpgradeable {
        <<abstract>>
    }
    
    TokenRemote ..|> ITeleporterReceiver
    TokenRemote --|> TeleporterOwnerUpgradeable
    ERC20TokenRemote --|> TokenRemote
    NativeTokenRemote --|> TokenRemote
```

## 8. Send and Call Pattern

```mermaid
sequenceDiagram
    participant User
    participant TokenHome
    participant Teleporter
    participant TokenRemote
    participant ReceiverContract
    
    User->>TokenHome: sendAndCall(amount, recipient, recipientPayload)
    activate TokenHome
    
    TokenHome->>TokenHome: lock/burn tokens
    TokenHome->>Teleporter: sendCrossChainMessage(with payload)
    deactivate TokenHome
    
    Note over Teleporter: Cross-chain message delivery
    
    Teleporter->>TokenRemote: receiveTeleporterMessage()
    activate TokenRemote
    
    TokenRemote->>TokenRemote: mint/unlock tokens
    TokenRemote->>ReceiverContract: receiveTeleporterMessage(payload)
    activate ReceiverContract
    
    alt Success
        ReceiverContract->>ReceiverContract: process payload
        ReceiverContract-->>TokenRemote: success
        TokenRemote->>ReceiverContract: transfer tokens
    else Failure
        ReceiverContract-->>TokenRemote: revert
        TokenRemote->>User: refund tokens
    end
    
    deactivate ReceiverContract
    deactivate TokenRemote
```

## 9. Multi-Hop Token Transfer

```mermaid
graph LR
    subgraph "Chain A - Source"
        A1[User]
        A2[TokenHome A]
        A3[Teleporter A]
    end
    
    subgraph "Chain B - Intermediate"
        B1[TokenRemote B1]
        B2[TokenHome B2]
        B3[Teleporter B]
    end
    
    subgraph "Chain C - Destination"
        C1[TokenRemote C]
        C2[Recipient]
        C3[Teleporter C]
    end
    
    A1 -->|send tokens| A2
    A2 -->|lock tokens| A2
    A2 -->|message 1| A3
    A3 -.->|cross-chain| B3
    B3 -->|deliver| B1
    B1 -->|mint wrapped| B1
    B1 -->|auto-forward| B2
    B2 -->|burn wrapped| B1
    B2 -->|message 2| B3
    B3 -.->|cross-chain| C3
    C3 -->|deliver| C1
    C1 -->|mint/unlock| C1
    C1 -->|transfer| C2
    
    style A2 fill:#ff9999
    style B1 fill:#99ccff
    style B2 fill:#ff9999
    style C1 fill:#99ccff
```

## 10. Registry and Upgrade Pattern

```mermaid
sequenceDiagram
    participant Validators
    participant WarpPrecompile
    participant TeleporterRegistry
    participant dApp
    
    Note over Validators: New Teleporter version deployed
    
    Validators->>WarpPrecompile: sign off-chain message
    activate WarpPrecompile
    WarpPrecompile-->>Validators: signed message
    deactivate WarpPrecompile
    
    Validators->>TeleporterRegistry: addProtocolVersion(messageIndex)
    activate TeleporterRegistry
    
    TeleporterRegistry->>WarpPrecompile: getVerifiedWarpMessage()
    WarpPrecompile-->>TeleporterRegistry: verified message
    
    TeleporterRegistry->>TeleporterRegistry: decode(version, address)
    TeleporterRegistry->>TeleporterRegistry: validate version increment
    TeleporterRegistry->>TeleporterRegistry: update mappings
    
    alt New version > current latest
        TeleporterRegistry->>TeleporterRegistry: update latestVersion
        TeleporterRegistry-->>Validators: LatestVersionUpdated event
    end
    
    TeleporterRegistry-->>Validators: AddProtocolVersion event
    deactivate TeleporterRegistry
    
    dApp->>TeleporterRegistry: getLatestTeleporter()
    TeleporterRegistry-->>dApp: latest ITeleporterMessenger
    
    dApp->>dApp: use latest version
```

## 11. Fee and Relayer Rewards System

```mermaid
graph TB
    subgraph "Source Chain"
        S1[Sender]
        S2[TeleporterMessenger]
        S3[Fee Token Contract]
    end
    
    subgraph "Destination Chain"
        D1[Relayer]
        D2[TeleporterMessenger]
        D3[Fee Accounting]
    end
    
    S1 -->|1. approve fee tokens| S3
    S1 -->|2. sendCrossChainMessage with fee| S2
    S2 -->|3. transferFrom fee| S3
    S2 -->|4. store fee info| S2
    S2 -.->|5. cross-chain message| D2
    
    D1 -->|6. receiveCrossChainMessage| D2
    D2 -->|7. execute message| D2
    D2 -->|8. queue receipt with relayer address| D2
    D2 -.->|9. return receipt| S2
    
    S2 -->|10. credit relayer reward| S2
    D1 -->|11. redeemRelayerRewards| S2
    S2 -->|12. transfer rewards| S3
    S3 -->|13. tokens| D1
    
    style S2 fill:#4a90e2
    style D2 fill:#4a90e2
```

## 12. Complete ICTT Bridge Architecture (This Project)

```mermaid
graph TB
    subgraph "Condor Chain"
        subgraph "Native CONDOR Bridge"
            CN1[NativeTokenHome]
            CN2[WrappedNativeToken CONDOR]
        end
        
        subgraph "Wrapped AVAX Bridge"
            CA1[ERC20TokenRemote WAVAX]
            CA2[ERC20TokenHome WAVAX]
        end
        
        subgraph "Wrapped USDC Bridge"
            CU1[ERC20TokenRemote mUSDC]
        end
        
        CT[TeleporterMessenger Condor]
        CR[TeleporterRegistry Condor]
    end
    
    subgraph "Fuji C-Chain"
        subgraph "Native AVAX Bridge"
            FN1[NativeTokenHome]
            FN2[WrappedNativeToken AVAX]
        end
        
        subgraph "Wrapped CONDOR Bridge"
            FC1[ERC20TokenRemote WCONDOR]
            FC2[ERC20TokenHome WCONDOR]
        end
        
        subgraph "MockUSDC Bridge"
            FU1[MockUSDC ERC20]
            FU2[ERC20TokenHome]
        end
        
        FT[TeleporterMessenger Fuji]
        FR[TeleporterRegistry Fuji]
    end
    
    CN1 -.->|Lock CONDOR| CN1
    CN1 -->|via Teleporter| CT
    CT -.->|cross-chain| FT
    FT -->|Mint| FC1
    
    FC2 -.->|Burn| FC1
    FC2 -->|via Teleporter| FT
    FT -.->|cross-chain| CT
    CT -->|Unlock| CN2
    
    FN1 -.->|Lock AVAX| FN1
    FN1 -->|via Teleporter| FT
    FT -.->|cross-chain| CT
    CT -->|Mint| CA1
    
    CA2 -.->|Burn| CA1
    CA2 -->|via Teleporter| CT
    CT -.->|cross-chain| FT
    FT -->|Unlock| FN2
    
    FU2 -.->|Lock| FU1
    FU2 -->|via Teleporter| FT
    FT -.->|cross-chain| CT
    CT -->|Mint| CU1
    
    style CN1 fill:#ff9999
    style FN1 fill:#ff9999
    style FC1 fill:#99ccff
    style CA1 fill:#99ccff
    style CU1 fill:#99ccff
    style CT fill:#4a90e2
    style FT fill:#4a90e2
```

## Key Concepts

### Token Home
- Located on the chain where the token originates
- Locks or burns tokens when transferring out
- Unlocks or mints tokens when receiving back
- Maintains collateral to back remote wrapped tokens

### Token Remote
- Located on destination chains
- Mints wrapped tokens when receiving
- Burns wrapped tokens when sending back
- Can be configured to forward to additional chains (multi-hop)

### TeleporterMessenger
- Core cross-chain messaging protocol
- Handles message sending, receiving, and retry logic
- Manages fee collection and relayer rewards
- Uses Warp precompile for cross-chain communication

### TeleporterRegistry
- Manages Teleporter protocol versions
- Allows seamless upgrades via off-chain Warp messages
- dApps query registry for latest version
- Backwards compatible with older versions

### Scaling
- Tokens can have different decimals on different chains
- TokenHome/Remote handle automatic scaling
- Maintains precision during transfers
- Configuration per remote chain

## Security Considerations

1. **Collateralization**: TokenHome must have sufficient collateral to back all wrapped tokens
2. **Access Control**: Only authorized Teleporter versions can deliver messages
3. **Reentrancy Protection**: All contracts use reentrancy guards
4. **Message Verification**: Warp precompile cryptographically verifies all cross-chain messages
5. **Fee Protection**: Relayers cannot steal fees, rewards are properly accounted
6. **Multi-hop Security**: Each hop validates sender and token home chain ID

## References

- [ICM Contracts Documentation](https://github.com/ava-labs/icm-contracts)
- [Teleporter Documentation](https://docs.avax.network/cross-chain/teleporter)
- [ICTT Documentation](https://docs.avax.network/cross-chain/ictt)
- [Warp Messaging](https://docs.avax.network/cross-chain/awm)

