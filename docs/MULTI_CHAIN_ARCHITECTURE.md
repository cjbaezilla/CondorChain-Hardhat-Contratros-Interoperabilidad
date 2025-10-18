# Arquitectura Multi-Chain ICTT

Sistema de transferencia de tokens entre 4 redes de Avalanche: **Condor Chain**, **Fuji C-Chain**, **Dispatch Testnet**, y **Echo Testnet**.

---

## 🌐 Redes Soportadas

| Red | Tipo | Chain ID | Blockchain ID | RPC URL |
|-----|------|----------|---------------|---------|
| **Condor** | Custom Subnet | 26530 | is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz | https://143.198.64.113.sslip.io/... |
| **Fuji** | C-Chain Testnet | 43113 | yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp | https://api.avax-test.network/... |
| **Dispatch** | Subnet Testnet | 779672 | 2D8RG4UpSXbPbvPCAWppNJyqTG2i2CAXSkTgmTBBvs7GKNZjsY | https://subnets.avax.network/dispatch/... |
| **Echo** | Subnet Testnet | 173750 | 98qnjenm7MBd8G2cPZoRvZrgJC33JGSAAKghsQ6eojbLCeRNp | https://subnets.avax.network/echo/... |

---

## 🪙 Tokens Soportados

### 1. CONDOR Token (Native)
- **Home Chain**: Condor Chain
- **Tipo**: Token nativo
- **Símbolo**: CONDOR
- **Decimales**: 18
- **Puentes**: A Fuji, Dispatch, Echo

### 2. MockUSDC Token (ERC20)
- **Home Chain**: Fuji C-Chain
- **Tipo**: ERC20 (mock token para testing)
- **Símbolo**: mUSDC
- **Decimales**: 6
- **Función Mint**: Pública (anyone can mint)
- **Puentes**: A Condor, Dispatch, Echo

---

## 🌉 Arquitectura de Puentes

### Resumen Total

Con 4 redes y 2 tokens principales:
- **CONDOR Token**: 6 puentes (3 redes destino × 2 direcciones)
- **MockUSDC Token**: 6 puentes (3 redes destino × 2 direcciones)
- **Total**: **12 puentes bidireccionales**

### Diagrama General

```
                        CONDOR CHAIN (Native CONDOR)
                               ↓  ↑
                    ┌──────────┼──┼──────────┐
                    ↓          ↓  ↑          ↓
                  FUJI      DISPATCH      ECHO
            (MockUSDC home)     ↓           ↓
                    ↓           ↓           ↓
                    └───────────┴───────────┘
                    All connected via ICTT
```

---

## 📊 Tabla Completa de Puentes

### CONDOR Token Bridges

| # | Origen | Destino | Contrato Origen | Contrato Destino | Token en Destino |
|---|--------|---------|-----------------|------------------|------------------|
| 1 | Condor | Fuji | NativeTokenHome | ERC20TokenRemote | WCONDOR (wrapped) |
| 2 | Fuji | Condor | ERC20TokenHome | NativeTokenRemote | CONDOR (native) |
| 3 | Condor | Dispatch | NativeTokenHome | ERC20TokenRemote | WCONDOR (wrapped) |
| 4 | Dispatch | Condor | ERC20TokenHome | NativeTokenRemote | CONDOR (native) |
| 5 | Condor | Echo | NativeTokenHome | ERC20TokenRemote | WCONDOR (wrapped) |
| 6 | Echo | Condor | ERC20TokenHome | NativeTokenRemote | CONDOR (native) |

### MockUSDC Token Bridges

| # | Origen | Destino | Contrato Origen | Contrato Destino | Token en Destino |
|---|--------|---------|-----------------|------------------|------------------|
| 7 | Fuji | Condor | ERC20TokenHome | ERC20TokenRemote | WmUSDC (wrapped) |
| 8 | Condor | Fuji | ERC20TokenHome | ERC20TokenRemote | mUSDC (original) |
| 9 | Fuji | Dispatch | ERC20TokenHome | ERC20TokenRemote | WmUSDC (wrapped) |
| 10 | Dispatch | Fuji | ERC20TokenHome | ERC20TokenRemote | mUSDC (original) |
| 11 | Fuji | Echo | ERC20TokenHome | ERC20TokenRemote | WmUSDC (wrapped) |
| 12 | Echo | Fuji | ERC20TokenHome | ERC20TokenRemote | mUSDC (original) |

---

## 🔄 Flujos de Transferencia

### Ejemplo 1: CONDOR de Condor → Dispatch

```
Usuario en Condor Chain
  ↓
1. Llama NativeTokenHome.send() con CONDOR nativo
  ↓
2. NativeTokenHome bloquea CONDOR en Condor
  ↓
3. Teleporter envía mensaje cross-chain
  ↓
4. Teleporter en Dispatch recibe mensaje
  ↓
5. ERC20TokenRemote mintea WCONDOR en Dispatch
  ↓
Usuario recibe WCONDOR en Dispatch
```

### Ejemplo 2: MockUSDC de Fuji → Echo

```
Usuario en Fuji C-Chain
  ↓
1. Llama ERC20TokenHome.send() con mUSDC
  ↓
2. ERC20TokenHome bloquea mUSDC en Fuji
  ↓
3. Teleporter envía mensaje cross-chain
  ↓
4. Teleporter en Echo recibe mensaje
  ↓
5. ERC20TokenRemote mintea WmUSDC en Echo
  ↓
Usuario recibe WmUSDC en Echo
```

### Ejemplo 3: Retornar WCONDOR de Dispatch → Condor

```
Usuario en Dispatch con WCONDOR
  ↓
1. Llama ERC20TokenHome.send() (wrapped token)
  ↓
2. Quema WCONDOR en Dispatch
  ↓
3. Teleporter envía mensaje cross-chain
  ↓
4. Teleporter en Condor recibe mensaje
  ↓
5. NativeTokenHome desbloquea CONDOR nativo
  ↓
Usuario recibe CONDOR nativo en Condor
```

---

## 📋 Contratos Requeridos

### Por Red

#### Condor Chain
- ✅ **NativeTokenHome** (para CONDOR nativo)
- ✅ **ERC20TokenRemote** (para WmUSDC de Fuji)
- ✅ **TeleporterMessenger** (debe desplegarse)
- ✅ **TeleporterRegistry** (debe desplegarse)

#### Fuji C-Chain
- ✅ **MockUSDC** (contrato ERC20)
- ✅ **ERC20TokenHome** (para MockUSDC)
- ✅ **ERC20TokenRemote** (para WCONDOR de Condor)
- ✅ **TeleporterMessenger** (ya desplegado)
- ✅ **TeleporterRegistry** (ya desplegado)

#### Dispatch Testnet
- ✅ **ERC20TokenRemote** (para WCONDOR de Condor)
- ✅ **ERC20TokenRemote** (para WmUSDC de Fuji)
- ✅ **TeleporterMessenger** (verificar si existe)
- ✅ **TeleporterRegistry** (verificar si existe)

#### Echo Testnet
- ✅ **ERC20TokenRemote** (para WCONDOR de Condor)
- ✅ **ERC20TokenRemote** (para WmUSDC de Fuji)
- ✅ **TeleporterMessenger** (verificar si existe)
- ✅ **TeleporterRegistry** (verificar si existe)

---

## 💰 Collateral y Financiación

### Collateral Necesario

| Token | Home Chain | Collateral Necesario | Dónde |
|-------|------------|---------------------|-------|
| **CONDOR** | Condor | Se auto-financia (native) | NativeTokenHome en Condor |
| **MockUSDC** | Fuji | 10,000+ mUSDC | ERC20TokenHome en Fuji |

### Gas por Red

| Red | Token Nativo | Para Qué | Cantidad Estimada |
|-----|--------------|----------|-------------------|
| **Condor** | CONDOR | Deploy + Transfers | 15-30 CONDOR |
| **Fuji** | AVAX | Deploy + Transfers | 10-20 AVAX (faucet) |
| **Dispatch** | [Native token] | Deploy + Transfers | 10-20 tokens |
| **Echo** | [Native token] | Deploy + Transfers | 10-20 tokens |

---

## 🚀 Orden de Deployment

### Fase 1: Prerequisitos (Teleporter)

```bash
# 1. Verificar/Desplegar Teleporter en cada red
Condor:   npm run deploy:teleporter --network condor
Dispatch: npm run deploy:teleporter --network dispatch
Echo:     npm run deploy:teleporter --network echo
Fuji:     ✅ Ya desplegado (oficial)
```

### Fase 2: Token Base

```bash
# 2. Desplegar MockUSDC en Fuji (home chain)
npm run deploy:usdc --network fuji
```

### Fase 3: CONDOR Bridges

```bash
# 3. Desplegar puentes de CONDOR token
npm run deploy:condor-to-fuji
npm run deploy:condor-to-dispatch  
npm run deploy:condor-to-echo
```

### Fase 4: MockUSDC Bridges

```bash
# 4. Desplegar puentes de MockUSDC
npm run deploy:usdc-to-condor
npm run deploy:usdc-to-dispatch
npm run deploy:usdc-to-echo
```

---

## 🔍 Casos de Uso

### Caso 1: Trading Cross-Chain
```
Trader tiene CONDOR en Condor
  → Transfiere a Fuji (como WCONDOR)
  → Swap WCONDOR por mUSDC en Fuji
  → Transfiere mUSDC a Dispatch
  → Usa en DeFi app en Dispatch
```

### Caso 2: Liquidez Multi-Chain
```
LP provider tiene mUSDC en Fuji
  → Distribuye a Condor, Dispatch, Echo
  → Provee liquidez en cada red
  → Collect fees en cada red
  → Retorna todo a Fuji
```

### Caso 3: Testing Multi-Chain Apps
```
Developer despliega app en las 4 redes
  → Usa MockUSDC para testing
  → Transfiere entre redes para probar
  → Sin costo real (mock token)
```

---

## ⚠️ Consideraciones Importantes

### Seguridad

1. **Collateral Suficiente**: ERC20TokenHome en Fuji debe mantener > wrapped supply
2. **Teleporter en Todas las Redes**: DEBE estar desplegado antes de ICTT
3. **Testnet Only**: Estos son tokens de prueba, NO usar en producción

### Performance

1. **Tiempo de Transferencia**: ~1-3 minutos por hop
2. **Fees**: ~0.01-0.02 token nativo por transferencia
3. **Congestión**: Puede variar según tráfico de cada red

### Limitaciones

1. **No Direct Transfers**: Condor ↔ Dispatch requiere pasar por Fuji (si no hay bridge directo)
2. **Network Availability**: Todas las redes deben estar operativas
3. **Teleporter Dependency**: Todo depende de Teleporter funcionando

---

## 📊 Matriz de Conectividad

```
         │ Condor │ Fuji  │ Dispatch │ Echo
─────────┼────────┼───────┼──────────┼──────
Condor   │   -    │  ✅   │    ✅    │  ✅
Fuji     │  ✅    │   -   │    ✅    │  ✅  
Dispatch │  ✅    │  ✅   │    -     │  ❌
Echo     │  ✅    │  ✅   │    ❌    │  -

✅ = Direct bridge available
❌ = Requires multi-hop (future feature)
```

**Nota**: Actualmente implementamos bridges directos desde home chains (Condor para CONDOR, Fuji para mUSDC). Para transferencias entre subnets (ej: Dispatch ↔ Echo), se requiere pasar por la home chain.

---

## 🛠️ Scripts Disponibles

```bash
# Teleporter deployment
npm run deploy:teleporter-condor
npm run deploy:teleporter-dispatch
npm run deploy:teleporter-echo

# CONDOR token bridges
npm run deploy:condor-fuji-bridge
npm run deploy:condor-dispatch-bridge
npm run deploy:condor-echo-bridge

# MockUSDC bridges
npm run deploy:usdc-condor-bridge
npm run deploy:usdc-dispatch-bridge
npm run deploy:usdc-echo-bridge

# Transfers
npm run transfer:condor-to-fuji
npm run transfer:usdc-to-dispatch
# ... etc
```

---

## 📚 Referencias

- [DEPLOYMENT.md](DEPLOYMENT.md) - Guía completa de deployment
- [FUNDING.md](FUNDING.md) - Costos por red
- [USAGE.md](USAGE.md) - Cómo usar los puentes
- [CONFIGURATION.md](CONFIGURATION.md) - Configuración de redes

---

**Última actualización**: 2024
**Redes**: 4 (Condor, Fuji, Dispatch, Echo)
**Tokens**: 2 (CONDOR, MockUSDC)
**Puentes**: 12 bidireccionales

