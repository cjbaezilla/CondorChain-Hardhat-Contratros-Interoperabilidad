# Quick Start: Sistema Multi-Chain

Guía rápida para poner en marcha el sistema ICTT con las 4 redes.

---

## 🎯 Objetivo

Configurar puentes ICTT entre:
- Condor Chain (CONDOR token native)
- Fuji C-Chain (MockUSDC home)
- Dispatch Testnet
- Echo Testnet

**Resultado**: Poder transferir CONDOR y MockUSDC entre las 4 redes.

---

## ✅ Checklist de Prerequisitos

### Información Necesaria

Antes de empezar, recopila esta información:

```
☐ Private key para deployment
☐ Fondos en Fuji (10-15 AVAX del faucet)
☐ Fondos en Condor (15-30 CONDOR del admin)
☐ RPC URL de Dispatch (verificar)
☐ Chain ID de Dispatch (verificar)
☐ Blockchain ID de Dispatch (obtener del admin)
☐ Fondos en Dispatch (10-20 tokens)
☐ RPC URL de Echo (verificar)
☐ Chain ID de Echo (verificar)
☐ Blockchain ID de Echo (obtener del admin)
☐ Fondos en Echo (10-20 tokens)
```

### Verificar Teleporter

```
☐ Fuji: ✅ Ya desplegado (oficial)
☐ Condor: Desplegar o obtener address del admin
☐ Dispatch: Desplegar o obtener address del admin
☐ Echo: Desplegar o obtener address del admin
```

---

## 🚀 Deployment en 10 Pasos

### Paso 1: Setup Inicial

```bash
# Clonar y configurar
git clone <repo>
cd condor_bridge_hardhat
npm install
cp .env.example .env
# Editar .env con tu PRIVATE_KEY
```

### Paso 2: Actualizar Configuración

Edita `scripts/utils/config.js` con valores reales:

```javascript
dispatch: {
  chainId: ACTUAL_CHAIN_ID,
  rpcUrl: "ACTUAL_RPC_URL",
  blockchainId: "ACTUAL_BLOCKCHAIN_ID",
  teleporterMessenger: "ACTUAL_ADDRESS_OR_DEPLOY",
  teleporterRegistry: "ACTUAL_ADDRESS_OR_DEPLOY",
},
echo: {
  chainId: ACTUAL_CHAIN_ID,
  rpcUrl: "ACTUAL_RPC_URL",
  blockchainId: "ACTUAL_BLOCKCHAIN_ID",
  teleporterMessenger: "ACTUAL_ADDRESS_OR_DEPLOY",
  teleporterRegistry: "ACTUAL_ADDRESS_OR_DEPLOY",
}
```

### Paso 3: Desplegar Teleporter (Si es necesario)

```bash
# Condor
npm run deploy:teleporter --network condor

# Dispatch (si no existe)
npm run deploy:teleporter --network dispatch

# Echo (si no existe)
npm run deploy:teleporter --network echo
```

### Paso 4: Obtener Contratos ICTT

```bash
cd ..
git clone https://github.com/ava-labs/avalanche-interchain-token-transfer.git
cd avalanche-interchain-token-transfer
npm install
npx hardhat compile
cd ../condor_bridge_hardhat
```

### Paso 5: Desplegar MockUSDC en Fuji

```bash
npm run deploy:usdc
# Anota la dirección
```

### Paso 6: Desplegar CONDOR Token Bridges

Descomentar código en scripts 3, 5 y ejecutar:

```bash
# CONDOR → Fuji
npm run deploy:condor-bridge

# CONDOR → Dispatch (usar script del docs/DISPATCH_ECHO_SETUP.md)
npx hardhat run scripts/7_deploy_condor_dispatch_bridge.js

# CONDOR → Echo (similar a Dispatch)
npx hardhat run scripts/8_deploy_condor_echo_bridge.js
```

### Paso 7: Desplegar MockUSDC Bridges

```bash
# MockUSDC → Condor
npm run deploy:usdc-bridge

# MockUSDC → Dispatch
npx hardhat run scripts/9_deploy_usdc_dispatch_bridge.js

# MockUSDC → Echo
npx hardhat run scripts/10_deploy_usdc_echo_bridge.js
```

### Paso 8: Añadir Collateral

```bash
# Mintear mUSDC para collateral
AMOUNT=30000 npm run mint:usdc

# El collateral debe cubrir wrapped supply en 3 redes
# Recomendado: 10,000 por red = 30,000 total
```

### Paso 9: Testing

```bash
# Test 1: Transfer CONDOR a Dispatch
AMOUNT=1 RECIPIENT=0xYourAddress npm run transfer:condor-to-dispatch

# Test 2: Transfer mUSDC a Echo
AMOUNT=100 RECIPIENT=0xYourAddress npm run transfer:usdc-to-echo

# Test 3: Verificar collateral
npm run check:collateral
```

### Paso 10: Verificación

```bash
# Verificar deployments
cat deployments.json

# Debería tener:
# - fuji: mockUSDC, usdcHome
# - condor: condorNativeHome, usdcRemote
# - dispatch: condorRemote, usdcRemote
# - echo: condorRemote, usdcRemote
```

---

## 📊 Resumen de Contratos Desplegados

| Red | Contratos | Cantidad |
|-----|-----------|----------|
| **Condor** | NativeTokenHome (CONDOR), ERC20TokenRemote (mUSDC), Teleporter | 3 |
| **Fuji** | MockUSDC, ERC20TokenHome (mUSDC), ERC20TokenRemote (CONDOR), Teleporter | 4 |
| **Dispatch** | ERC20TokenRemote (CONDOR), ERC20TokenRemote (mUSDC), Teleporter | 3 |
| **Echo** | ERC20TokenRemote (CONDOR), ERC20TokenRemote (mUSDC), Teleporter | 3 |
| **TOTAL** | | **13 contratos** |

---

## 💰 Costos Totales Estimados

### Gas para Deployment

| Red | Token | Cantidad | Concepto |
|-----|-------|----------|----------|
| **Fuji** | AVAX | 10-15 | Deploy MockUSDC + TokenHome + TokenRemote |
| **Condor** | CONDOR | 15-25 | Deploy Teleporter + NativeTokenHome + TokenRemote |
| **Dispatch** | Native | 10-20 | Deploy Teleporter + 2× TokenRemote |
| **Echo** | Native | 10-20 | Deploy Teleporter + 2× TokenRemote |
| **TOTAL** | - | ~45-80 tokens | One-time deployment |

### Collateral

| Token | Cantidad | Red | Costo |
|-------|----------|-----|-------|
| **mUSDC** | 30,000 | Fuji | GRATIS (mint público) |

---

## 🧪 Tests Recomendados

### Test Suite Básica

```bash
# 1. CONDOR round-trip
Condor → Fuji → Condor

# 2. MockUSDC distribution  
Fuji → Condor
Fuji → Dispatch
Fuji → Echo

# 3. CONDOR multi-chain
Condor → Dispatch → Condor (via Fuji)

# 4. Collateral health
npm run check:collateral
```

---

## 📚 Siguientes Pasos

Después del deployment exitoso:

1. **Documentar direcciones**: Actualizar `deployments.json`
2. **Testing exhaustivo**: Probar cada puente
3. **Monitoring**: Configurar alertas de collateral
4. **Integration**: Usar en tu aplicación

Ver [docs/USAGE.md](docs/USAGE.md) para ejemplos de integración.

---

## 🆘 Ayuda Rápida

| Problema | Solución |
|----------|----------|
| No tengo Dispatch config | Ver `docs/CONFIGURATION.md` |
| Teleporter no existe | Ver `docs/TELEPORTER_DEPLOYMENT.md` |
| No tengo fondos | Ver `docs/FUNDING.md` |
| Error al desplegar | Ver `docs/DEPLOYMENT.md#troubleshooting` |
| Collateral bajo | `npm run check:collateral` |

---

**Tiempo total estimado**: 2-4 horas (incluyendo Teleporter en 3 redes)

