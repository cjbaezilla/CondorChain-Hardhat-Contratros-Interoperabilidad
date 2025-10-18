# Documentación Técnica de Contratos

Esta documentación proporciona detalles técnicos sobre todos los contratos utilizados en el sistema ICTT.

## Tabla de Contenidos

1. [MockUSDC](#mockusdc)
2. [ERC20TokenHome](#erc20tokenhome)
3. [ERC20TokenRemote](#erc20tokenremote)
4. [NativeTokenHome](#nativetokenhome)
5. [NativeTokenRemote](#nativetokenremote)
6. [Direcciones Desplegadas](#direcciones-desplegadas)
7. [ABIs](#abis)
8. [Eventos](#eventos)

---

## MockUSDC

### Descripción

Token ERC20 de prueba que simula USDC con 6 decimales. Permite a cualquier usuario mintear tokens para facilitar las pruebas.

### Información del Contrato

- **Red**: Fuji C-Chain
- **Tipo**: ERC20 Token
- **Nombre**: Mock USDC
- **Símbolo**: mUSDC
- **Decimales**: 6
- **Supply Inicial**: 0 (todo el supply viene de la función mint pública)

### Funciones Principales

#### `constructor()`

Inicializa el token con nombre y símbolo. No mintea supply inicial.

```solidity
constructor() ERC20("Mock USDC", "mUSDC")
```

#### `mint(address to, uint256 amount)` - External

Permite a cualquier usuario mintear nuevos tokens Mock USDC.

**Parámetros**:
- `to`: Dirección que recibirá los tokens
- `amount`: Cantidad de tokens a mintear (en unidades base)

**Ejemplo**:
```solidity
// Mintear 1000 mUSDC (6 decimales)
mockUSDC.mint(0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb, 1000000000);
```

#### `decimals()` - Public View

Retorna el número de decimales del token.

**Returns**: `uint8` - Siempre retorna 6

```solidity
function decimals() public pure override returns (uint8) {
    return 6;
}
```

### Funciones Heredadas de ERC20

- `balanceOf(address account)`: Obtener balance
- `transfer(address to, uint256 amount)`: Transferir tokens
- `approve(address spender, uint256 amount)`: Aprobar gasto
- `transferFrom(address from, address to, uint256 amount)`: Transferir desde cuenta aprobada
- `allowance(address owner, address spender)`: Ver aprobación

### Eventos

```solidity
event Transfer(address indexed from, address indexed to, uint256 value);
event Approval(address indexed owner, address indexed spender, uint256 value);
```

### Ejemplo de Uso

```javascript
const mockUSDC = await ethers.getContractAt("MockUSDC", mockUSDCAddress);

// Mintear 1000 mUSDC
await mockUSDC.mint(userAddress, ethers.parseUnits("1000", 6));

// Verificar balance
const balance = await mockUSDC.balanceOf(userAddress);
console.log(`Balance: ${ethers.formatUnits(balance, 6)} mUSDC`);

// Aprobar para bridge
await mockUSDC.approve(tokenHomeAddress, ethers.parseUnits("1000", 6));
```

---

## ERC20TokenHome

### Descripción

Contrato que gestiona tokens ERC20 en la cadena de origen. Bloquea tokens cuando se envían a otra cadena y los desbloquea cuando regresan.

### Información del Contrato

- **Red**: Variable (Fuji para mUSDC, Condor para wrapped tokens)
- **Tipo**: ICTT Bridge Home Contract
- **Repositorio**: [avalanche-interchain-token-transfer](https://github.com/ava-labs/avalanche-interchain-token-transfer)

### Constructor

```solidity
constructor(
    address teleporterRegistryAddress,
    address teleporterManager,
    address tokenAddress,
    uint8 tokenDecimals
)
```

**Parámetros**:
- `teleporterRegistryAddress`: Dirección del Teleporter Registry
- `teleporterManager`: Dirección del administrador
- `tokenAddress`: Dirección del token ERC20 a gestionar
- `tokenDecimals`: Número de decimales del token

### Funciones Principales

#### `send(SendTokensInput calldata input)` - External Payable

Envía tokens a través del bridge a otra cadena.

**Parámetros** (struct SendTokensInput):
```solidity
struct SendTokensInput {
    bytes32 destinationBlockchainID;
    address destinationTokenTransferrerAddress;
    address recipient;
    uint256 amount;
    uint256 primaryFee;
    uint256 secondaryFee;
    uint256 requiredGasLimit;
    address multiHopFallback;
}
```

**Ejemplo**:
```javascript
const tx = await tokenHome.send({
  destinationBlockchainID: "0x...",
  destinationTokenTransferrerAddress: tokenRemoteAddress,
  recipient: recipientAddress,
  amount: ethers.parseUnits("100", 6),
  primaryFee: 0,
  secondaryFee: 0,
  requiredGasLimit: 250000,
  multiHopFallback: recipientAddress
}, {
  value: ethers.parseEther("0.01") // Cross-chain fee
});
```

#### Registro de TokenRemote

**Nota**: En ICTT, los contratos TokenRemote se registran automáticamente llamando a `registerWithHome()` en el contrato TokenRemote, el cual envía un mensaje Teleporter al TokenHome para completar el registro.

No existe una función `registerRemoteToken()` en los contratos TokenHome.

#### `addCollateral(bytes32 remoteBlockchainID, uint256 amount)` - External

Añade colateral para respaldar tokens en otra cadena.

### Eventos

```solidity
event TokensSent(
    bytes32 indexed teleporterMessageID,
    address indexed sender,
    SendTokensInput input,
    uint256 amount
);

event TokensReceived(
    bytes32 indexed teleporterMessageID,
    bytes32 indexed sourceBlockchainID,
    address indexed recipient,
    uint256 amount
);

event RemoteTokenRegistered(
    bytes32 indexed remoteBlockchainID,
    address indexed remoteTokenAddress
);

event CollateralAdded(
    bytes32 indexed remoteBlockchainID,
    uint256 amount,
    uint256 remaining
);
```

---

## ERC20TokenRemote

### Descripción

Contrato que representa tokens wrapped en la cadena de destino. Mintea tokens cuando llegan de la cadena de origen y los quema cuando se envían de vuelta.

### Información del Contrato

- **Red**: Variable (Condor para mUSDC wrapped, Fuji para CONDOR wrapped)
- **Tipo**: ICTT Bridge Remote Contract

### Constructor

```solidity
constructor(
    address teleporterRegistryAddress,
    address teleporterManager,
    bytes32 sourceBlockchainID,
    address tokenHomeAddress,
    string memory tokenName,
    string memory tokenSymbol,
    uint8 tokenDecimals
)
```

**Parámetros**:
- `teleporterRegistryAddress`: Dirección del Teleporter Registry
- `teleporterManager`: Dirección del administrador
- `sourceBlockchainID`: Blockchain ID de la cadena origen
- `tokenHomeAddress`: Dirección del contrato Home en la cadena origen
- `tokenName`: Nombre del token wrapped
- `tokenSymbol`: Símbolo del token wrapped
- `tokenDecimals`: Decimales del token

### Funciones Principales

#### `send(SendTokensInput calldata input)` - External Payable

Envía tokens wrapped de vuelta a la cadena de origen.

**Mismo formato que ERC20TokenHome.send()**

#### `totalSupply()` - Public View

Retorna el total de tokens wrapped en circulación.

#### Funciones ERC20 Estándar

Como token ERC20, implementa todas las funciones estándar:
- `balanceOf(address account)`
- `transfer(address to, uint256 amount)`
- `approve(address spender, uint256 amount)`
- `transferFrom(address from, address to, uint256 amount)`

### Eventos

```solidity
event TokensSent(
    bytes32 indexed teleporterMessageID,
    address indexed sender,
    SendTokensInput input,
    uint256 amount
);

event TokensReceived(
    bytes32 indexed teleporterMessageID,
    bytes32 indexed sourceBlockchainID,
    address indexed recipient,
    uint256 amount
);
```

---

## NativeTokenHome

### Descripción

Contrato especial para gestionar tokens nativos (AVAX, CONDOR) en su cadena de origen. Bloquea el token nativo cuando se envía a otra cadena.

### Información del Contrato

- **Red**: Variable (Fuji para AVAX, Condor para CONDOR)
- **Tipo**: ICTT Bridge Native Home Contract

### Constructor

```solidity
constructor(
    address teleporterRegistryAddress,
    address teleporterManager
)
```

### Funciones Principales

#### `send(SendTokensInput calldata input)` - External Payable

Envía tokens nativos a través del bridge.

**Importante**: El `msg.value` debe incluir tanto el monto a transferir como el fee del mensaje.

**Ejemplo**:
```javascript
const amount = ethers.parseEther("1.0"); // 1 AVAX
const fee = ethers.parseEther("0.01");   // Cross-chain fee
const total = amount + fee;              // 1.01 AVAX

const tx = await nativeTokenHome.send({
  destinationBlockchainID: condorBlockchainID,
  destinationTokenTransferrerAddress: remoteAddress,
  recipient: recipientAddress,
  amount: amount,
  primaryFee: 0,
  secondaryFee: 0,
  requiredGasLimit: 250000,
  multiHopFallback: recipientAddress
}, {
  value: total
});
```

### Eventos

Mismos eventos que ERC20TokenHome.

---

## NativeTokenRemote

### Descripción

Contrato para recibir tokens nativos de vuelta en su cadena de origen después de haber sido wrapped.

### Información del Contrato

- **Red**: Variable (Fuji o Condor, según el token)
- **Tipo**: ICTT Bridge Native Remote Contract

### Funciones

Similar a ERC20TokenRemote pero para tokens nativos.

---

## Direcciones Desplegadas

### Fuji C-Chain

**Actualizar después del deployment**

```javascript
const FUJI_CONTRACTS = {
  // MockUSDC
  mockUSDC: "0x...",
  
  // USDC Bridge
  usdcHome: "0x...",
  
  // AVAX Native Bridge
  avaxNativeHome: "0x...",
  
  // Condor Wrapped (receive from Condor)
  condorWrappedRemote: "0x...",
  
  // Teleporter
  teleporterMessenger: "0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf",
  teleporterRegistry: "0x827364Da64e8f8466c23520d81731e94c8DDe510"
};
```

### Condor Chain

**Actualizar después del deployment**

```javascript
const CONDOR_CONTRACTS = {
  // USDC Bridge
  usdcRemote: "0x...",
  
  // Condor Native Bridge
  condorNativeHome: "0x...",
  
  // AVAX Wrapped (receive from Fuji)
  avaxWrappedRemote: "0x...",
  
  // Teleporter (actualizar con direcciones reales)
  teleporterMessenger: "0x...",
  teleporterRegistry: "0x..."
};
```

### Cargar desde deployments.json

```javascript
const fs = require('fs');
const deployments = JSON.parse(fs.readFileSync('./deployments.json', 'utf8'));

const mockUSDCAddress = deployments.fuji.mockUSDC.address;
const tokenHomeAddress = deployments.fuji.usdcHome.address;
const tokenRemoteAddress = deployments.condor.usdcRemote.address;
```

---

## ABIs

### MockUSDC ABI (Simplificado)

```json
[
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "inputs": [
      {"name": "to", "type": "address"},
      {"name": "amount", "type": "uint256"}
    ],
    "name": "mint",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "decimals",
    "outputs": [{"name": "", "type": "uint8"}],
    "stateMutability": "pure",
    "type": "function"
  },
  {
    "inputs": [{"name": "account", "type": "address"}],
    "name": "balanceOf",
    "outputs": [{"name": "", "type": "uint256"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {"name": "spender", "type": "address"},
      {"name": "amount", "type": "uint256"}
    ],
    "name": "approve",
    "outputs": [{"name": "", "type": "bool"}],
    "stateMutability": "nonpayable",
    "type": "function"
  }
]
```

### TokenHome/TokenRemote ABI (Interfaz Principal)

```json
[
  {
    "inputs": [
      {
        "components": [
          {"name": "destinationBlockchainID", "type": "bytes32"},
          {"name": "destinationTokenTransferrerAddress", "type": "address"},
          {"name": "recipient", "type": "address"},
          {"name": "amount", "type": "uint256"},
          {"name": "primaryFee", "type": "uint256"},
          {"name": "secondaryFee", "type": "uint256"},
          {"name": "requiredGasLimit", "type": "uint256"},
          {"name": "multiHopFallback", "type": "address"}
        ],
        "name": "input",
        "type": "tuple"
      }
    ],
    "name": "send",
    "outputs": [],
    "stateMutability": "payable",
    "type": "function"
  }
]
```

**Nota**: Para ABIs completas, consulta:
- `artifacts/contracts/MockUSDC.sol/MockUSDC.json`
- Repositorio oficial ICTT después de la compilación

---

## Eventos

### Eventos Importantes para Monitoring

#### TokensSent

Emitido cuando tokens se envían a través del bridge.

```solidity
event TokensSent(
    bytes32 indexed teleporterMessageID,
    address indexed sender,
    SendTokensInput input,
    uint256 amount
);
```

**Monitoreo**:
```javascript
tokenHome.on("TokensSent", (messageID, sender, input, amount) => {
  console.log(`Tokens sent: ${amount}`);
  console.log(`Message ID: ${messageID}`);
  console.log(`Recipient: ${input.recipient}`);
});
```

#### TokensReceived

Emitido cuando tokens son recibidos en la cadena de destino.

```solidity
event TokensReceived(
    bytes32 indexed teleporterMessageID,
    bytes32 indexed sourceBlockchainID,
    address indexed recipient,
    uint256 amount
);
```

**Monitoreo**:
```javascript
tokenRemote.on("TokensReceived", (messageID, sourceBlockchain, recipient, amount) => {
  console.log(`Tokens received: ${amount}`);
  console.log(`Recipient: ${recipient}`);
});
```

### Filtrar Eventos

```javascript
// Obtener eventos históricos
const filter = tokenHome.filters.TokensSent(null, userAddress);
const events = await tokenHome.queryFilter(filter, fromBlock, toBlock);

events.forEach(event => {
  console.log(`Transfer: ${event.args.amount} to ${event.args.input.recipient}`);
});
```

---

## Seguridad y Consideraciones

### Access Control

- **Owner/Admin**: Puede registrar remote tokens, pausar contratos
- **Users**: Pueden enviar tokens si el bridge está activo

### Reentrancy Protection

Los contratos ICTT oficiales implementan protección contra reentrancy usando OpenZeppelin's `ReentrancyGuard`.

### Pausable

Los contratos pueden ser pausados por el administrador en caso de emergencia.

### Rate Limiting

Algunos contratos pueden implementar rate limiting para prevenir abuse.

---

## Testing

### Test de Contratos con Hardhat

```javascript
// test/MockUSDC.test.js
const { expect } = require("chai");

describe("MockUSDC", function () {
  let mockUSDC;
  let owner, addr1, addr2;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    mockUSDC = await MockUSDC.deploy();
    await mockUSDC.waitForDeployment();
  });

  it("Should have 6 decimals", async function () {
    expect(await mockUSDC.decimals()).to.equal(6);
  });

  it("Should allow anyone to mint", async function () {
    const amount = ethers.parseUnits("1000", 6);
    await mockUSDC.mint(addr1.address, amount);
    expect(await mockUSDC.balanceOf(addr1.address)).to.equal(amount);
  });

  it("Should have correct name and symbol", async function () {
    expect(await mockUSDC.name()).to.equal("Mock USDC");
    expect(await mockUSDC.symbol()).to.equal("mUSDC");
  });
});
```

Ejecutar tests:
```bash
npx hardhat test
npx hardhat test test/MockUSDC.test.js --network hardhat
```

---

## Referencias

- [OpenZeppelin ERC20](https://docs.openzeppelin.com/contracts/4.x/erc20)
- [Avalanche ICTT GitHub](https://github.com/ava-labs/avalanche-interchain-token-transfer)
- [Teleporter Protocol](https://docs.avax.network/cross-chain/teleporter)
- [Ethers.js Documentation](https://docs.ethers.org/)

