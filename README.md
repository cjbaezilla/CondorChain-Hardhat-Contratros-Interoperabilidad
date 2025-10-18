# Multi-Chain Bridge - ICTT (Interchain Token Transfer)

Sistema completo de transferencia de tokens intercadena entre **4 redes de Avalanche**: Condor Chain, Fuji C-Chain, Dispatch Testnet, y Echo Testnet, utilizando los contratos oficiales de Avalanche Teleporter.

> ⚠️ **TESTNET ONLY**: Este proyecto está diseñado exclusivamente para uso en testnet. Nunca usar en producción sin auditorías completas de seguridad.

**Redes Soportadas**: 4 | **Tokens**: CONDOR, MockUSDC | **Puentes**: 12 bidireccionales

## 🌟 Características

- ✅ **12 Puentes Bidireccionales** entre 4 redes Avalanche
- ✅ **4 Redes Soportadas**: Condor, Fuji, Dispatch, Echo
- ✅ **2 Tokens**: CONDOR (native) y MockUSDC (ERC20)
- ✅ **MockUSDC Token** con función de mint público para pruebas
- ✅ **Scripts Automatizados** de deployment y transferencia
- ✅ **Documentación Extensiva** con ejemplos de uso
- ✅ **Contratos Oficiales** de Avalanche ICTT
- ✅ **Soporte Multi-Chain** con arquitectura escalable

## 📋 Tabla de Contenidos

- [Quick Start](#-quick-start)
- [Puentes Implementados](#-puentes-implementados)
- [Prerequisitos](#-prerequisitos)
- [Instalación](#-instalación)
- [Uso](#-uso)
- [Documentación](#-documentación)
- [Arquitectura](#-arquitectura)
- [Scripts Disponibles](#-scripts-disponibles)
- [Testing](#-testing)
- [Troubleshooting](#-troubleshooting)
- [Contribuir](#-contribuir)
- [Licencia](#-licencia)

## 🚀 Quick Start

```bash
# 1. Clonar el repositorio
git clone <repository-url>
cd condor_bridge_hardhat

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Editar .env y añadir tu PRIVATE_KEY

# 4. Compilar contratos
npx hardhat compile

# ⚠️ PREREQUISITO CRÍTICO: Desplegar Teleporter en Condor Chain
# Ver docs/TELEPORTER_DEPLOYMENT.md para instrucciones detalladas
# npx hardhat run scripts/0_deploy_teleporter_condor.js --network condor

# 5. Desplegar MockUSDC en Fuji
npm run deploy:usdc

# 6. Mintear tokens de prueba
AMOUNT=1000 npm run mint:usdc

# 7. Transferir tokens (después de deployment completo)
AMOUNT=100 npm run transfer:usdc-to-condor
```

## 🌉 Puentes Implementados

Este proyecto implementa **12 puentes ICTT** para transferencias entre **4 redes**:

### Redes

| Red | Tipo | Chain ID | Estado |
|-----|------|----------|--------|
| **Condor** | Custom Subnet | 26530 | ✅ Active |
| **Fuji** | C-Chain Testnet | 43113 | ✅ Active |
| **Dispatch** | Subnet Testnet | 779672 | ✅ Active |
| **Echo** | Subnet Testnet | 173750 | ✅ Active |

### Tokens y Puentes

#### CONDOR Token (Native en Condor)
- **Condor ↔ Fuji**: Bidireccional (Native ↔ Wrapped)
- **Condor ↔ Dispatch**: Bidireccional (Native ↔ Wrapped)
- **Condor ↔ Echo**: Bidireccional (Native ↔ Wrapped)
- **Total**: 6 puentes

#### MockUSDC Token (ERC20 en Fuji)
- **Fuji ↔ Condor**: Bidireccional (ERC20 ↔ Wrapped)
- **Fuji ↔ Dispatch**: Bidireccional (ERC20 ↔ Wrapped)
- **Fuji ↔ Echo**: Bidireccional (ERC20 ↔ Wrapped)
- **Total**: 6 puentes

### Arquitectura Visual

```
                    ┌──────────────┐
                    │ CONDOR CHAIN │ (CONDOR native)
                    │  (Subnet)    │
                    └──────┬───────┘
                      ↓ ↑  │  ↓ ↑
            ┌─────────┴────┴─────┴──────┐
            ↓                ↓           ↓
    ┌───────────┐    ┌──────────┐   ┌──────────┐
    │FUJI C-CH  │    │DISPATCH  │   │  ECHO    │
    │(mUSDC)    │←──→│(Subnet)  │   │(Subnet)  │
    └───────────┘    └──────────┘   └──────────┘
         ↓  ↑             ↓  ↑           ↓  ↑
         └───┴─────────────┴─────────────┴──┘
          All connected via Teleporter ICTT

📊 Total: 4 Networks × 2 Tokens × Bidirectional = 12 Bridges
```

**Ver [docs/MULTI_CHAIN_ARCHITECTURE.md](docs/MULTI_CHAIN_ARCHITECTURE.md) para arquitectura completa**

## 📦 Prerequisitos

### Software

- **Node.js**: v16.0.0 o superior
- **npm**: v7.0.0 o superior
- **Git**: Para clonar el repositorio

### ⚠️ Teleporter en Todas las Redes (CRÍTICO)

**IMPORTANTE**: Antes de usar ICTT, Teleporter debe estar desplegado en CADA red.

**Estado de Teleporter por Red**:
- ✅ **Fuji C-Chain**: Desplegado
- ✅ **Condor Chain**: Desplegado
- ✅ **Dispatch**: Desplegado
- ✅ **Echo**: Desplegado

📚 **Ver [docs/TELEPORTER_DEPLOYMENT.md](docs/TELEPORTER_DEPLOYMENT.md)** para instrucciones completas.

**Scripts de Deployment Disponibles**:
```bash
npm run deploy:teleporter           # Condor Chain
npm run deploy:teleporter-fuji      # Fuji C-Chain
npm run deploy:teleporter-dispatch  # Dispatch Testnet
npm run deploy:teleporter-echo      # Echo Testnet
```

**Nota Importante**: Se descubrió que la dirección oficial del TeleporterRegistry en Fuji no contiene código desplegado. Por ello, se han creado scripts para desplegar TeleporterRegistry en todas las redes necesarias.

## 🔄 AWM Relayer (REQUERIDO)

Este proyecto utiliza direcciones **personalizadas** de Teleporter en 4 redes:
- **Fuji C-Chain**: `0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c`
- **Condor Chain**: `0x35d91EA1e070a710600057e58BFfab11d0eE4DcE`
- **Dispatch Testnet**: `0xa802b4B10e4376A552113445A442cCA007b079F3`
- **Echo Testnet**: `0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD`

### ¿Por qué ejecutar nuestro propio relayer?

Las direcciones oficiales de Teleporter (`0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf`) son monitoreadas por relayers públicos de Avalanche, pero **nuestras direcciones personalizadas NO lo son**.

**Sin un relayer activo**:
- ❌ Los mensajes cross-chain NO se retransmitirán
- ❌ Los bridges ICTT NO funcionarán
- ❌ Las transferencias entre redes quedarán pendientes indefinidamente

### Quick Start del Relayer

```bash
# Requisito: Go 1.21+ instalado
cd awm-relayer

# 1. Configurar credenciales
cp .env.relayer.example .env.relayer
# Editar .env.relayer con tu private key (con fondos en las 4 redes)

# 2. Compilar
go build -o awm-relayer ./relayer/main

# 3. Ejecutar
./start-relayer.sh
```

### Fondos Necesarios para el Relayer

El relayer necesita fondos en **todas** las redes para pagar gas:
- **Fuji**: 1-2 AVAX mínimo
- **Condor**: 10-20 tokens nativos
- **Dispatch**: 10-20 tokens nativos
- **Echo**: 10-20 tokens nativos

### Documentación Completa

📖 **[docs/AWM_RELAYER.md](docs/AWM_RELAYER.md)** - Guía completa en español:
- Instalación y configuración detallada
- Cómo obtener los Blockchain IDs y Subnet IDs
- Verificación y troubleshooting
- Costos operacionales y mantenimiento

---

### Fondos en Testnet

Necesitarás tokens nativos para gas fees:

#### AVAX en Fuji C-Chain

1. Visita [Avalanche Faucet](https://faucet.avax.network/)
2. Solicita tokens (recibirás ~2 AVAX)
3. Espera confirmación

#### Tokens en Otras Redes

**Condor Chain**:
- Contactar admin para obtener tokens CONDOR
- Necesitarás ~15-30 CONDOR (deployment + testing)

**Dispatch Testnet**:
- Contactar admin o verificar si existe faucet
- Necesitarás ~10-20 tokens nativos

**Echo Testnet**:
- Contactar admin o verificar si existe faucet  
- Necesitarás ~10-20 tokens nativos

### Wallet

Genera una wallet nueva para desarrollo (nunca uses tu wallet principal):

```bash
# Usando Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# O usando Hardhat console
npx hardhat console
> ethers.Wallet.createRandom().privateKey
```

## 🔧 Instalación

### 1. Clonar el Repositorio

```bash
git clone <repository-url>
cd condor_bridge_hardhat
```

### 2. Instalar Dependencias

```bash
npm install
```

### 3. Configurar Variables de Entorno

```bash
cp .env.example .env
```

Edita `.env` y añade tu clave privada:

```env
PRIVATE_KEY=tu_clave_privada_sin_0x
```

### 4. Compilar Contratos

```bash
npx hardhat compile
```

### 5. Dependencias del Proyecto

Este proyecto utiliza dependencias especializadas para Avalanche:

#### base-x (v5.0.1)
- **Propósito**: Decodificación CB58 para blockchain IDs de Avalanche
- **Uso**: Convierte blockchain IDs del formato CB58 (ej: `yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp`) al formato bytes32 hex requerido por los smart contracts
- **Ubicación**: `scripts/utils/config.js` - función `cb58ToHex()`
- **Ejemplo**:
  ```javascript
  const hex = cb58ToHex("yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp");
  // Resultado: "0x7fc93d85c6d62c5b2ac0b519c87010ea5294012d1e407030d6acd0021cac10d5"
  ```

#### avalanche (v3.16.0)
- **Propósito**: SDK de utilidades de Avalanche
- **Uso**: Funciones de utilidad para operaciones específicas de Avalanche
- **Nota**: Paquete deprecated pero usado para compatibilidad con herramientas existentes
- **Instalado como**: Dependencia de compatibilidad

### 6. Obtener Contratos ICTT

Los scripts incluyen código placeholder. Para deployment completo:

```bash
# Opción 1: Instalar paquete npm (si está disponible)
npm install @avalabs/avalanche-interchain-token-transfer

# Opción 2: Clonar repositorio oficial
cd ..
git clone https://github.com/ava-labs/avalanche-interchain-token-transfer.git
cd avalanche-interchain-token-transfer
npm install
npx hardhat compile
```

## 💻 Uso

### Desplegar MockUSDC

```bash
# Desplegar en Fuji C-Chain
npm run deploy:usdc

# Resultado: Dirección del contrato MockUSDC
```

### Mintear Mock USDC

```bash
# Mintear 1000 mUSDC para ti mismo
AMOUNT=1000 npm run mint:usdc

# Mintear para otra dirección
RECIPIENT=0x... AMOUNT=5000 npm run mint:usdc
```

### Desplegar Todos los Puentes

```bash
# Deployment completo automatizado
npm run deploy:all

# O paso a paso:
npm run deploy:usdc-bridge
npm run deploy:condor-bridge
npm run deploy:avax-bridge
npm run deploy:condor-wrapped
npm run deploy:avax-wrapped
```

### Transferir Tokens

```bash
# Transferir mUSDC de Fuji a Condor
AMOUNT=100 RECIPIENT=0x... npm run transfer:usdc-to-condor

# Retornar mUSDC de Condor a Fuji
AMOUNT=100 RECIPIENT=0x... npm run transfer:usdc-to-fuji
```

## 📚 Documentación

**📖 [Índice Completo de Documentación](docs/README.md)** - Comienza aquí para navegar toda la documentación

### Documentos Principales

#### 🚀 Primeros Pasos
- **[⚡ QUICK_START_MULTI_CHAIN.md](docs/QUICK_START_MULTI_CHAIN.md)**: **NUEVO** - Quick Start en 10 pasos
- **[⚠️ TELEPORTER_DEPLOYMENT.md](docs/TELEPORTER_DEPLOYMENT.md)**: **PREREQUISITO CRÍTICO** - Deployment de Teleporter
- **[🌐 DISPATCH_ECHO_SETUP.md](docs/DISPATCH_ECHO_SETUP.md)**: **NUEVO** - Setup de Dispatch y Echo
- **[💰 FUNDING.md](docs/FUNDING.md)**: Costos de gas y collateral por red
- **[📖 DEPLOYMENT.md](docs/DEPLOYMENT.md)**: Guía completa de deployment paso a paso

#### 🎓 Entendiendo el Sistema
- **[🌐 MULTI_CHAIN_ARCHITECTURE.md](docs/MULTI_CHAIN_ARCHITECTURE.md)**: **NUEVO** - Arquitectura con 4 redes y 12 puentes
- **[🏗️ ARCHITECTURE.md](docs/ARCHITECTURE.md)**: Arquitectura detallada de contratos ICTT
- **[📝 CONTRACTS.md](docs/CONTRACTS.md)**: Documentación técnica de contratos
- **[⚙️ CONFIGURATION.md](docs/CONFIGURATION.md)**: Configuración de las 4 redes

#### 💻 Uso
- **[🎮 USAGE.md](docs/USAGE.md)**: Guía de uso y ejemplos de código

📚 **Ver [docs/README.md](docs/README.md) para roadmaps de lectura, búsqueda rápida por tema, y más.**

## 🏗️ Arquitectura

### Componentes Principales

```
condor_bridge_hardhat/
├── contracts/
│   └── MockUSDC.sol           # Token de prueba (6 decimales)
├── scripts/
│   ├── utils/
│   │   └── config.js          # Configuración y helpers
│   ├── 1_deploy_mock_usdc.js  # Deploy MockUSDC
│   ├── 2_deploy_usdc_bridge.js # Deploy USDC bridge
│   ├── 3_deploy_condor_native_bridge.js
│   ├── 4_deploy_avax_native_bridge.js
│   ├── 5_deploy_condor_wrapped_bridge.js
│   ├── 6_deploy_avax_wrapped_bridge.js
│   ├── deploy_all.js          # Master deployment script
│   ├── mint_mock_usdc.js
│   ├── transfer_usdc_to_condor.js
│   └── transfer_usdc_to_fuji.js
├── docs/                      # Documentación completa
├── hardhat.config.js          # Configuración de Hardhat
└── deployments.json           # Direcciones de contratos (auto-generado)
```

### Redes

| Red | Chain ID | Blockchain ID | RPC | Faucet/Admin |
|-----|----------|---------------|-----|--------------|
| **Condor** | 26530 | is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz | [Ver config] | Admin |
| **Fuji** | 43113 | yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp | api.avax-test... | [Faucet](https://faucet.avax.network/) |
| **Dispatch** | 779672 | 2D8RG4UpSXbPbvPCAWppNJyqTG2i2CAXSkTgmTBBvs7GKNZjsY | subnets.avax... | Admin |
| **Echo** | 173750 | 98qnjenm7MBd8G2cPZoRvZrgJC33JGSAAKghsQ6eojbLCeRNp | subnets.avax... | Admin |

**Ver [docs/CONFIGURATION.md](docs/CONFIGURATION.md) para detalles completos de cada red.**

### Direcciones de Teleporter

Direcciones de los contratos Teleporter desplegados en cada red:

| Red | Teleporter Messenger | Teleporter Registry |
|-----|----------------------|---------------------|
| **Condor** | `0x35d91EA1e070a710600057e58BFfab11d0eE4DcE` | `0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD` |
| **Fuji** | `0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c` | `0x454cc81eC679973965D6497410aF3239dEdEA506` |
| **Dispatch** | `0xa802b4B10e4376A552113445A442cCA007b079F3` | `0x96853087C9E364FE9554fD6FCFE13BcD942b04d5` |
| **Echo** | `0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD` | `0x83E7a4dA76B38d814786Ab1270f5Af6D6f9213Dd` |

**Nota**: Estas direcciones están configuradas en `scripts/utils/config.js` y se utilizan en todos los scripts de deployment.

### Relayers

Los **relayers** son servicios externos que retransmiten mensajes entre blockchains en el sistema Teleporter. No son parte del código del proyecto, sino infraestructura independiente.

**¿Qué hacen los Relayers?**
- Monitorean mensajes Teleporter en la blockchain origen
- Agregan firmas BLS de los validadores
- Envían mensajes firmados a la blockchain destino
- Reciben fees como incentivo (configurables por mensaje)

**Relayer Oficial de Avalanche**
- **Nombre**: AWM Relayer (Avalanche Warp Messaging Relayer) / ICM Relayer
- **Repositorio**: [ava-labs/icm-services](https://github.com/ava-labs/icm-services)
- **Documentación**: [ICM Relayer Docs](https://docs.avax.network/cross-chain/awm-relayer)

**Configuración en este Proyecto**
- Los contratos usan `allowedRelayerAddresses: []` (lista vacía)
- Esto significa: **cualquier relayer puede retransmitir los mensajes**
- Fees por defecto: ~0.01 tokens nativos (AVAX/CONDOR) por mensaje
- Los relayers cobran estos fees automáticamente al entregar mensajes

**Ejecutar tu Propio Relayer (Opcional)**

Si deseas ejecutar tu propio relayer:

1. Clona el repositorio oficial:
```bash
git clone https://github.com/ava-labs/icm-services.git
cd icm-services
```

2. Configura el relayer para tus redes (Condor, Fuji, Dispatch, Echo)

3. Ejecuta el relayer:
```bash
./build/awm-relayer --config-file relayer-config.json
```

**Ver [docs/FUNDING.md](docs/FUNDING.md) para información detallada sobre fees de relayers.**

## 🛠️ Scripts Disponibles

### Deployment de Teleporter

```bash
npm run deploy:teleporter           # Desplegar Teleporter en Condor
npm run deploy:teleporter-fuji      # Desplegar Teleporter en Fuji
npm run deploy:teleporter-dispatch  # Desplegar Teleporter en Dispatch
npm run deploy:teleporter-echo      # Desplegar Teleporter en Echo
```

### Deployment de Tokens y Puentes

```bash
npm run deploy:usdc              # Desplegar MockUSDC en Fuji
npm run deploy:usdc-bridge       # Desplegar puente mUSDC
npm run deploy:condor-bridge     # Desplegar puente CONDOR nativo
npm run deploy:avax-bridge       # Desplegar puente AVAX nativo
npm run deploy:condor-wrapped    # Desplegar puente CONDOR wrapped (retorno)
npm run deploy:avax-wrapped      # Desplegar puente AVAX wrapped (retorno)
npm run deploy:all               # Desplegar todo automáticamente
```

### Interacción

```bash
npm run mint:usdc                # Mintear MockUSDC en Fuji
npm run transfer:usdc-to-condor  # Transferir mUSDC a Condor
npm run transfer:usdc-to-fuji    # Retornar mUSDC a Fuji
```

### Desarrollo

```bash
npm run compile                  # Compilar contratos
npm run test                     # Ejecutar tests
npm run clean                    # Limpiar artifacts
```

## 🧪 Testing

```bash
# Ejecutar todos los tests
npm test

# Ejecutar test específico
npx hardhat test test/MockUSDC.test.js

# Con cobertura de código
npx hardhat coverage
```

### Ejemplo de Test

```javascript
describe("MockUSDC", function () {
  it("Should have 6 decimals", async function () {
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    const mockUSDC = await MockUSDC.deploy();
    
    expect(await mockUSDC.decimals()).to.equal(6);
  });
  
  it("Should allow anyone to mint", async function () {
    const amount = ethers.parseUnits("1000", 6);
    await mockUSDC.mint(addr1.address, amount);
    expect(await mockUSDC.balanceOf(addr1.address)).to.equal(amount);
  });
});
```

## 🐛 Troubleshooting

### Error: "Insufficient funds"

**Solución**: Obtén tokens testnet:
- Fuji: https://faucet.avax.network/
- Condor: Contacta al administrador

### Error: "Contract not found"

**Solución**: Compila los contratos primero:
```bash
npx hardhat clean
npx hardhat compile
```

### Error: "Teleporter not found"

**Solución**: Verifica las direcciones de Teleporter en `scripts/utils/config.js` y actualiza según sea necesario.

### Más Problemas?

Consulta la [sección de Troubleshooting en DEPLOYMENT.md](docs/DEPLOYMENT.md#troubleshooting)

## 📖 Recursos Adicionales

### Documentación Oficial

- [Avalanche Docs](https://docs.avax.network/)
- [Teleporter Documentation](https://docs.avax.network/cross-chain/teleporter)
- [ICTT GitHub](https://github.com/ava-labs/avalanche-interchain-token-transfer)
- [Builders Hub](https://github.com/ava-labs/builders-hub)

### Ejemplos de Referencia

Este proyecto se basa en los ejemplos de:
- https://github.com/ava-labs/builders-hub/tree/master/components/toolbox/console/ictt/setup

### Comunidad

- [Avalanche Forum](https://forum.avax.network/)
- [Discord Oficial](https://chat.avax.network/)
- [Twitter](https://twitter.com/avalancheavax)

## 🤝 Contribuir

Las contribuciones son bienvenidas! Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

### Guidelines

- Todos los comentarios en código deben estar en inglés
- Documentación de usuario en español
- Seguir principios DRY y KISS
- Añadir tests para nuevas funcionalidades

## ⚠️ Advertencias de Seguridad

1. **Solo Testnet**: Este proyecto es SOLO para testnet
2. **No usar en Producción**: Requiere auditorías de seguridad
3. **Clave Privada**: Nunca commitear claves privadas al repositorio
4. **Wallet Separada**: Usar wallet diferente para desarrollo
5. **MockUSDC**: El token mock NO tiene valor real

## 📄 Licencia

Este proyecto está licenciado bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 🙏 Agradecimientos

- [Avalanche Team](https://www.avax.network/) por los contratos ICTT
- [OpenZeppelin](https://www.openzeppelin.com/) por los contratos base
- Comunidad de Avalanche por el soporte

---

## 📞 Soporte

¿Necesitas ayuda?

1. Revisa la [Documentación](docs/)
2. Consulta los [Issues](../../issues) del repositorio
3. Únete al [Discord de Avalanche](https://chat.avax.network/)

---

<div align="center">

**Hecho con ❤️ para la comunidad de Avalanche**

[Documentación](docs/) • [Reportar Bug](../../issues) • [Solicitar Feature](../../issues)

</div>

