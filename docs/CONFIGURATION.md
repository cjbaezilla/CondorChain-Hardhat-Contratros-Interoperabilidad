# Configuración del Sistema ICTT Multi-Chain

Esta documentación detalla todas las configuraciones necesarias para el sistema ICTT entre 4 redes: Condor Chain, Fuji C-Chain, Dispatch Testnet, y Echo Testnet.

## Tabla de Contenidos

1. [Configuración de Redes](#configuración-de-redes)
2. [Variables de Entorno](#variables-de-entorno)
3. [Hardhat Configuration](#hardhat-configuration)
4. [Teleporter Configuration](#teleporter-configuration)
5. [Contract Addresses](#contract-addresses)
6. [Chain IDs y Blockchain IDs](#chain-ids-y-blockchain-ids)

---

## Configuración de Redes

### Condor Chain

**Información General**:
- **Nombre**: Condor Revival
- **Tipo**: Avalanche Subnet (Custom)
- **Estado**: Testnet

**Parámetros de Red**:
```javascript
{
  name: "Condor Revival",
  chainId: 26530,
  rpcUrl: "https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc",
  blockchainId: "is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz",
  subnetId: "moV9Wpf935afx6f8Ko3AFU9c5QSY5QrcJT7DqJjWrev1i3MU6",
  validatorManager: "0xfacade0000000000000000000000000000000000",
  nativeCurrency: {
    name: "Condor",
    symbol: "CONDOR",
    decimals: 18
  }
}
```

**Blockchain ID Formats**:
- **CB58**: is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz
- **Hex** (32 bytes): Necesita conversión desde CB58

**Validator Manager**:
- **Address**: `0xfacade0000000000000000000000000000000000`
- **Blockchain ID**: is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz

### Fuji C-Chain

**Información General**:
- **Nombre**: Avalanche Fuji C-Chain
- **Tipo**: Avalanche Testnet
- **Estado**: Testnet Público

**Parámetros de Red**:
```javascript
{
  name: "Fuji C-Chain",
  chainId: 43113,
  rpcUrl: "https://api.avax-test.network/ext/bc/C/rpc",
  blockchainId: "yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp",
  nativeCurrency: {
    name: "Avalanche",
    symbol: "AVAX",
    decimals: 18
  },
  faucet: "https://faucet.avax.network/",
  explorer: "https://testnet.snowtrace.io/"
}
```

**RPC Endpoints Alternativos**:
- Primary: `https://api.avax-test.network/ext/bc/C/rpc`
- Backup: `https://rpc.ankr.com/avalanche_fuji`

**Blockchain ID Formats**:
- **CB58**: yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp
- **Hex**: (Conversión desde CB58)

### Dispatch Testnet

**Información General**:
- **Nombre**: Dispatch Testnet
- **Tipo**: Avalanche Subnet
- **Estado**: Testnet

**Parámetros de Red**:
```javascript
{
  name: "Dispatch Testnet",
  chainId: 779672,
  rpcUrl: "https://subnets.avax.network/dispatch/testnet/rpc",
  blockchainId: "2D8RG4UpSXbPbvPCAWppNJyqTG2i2CAXSkTgmTBBvs7GKNZjsY",
  subnetId: "7WtoAMPhrmh5KosDUsFL9yTcvw7YSxiKHPpdfs4JsgW47oZT5",
  nativeCurrency: {
    name: "Dispatch",
    symbol: "DISPATCH",
    decimals: 18
  }
}
```

### Echo Testnet

**Información General**:
- **Nombre**: Echo Testnet
- **Tipo**: Avalanche Subnet
- **Estado**: Testnet

**Parámetros de Red**:
```javascript
{
  name: "Echo Testnet",
  chainId: 173750,
  rpcUrl: "https://subnets.avax.network/echo/testnet/rpc",
  blockchainId: "98qnjenm7MBd8G2cPZoRvZrgJC33JGSAAKghsQ6eojbLCeRNp",
  subnetId: "i9gFpZQHPLcGfZaQLiwFAStddQD7iTKBpFfurPFJsXm1CkTZK",
  nativeCurrency: {
    name: "Echo",
    symbol: "ECHO",
    decimals: 18
  }
}
```

---

## Variables de Entorno

### Archivo `.env`

El proyecto usa un archivo `.env` para configuración sensible:

```env
# ============================================
# PRIVATE KEY
# ============================================
# Private key sin el prefijo 0x
PRIVATE_KEY=your_private_key_here_without_0x_prefix

# ============================================
# DEPLOYED CONTRACT ADDRESSES
# ============================================
# Estas se auto-populan por los scripts de deployment

# MockUSDC on Fuji C-Chain
MOCK_USDC_ADDRESS=

# USDC Bridge Contracts
USDC_HOME_ADDRESS=
USDC_REMOTE_ADDRESS=

# Condor Native Bridge Contracts
CONDOR_NATIVE_HOME_ADDRESS=
CONDOR_WRAPPED_REMOTE_ADDRESS=

# AVAX Native Bridge Contracts
AVAX_NATIVE_HOME_ADDRESS=
AVAX_WRAPPED_REMOTE_ADDRESS=

# Wrapped Return Bridges
CONDOR_WRAPPED_HOME_ADDRESS=
AVAX_WRAPPED_HOME_ADDRESS=

# ============================================
# OPTIONAL CONFIGURATION
# ============================================
# Gas prices (optional, uses network defaults if not set)
# FUJI_GAS_PRICE=25000000000
# CONDOR_GAS_PRICE=25000000000

# Gas limits (optional)
# DEPLOYMENT_GAS_LIMIT=5000000
```

### Seguridad de Variables de Entorno

**⚠️ IMPORTANTE**:

1. **Nunca commitear `.env`** al repositorio
2. Verificar que `.env` esté en `.gitignore`:
   ```bash
   echo ".env" >> .gitignore
   ```

3. Usar wallets separadas para desarrollo/testnet
4. Nunca usar claves privadas de mainnet

### Ejemplo de `.gitignore`

```gitignore
# Environment
.env
.env.local
.env.*.local

# Hardhat
node_modules
cache
artifacts
deployments.json

# IDE
.vscode
.idea
*.swp
*.swo

# OS
.DS_Store
Thumbs.db
```

---

## Hardhat Configuration

### hardhat.config.js

```javascript
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.18",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    // Condor Chain Configuration
    condor: {
      url: "https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc",
      chainId: 26530,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      gasPrice: process.env.CONDOR_GAS_PRICE || "auto",
      timeout: 60000, // 60 seconds
    },
    
    // Fuji C-Chain Configuration
    fuji: {
      url: process.env.FUJI_RPC_URL || "https://api.avax-test.network/ext/bc/C/rpc",
      chainId: 43113,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
      gasPrice: process.env.FUJI_GAS_PRICE || "auto",
      timeout: 60000,
    },
    
    // Local Hardhat Network (for testing)
    hardhat: {
      chainId: 31337,
      accounts: {
        mnemonic: "test test test test test test test test test test test junk",
        count: 10
      }
    }
  },
  
  // Etherscan verification (optional)
  etherscan: {
    apiKey: {
      avalancheFujiTestnet: process.env.SNOWTRACE_API_KEY || ""
    }
  },
  
  // Gas reporter (optional)
  gasReporter: {
    enabled: process.env.REPORT_GAS === "true",
    currency: "USD",
    coinmarketcap: process.env.COINMARKETCAP_API_KEY
  }
};
```

### Scripts NPM

En `package.json`:

```json
{
  "scripts": {
    "deploy:usdc": "hardhat run scripts/1_deploy_mock_usdc.js --network fuji",
    "deploy:usdc-bridge": "hardhat run scripts/2_deploy_usdc_bridge.js",
    "deploy:condor-bridge": "hardhat run scripts/3_deploy_condor_native_bridge.js",
    "deploy:avax-bridge": "hardhat run scripts/4_deploy_avax_native_bridge.js",
    "deploy:condor-wrapped": "hardhat run scripts/5_deploy_condor_wrapped_bridge.js",
    "deploy:avax-wrapped": "hardhat run scripts/6_deploy_avax_wrapped_bridge.js",
    "deploy:all": "hardhat run scripts/deploy_all.js",
    "mint:usdc": "hardhat run scripts/mint_mock_usdc.js --network fuji",
    "transfer:usdc-to-condor": "hardhat run scripts/transfer_usdc_to_condor.js",
    "transfer:usdc-to-fuji": "hardhat run scripts/transfer_usdc_to_fuji.js",
    "test": "hardhat test",
    "compile": "hardhat compile",
    "clean": "hardhat clean"
  }
}
```

---

## Teleporter Configuration

### Teleporter Messenger Addresses

#### Fuji C-Chain (Oficial)

```javascript
const FUJI_TELEPORTER = {
  messenger: "0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf",
  registry: "0x827364Da64e8f8466c23520d81731e94c8DDe510"
};
```

**Verificación con Hardhat**:
```javascript
// Verificar Teleporter Messenger está desplegado
npx hardhat console --network fuji

> const code = await ethers.provider.getCode("0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf")
> code !== "0x" // Debería ser true si está desplegado

// Verificar versión del Teleporter
> const teleporterABI = ["function latestVersion() view returns (uint256)"]
> const teleporter = new ethers.Contract(
    "0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf",
    teleporterABI,
    ethers.provider
  )
> await teleporter.latestVersion()
```

#### Condor Chain

```javascript
const CONDOR_TELEPORTER = {
  messenger: "0x35d91EA1e070a710600057e58BFfab11d0eE4DcE", // TeleporterMessenger en Condor
  registry: "0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD"   // TeleporterRegistry en Condor
};
```

**✅ Teleporter está desplegado** en Condor Chain.

**Cómo Obtener las Direcciones**:

1. **Opción 1 (Recomendada)**: Contactar al administrador de Condor Chain
   - Pregunta por las direcciones de Teleporter
   - Si no existen, solicita que se desplieguen

2. **Opción 2**: Desplegar Teleporter tú mismo
   - Ver guía completa: **[docs/TELEPORTER_DEPLOYMENT.md](TELEPORTER_DEPLOYMENT.md)**
   - Ejecutar: `npx hardhat run scripts/0_deploy_teleporter_condor.js --network condor`

3. **Opción 3**: Verificar si ya está desplegado
   ```javascript
   npx hardhat console --network condor
   > const code = await ethers.provider.getCode("0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf")
   > code !== "0x" // Si es false, NO está desplegado
   ```

**Desplegar Teleporter** (Si es necesario):
```bash
# Clonar repositorio Teleporter
git clone https://github.com/ava-labs/teleporter.git
cd teleporter

# Seguir instrucciones de deployment
# Ver: https://github.com/ava-labs/teleporter/tree/main/contracts
```

### Actualizar Config en Scripts

Editar `scripts/utils/config.js`:

```javascript
const NETWORKS = {
  condor: {
    // ... otras configuraciones
    teleporterMessenger: "0x35d91EA1e070a710600057e58BFfab11d0eE4DcE",
    teleporterRegistry: "0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD",
  },
  fuji: {
    // ... otras configuraciones
    teleporterMessenger: "0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c",
    teleporterRegistry: "0x454cc81eC679973965D6497410aF3239dEdEA506",
  },
  dispatch: {
    // ... otras configuraciones
    teleporterMessenger: "0xa802b4B10e4376A552113445A442cCA007b079F3",
    teleporterRegistry: "0x96853087C9E364FE9554fD6FCFE13BcD942b04d5",
  },
  echo: {
    // ... otras configuraciones
    teleporterMessenger: "0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD",
    teleporterRegistry: "0x83E7a4dA76B38d814786Ab1270f5Af6D6f9213Dd",
  }
};
```

---

## Contract Addresses

### Estructura de deployments.json

Los scripts de deployment guardan automáticamente las direcciones en `deployments.json`:

```json
{
  "fuji": {
    "mockUSDC": {
      "address": "0x...",
      "timestamp": "2024-01-01T12:00:00.000Z",
      "name": "Mock USDC",
      "symbol": "mUSDC",
      "decimals": "6",
      "deploymentBlock": 12345678
    },
    "usdcHome": {
      "address": "0x...",
      "timestamp": "2024-01-01T12:05:00.000Z",
      "tokenAddress": "0x...",
      "teleporterRegistry": "0x827364Da64e8f8466c23520d81731e94c8DDe510"
    },
    "avaxNativeHome": {
      "address": "0x...",
      "timestamp": "2024-01-01T12:10:00.000Z",
      "type": "NativeTokenHome"
    },
    "condorWrappedRemote": {
      "address": "0x...",
      "timestamp": "2024-01-01T12:15:00.000Z",
      "homeChain": "condor",
      "homeAddress": "0x...",
      "name": "Wrapped Condor",
      "symbol": "WCONDOR",
      "decimals": "18"
    }
  },
  "condor": {
    "usdcRemote": {
      "address": "0x...",
      "timestamp": "2024-01-01T12:06:00.000Z",
      "homeChain": "fuji",
      "homeAddress": "0x...",
      "name": "Wrapped Mock USDC",
      "symbol": "WmUSDC"
    },
    "condorNativeHome": {
      "address": "0x...",
      "timestamp": "2024-01-01T12:12:00.000Z",
      "type": "NativeTokenHome"
    },
    "avaxWrappedRemote": {
      "address": "0x...",
      "timestamp": "2024-01-01T12:11:00.000Z",
      "homeChain": "fuji",
      "homeAddress": "0x...",
      "name": "Wrapped AVAX",
      "symbol": "WAVAX",
      "decimals": "18"
    }
  }
}
```

### Cargar Addresses en Código

```javascript
const fs = require('fs');
const path = require('path');

function loadDeployments() {
  const deploymentsPath = path.join(__dirname, '../deployments.json');
  const data = fs.readFileSync(deploymentsPath, 'utf8');
  return JSON.parse(data);
}

const deployments = loadDeployments();
const mockUSDCAddress = deployments.fuji.mockUSDC.address;
```

---

## Chain IDs y Blockchain IDs

### Formato de IDs

Avalanche usa dos tipos de identificadores:

1. **Chain ID** (EIP-155): Usado para transacciones (entero)
2. **Blockchain ID**: Identificador único de la blockchain (bytes32)

### Conversión de Blockchain IDs

#### CB58 → Hex

Los Blockchain IDs en Avalanche se expresan en formato CB58. Para usar en contratos, necesitas convertir a hex de 32 bytes.

**Función de Utilidad Disponible**:

Este proyecto incluye una función de utilidad `cb58ToHex()` en `scripts/utils/config.js` que maneja automáticamente la conversión:

```javascript
const { cb58ToHex } = require("./utils/config");

// Ejemplo de conversión
const blockchainIdCB58 = "yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp";
const blockchainIdHex = cb58ToHex(blockchainIdCB58);

console.log(blockchainIdHex);
// Output: 0x7fc93d85c6d62c5b2ac0b519c87010ea5294012d1e407030d6acd0021cac10d5
```

**Implementación Interna**:

La función `cb58ToHex()` utiliza la librería `base-x` (v5.0.1) para realizar la conversión:

1. Decodifica el string CB58 usando el alfabeto específico de Avalanche
2. Remueve los últimos 4 bytes (checksum)
3. Convierte a formato hexadecimal con prefijo `0x`

```javascript
// Implementación simplificada
function cb58ToHex(cb58String) {
  const base58 = baseX(CB58_ALPHABET);
  const decoded = base58.decode(cb58String);
  const payload = decoded.slice(0, -4); // Remover checksum
  return '0x' + Buffer.from(payload).toString('hex');
}
```

**Dependencia Requerida**:

```bash
npm install base-x
```

Esta librería es más ligera y moderna que el SDK completo de Avalanche, proporcionando solo la funcionalidad necesaria para la codificación/decodificación CB58.

### Referencia Rápida

| Red | Chain ID (Dec) | Chain ID (Hex) | Blockchain ID (CB58) | Subnet ID |
|-----|---------------|----------------|----------------------|-----------|
| Condor | 26530 | 0x67A2 | is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz | 2Bbh3uULbfoVS5yAsjkwrhR2hwQNMwrS9crzAiLhVNTpJSK95J |
| Fuji C-Chain | 43113 | 0xA869 | yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp | 11111111111111111111111111111111LpoYY |
| Dispatch | 779672 | 0xBE678 | 2D8RG4UpSXbPbvPCAWppNJyqTG2i2CAXSkTgmTBBvs7GKNZjsY | 7WtoAMPhrmh5KosDUsFL9yTcvw7YSxiKHPpdfs4JsgW47oZT5 |
| Echo | 173750 | 0x2A6F6 | 98qnjenm7MBd8G2cPZoRvZrgJC33JGSAAKghsQ6eojbLCeRNp | i9gFpZQHPLcGfZaQLiwFAStddQD7iTKBpFfurPFJsXm1CkTZK |
| Mainnet C-Chain | 43114 | 0xA86A | 2q9e4r6Mu3U68nU1fYjgbR6JvwrRx36CohpAX5UQxse55x1Q5 | 11111111111111111111111111111111LpoYY |

### Agregar Red a MetaMask

#### Condor Chain

```javascript
{
  chainId: "0x67A2", // 26530 en hex
  chainName: "Condor Revival",
  nativeCurrency: {
    name: "Condor",
    symbol: "CONDOR",
    decimals: 18
  },
  rpcUrls: ["https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc"],
  blockExplorerUrls: [] // Si existe un explorer, añadirlo aquí
}
```

#### Fuji C-Chain

```javascript
{
  chainId: "0xA869", // 43113 en hex
  chainName: "Avalanche Fuji C-Chain",
  nativeCurrency: {
    name: "Avalanche",
    symbol: "AVAX",
    decimals: 18
  },
  rpcUrls: ["https://api.avax-test.network/ext/bc/C/rpc"],
  blockExplorerUrls: ["https://testnet.snowtrace.io/"]
}
```

#### Dispatch Testnet

```javascript
{
  chainId: "0xBE678", // 779672 en hex
  chainName: "Dispatch Testnet",
  nativeCurrency: {
    name: "Dispatch",
    symbol: "DISPATCH",
    decimals: 18
  },
  rpcUrls: ["https://subnets.avax.network/dispatch/testnet/rpc"],
  blockExplorerUrls: [] // Añadir si existe
}
```

#### Echo Testnet

```javascript
{
  chainId: "0x2A6F6", // 173750 en hex
  chainName: "Echo Testnet",
  nativeCurrency: {
    name: "Echo",
    symbol: "ECHO",
    decimals: 18
  },
  rpcUrls: ["https://subnets.avax.network/echo/testnet/rpc"],
  blockExplorerUrls: [] // Añadir si existe
}
```

**Agregar Programáticamente**:
```javascript
async function addCondorNetwork() {
  try {
    await window.ethereum.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: '0x67A2',
        chainName: 'Condor Revival',
        nativeCurrency: {
          name: 'Condor',
          symbol: 'CONDOR',
          decimals: 18
        },
        rpcUrls: ['https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc'],
      }],
    });
  } catch (error) {
    console.error('Failed to add network:', error);
  }
}
```

---

## Configuración Avanzada

### Gas Configuration

```javascript
// En hardhat.config.js
networks: {
  condor: {
    // ... otras configuraciones
    gas: 5000000,           // Gas limit por transacción
    gasPrice: 25000000000,  // 25 gwei
    gasMultiplier: 1.2,     // Multiplicador de gas estimado
  }
}
```

### Timeout Configuration

Para redes más lentas o con alta latencia:

```javascript
networks: {
  condor: {
    // ... otras configuraciones
    timeout: 120000,        // 2 minutos
    httpHeaders: {
      "User-Agent": "hardhat"
    }
  }
}
```

### Multiple RPC Endpoints

```javascript
const CONDOR_RPCS = [
  "https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc",
  // Añadir backups si existen
];

// En tu código
async function getProvider() {
  for (const rpc of CONDOR_RPCS) {
    try {
      const provider = new ethers.JsonRpcProvider(rpc);
      await provider.getNetwork(); // Test connection
      return provider;
    } catch (error) {
      console.log(`RPC ${rpc} failed, trying next...`);
    }
  }
  throw new Error("All RPC endpoints failed");
}
```

---

## Verificación de Configuración

### Script de Verificación

```bash
# Create verify-config.js
cat > verify-config.js << 'EOF'
const hre = require("hardhat");
const { NETWORKS } = require("./scripts/utils/config");

async function main() {
  console.log("Verifying network configuration...\n");

  for (const [name, config] of Object.entries(NETWORKS)) {
    console.log(`Testing ${name}...`);
    
    try {
      const provider = new hre.ethers.JsonRpcProvider(config.rpcUrl);
      const network = await provider.getNetwork();
      const blockNumber = await provider.getBlockNumber();
      
      console.log(`  ✓ Chain ID: ${network.chainId}`);
      console.log(`  ✓ Latest block: ${blockNumber}`);
      console.log(`  ✓ RPC accessible\n`);
    } catch (error) {
      console.log(`  ✗ Error: ${error.message}\n`);
    }
  }
}

main().catch(console.error);
EOF

# Run verification
node verify-config.js
```

---

## Referencias

- [Avalanche Network Configuration](https://docs.avax.network/quickstart/references/network)
- [Hardhat Configuration](https://hardhat.org/hardhat-runner/docs/config)
- [Teleporter Addresses](https://github.com/ava-labs/teleporter/blob/main/contracts/README.md)
- [Chain ID List](https://chainlist.org/)

