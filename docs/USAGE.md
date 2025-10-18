# Guía de Uso del Sistema ICTT

Esta guía explica cómo usar el sistema ICTT para transferir tokens entre Condor Chain y Fuji C-Chain.

## Tabla de Contenidos

1. [Introducción](#introducción)
2. [Mintear Mock USDC](#mintear-mock-usdc)
3. [Transferir Tokens](#transferir-tokens)
4. [Ejemplos de Uso](#ejemplos-de-uso)
5. [Integración en Aplicaciones](#integración-en-aplicaciones)
6. [Fees y Tiempos](#fees-y-tiempos)
7. [Best Practices](#best-practices)

---

## Introducción

El sistema ICTT permite transferir 6 tipos de tokens entre Condor Chain y Fuji C-Chain:

1. **CONDOR nativo** (Condor → Fuji)
2. **Wrapped CONDOR** (Fuji → Condor)
3. **AVAX nativo** (Fuji → Condor)
4. **Wrapped AVAX** (Condor → Fuji)
5. **Mock USDC** (Fuji → Condor)
6. **Wrapped Mock USDC** (Condor → Fuji)

---

## Mintear Mock USDC

### Usando el Script

La forma más sencilla de mintear Mock USDC:

```bash
# Mintear 1000 mUSDC para ti mismo
AMOUNT=1000 npm run mint:usdc

# Mintear 5000 mUSDC para otra dirección
RECIPIENT=0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb AMOUNT=5000 npm run mint:usdc
```

### Usando Hardhat Console

```javascript
// Conectar a Fuji
npx hardhat console --network fuji

// Obtener contrato MockUSDC
> const mockUSDC = await ethers.getContractAt("MockUSDC", "0xYourMockUSDCAddress")

// Ejemplo: Mintear 1000 mUSDC (6 decimales)
> const amount = ethers.parseUnits("1000", 6) // 1000000000 base units
> const recipient = "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"
> const tx = await mockUSDC.mint(recipient, amount)
> await tx.wait()
console.log("✓ Minted 1000 mUSDC")
```

**Nota sobre Decimales**: Mock USDC usa 6 decimales:
- 1 mUSDC = 1,000,000 unidades base
- 100 mUSDC = 100,000,000 unidades base
- 1000 mUSDC = 1,000,000,000 unidades base

### Verificar Balance

```javascript
// Verificar tu balance de MockUSDC usando Hardhat console
npx hardhat console --network fuji

> const mockUSDC = await ethers.getContractAt("MockUSDC", "0xYourMockUSDCAddress")
> const [signer] = await ethers.getSigners()
> const balance = await mockUSDC.balanceOf(signer.address)
> ethers.formatUnits(balance, 6) // Convertir a formato legible
'1000.0'
```

---

## Transferir Tokens

### 1. Transferir Mock USDC: Fuji → Condor

#### Usando el Script

```bash
# Transferir 100 mUSDC para ti mismo
AMOUNT=100 npm run transfer:usdc-to-condor

# Transferir 250 mUSDC a otra dirección en Condor
AMOUNT=250 RECIPIENT=0x... npm run transfer:usdc-to-condor
```

#### Proceso Manual con Hardhat

**Paso 1: Aprobar TokenHome**

```javascript
// Usando Hardhat console
npx hardhat console --network fuji

> const mockUSDC = await ethers.getContractAt("MockUSDC", "0xYourMockUSDC")
> const tokenHomeAddress = "0xYourTokenHome"
> const amount = ethers.parseUnits("100", 6) // 100 mUSDC
> const tx = await mockUSDC.approve(tokenHomeAddress, amount)
> await tx.wait()
console.log("✓ Approved TokenHome")
```

**Paso 2: Enviar Tokens a través del Bridge**

```javascript
// Usando ethers.js
const tokenHome = await ethers.getContractAt("ERC20TokenHome", tokenHomeAddress);

const tx = await tokenHome.send({
  destinationBlockchainID: condorBlockchainID,
  destinationTokenTransferrerAddress: tokenRemoteAddress,
  recipient: recipientAddress,
  amount: amount,
  primaryFee: 0,
  secondaryFee: 0,
  requiredGasLimit: 250000,
  multiHopFallback: recipientAddress
}, {
  value: ethers.parseEther("0.01") // Fee para mensaje cross-chain
});

await tx.wait();
```

**Paso 3: Esperar Confirmación**

La transferencia tomará algunos minutos. Verifica en Condor:

```javascript
// Verificar balance de wrapped mUSDC en Condor
npx hardhat console --network condor

> const tokenRemote = await ethers.getContractAt("ERC20TokenRemote", "0xYourTokenRemote")
> const balance = await tokenRemote.balanceOf("0xRecipientAddress")
> ethers.formatUnits(balance, 6)
'100.0' // El balance aparecerá después de unos minutos
```

### 2. Retornar Wrapped Mock USDC: Condor → Fuji

#### Usando el Script

```bash
# Retornar 100 WmUSDC a Fuji
AMOUNT=100 npm run transfer:usdc-to-fuji

# Retornar a dirección específica
AMOUNT=50 RECIPIENT=0x... npm run transfer:usdc-to-fuji
```

#### Proceso Manual

```javascript
// Conectar a Condor
const provider = new ethers.JsonRpcProvider(condorRpcUrl);
const wallet = new ethers.Wallet(privateKey, provider);

// Get token remote contract
const tokenRemote = await ethers.getContractAt("ERC20TokenRemote", tokenRemoteAddress, wallet);

// Send back through bridge
const tx = await tokenRemote.send({
  destinationBlockchainID: fujiBlockchainID,
  destinationTokenTransferrerAddress: tokenHomeAddress,
  recipient: recipientAddress,
  amount: amount,
  primaryFee: 0,
  secondaryFee: 0,
  requiredGasLimit: 250000,
  multiHopFallback: recipientAddress
}, {
  value: ethers.parseEther("0.01")
});

await tx.wait();
```

### 3. Transferir AVAX Nativo: Fuji → Condor

```javascript
// Conectar a NativeTokenHome en Fuji
const nativeTokenHome = await ethers.getContractAt("NativeTokenHome", nativeTokenHomeAddress);

// Enviar AVAX nativo
const tx = await nativeTokenHome.send({
  destinationBlockchainID: condorBlockchainID,
  destinationTokenTransferrerAddress: avaxWrappedRemoteAddress,
  recipient: recipientAddress,
  amount: ethers.parseEther("1.0"), // 1 AVAX
  primaryFee: 0,
  secondaryFee: 0,
  requiredGasLimit: 250000,
  multiHopFallback: recipientAddress
}, {
  value: ethers.parseEther("1.01") // 1 AVAX + 0.01 fee
});

await tx.wait();
```

### 4. Transferir CONDOR Nativo: Condor → Fuji

```javascript
// Conectar a NativeTokenHome en Condor
const provider = new ethers.JsonRpcProvider(condorRpcUrl);
const wallet = new ethers.Wallet(privateKey, provider);

const nativeTokenHome = await ethers.getContractAt("NativeTokenHome", condorNativeHomeAddress, wallet);

// Enviar CONDOR nativo
const tx = await nativeTokenHome.send({
  destinationBlockchainID: fujiBlockchainID,
  destinationTokenTransferrerAddress: condorWrappedRemoteAddress,
  recipient: recipientAddress,
  amount: ethers.parseEther("100"), // 100 CONDOR
  primaryFee: 0,
  secondaryFee: 0,
  requiredGasLimit: 250000,
  multiHopFallback: recipientAddress
}, {
  value: ethers.parseEther("100.01") // 100 CONDOR + 0.01 fee
});

await tx.wait();
```

---

## Ejemplos de Uso

### Ejemplo 1: Script Completo de Transferencia

```javascript
// transfer-example.js
const hre = require("hardhat");

async function main() {
  // Configuración
  const tokenHomeAddress = "0x...";
  const tokenRemoteAddress = "0x...";
  const mockUSDCAddress = "0x...";
  const recipient = "0x...";
  const amount = ethers.parseUnits("100", 6); // 100 mUSDC

  // Obtener signer
  const [signer] = await hre.ethers.getSigners();

  // Obtener contratos
  const mockUSDC = await hre.ethers.getContractAt("MockUSDC", mockUSDCAddress);
  const tokenHome = await hre.ethers.getContractAt("ERC20TokenHome", tokenHomeAddress);

  // 1. Verificar balance
  const balance = await mockUSDC.balanceOf(signer.address);
  console.log(`Balance: ${ethers.formatUnits(balance, 6)} mUSDC`);

  // 2. Aprobar si es necesario
  const allowance = await mockUSDC.allowance(signer.address, tokenHomeAddress);
  if (allowance < amount) {
    console.log("Aprobando TokenHome...");
    const approveTx = await mockUSDC.approve(tokenHomeAddress, amount);
    await approveTx.wait();
    console.log("✅ Aprobación exitosa");
  }

  // 3. Enviar tokens
  console.log("Enviando tokens...");
  const tx = await tokenHome.send({
    destinationBlockchainID: "0x...", // Condor blockchain ID en hex
    destinationTokenTransferrerAddress: tokenRemoteAddress,
    recipient: recipient,
    amount: amount,
    primaryFee: 0,
    secondaryFee: 0,
    requiredGasLimit: 250000,
    multiHopFallback: recipient
  }, {
    value: ethers.parseEther("0.01")
  });

  const receipt = await tx.wait();
  console.log("✅ Transferencia exitosa!");
  console.log(`Hash: ${receipt.hash}`);
}

main().catch(console.error);
```

Ejecutar:
```bash
npx hardhat run transfer-example.js --network fuji
```

### Ejemplo 2: Verificar Estado de Transferencia

```javascript
// check-balance.js
const hre = require("hardhat");

async function checkBalances(address) {
  const mockUSDCAddress = "0xYourMockUSDC";
  const tokenRemoteAddress = "0xYourTokenRemote";
  
  // Balance en Fuji
  const fujiProvider = new hre.ethers.JsonRpcProvider("https://api.avax-test.network/ext/bc/C/rpc");
  const mockUSDC = await hre.ethers.getContractAt("MockUSDC", mockUSDCAddress, fujiProvider);
  const fujiBalance = await mockUSDC.balanceOf(address);
  console.log(`Fuji - MockUSDC: ${hre.ethers.formatUnits(fujiBalance, 6)} mUSDC`);

  // Balance en Condor
  const condorProvider = new hre.ethers.JsonRpcProvider("https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc");
  const wrappedUSDC = await hre.ethers.getContractAt("ERC20TokenRemote", tokenRemoteAddress, condorProvider);
  const condorBalance = await wrappedUSDC.balanceOf(address);
  console.log(`Condor - Wrapped mUSDC: ${hre.ethers.formatUnits(condorBalance, 6)} WmUSDC`);
}

checkBalances("0x...").catch(console.error);
```

```bash
# Ejecutar el script
npx hardhat run check-balance.js
```

---

## Integración en Aplicaciones

### Frontend con ethers.js

```javascript
import { ethers } from 'ethers';

// Conectar wallet del usuario
const provider = new ethers.BrowserProvider(window.ethereum);
await provider.send("eth_requestAccounts", []);
const signer = await provider.getSigner();

// Configurar contratos
const mockUSDC = new ethers.Contract(mockUSDCAddress, mockUSDCABI, signer);
const tokenHome = new ethers.Contract(tokenHomeAddress, tokenHomeABI, signer);

// Función para transferir
async function transferToCondor(amount, recipient) {
  try {
    // 1. Aprobar
    const approveTx = await mockUSDC.approve(tokenHomeAddress, amount);
    await approveTx.wait();
    
    // 2. Transferir
    const transferTx = await tokenHome.send({
      destinationBlockchainID: condorBlockchainID,
      destinationTokenTransferrerAddress: tokenRemoteAddress,
      recipient: recipient,
      amount: amount,
      primaryFee: 0,
      secondaryFee: 0,
      requiredGasLimit: 250000,
      multiHopFallback: recipient
    }, {
      value: ethers.parseEther("0.01")
    });
    
    const receipt = await transferTx.wait();
    return receipt.hash;
  } catch (error) {
    console.error("Transfer failed:", error);
    throw error;
  }
}

// Uso
const amount = ethers.parseUnits("100", 6); // 100 mUSDC
const recipient = "0x...";
const txHash = await transferToCondor(amount, recipient);
console.log(`Transfer successful: ${txHash}`);
```

### React Hook Example

```javascript
import { useState } from 'react';
import { ethers } from 'ethers';

function useBridge() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const transfer = async (amount, recipient, direction = 'toCondor') => {
    setLoading(true);
    setError(null);

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // Configurar según dirección
      const config = direction === 'toCondor' ? {
        network: 'fuji',
        tokenAddress: mockUSDCAddress,
        homeAddress: tokenHomeAddress,
        remoteAddress: tokenRemoteAddress,
        destinationBlockchainID: condorBlockchainID
      } : {
        network: 'condor',
        tokenAddress: tokenRemoteAddress,
        homeAddress: tokenRemoteAddress,
        remoteAddress: tokenHomeAddress,
        destinationBlockchainID: fujiBlockchainID
      };

      // Ejecutar transferencia
      const token = new ethers.Contract(config.tokenAddress, ERC20ABI, signer);
      const home = new ethers.Contract(config.homeAddress, HomeABI, signer);

      // Aprobar
      const approveTx = await token.approve(config.homeAddress, amount);
      await approveTx.wait();

      // Transferir
      const transferTx = await home.send({
        destinationBlockchainID: config.destinationBlockchainID,
        destinationTokenTransferrerAddress: config.remoteAddress,
        recipient: recipient,
        amount: amount,
        primaryFee: 0,
        secondaryFee: 0,
        requiredGasLimit: 250000,
        multiHopFallback: recipient
      }, {
        value: ethers.parseEther("0.01")
      });

      const receipt = await transferTx.wait();
      return receipt.hash;

    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { transfer, loading, error };
}

export default useBridge;
```

---

## Fees y Tiempos

### Fees

Cada transferencia cross-chain requiere:

1. **Gas Fee**: Para ejecutar la transacción en la red origen
   - Fuji: ~0.001-0.01 AVAX
   - Condor: Variable según configuración

2. **Cross-Chain Message Fee**: Para Teleporter
   - Típicamente ~0.01 AVAX o equivalente
   - Se paga en el token nativo de la red origen

3. **Fees Opcionales**:
   - `primaryFee`: Para incentivar relayers (opcional)
   - `secondaryFee`: Para fallback (opcional)

**Ejemplo de Costo Total**:
- Transferir 100 mUSDC de Fuji a Condor
- Gas: ~0.005 AVAX
- Message fee: 0.01 AVAX
- **Total: ~0.015 AVAX** ($0.50 USD aprox)

### Tiempos de Confirmación

- **Confirmación en Red Origen**: 2-5 segundos
- **Propagación Cross-Chain**: 30-120 segundos
- **Confirmación en Red Destino**: 2-5 segundos
- **Total Estimado**: **1-3 minutos**

**Factores que Afectan el Tiempo**:
- Congestión de red
- Número de validadores
- Configuración de Teleporter

---

## Best Practices

### Seguridad

1. **Verifica Direcciones**: Siempre verifica las direcciones de destino
2. **Montos Pequeños Primero**: Prueba con montos pequeños primero
3. **Allowance Limitado**: No aprobar más de lo necesario
4. **Fallback Address**: Siempre configura una dirección de fallback válida

### Performance

1. **Batch Transfers**: Si transferirás múltiples veces, considera batching
2. **Gas Optimization**: Usa el `requiredGasLimit` mínimo necesario
3. **Monitoreo**: Implementa monitoreo de eventos para tracking

### User Experience

1. **Feedback Visual**: Muestra el progreso de la transferencia
2. **Estimaciones**: Muestra estimaciones de tiempo y fees
3. **Confirmaciones**: Espera suficientes confirmaciones antes de mostrar éxito
4. **Error Handling**: Maneja errores gracefully con mensajes claros

### Ejemplo de Error Handling

```javascript
async function safeTransfer(amount, recipient) {
  try {
    // Validaciones
    if (!ethers.isAddress(recipient)) {
      throw new Error("Invalid recipient address");
    }

    if (amount <= 0) {
      throw new Error("Amount must be greater than 0");
    }

    // Verificar balance
    const balance = await token.balanceOf(signer.address);
    if (balance < amount) {
      throw new Error(`Insufficient balance. Have: ${balance}, Need: ${amount}`);
    }

    // Ejecutar transferencia
    const tx = await transfer(amount, recipient);
    return { success: true, hash: tx };

  } catch (error) {
    // Logging
    console.error("Transfer failed:", error);

    // User-friendly messages
    let message = "Transfer failed";
    if (error.code === "INSUFFICIENT_FUNDS") {
      message = "Insufficient funds for gas";
    } else if (error.code === "ACTION_REJECTED") {
      message = "Transaction was rejected";
    } else if (error.message.includes("balance")) {
      message = "Insufficient token balance";
    }

    return { success: false, error: message };
  }
}
```

---

## Próximos Pasos

- Ver [CONTRACTS.md](./CONTRACTS.md) para documentación técnica de los contratos
- Ver [DEPLOYMENT.md](./DEPLOYMENT.md) si necesitas redesplegar
- Ver [CONFIGURATION.md](./CONFIGURATION.md) para detalles de configuración

---

## Soporte

Si encuentras problemas:
1. Revisa la sección de [Troubleshooting en DEPLOYMENT.md](./DEPLOYMENT.md#troubleshooting)
2. Verifica los logs de transacciones en explorers
3. Consulta la documentación oficial de Avalanche

