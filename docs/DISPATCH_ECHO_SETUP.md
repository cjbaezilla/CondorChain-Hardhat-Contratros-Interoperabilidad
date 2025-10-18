# Setup de Dispatch y Echo Networks

Guía específica para agregar soporte de Dispatch y Echo al sistema ICTT existente.

---

## 📋 Overview

Esta guía asume que ya tienes:
- ✅ MockUSDC desplegado en Fuji
- ✅ CONDOR native token en Condor Chain
- ✅ Puentes básicos Fuji ↔ Condor funcionando

Ahora extenderemos el sistema para soportar **Dispatch** y **Echo**.

---

## ⚠️ Prerequisitos

### 1. Verificar Información de Redes

Antes de comenzar, necesitas obtener de los administradores:

#### Dispatch Network
```
✓ RPC URL correcto
✓ Chain ID
✓ Blockchain ID (CB58 y hex)
✓ ¿Teleporter desplegado? (direcciones)
✓ Tokens nativos para gas
```

#### Echo Network
```
✓ RPC URL correcto
✓ Chain ID
✓ Blockchain ID (CB58 y hex)
✓ ¿Teleporter desplegado? (direcciones)
✓ Tokens nativos para gas
```

### 2. Actualizar Configuración

Edita `scripts/utils/config.js` con la información real:

```javascript
dispatch: {
  name: "Dispatch Testnet",
  chainId: 779672, // Verificar
  rpcUrl: "ACTUAL_RPC_URL_HERE",
  blockchainId: "ACTUAL_BLOCKCHAIN_ID_HERE",
  teleporterMessenger: "ACTUAL_TELEPORTER_ADDRESS",
  teleporterRegistry: "ACTUAL_REGISTRY_ADDRESS",
},
echo: {
  name: "Echo Testnet",
  chainId: 1297, // Verificar
  rpcUrl: "ACTUAL_RPC_URL_HERE",
  blockchainId: "ACTUAL_BLOCKCHAIN_ID_HERE",
  teleporterMessenger: "ACTUAL_TELEPORTER_ADDRESS",
  teleporterRegistry: "ACTUAL_REGISTRY_ADDRESS",
}
```

### 3. Obtener Fondos

```bash
# Dispatch
Necesario: ~15-20 tokens nativos
Para: Deploy contratos + testing

# Echo  
Necesario: ~15-20 tokens nativos
Para: Deploy contratos + testing
```

---

## 🚀 Deployment Paso a Paso

### Fase 1: Teleporter (Si es necesario)

#### Verificar si Teleporter existe

```javascript
// Dispatch
npx hardhat console --network dispatch
> const code = await ethers.provider.getCode("0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf")
> code !== "0x"

// Echo
npx hardhat console --network echo
> const code = await ethers.provider.getCode("0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf")
> code !== "0x"
```

#### Desplegar Teleporter si es necesario

```bash
# Dispatch
npx hardhat run scripts/0_deploy_teleporter_condor.js --network dispatch

# Echo
npx hardhat run scripts/0_deploy_teleporter_condor.js --network echo
```

**Nota**: El script está diseñado para Condor pero funciona en cualquier red compatible.

### Fase 2: Desplegar CONDOR Token Bridges

#### CONDOR → Dispatch

```bash
# Crear script: scripts/7_deploy_condor_dispatch_bridge.js
```

```javascript
const hre = require("hardhat");
const { NETWORKS, getDeployment, updateDeployment } = require("./utils/config");

async function main() {
  console.log("\n🌉 Deploying CONDOR → Dispatch Bridge...\n");

  const condorNativeHomeAddress = getDeployment("condorNativeHome", "condor");
  
  if (!condorNativeHomeAddress) {
    throw new Error("Deploy Condor NativeTokenHome first (script 3)");
  }

  // Deploy ERC20TokenRemote on Dispatch
  const dispatchProvider = new hre.ethers.JsonRpcProvider(NETWORKS.dispatch.rpcUrl);
  const dispatchWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, dispatchProvider);

  console.log("Deploying ERC20TokenRemote on Dispatch...");
  
  /* Uncomment when ICTT contracts are available:
  const TokenRemote = await hre.ethers.getContractFactory("ERC20TokenRemote", dispatchWallet);
  const tokenRemote = await TokenRemote.deploy(
    NETWORKS.dispatch.teleporterRegistry,
    dispatchWallet.address,
    NETWORKS.condor.blockchainId,
    condorNativeHomeAddress,
    "Wrapped Condor",
    "WCONDOR",
    18
  );
  
  await tokenRemote.waitForDeployment();
  const tokenRemoteAddress = await tokenRemote.getAddress();
  
  console.log("✅ Deployed:", tokenRemoteAddress);
  
  updateDeployment("condorRemoteDispatch", tokenRemoteAddress, "dispatch", {
    homeChain: "condor",
    homeAddress: condorNativeHomeAddress
  });
  
  // Register with Condor NativeTokenHome
  const condorProvider = new hre.ethers.JsonRpcProvider(NETWORKS.condor.rpcUrl);
  const condorWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, condorProvider);
  const tokenRemote = await hre.ethers.getContractAt(
    "ERC20TokenRemote",
    tokenRemoteAddress,
    dispatchWallet
  );
  
  const feeInfo = {
    feeTokenAddress: hre.ethers.ZeroAddress,
    amount: 0
  };
  
  const tx = await tokenRemote.registerWithHome(feeInfo);
  await tx.wait();
  
  console.log("✅ Bridge registration initiated via Teleporter!");
  */
  
  console.log("\n📚 Complete the setup:");
  console.log("   1. Uncomment deployment code");
  console.log("   2. Update Dispatch configuration");
  console.log("   3. Re-run this script\n");
}

main().catch(console.error);
```

#### CONDOR → Echo

Similar al script anterior, pero para Echo network.

### Fase 3: Desplegar MockUSDC Bridges

#### MockUSDC → Dispatch

```bash
# Crear script: scripts/8_deploy_usdc_dispatch_bridge.js
```

```javascript
const hre = require("hardhat");
const { NETWORKS, getDeployment, updateDeployment } = require("./utils/config");

async function main() {
  console.log("\n🌉 Deploying MockUSDC → Dispatch Bridge...\n");

  const mockUSDCAddress = getDeployment("mockUSDC", "fuji");
  const usdcHomeAddress = getDeployment("usdcHome", "fuji");
  
  if (!usdcHomeAddress) {
    throw new Error("Deploy USDC Home first (script 2)");
  }

  // Deploy ERC20TokenRemote on Dispatch
  const dispatchProvider = new hre.ethers.JsonRpcProvider(NETWORKS.dispatch.rpcUrl);
  const dispatchWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, dispatchProvider);

  console.log("Deploying ERC20TokenRemote on Dispatch...");
  
  /* Uncomment when ICTT contracts are available:
  const TokenRemote = await hre.ethers.getContractFactory("ERC20TokenRemote", dispatchWallet);
  const tokenRemote = await TokenRemote.deploy(
    NETWORKS.dispatch.teleporterRegistry,
    dispatchWallet.address,
    NETWORKS.fuji.blockchainId,
    usdcHomeAddress,
    "Wrapped Mock USDC",
    "WmUSDC",
    6 // Same decimals as MockUSDC
  );
  
  await tokenRemote.waitForDeployment();
  const tokenRemoteAddress = await tokenRemote.getAddress();
  
  console.log("✅ Deployed:", tokenRemoteAddress);
  
  updateDeployment("usdcRemoteDispatch", tokenRemoteAddress, "dispatch", {
    homeChain: "fuji",
    homeAddress: usdcHomeAddress
  });
  
  // Register with Fuji TokenHome
  const fujiProvider = new hre.ethers.JsonRpcProvider(NETWORKS.fuji.rpcUrl);
  const fujiWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, fujiProvider);
  const tokenRemote = await hre.ethers.getContractAt(
    "ERC20TokenRemote",
    tokenRemoteAddress,
    dispatchWallet
  );
  
  const feeInfo = {
    feeTokenAddress: hre.ethers.ZeroAddress,
    amount: 0
  };
  
  const tx = await tokenRemote.registerWithHome(feeInfo);
  await tx.wait();
  
  console.log("✅ Bridge registration initiated via Teleporter!");
  */
  
  console.log("\n📚 Complete the setup:");
  console.log("   1. Uncomment deployment code");
  console.log("   2. Update Dispatch configuration");
  console.log("   3. Re-run this script\n");
}

main().catch(console.error);
```

#### MockUSDC → Echo

Similar al script anterior, pero para Echo network.

---

## 🧪 Testing Multi-Chain

### Test 1: CONDOR Round-Trip

```
Condor → Dispatch → Condor (vía Fuji si es necesario)
```

```javascript
// 1. Transfer de Condor a Dispatch
npx hardhat console --network condor
> const nativeHome = await ethers.getContractAt("NativeTokenHome", "0x...")
> await nativeHome.send({
    destinationBlockchainID: NETWORKS.dispatch.blockchainId,
    // ...
  }, { value: ethers.parseEther("1.01") })

// 2. Verificar en Dispatch (esperar ~2 min)
npx hardhat console --network dispatch
> const remote = await ethers.getContractAt("ERC20TokenRemote", "0x...")
> await remote.balanceOf("0xRecipient")

// 3. Retornar a Condor
> await remote.send({
    destinationBlockchainID: NETWORKS.condor.blockchainId,
    // ...
  }, { value: ethers.parseEther("0.01") })
```

### Test 2: MockUSDC Distribution

```
Fuji → Condor
Fuji → Dispatch  
Fuji → Echo
```

```javascript
// Distribuir 100 mUSDC a cada red
const amount = ethers.parseUnits("100", 6);

// A Condor
await usdcHome.send({ /* to Condor */ }, { value: ethers.parseEther("0.01") });

// A Dispatch
await usdcHome.send({ /* to Dispatch */ }, { value: ethers.parseEther("0.01") });

// A Echo
await usdcHome.send({ /* to Echo */ }, { value: ethers.parseEther("0.01") });
```

---

## 📊 Tabla de Contratos

Después del deployment completo:

| Token | Home | Remote 1 | Remote 2 | Remote 3 |
|-------|------|----------|----------|----------|
| **CONDOR** | Condor (Native) | Fuji (Wrapped) | Dispatch (Wrapped) | Echo (Wrapped) |
| **MockUSDC** | Fuji (ERC20) | Condor (Wrapped) | Dispatch (Wrapped) | Echo (Wrapped) |

---

## 💡 Tips

### Collateral para MockUSDC

Con más redes, necesitarás más collateral:

```javascript
// Calcular collateral necesario
const condorSupply = await tokenRemote1.totalSupply();
const dispatchSupply = await tokenRemote2.totalSupply();
const echoSupply = await tokenRemote3.totalSupply();

const totalWrapped = condorSupply + dispatchSupply + echoSupply;
const recommendedCollateral = totalWrapped * 1.5n;

console.log(`Collateral recomendado: ${ethers.formatUnits(recommendedCollateral, 6)} mUSDC`);
```

### Monitoring Multi-Chain

```javascript
// Script para verificar balances en todas las redes
async function checkAllBalances(address) {
  const networks = ['fuji', 'condor', 'dispatch', 'echo'];
  
  for (const network of networks) {
    const provider = new ethers.JsonRpcProvider(NETWORKS[network].rpcUrl);
    const balance = await provider.getBalance(address);
    console.log(`${network}: ${ethers.formatEther(balance)}`);
  }
}
```

---

## 🔄 Flujos Comunes

### Flujo 1: Arbitraje Multi-Chain

```
1. Comprar CONDOR barato en Dispatch
2. Bridge a Fuji
3. Vender caro en Fuji  
4. Convertir a mUSDC
5. Distribuir mUSDC a otras redes
```

### Flujo 2: Liquidez Distribuida

```
1. Mint 10,000 mUSDC en Fuji
2. Distribuir:
   - 3,000 a Condor
   - 3,000 a Dispatch
   - 3,000 a Echo
   - 1,000 en Fuji
3. Proveer liquidez en cada red
```

---

## 📚 Próximos Pasos

Después de configurar Dispatch y Echo:

1. **Test básico**: Transferir pequeñas cantidades
2. **Monitor**: Usar `check_collateral.js`
3. **Document**: Actualizar `deployments.json`
4. **Scale**: Incrementar collateral según uso

---

## Referencias

- [MULTI_CHAIN_ARCHITECTURE.md](MULTI_CHAIN_ARCHITECTURE.md) - Arquitectura completa
- [CONFIGURATION.md](CONFIGURATION.md) - Configuración de redes
- [DEPLOYMENT.md](DEPLOYMENT.md) - Guía general de deployment

