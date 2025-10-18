# Arquitectura del Sistema ICTT

## Descripción General

Este proyecto implementa un sistema completo de Transferencia de Tokens Intercadena (ICTT - Interchain Token Transfer) entre Condor Chain y Fuji C-Chain utilizando los contratos oficiales de Avalanche Teleporter.

## Componentes del Sistema

### 1. Redes

#### Condor Chain (Subnet Personalizada)
- **Chain ID**: 26530
- **Blockchain ID**: is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz
- **Subnet ID**: 2Bbh3uULbfoVS5yAsjkwrhR2hwQNMwrS9crzAiLhVNTpJSK95J
- **RPC URL**: https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc
- **Token Nativo**: CONDOR

#### Fuji C-Chain (Testnet de Avalanche)
- **Chain ID**: 43113
- **Blockchain ID**: yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp
- **RPC URL**: https://api.avax-test.network/ext/bc/C/rpc
- **Token Nativo**: AVAX

### 2. Contratos Desplegados

El sistema consta de varios contratos inteligentes distribuidos entre ambas redes:

#### MockUSDC (Fuji C-Chain)
- **Tipo**: ERC20 Token
- **Propósito**: Token de prueba que simula USDC con 6 decimales
- **Características**: 
  - Función pública `mint()` para crear tokens
  - Sin supply inicial
  - 6 decimales (como USDC real)

#### Contratos de Puente ICTT

El sistema implementa **6 puentes bidireccionales** para diferentes tipos de tokens:

## Arquitectura de los 6 Puentes ICTT

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        CONDOR CHAIN ↔ FUJI C-CHAIN                          │
└─────────────────────────────────────────────────────────────────────────────┘

1. CONDOR NATIVO → FUJI (Wrapped)
   ┌──────────────┐                              ┌──────────────┐
   │ Condor Chain │                              │ Fuji C-Chain │
   │              │                              │              │
   │ Native       │ ──────────────────────────▶  │ Wrapped      │
   │ CONDOR       │    NativeTokenHome           │ CONDOR       │
   │              │    ERC20TokenRemote          │ (WCONDOR)    │
   └──────────────┘                              └──────────────┘

2. CONDOR WRAPPED → FUJI (Nativo) [Camino de Retorno]
   ┌──────────────┐                              ┌──────────────┐
   │ Condor Chain │                              │ Fuji C-Chain │
   │              │                              │              │
   │ Wrapped      │ ◀──────────────────────────  │ Native       │
   │ CONDOR       │    ERC20TokenHome            │ CONDOR       │
   │ (WCONDOR)    │    NativeTokenRemote         │              │
   └──────────────┘                              └──────────────┘

3. AVAX NATIVO → CONDOR (Wrapped)
   ┌──────────────┐                              ┌──────────────┐
   │ Fuji C-Chain │                              │ Condor Chain │
   │              │                              │              │
   │ Native       │ ──────────────────────────▶  │ Wrapped      │
   │ AVAX         │    NativeTokenHome           │ AVAX         │
   │              │    ERC20TokenRemote          │ (WAVAX)      │
   └──────────────┘                              └──────────────┘

4. AVAX WRAPPED → FUJI (Nativo) [Camino de Retorno]
   ┌──────────────┐                              ┌──────────────┐
   │ Fuji C-Chain │                              │ Condor Chain │
   │              │                              │              │
   │ Native       │ ◀──────────────────────────  │ Wrapped      │
   │ AVAX         │    NativeTokenRemote         │ AVAX         │
   │              │    ERC20TokenHome            │ (WAVAX)      │
   └──────────────┘                              └──────────────┘

5. MOCK USDC (Fuji) → CONDOR (Wrapped)
   ┌──────────────┐                              ┌──────────────┐
   │ Fuji C-Chain │                              │ Condor Chain │
   │              │                              │              │
   │ MockUSDC     │ ──────────────────────────▶  │ Wrapped      │
   │ (ERC20)      │    ERC20TokenHome            │ mUSDC        │
   │ 6 decimals   │    ERC20TokenRemote          │ (WmUSDC)     │
   └──────────────┘                              └──────────────┘

6. WRAPPED mUSDC (Condor) → FUJI (MockUSDC) [Camino de Retorno]
   ┌──────────────┐                              ┌──────────────┐
   │ Fuji C-Chain │                              │ Condor Chain │
   │              │                              │              │
   │ MockUSDC     │ ◀──────────────────────────  │ Wrapped      │
   │ (ERC20)      │    ERC20TokenHome            │ mUSDC        │
   │ 6 decimals   │    ERC20TokenRemote          │ (WmUSDC)     │
   └──────────────┘                              └──────────────┘
```

## Tabla Resumen de los 6 Puentes

| # | Token | Origen | Destino | Tipo Origen | Tipo Destino | Contrato Origen | Contrato Destino |
|---|-------|---------|---------|-------------|--------------|-----------------|------------------|
| 1 | CONDOR | Condor | Fuji | Native | Wrapped (ERC20) | NativeTokenHome | ERC20TokenRemote |
| 2 | CONDOR | Fuji | Condor | Wrapped (ERC20) | Native | ERC20TokenHome | NativeTokenRemote |
| 3 | AVAX | Fuji | Condor | Native | Wrapped (ERC20) | NativeTokenHome | ERC20TokenRemote |
| 4 | AVAX | Condor | Fuji | Wrapped (ERC20) | Native | ERC20TokenHome | NativeTokenRemote |
| 5 | mUSDC | Fuji | Condor | ERC20 | Wrapped (ERC20) | ERC20TokenHome | ERC20TokenRemote |
| 6 | mUSDC | Condor | Fuji | Wrapped (ERC20) | ERC20 | ERC20TokenHome | ERC20TokenRemote |

## Tipos de Contratos ICTT

### NativeTokenHome
- **Ubicación**: Cadena con token nativo
- **Función**: Bloquea/desbloquea tokens nativos
- **Usado para**: CONDOR en Condor Chain, AVAX en Fuji C-Chain

### ERC20TokenHome
- **Ubicación**: Cadena con token ERC20 original
- **Función**: Bloquea/desbloquea tokens ERC20
- **Usado para**: MockUSDC en Fuji, Wrapped tokens para retorno

### ERC20TokenRemote
- **Ubicación**: Cadena de destino
- **Función**: Mintea/quema tokens wrapped
- **Usado para**: Todos los tokens wrapped en cadena de destino

### NativeTokenRemote
- **Ubicación**: Cadena de destino para retorno de nativos
- **Función**: Desbloquea tokens nativos en retorno
- **Usado para**: Retorno de wrapped CONDOR y AVAX a su cadena nativa

## Flujo de Transferencia

### Ejemplo: Transferir AVAX de Fuji a Condor

```
1. Usuario en Fuji
   ↓
2. Llama a NativeTokenHome.send() con AVAX nativo
   ↓
3. NativeTokenHome bloquea AVAX en Fuji
   ↓
4. Teleporter Messenger envía mensaje cross-chain
   ↓
5. Teleporter Messenger en Condor recibe mensaje
   ↓
6. ERC20TokenRemote mintea WAVAX en Condor
   ↓
7. Usuario recibe WAVAX en Condor
```

### Ejemplo: Retornar WAVAX de Condor a Fuji

```
1. Usuario en Condor con WAVAX
   ↓
2. Llama a ERC20TokenHome.send() (o método equivalente)
   ↓
3. Quema WAVAX en Condor
   ↓
4. Teleporter Messenger envía mensaje cross-chain
   ↓
5. Teleporter Messenger en Fuji recibe mensaje
   ↓
6. NativeTokenHome desbloquea AVAX nativo en Fuji
   ↓
7. Usuario recibe AVAX nativo en Fuji
```

## Seguridad

### Consideraciones de Seguridad

1. **Colateralización**: Los contratos Home deben tener suficiente colateral bloqueado para respaldar tokens wrapped en circulación
2. **Teleporter Messenger**: Sistema de mensajería cross-chain verificado y auditado por Avalanche
3. **Permisos**: Contratos implementan control de acceso para funciones administrativas
4. **Testnet Only**: Este sistema está diseñado SOLO para testnet. No usar en producción sin auditorías completas

### Auditorías

Los contratos oficiales de Avalanche ICTT han sido auditados por:
- OpenZeppelin
- Halborn Security

**Referencias**:
- [OpenZeppelin Audit Report](https://blog.openzeppelin.com/avalanche-interchain-token-transfer-audit)
- [Avalanche Security](https://www.avax.network/security)

## Dependencias Tecnológicas

### Contratos
- **OpenZeppelin Contracts**: ^4.9.3 (ERC20, AccessControl)
- **Avalanche ICTT**: ^1.0.0 (TokenHome, TokenRemote, Teleporter)

### Desarrollo
- **Hardhat**: ^2.26.3
- **Ethers.js**: ^6.15.0
- **Node.js**: ≥16.0.0

## Limitaciones Conocidas

1. **Teleporter Addresses**: Las direcciones de Teleporter Messenger deben actualizarse según la red
2. **Fees**: Las transferencias cross-chain requieren fees en el token nativo de cada cadena
3. **Tiempo de Confirmación**: Las transferencias pueden tardar varios minutos dependiendo de la congestión
4. **Testnet Only**: Este proyecto es solo para pruebas en testnet

## Referencias

- [Avalanche ICTT Documentation](https://docs.avax.network/cross-chain/ictt)
- [Teleporter Documentation](https://docs.avax.network/cross-chain/teleporter)
- [Avalanche Subnets](https://docs.avax.network/subnets)
- [Builders Hub Examples](https://github.com/ava-labs/builders-hub)

