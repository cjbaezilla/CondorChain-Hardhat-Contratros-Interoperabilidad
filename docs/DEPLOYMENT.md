# Guía de Deployment ICTT

Esta guía proporciona instrucciones detalladas paso a paso para desplegar el sistema completo de ICTT entre Condor Chain y Fuji C-Chain.

---

## ⚠️ Prerequisito Crítico: Teleporter

**ANTES DE CONTINUAR**: Teleporter **NO está desplegado** en Condor Chain y debe desplegarse primero.

### ¿Por qué es necesario?

ICTT depende completamente de Teleporter para la comunicación cross-chain. Sin Teleporter en Condor Chain, los puentes ICTT **NO FUNCIONARÁN**.

### Estado Actual

- ✅ **Fuji C-Chain**: Teleporter ya está desplegado (direcciones oficiales)
- ✅ **Condor Chain**: Teleporter desplegado - Dirección: `0x35d91EA1e070a710600057e58BFfab11d0eE4DcE`
- ✅ **Dispatch Testnet**: Teleporter desplegado - Dirección: `0xa802b4B10e4376A552113445A442cCA007b079F3`
- ✅ **Echo Testnet**: Teleporter desplegado - Dirección: `0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD`

### Opciones

1. **Opción Recomendada**: Contactar al administrador de Condor Chain
   - Pregunta si Teleporter ya está desplegado
   - Obtén las direcciones de TeleporterMessenger y TeleporterRegistry
   - Actualiza `scripts/utils/config.js` con las direcciones

2. **Opción Alternativa**: Desplegar Teleporter tú mismo
   - Sigue la guía: **[docs/TELEPORTER_DEPLOYMENT.md](TELEPORTER_DEPLOYMENT.md)**
   - Ejecuta: `npx hardhat run scripts/0_deploy_teleporter_condor.js --network condor`
   - Costo estimado: ~3-7 CONDOR tokens

### Verificar Estado

```javascript
// Verificar si Teleporter existe en Condor
npx hardhat console --network condor
> const code = await ethers.provider.getCode("0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf")
> if (code === "0x") {
    console.log("❌ Teleporter NO está desplegado - Ver docs/TELEPORTER_DEPLOYMENT.md")
  } else {
    console.log("✅ Teleporter está desplegado")
  }
```

### Continuar Solo Después

Una vez que Teleporter esté desplegado en TODAS las redes que vayas a usar:
1. ✅ Actualiza `scripts/utils/config.js` con las direcciones correctas de cada red
2. ✅ Verifica configuración de Chain IDs y Blockchain IDs
3. ✅ Continúa con el resto de esta guía

**Redes requeridas**:
- Condor: Siempre (home chain para CONDOR token)
- Fuji: Siempre (home chain para MockUSDC)
- Dispatch: Opcional (si quieres soporte multi-chain)
- Echo: Opcional (si quieres soporte multi-chain)

---

## Tabla de Contenidos

1. [⚠️ Prerequisito Crítico: Teleporter](#prerequisito-crítico-teleporter)
2. [Prerequisitos](#prerequisitos)
3. [Configuración Inicial](#configuración-inicial)
4. [Deployment con Scripts Automatizados](#deployment-con-scripts-automatizados)
5. [Deployment Manual Detallado](#deployment-manual-detallado)
6. [Verificación del Deployment](#verificación-del-deployment)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisitos

### 1. Software Requerido

- **Node.js**: v16.0.0 o superior
- **npm**: v7.0.0 o superior
- **Git**: Para clonar el repositorio

Verifica las versiones instaladas:

```bash
node --version
npm --version
git --version
```

### 2. Fondos en Testnet

Necesitarás tokens nativos en ambas redes para pagar fees de gas:

#### Obtener AVAX en Fuji C-Chain

1. Visita el [Avalanche Faucet](https://faucet.avax.network/)
2. Selecciona "Fuji (C-Chain)"
3. Ingresa tu dirección
4. Solicita tokens (recibirás ~2 AVAX)

**Nota**: Puedes usar el faucet cada 24 horas.

#### Obtener tokens en Condor Chain

Contacta al administrador de Condor Chain para obtener tokens nativos de prueba.

### 3. Wallet y Clave Privada

Genera una nueva wallet para desarrollo (NUNCA uses tu wallet principal):

```bash
# Usando Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# O usando ethers.js
npx hardhat console
> ethers.Wallet.createRandom().privateKey
```

**⚠️ IMPORTANTE**: Guarda la clave privada de forma segura. Esta wallet se usará para todos los deployments.

---

## Configuración Inicial

### 1. Clonar el Repositorio

```bash
git clone <repository-url>
cd condor_bridge_hardhat
```

### 2. Instalar Dependencias

```bash
npm install
```

**Nota**: Si hay error con `@avalabs/avalanche-interchain-token-transfer`, necesitarás obtener los contratos ICTT oficiales:

```bash
# Opción 1: Clonar el repositorio oficial
git clone https://github.com/ava-labs/avalanche-interchain-token-transfer.git
cd avalanche-interchain-token-transfer/contracts
npm install

# Opción 2: Usar el paquete npm si está disponible
npm install @avalabs/avalanche-interchain-token-transfer
```

### 3. Configurar Variables de Entorno

Copia el archivo de ejemplo y edita con tus valores:

```bash
cp .env.example .env
```

Edita `.env` y añade tu clave privada:

```env
PRIVATE_KEY=tu_clave_privada_sin_0x
```

**⚠️ SEGURIDAD**: 
- Nunca compartas tu `.env`
- Asegúrate que `.env` esté en `.gitignore`
- Usa una wallet separada para testnet

### 4. Verificar Configuración de Redes

Verifica que `hardhat.config.js` tenga las configuraciones correctas:

```javascript
networks: {
  condor: {
    url: "https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc",
    chainId: 26530,
    accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
  },
  fuji: {
    url: "https://api.avax-test.network/ext/bc/C/rpc",
    chainId: 43113,
    accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
  }
}
```

### 5. Verificar Balance

```bash
# Verificar balance en Fuji usando Hardhat console
npx hardhat console --network fuji
> const balance = await ethers.provider.getBalance("0xTU_ADDRESS")
> ethers.formatEther(balance)

# O crear un script rápido
node -e "
const ethers = require('ethers');
const provider = new ethers.JsonRpcProvider('https://api.avax-test.network/ext/bc/C/rpc');
provider.getBalance('0xTU_ADDRESS').then(b => console.log(ethers.formatEther(b)));
"
```

---

## Deployment con Scripts Automatizados

### Opción 1: Deployment Completo (Un Solo Comando)

```bash
npm run deploy:all
```

Este comando ejecuta todos los scripts de deployment en orden:
1. MockUSDC en Fuji
2. USDC Bridge (Fuji ↔ Condor)
3. Condor Native Bridge
4. AVAX Native Bridge
5. Condor Wrapped Bridge (retorno)
6. AVAX Wrapped Bridge (retorno)

### Opción 2: Deployment Por Pasos

#### Paso 1: Desplegar MockUSDC

```bash
npm run deploy:usdc
```

Esto desplegará el token MockUSDC en Fuji C-Chain. Anota la dirección del contrato.

#### Paso 2: Desplegar USDC Bridge

```bash
npm run deploy:usdc-bridge
```

Despliega:
- `ERC20TokenHome` en Fuji
- `ERC20TokenRemote` en Condor

#### Paso 3: Desplegar Condor Native Bridge

```bash
npm run deploy:condor-bridge
```

Despliega:
- `NativeTokenHome` en Condor
- `ERC20TokenRemote` en Fuji (wrapped CONDOR)

#### Paso 4: Desplegar AVAX Native Bridge

```bash
npm run deploy:avax-bridge
```

Despliega:
- `NativeTokenHome` en Fuji
- `ERC20TokenRemote` en Condor (wrapped AVAX)

#### Paso 5 y 6: Desplegar Bridges de Retorno

```bash
npm run deploy:condor-wrapped
npm run deploy:avax-wrapped
```

---

## Deployment Manual Detallado

### Paso 1: Compilar Contratos

```bash
npx hardhat compile
```

Verifica que la compilación sea exitosa sin errores.

### Paso 2: Desplegar MockUSDC en Fuji

```bash
npx hardhat run scripts/1_deploy_mock_usdc.js --network fuji
```

**Resultado Esperado**:
```
🚀 Starting MockUSDC Deployment on Fuji C-Chain...
Deployer address: 0x...
Deployer balance: 2.0 AVAX

📄 Deploying MockUSDC contract...
============================================================
📄 MockUSDC Deployed
============================================================
Address: 0xABCD1234...
Transaction: 0x...
============================================================

Token Information:
  Name: Mock USDC
  Symbol: mUSDC
  Decimals: 6
  Total Supply: 0

✅ MockUSDC deployment completed successfully!
```

**Anota la dirección**: La necesitarás para los siguientes pasos.

### Paso 3: Obtener Contratos ICTT

Los scripts incluyen código placeholder. Para completar el deployment, necesitas:

#### A. Clonar el Repositorio Oficial

```bash
cd ..
git clone https://github.com/ava-labs/avalanche-interchain-token-transfer.git
cd avalanche-interchain-token-transfer
```

#### B. Compilar Contratos ICTT

```bash
npm install
npx hardhat compile
```

#### C. Copiar ABIs y Contratos

Copia los contratos compilados a tu proyecto:

```bash
cp -r contracts/* ../condor_bridge_hardhat/contracts/ictt/
cp -r artifacts/* ../condor_bridge_hardhat/artifacts/
```

### Paso 4: Desplegar TeleporterRegistry en Todas las Redes

⚠️ **ACTUALIZACIÓN IMPORTANTE**: Se descubrió que las direcciones oficiales del TeleporterRegistry no están disponibles o no contienen código en varias redes, incluyendo Fuji. Por ello, se han creado scripts para desplegar TeleporterRegistry en cada red.

**Problemas Resueltos**:
1. **TeleporterRegistry en Fuji**: La dirección `0x827364Da64e8f8466c23520d81731e94c8DDe510` no contenía código desplegado
2. **Conversión de Blockchain IDs**: Los contratos requieren blockchain IDs en formato bytes32 (hex), pero Avalanche los proporciona en formato CB58
3. **Gas Price**: Las subnets custom (Condor, Dispatch, Echo) requieren un mínimo de 25 gwei

**Scripts de Deployment Disponibles**:

```bash
# Desplegar TeleporterRegistry en Fuji C-Chain
npm run deploy:teleporter-fuji

# Desplegar TeleporterRegistry en Dispatch Testnet  
npm run deploy:teleporter-dispatch

# Desplegar TeleporterRegistry en Echo Testnet
npm run deploy:teleporter-echo

# Desplegar TeleporterRegistry en Condor Chain
npm run deploy:teleporter
```

**Ejemplo de Deployment**:

```bash
# 1. Desplegar en Fuji
npm run deploy:teleporter-fuji

# Output:
# ✅ TeleporterMessenger desplegado: 0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c
# ✅ TeleporterRegistry desplegado: 0x454cc81eC679973965D6497410aF3239dEdEA506
```

### Paso 5: Actualizar Direcciones de Teleporter

Después de desplegar, edita `scripts/utils/config.js` con las direcciones reales:

```javascript
const NETWORKS = {
  condor: {
    teleporterMessenger: "0x35d91EA1e070a710600057e58BFfab11d0eE4DcE",
    teleporterRegistry: "0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD",
  },
  fuji: {
    teleporterMessenger: "0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c",
    teleporterRegistry: "0x454cc81eC679973965D6497410aF3239dEdEA506",
  },
  dispatch: {
    teleporterMessenger: "0x...", // Dirección del deployment
    teleporterRegistry: "0x...",
  },
  echo: {
    teleporterMessenger: "0x...", // Dirección del deployment
    teleporterRegistry: "0x...",
  }
};
```

**Nuevas Funciones de Utilidad**:

El archivo `scripts/utils/config.js` ahora incluye:

- `cb58ToHex(cb58String)`: Convierte blockchain IDs de CB58 a bytes32 hex
- Gas price mínimo de 25 gwei para todas las redes
- Validación mejorada de parámetros de constructor

### Paso 6: Desplegar ERC20TokenHome en Fuji

Descomenta el código en `scripts/2_deploy_usdc_bridge.js` y ejecuta:

```bash
npx hardhat run scripts/2_deploy_usdc_bridge.js --network fuji
```

**Parámetros del Contrato**:
```solidity
ERC20TokenHome(
  teleporterRegistryAddress,  // 0x827364Da64e8f8466c23520d81731e94c8DDe510
  ownerAddress,               // Tu dirección
  tokenAddress,               // Dirección de MockUSDC
  decimals                    // 6 (para MockUSDC)
)
```

### Paso 7: Desplegar ERC20TokenRemote en Condor

```bash
npx hardhat run scripts/2_deploy_usdc_bridge.js --network condor
```

**Parámetros del Contrato**:
```solidity
ERC20TokenRemote(
  teleporterRegistryAddress,    // Dirección en Condor
  ownerAddress,                 // Tu dirección
  sourceBlockchainID,           // "yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp"
  tokenHomeAddress,             // Dirección de ERC20TokenHome en Fuji
  tokenName,                    // "Wrapped Mock USDC"
  tokenSymbol,                  // "WmUSDC"
  tokenDecimals                 // 6
)
```

### Paso 7: Registrar Remote Token con Home

En Fuji, registra el contrato Remote:

```javascript
// Crear script: scripts/register_remote.js
const hre = require("hardhat");

async function main() {
  const tokenRemoteAddress = "0xYOUR_TOKEN_REMOTE_ADDRESS";
  
  const [signer] = await hre.ethers.getSigners();
  const tokenRemote = await hre.ethers.getContractAt("ERC20TokenRemote", tokenRemoteAddress, signer);
  
  // Registrar el TokenRemote con el TokenHome (via Teleporter)
  const feeInfo = {
    feeTokenAddress: hre.ethers.ZeroAddress,
    amount: 0
  };
  
  const tx = await tokenRemote.registerWithHome(feeInfo);
  
  await tx.wait();
  console.log("Remote token registration initiated via Teleporter!");
}

main().catch(console.error);
```

```bash
# Ejecutar el script
npx hardhat run scripts/register_remote.js --network fuji
```

**Convertir Blockchain ID a hex**:
```javascript
// Usar avalanche.js para convertir CB58 a hex
const avalanche = require("avalanche");
const bintools = avalanche.BinTools.getInstance();

const blockchainIdCB58 = "is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz";
const blockchainIdBuf = bintools.cb58Decode(blockchainIdCB58);
const blockchainIdHex = "0x" + blockchainIdBuf.toString("hex");
console.log(blockchainIdHex);
```

### Paso 8: Añadir Collateral Inicial

Mintea y deposita MockUSDC como collateral:

```javascript
// Crear script: scripts/add_collateral.js
const hre = require("hardhat");

async function main() {
  const mockUSDCAddress = "0xYOUR_MOCKUSDC_ADDRESS";
  const tokenHomeAddress = "0xYOUR_TOKEN_HOME_ADDRESS";
  const collateralAmount = hre.ethers.parseUnits("10000", 6); // 10,000 mUSDC
  
  const [signer] = await hre.ethers.getSigners();
  
  // 1. Mintear mUSDC
  const mockUSDC = await hre.ethers.getContractAt("MockUSDC", mockUSDCAddress, signer);
  let tx = await mockUSDC.mint(signer.address, collateralAmount);
  await tx.wait();
  console.log("✓ Minted 10,000 mUSDC");
  
  // 2. Aprobar TokenHome
  tx = await mockUSDC.approve(tokenHomeAddress, collateralAmount);
  await tx.wait();
  console.log("✓ Approved TokenHome");
  
  // 3. Añadir collateral (si la función existe en tu versión de ICTT)
  // const tokenHome = await hre.ethers.getContractAt("ERC20TokenHome", tokenHomeAddress, signer);
  // tx = await tokenHome.addCollateral(condorBlockchainId, collateralAmount);
  // await tx.wait();
  // console.log("✓ Added collateral");
}

main().catch(console.error);
```

```bash
# Ejecutar el script
npx hardhat run scripts/add_collateral.js --network fuji
```

### Paso 9: Repetir para Otros Bridges

Repite los pasos 5-8 para cada puente:
- Condor Native Bridge (scripts 3)
- AVAX Native Bridge (scripts 4)
- Bridges de retorno (scripts 5 y 6)

---

## Verificación del Deployment

### 1. Verificar MockUSDC

```javascript
// Usando Hardhat console
npx hardhat console --network fuji

// Verificar propiedades del token
> const mockUSDC = await ethers.getContractAt("MockUSDC", "0xYOUR_MOCKUSDC_ADDRESS")
> await mockUSDC.name()
'Mock USDC'
> await mockUSDC.symbol()
'mUSDC'
> await mockUSDC.decimals()
6

// Mintear tokens de prueba
> const [signer] = await ethers.getSigners()
> const tx = await mockUSDC.mint(signer.address, ethers.parseUnits("1000", 6))
> await tx.wait()

// Verificar balance
> const balance = await mockUSDC.balanceOf(signer.address)
> ethers.formatUnits(balance, 6)
'1000.0'
```

### 2. Verificar Contratos ICTT

```javascript
// Verificar TokenHome en Fuji
npx hardhat console --network fuji
> const tokenHome = await ethers.getContractAt("ERC20TokenHome", "0xYOUR_TOKEN_HOME")
> await tokenHome.tokenAddress()

// Verificar TokenRemote en Condor
npx hardhat console --network condor
> const tokenRemote = await ethers.getContractAt("ERC20TokenRemote", "0xYOUR_TOKEN_REMOTE")
> await tokenRemote.tokenHomeAddress()
```

### 3. Revisar deployments.json

Verifica que todas las direcciones estén guardadas:

```bash
cat deployments.json
```

Deberías ver algo como:

```json
{
  "fuji": {
    "mockUSDC": {
      "address": "0x...",
      "timestamp": "2024-01-01T00:00:00.000Z"
    },
    "usdcHome": {
      "address": "0x...",
      "timestamp": "2024-01-01T00:00:00.000Z"
    }
  },
  "condor": {
    "usdcRemote": {
      "address": "0x...",
      "timestamp": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

---

## Troubleshooting

### Error: "Insufficient funds"

**Problema**: No tienes suficiente gas en la red.

**Solución**:
```bash
# Verifica tu balance usando Hardhat
npx hardhat console --network fuji
> const balance = await ethers.provider.getBalance("0xTU_ADDRESS")
> ethers.formatEther(balance)

# Si es Fuji, usa el faucet: https://faucet.avax.network/
# Si es Condor, contacta al administrador
```

### Error: "Nonce too high"

**Problema**: La transacción tiene un nonce incorrecto.

**Solución**:
```bash
# Reinicia Hardhat
rm -rf cache artifacts
npx hardhat clean
npx hardhat compile
```

### Error: "Contract not found"

**Problema**: Los contratos ICTT no están disponibles.

**Solución**:
1. Verifica que clonaste el repositorio ICTT oficial
2. Compila los contratos ICTT
3. Copia los artifacts a tu proyecto

### Error: "Teleporter not found"

**Problema**: Teleporter Messenger no está desplegado en Condor.

**Solución**:
1. Contacta al administrador de Condor Chain
2. O despliega Teleporter usando las instrucciones oficiales de Avalanche

### Error: "Transaction reverted"

**Problema**: La transacción falló durante la ejecución.

**Solución**:
```javascript
// Usar Hardhat para debug
npx hardhat console --network fuji

// Intentar la transacción y capturar el error
> try {
    const tx = await contract.someFunction(...args);
    await tx.wait();
  } catch (error) {
    console.log(error.message);
    // Revisa el error detallado
  }

// Para ver eventos pasados
> const filter = contract.filters.EventName()
> const events = await contract.queryFilter(filter, fromBlock, toBlock)
> console.log(events)
```

### Verificar Estado de Teleporter

```javascript
// Verificar versión usando Hardhat console
npx hardhat console --network fuji
> const teleporter = await ethers.getContractAt(
    "ITeleporterMessenger",
    "0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf"
  )
> await teleporter.latestVersion()
```

---

## Recursos Adicionales

- [Avalanche ICTT GitHub](https://github.com/ava-labs/avalanche-interchain-token-transfer)
- [Teleporter Documentation](https://docs.avax.network/cross-chain/teleporter)
- [Builders Hub Examples](https://github.com/ava-labs/builders-hub)
- [Avalanche Forum](https://forum.avax.network/)

---

## Siguiente Paso

Una vez completado el deployment, consulta [USAGE.md](./USAGE.md) para aprender a usar los puentes y transferir tokens.

