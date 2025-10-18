# Financiación y Costos de Gas en ICTT

## ¿Qué Contratos Necesitan Fondos?

Esta guía explica qué contratos necesitan fondos (collateral vs gas) y quién paga los costos de las operaciones.

---

## ⚠️ ACLARACIÓN IMPORTANTE: Gas vs Collateral

Hay dos tipos de "fondos" en ICTT:

1. **Collateral**: Tokens bloqueados en contratos para respaldar wrapped tokens
2. **Gas**: Tokens nativos para pagar las transacciones en cada red

**Regla General**: 
- 🙋 **Los USUARIOS pagan el gas**, NO los contratos
- 💰 **Los contratos solo mantienen collateral** (si aplica)

---

## Resumen Rápido: Collateral

| Contrato | ¿Necesita Collateral? | Tipo de Collateral | Razón |
|----------|-------------------|----------------|--------|
| **TeleporterMessenger** | ❌ NO | - | No mantiene fondos |
| **TeleporterRegistry** | ❌ NO | - | No mantiene fondos |
| **ERC20TokenHome** | ✅ SÍ | Tokens ERC20 | Debe tener tokens bloqueados para respaldar wrapped tokens |
| **NativeTokenHome** | ⚠️ Auto | Tokens nativos | Se acumula automáticamente cuando usuarios transfieren |
| **ERC20TokenRemote** | ❌ NO | - | Mintea/quema, no necesita collateral |
| **NativeTokenRemote** | ❌ NO | - | Solo desbloquea del NativeTokenHome |

---

## Resumen Rápido: Gas (Tokens Nativos)

| Operación | Red | Quien Paga | Token Nativo | Cuándo |
|-----------|-----|------------|--------------|---------|
| **Deploy Teleporter** | Condor | Deployer | CONDOR | Una vez (3-7 CONDOR) |
| **Deploy TokenHome** | Fuji o Condor | Deployer | AVAX o CONDOR | Una vez (~1-2 tokens) |
| **Deploy TokenRemote** | Fuji o Condor | Deployer | AVAX o CONDOR | Una vez (~1-2 tokens) |
| **Mintear MockUSDC** | Fuji | Usuario | AVAX | Cada mint (~0.001 AVAX) |
| **Transferir a Condor** | Fuji | Usuario | AVAX | Por transferencia (~0.01-0.02 AVAX) |
| **Retornar a Fuji** | Condor | Usuario | CONDOR | Por transferencia (~0.01-0.02 CONDOR) |
| **Transferir AVAX** | Fuji | Usuario | AVAX | Por transferencia (~0.02 AVAX total) |
| **Transferir CONDOR** | Condor | Usuario | CONDOR | Por transferencia (~0.02 CONDOR total) |

---

## Costos de Gas Detallados

### ¿Quién Paga el Gas de Cada Operación?

#### 1. Deployment de Contratos

**¿Quién paga?** El deployer (tú)

```javascript
// Desplegar MockUSDC en Fuji
// Red: Fuji C-Chain
// Token para gas: AVAX
// Costo estimado: ~0.5 AVAX

npx hardhat run scripts/1_deploy_mock_usdc.js --network fuji
```

```javascript
// Desplegar Teleporter en Condor
// Red: Condor Chain
// Token para gas: CONDOR
// Costo estimado: ~3-7 CONDOR (contratos grandes)

npx hardhat run scripts/0_deploy_teleporter_condor.js --network condor
```

**Tabla de Deployment**:

| Contrato | Red | Token Nativo | Costo Estimado (Gas) |
|----------|-----|--------------|---------------------|
| Teleporter | Condor | CONDOR | 3-7 CONDOR |
| MockUSDC | Fuji | AVAX | ~0.5 AVAX |
| ERC20TokenHome (Fuji) | Fuji | AVAX | ~1-2 AVAX |
| ERC20TokenRemote (Condor) | Condor | CONDOR | ~1-2 CONDOR |
| NativeTokenHome (Condor) | Condor | CONDOR | ~1-2 CONDOR |
| NativeTokenHome (Fuji) | Fuji | AVAX | ~1-2 AVAX |

**Total para deployment completo**:
- **Fuji**: ~5-10 AVAX (se puede obtener del faucet)
- **Condor**: ~10-20 CONDOR (contactar admin)

#### 2. Operaciones de Usuario

**Mintear MockUSDC** (Solo en Fuji):
```javascript
// Red: Fuji C-Chain
// Quien paga: Usuario que mintea
// Token para gas: AVAX
// Costo: ~0.001 AVAX

await mockUSDC.mint(userAddress, amount)
```

**Transferir MockUSDC de Fuji a Condor**:
```javascript
// Paso 1: Aprobar en Fuji
// Red: Fuji C-Chain
// Token para gas: AVAX
// Costo: ~0.001 AVAX

await mockUSDC.approve(tokenHomeAddress, amount)

// Paso 2: Enviar a través del bridge
// Red: Fuji C-Chain
// Token para gas: AVAX
// Fee cross-chain: ~0.01 AVAX (adicional, para relayers)
// Costo total: ~0.011-0.02 AVAX

await tokenHome.send({...}, { value: ethers.parseEther("0.01") })
```

**Retornar MockUSDC de Condor a Fuji**:
```javascript
// Red: Condor Chain
// Quien paga: Usuario
// Token para gas: CONDOR
// Fee cross-chain: ~0.01 CONDOR (para relayers)
// Costo total: ~0.011-0.02 CONDOR

await tokenRemote.send({...}, { value: ethers.parseEther("0.01") })
```

**Transferir AVAX nativo de Fuji a Condor**:
```javascript
// Red: Fuji C-Chain
// Quien paga: Usuario
// Token para gas: AVAX
// Monto transferido: X AVAX
// Fee cross-chain: ~0.01 AVAX
// Total enviado: (X + 0.01) AVAX

await nativeTokenHome.send({
  amount: ethers.parseEther("1.0"), // 1 AVAX a transferir
  //...
}, {
  value: ethers.parseEther("1.01") // 1 AVAX + 0.01 fee
})
```

**Tabla de Operaciones de Usuario**:

| Operación | Red | Usuario Paga | Gas Típico | Fee Cross-Chain | Total |
|-----------|-----|--------------|-----------|-----------------|-------|
| Mint mUSDC | Fuji | AVAX | ~0.001 AVAX | - | ~0.001 AVAX |
| Approve mUSDC | Fuji | AVAX | ~0.001 AVAX | - | ~0.001 AVAX |
| Transfer mUSDC → Condor | Fuji | AVAX | ~0.001 AVAX | 0.01 AVAX | ~0.011 AVAX |
| Return mUSDC → Fuji | Condor | CONDOR | ~0.001 CONDOR | 0.01 CONDOR | ~0.011 CONDOR |
| Transfer AVAX → Condor | Fuji | AVAX | ~0.001 AVAX | 0.01 AVAX | ~0.011 AVAX + monto |
| Return AVAX → Fuji | Condor | CONDOR | ~0.001 CONDOR | 0.01 CONDOR | ~0.011 CONDOR |
| Transfer CONDOR → Fuji | Condor | CONDOR | ~0.001 CONDOR | 0.01 CONDOR | ~0.011 CONDOR + monto |
| Return CONDOR → Condor | Fuji | AVAX | ~0.001 AVAX | 0.01 AVAX | ~0.011 AVAX |

#### 3. ¿Los Contratos Necesitan Balance para Operar?

**❌ NO** - Los contratos NO necesitan tokens nativos para funcionar.

**¿Por qué?**: Cada operación es iniciada por un usuario, y **el usuario paga el gas**.

**Excepción**: El fee cross-chain (0.01 AVAX/CONDOR) también lo paga el usuario al llamar la función `send()`.

---

## Detalle por Tipo de Contrato

### 1. Contratos Teleporter (❌ NO necesitan fondos)

**TeleporterMessenger y TeleporterRegistry**:
- Solo necesitan gas para desplegarse (paga el deployer)
- Una vez desplegados, funcionan automáticamente
- NO requieren balance de tokens nativos
- NO requieren financiación posterior
- Todas las operaciones son pagadas por los usuarios

**Costo de Deployment (una sola vez)**:
```
Red: Condor Chain
Quien paga: Deployer (tú)
Token nativo: CONDOR

TeleporterMessenger: ~2-5 CONDOR (solo gas de deployment)
TeleporterRegistry: ~1-2 CONDOR (solo gas de deployment)
Total one-time: ~3-7 CONDOR
```

**Operaciones posteriores**:
- Los usuarios pagan el gas de sus propias transacciones
- Los contratos NO necesitan balance para funcionar

---

### 2. ERC20TokenHome (✅ SÍ necesita collateral)

**¿Por qué?**
Este contrato BLOQUEA tokens ERC20 cuando se transfieren a otra cadena. Debe tener tokens disponibles para desbloquear cuando los tokens wrapped regresen.

**Ejemplo: MockUSDC Bridge (Fuji → Condor)**

```javascript
// El contrato ERC20TokenHome en Fuji necesita MockUSDC como collateral

// Paso 1: Mintear MockUSDC
await mockUSDC.mint(deployerAddress, ethers.parseUnits("10000", 6))

// Paso 2: Aprobar ERC20TokenHome
await mockUSDC.approve(tokenHomeAddress, ethers.parseUnits("10000", 6))

// Paso 3: Depositar collateral (si la función existe en tu versión)
await tokenHome.addCollateral(condorBlockchainId, ethers.parseUnits("10000", 6))
```

**¿Cuánto collateral?**
- Depende del uso esperado
- Recomendado para testing: 10,000 - 100,000 tokens
- Para producción: Analizar volumen esperado

**⚠️ IMPORTANTE**: 
- Sin collateral suficiente, los usuarios NO podrán traer tokens de vuelta
- El collateral NUNCA se consume, solo se bloquea/desbloquea
- Puedes añadir más collateral en cualquier momento

---

### 3. NativeTokenHome (⚠️ Recibe fondos automáticamente)

**¿Por qué?**
Este contrato RECIBE tokens nativos cuando los usuarios hacen bridge. No necesitas financiarlo manualmente.

**Ejemplo: AVAX Native Bridge (Fuji → Condor)**

```javascript
// Usuario envía AVAX nativo
await nativeTokenHome.send({
  destinationBlockchainID: condorBlockchainId,
  destinationTokenTransferrerAddress: remoteAddress,
  recipient: recipientAddress,
  amount: ethers.parseEther("1.0"), // 1 AVAX
  // ...
}, {
  value: ethers.parseEther("1.01") // 1 AVAX + 0.01 fee
})

// El contrato NativeTokenHome ahora tiene 1 AVAX bloqueado
// Lo desbloqueará cuando alguien retorne wrapped AVAX
```

**NO necesitas**:
- ❌ Depositar AVAX en el contrato antes
- ❌ Mantener un balance en el contrato
- ❌ Añadir collateral manualmente

**Sí se acumula automáticamente**:
- ✅ Tokens nativos bloqueados cuando usuarios transfieren
- ✅ Se desbloquean cuando usuarios retornan tokens

---

### 4. ERC20TokenRemote (❌ NO necesita fondos)

**¿Por qué?**
Este contrato MINTEA tokens wrapped cuando llegan de otra cadena, y los QUEMA cuando regresan.

**Funcionamiento**:
```javascript
// Cuando llega un mensaje de TokenHome:
// 1. TokenRemote MINTEA nuevos tokens wrapped (no necesita fondos)
// 2. Los envía al destinatario

// Cuando se envían tokens de vuelta:
// 1. TokenRemote QUEMA los tokens wrapped del usuario
// 2. Envía mensaje a TokenHome para desbloquear
```

**NO necesitas**:
- ❌ Depositar tokens
- ❌ Mantener balance
- ❌ Collateral

---

### 5. NativeTokenRemote (❌ NO necesita fondos)

Similar a ERC20TokenRemote, solo gestiona el retorno de tokens nativos. No mantiene balance.

---

## Fees de Transferencia Cross-Chain

### ¿Quién Paga y Cuánto?

**Los USUARIOS pagan fees, NO los contratos**:

```javascript
// Usuario paga fee al transferir
await tokenHome.send({
  // ... parámetros
}, {
  value: ethers.parseEther("0.01") // Fee para Teleporter (relayers)
})
```

**Fees típicos**:
- Cross-chain message fee: ~0.01 AVAX (o equivalente)
- Va a los relayers, NO a los contratos
- Es adicional al gas de la transacción

---

## Plan de Financiación Recomendado

### Para Testing (Testnet)

#### Fondos Necesarios por Rol

**Para el DEPLOYER (tú)**:

```bash
# En Fuji C-Chain
Token: AVAX
Uso: Gas para deployments
Cantidad: 5-10 AVAX

Breakdown:
- Deploy MockUSDC: ~0.5 AVAX
- Deploy TokenHome: ~1-2 AVAX
- Deploy otros contratos: ~3-5 AVAX
- Margen de seguridad: ~2 AVAX

Dónde obtener: https://faucet.avax.network/ (gratis)
```

```bash
# En Condor Chain
Token: CONDOR
Uso: Gas para deployments
Cantidad: 10-20 CONDOR

Breakdown:
- Deploy Teleporter: ~3-7 CONDOR
- Deploy TokenRemote: ~1-2 CONDOR
- Deploy NativeTokenHome: ~1-2 CONDOR
- Deploy otros contratos: ~3-5 CONDOR
- Margen de seguridad: ~3 CONDOR

Dónde obtener: Contactar admin de Condor Chain
```

**Para USUARIOS (testing)**:

```bash
# En Fuji C-Chain
Token: AVAX
Uso: Gas + fees para transferencias
Cantidad: 2-5 AVAX por usuario

Breakdown por operación:
- Mint mUSDC: ~0.001 AVAX
- Approve: ~0.001 AVAX
- Transfer a Condor: ~0.011 AVAX (gas + fee)
- ~100 operaciones: ~2 AVAX

Dónde obtener: https://faucet.avax.network/ (gratis)
```

```bash
# En Condor Chain
Token: CONDOR
Uso: Gas + fees para transferencias
Cantidad: 2-5 CONDOR por usuario

Breakdown por operación:
- Transfer a Fuji: ~0.011 CONDOR (gas + fee)
- ~100 operaciones: ~2 CONDOR

Dónde obtener: Contactar admin de Condor Chain
```

#### Collateral (Separate de Gas)

```bash
# MockUSDC en TokenHome (Fuji)
Token: mUSDC (NO AVAX)
Cantidad: 10,000 mUSDC
Costo: GRATIS (función mint pública)

# No requiere tokens nativos, solo mUSDC
```

**Total estimado para setup completo**:

| Rol | Red | Token | Cantidad | Propósito |
|-----|-----|-------|----------|-----------|
| **Deployer** | Fuji | AVAX | 5-10 | Gas deployments |
| **Deployer** | Condor | CONDOR | 10-20 | Gas deployments |
| **Deployer** | Fuji | mUSDC | 10,000 | Collateral (gratis) |
| **Usuario** | Fuji | AVAX | 2-5 | Gas transfers |
| **Usuario** | Condor | CONDOR | 2-5 | Gas transfers |

**TOTAL TOKENS NATIVOS**:
- **AVAX**: 7-15 AVAX (del faucet, gratis)
- **CONDOR**: 12-25 CONDOR (del admin)

---

### Para Producción

#### Collateral Recomendado por Puente

**MockUSDC Bridge**:
```
Análisis:
- Volumen diario esperado: X tokens
- Liquidez necesaria: 2-3x volumen diario
- Collateral inicial: 100,000 - 1,000,000 mUSDC
- Monitoring: Alertas si collateral < 50%
```

**Native Token Bridges**:
```
No requiere collateral inicial
Se acumula automáticamente desde transferencias
Monitoring: Balance del contrato debe crecer
```

---

## Verificación de Fondos

### Verificar Collateral en ERC20TokenHome

```javascript
npx hardhat console --network fuji

> const tokenHome = await ethers.getContractAt("ERC20TokenHome", "0xYourAddress")
> const mockUSDC = await ethers.getContractAt("MockUSDC", "0xMockUSDCAddress")

// Balance del contrato TokenHome
> const balance = await mockUSDC.balanceOf(tokenHomeAddress)
> ethers.formatUnits(balance, 6)
'10000.0' // 10,000 mUSDC como collateral

// Verificar si es suficiente
> const totalSupply = await tokenRemote.totalSupply() // En Condor
> // Balance debe ser >= totalSupply de wrapped tokens
```

### Verificar Balance en NativeTokenHome

```javascript
npx hardhat console --network fuji

> const balance = await ethers.provider.getBalance("0xNativeTokenHomeAddress")
> ethers.formatEther(balance)
'5.5' // 5.5 AVAX bloqueados en el contrato
```

---

## Monitoreo Continuo

### Alertas Recomendadas

**Para ERC20TokenHome (con collateral)**:
```javascript
// Script de monitoring
async function checkCollateral() {
  const collateral = await mockUSDC.balanceOf(tokenHomeAddress)
  const wrappedSupply = await tokenRemote.totalSupply()
  
  const ratio = collateral / wrappedSupply
  
  if (ratio < 1.5) {
    console.log("⚠️  WARNING: Collateral ratio low:", ratio)
    console.log("Consider adding more collateral")
  }
}
```

**Para NativeTokenHome**:
```javascript
// El balance debe crecer o mantenerse
async function checkNativeBalance() {
  const balance = await ethers.provider.getBalance(nativeTokenHomeAddress)
  console.log("Native tokens locked:", ethers.formatEther(balance))
}
```

---

## Preguntas Frecuentes

### ¿Los contratos necesitan balance de tokens nativos para funcionar?

**NO**. Los contratos NUNCA necesitan balance de AVAX o CONDOR para funcionar.

Cada operación es pagada por el usuario que la ejecuta:
- Usuario paga gas al llamar funciones
- Usuario paga fees cross-chain (incluidos en msg.value)
- Contratos solo procesan, no pagan

### ¿Qué token nativo se usa en cada red?

| Red | Token Nativo | Para Qué |
|-----|--------------|----------|
| **Fuji C-Chain** | AVAX | Gas de todas las transacciones en Fuji |
| **Condor Chain** | CONDOR | Gas de todas las transacciones en Condor |

**Regla simple**: El gas siempre se paga en el token nativo de la red donde ocurre la transacción.

### ¿Cuánto cuesta una transferencia cross-chain?

**De Fuji a Condor**:
```javascript
Costo total: ~0.011-0.02 AVAX
- Gas en Fuji: ~0.001 AVAX
- Fee cross-chain (relayers): ~0.01 AVAX
```

**De Condor a Fuji**:
```javascript
Costo total: ~0.011-0.02 CONDOR
- Gas en Condor: ~0.001 CONDOR
- Fee cross-chain (relayers): ~0.01 CONDOR
```

### ¿Por qué hay un fee adicional de 0.01 en transferencias cross-chain?

Este fee se paga a los **relayers** (validadores que retransmiten mensajes entre chains).

```javascript
await tokenHome.send({
  // ... parámetros
}, {
  value: ethers.parseEther("0.01") // Fee para relayers
})
```

- NO va al contrato
- NO va al protocolo
- Va a los validadores que procesan mensajes cross-chain
- Es necesario para incentivar el relaying de mensajes

### ¿Puedo retirar el collateral de ERC20TokenHome?

Depende de la implementación del contrato. Generalmente:
- Solo si NO hay wrapped tokens en circulación
- Solo el owner del contrato
- Requiere que wrapped supply = 0

### ¿Qué pasa si se acaba el collateral?

- Las transferencias desde la cadena remota FALLARÁN
- Los usuarios NO podrán traer sus tokens de vuelta
- Los wrapped tokens quedarán "varados"
- **CRÍTICO**: Siempre mantener collateral > wrapped supply

### ¿Necesito añadir más collateral con el tiempo?

**Para ERC20TokenHome**: Sí, si:
- El volumen de wrapped tokens crece
- Quieres mantener liquidez alta
- Fórmula: `collateral >= wrapped_supply * 1.5`

**Para NativeTokenHome**: No, se auto-financia

### ¿Los contratos de Teleporter generan fees?

No. Los fees (0.01 AVAX/CONDOR) van a los **relayers** (validadores), no a los contratos Teleporter.

### Si transfiero 1 AVAX de Fuji a Condor, ¿cuánto pago en total?

```javascript
// Para transferir 1 AVAX
await nativeTokenHome.send({
  amount: ethers.parseEther("1.0"), // 1 AVAX a transferir
  // ...
}, {
  value: ethers.parseEther("1.01") // Total a enviar
})
```

**Desglose**:
- 1.00 AVAX: Va a Condor (recibes 1 wrapped AVAX)
- 0.01 AVAX: Fee para relayers
- ~0.001 AVAX: Gas de la transacción
- **Total: ~1.011 AVAX** desde tu wallet

### ¿Necesito fondos diferentes para deployment vs uso?

**Sí, son roles separados**:

**Deployer** (una sola vez):
- Fuji: 5-10 AVAX para deployments
- Condor: 10-20 CONDOR para deployments

**Usuarios** (recurrente):
- Fuji: 2-5 AVAX para transfers
- Condor: 2-5 CONDOR para transfers

Puedes ser ambos roles con la misma wallet.

---

## Scripts de Utilidad

### Añadir Collateral

```javascript
// scripts/add_collateral.js
const hre = require("hardhat");

async function main() {
  const tokenHomeAddress = "0x...";
  const mockUSDCAddress = "0x...";
  const amount = hre.ethers.parseUnits("10000", 6);
  
  const [signer] = await hre.ethers.getSigners();
  const mockUSDC = await hre.ethers.getContractAt("MockUSDC", mockUSDCAddress, signer);
  const tokenHome = await hre.ethers.getContractAt("ERC20TokenHome", tokenHomeAddress, signer);
  
  // Mintear si es necesario
  await mockUSDC.mint(signer.address, amount);
  console.log("✓ Minted tokens");
  
  // Aprobar
  await mockUSDC.approve(tokenHomeAddress, amount);
  console.log("✓ Approved TokenHome");
  
  // Transferir al contrato (o usar función addCollateral si existe)
  await mockUSDC.transfer(tokenHomeAddress, amount);
  console.log("✓ Transferred collateral");
  
  // Verificar
  const balance = await mockUSDC.balanceOf(tokenHomeAddress);
  console.log(`New collateral: ${hre.ethers.formatUnits(balance, 6)} mUSDC`);
}

main().catch(console.error);
```

### Verificar Estado de Collateral

```javascript
// scripts/check_collateral.js
const hre = require("hardhat");

async function main() {
  const tokenHomeAddress = "0x...";
  const tokenRemoteAddress = "0x...";
  const mockUSDCAddress = "0x...";
  
  // Collateral en Fuji
  const fujiProvider = new hre.ethers.JsonRpcProvider(NETWORKS.fuji.rpcUrl);
  const mockUSDC = await hre.ethers.getContractAt("MockUSDC", mockUSDCAddress, fujiProvider);
  const collateral = await mockUSDC.balanceOf(tokenHomeAddress);
  
  // Wrapped supply en Condor
  const condorProvider = new hre.ethers.JsonRpcProvider(NETWORKS.condor.rpcUrl);
  const tokenRemote = await hre.ethers.getContractAt("ERC20TokenRemote", tokenRemoteAddress, condorProvider);
  const wrappedSupply = await tokenRemote.totalSupply();
  
  console.log("\n📊 Collateral Status:");
  console.log(`Collateral (Fuji): ${hre.ethers.formatUnits(collateral, 6)} mUSDC`);
  console.log(`Wrapped Supply (Condor): ${hre.ethers.formatUnits(wrappedSupply, 6)} WmUSDC`);
  console.log(`Ratio: ${(Number(collateral) / Number(wrappedSupply)).toFixed(2)}x`);
  
  if (collateral < wrappedSupply) {
    console.log("⚠️  WARNING: Insufficient collateral!");
  } else if (collateral < wrappedSupply * 1.5n) {
    console.log("⚠️  WARNING: Low collateral ratio");
  } else {
    console.log("✅ Collateral is healthy");
  }
}

main().catch(console.error);
```

---

## Referencias

- [Avalanche ICTT Docs](https://docs.avax.network/cross-chain/ictt)
- [Teleporter Documentation](https://docs.avax.network/cross-chain/teleporter)
- [Token Bridge Best Practices](https://docs.avax.network/cross-chain/teleporter-token-bridge)

