# Deployment de Teleporter en Condor Chain

## 🆕 Actualizaciones Recientes y Correcciones

### Problemas Identificados y Resueltos

Durante el desarrollo y testing, se identificaron los siguientes problemas críticos:

#### 1. TeleporterRegistry en Fuji No Funcional

**Problema**: La dirección oficial documentada del TeleporterRegistry en Fuji (`0x827364Da64e8f8466c23520d81731e94c8DDe510`) no contenía código desplegado, causando que todos los deployments fallaran con el error:

```
Transaction reverted: function returned an unexpected amount of data
```

**Solución**: Se creó el script `deploy_teleporter_fuji.js` que despliega tanto TeleporterMessenger como TeleporterRegistry en Fuji, similar al proceso para Condor.

#### 2. Conversión de Blockchain IDs (CB58 a Hex)

**Problema**: Los contratos ICTT requieren blockchain IDs en formato bytes32 (hex), pero Avalanche los proporciona en formato CB58:
- CB58: `yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp`
- Hex: `0x7fc93d85c6d62c5b2ac0b519c87010ea5294012d1e407030d6acd0021cac10d5`

Intentar usar el formato CB58 directamente causaba:
```
invalid BytesLike value (argument="value", value="yH8D7Th...", code=INVALID_ARGUMENT)
```

**Solución**: Se implementó la función `cb58ToHex()` en `scripts/utils/config.js` usando la librería `base-x` para realizar la conversión automáticamente.

#### 3. Gas Price Insuficiente en Subnets Custom

**Problema**: Las subnets custom (Condor, Dispatch, Echo) requieren un gas price mínimo de 25 gwei, pero el script estaba usando solo 2.8 gwei, causando:
```
transaction underpriced: pool minimum fee cap (25000000000)
```

**Solución**: Se actualizó `deployWithGasEstimation()` para garantizar un gas price mínimo de 25 gwei en todas las redes.

### Nuevos Scripts Disponibles

Se han agregado scripts de deployment para todas las redes:

```bash
# Desplegar en Condor Chain
npm run deploy:teleporter

# Desplegar en Fuji C-Chain
npm run deploy:teleporter-fuji

# Desplegar en Dispatch Testnet
npm run deploy:teleporter-dispatch

# Desplegar en Echo Testnet
npm run deploy:teleporter-echo
```

### Nuevas Dependencias

#### base-x (v5.0.1)
- **Propósito**: Decodificación CB58 para blockchain IDs
- **Razón**: Más liviano que el SDK completo de Avalanche
- **Uso**: `cb58ToHex()` en `scripts/utils/config.js`

#### avalanche (v3.16.0)
- **Estado**: Deprecated pero incluido para compatibilidad
- **Uso**: Funciones auxiliares de Avalanche

---

## Prerequisito Crítico

⚠️ **IMPORTANTE**: Antes de desplegar los puentes ICTT, **DEBES desplegar Teleporter en TODAS las redes**. 

**Redes que requieren deployment de Teleporter**:
- ✅ Condor Chain (usar script existente)
- ⚠️ Fuji C-Chain (direcciones oficiales no funcionan - usar nuevo script)
- ❌ Dispatch Testnet (usar nuevo script)
- ❌ Echo Testnet (usar nuevo script)

## ¿Qué es Teleporter?

Teleporter es el sistema de mensajería cross-chain de Avalanche que permite la comunicación entre diferentes subnets. Los contratos ICTT dependen completamente de Teleporter para funcionar.

**Componentes de Teleporter**:
1. **TeleporterMessenger**: Contrato principal que maneja mensajes cross-chain
2. **TeleporterRegistry**: Registro de versiones del messenger

## Opción 1: Obtener Direcciones del Administrador (Recomendado)

Si Condor Chain ya tiene Teleporter desplegado:

```javascript
// Verificar si Teleporter existe
npx hardhat console --network condor

> const teleporterAddress = "0x..." // Obtener del administrador
> const code = await ethers.provider.getCode(teleporterAddress)
> if (code !== "0x") {
    console.log("✅ Teleporter está desplegado en:", teleporterAddress)
  } else {
    console.log("❌ Teleporter NO está desplegado")
  }
```

**Contacta al administrador de Condor Chain** para obtener:
- Dirección de TeleporterMessenger
- Dirección de TeleporterRegistry

## Opción 2: Desplegar Teleporter Manualmente

Si Teleporter NO está desplegado en Condor Chain, debes desplegarlo tú mismo.

### Paso 1: Clonar el Repositorio de Teleporter

```bash
cd ..
git clone https://github.com/ava-labs/teleporter.git
cd teleporter
```

### Paso 2: Instalar Dependencias

```bash
cd contracts
npm install
```

### Paso 3: Compilar Contratos

```bash
npm run build
```

### Paso 4: Configurar Network en Hardhat

Edita `hardhat.config.ts` (o `.js`) y añade Condor Chain:

```javascript
networks: {
  condor: {
    url: "https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc",
    chainId: 26530,
    accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
  }
}
```

### Paso 5: Desplegar TeleporterMessenger

```bash
# Crear script de deployment: scripts/deploy_teleporter_condor.js
```

```javascript
const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying TeleporterMessenger on Condor Chain...\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Balance:", hre.ethers.formatEther(balance), "CONDOR\n");

  // Deploy TeleporterMessenger
  const TeleporterMessenger = await hre.ethers.getContractFactory("TeleporterMessenger");
  const teleporterMessenger = await TeleporterMessenger.deploy();
  await teleporterMessenger.waitForDeployment();
  
  const messengerAddress = await teleporterMessenger.getAddress();
  console.log("✅ TeleporterMessenger deployed:", messengerAddress);

  // Deploy TeleporterRegistry
  const TeleporterRegistry = await hre.ethers.getContractFactory("TeleporterRegistry");
  const teleporterRegistry = await TeleporterRegistry.deploy([
    {
      version: 1,
      protocolAddress: messengerAddress
    }
  ]);
  await teleporterRegistry.waitForDeployment();
  
  const registryAddress = await teleporterRegistry.getAddress();
  console.log("✅ TeleporterRegistry deployed:", registryAddress);

  console.log("\n📝 Save these addresses:");
  console.log("====================================");
  console.log("TeleporterMessenger:", messengerAddress);
  console.log("TeleporterRegistry:", registryAddress);
  console.log("====================================\n");

  console.log("💡 Update scripts/utils/config.js with these addresses");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
```

```bash
# Ejecutar deployment
npx hardhat run scripts/deploy_teleporter_condor.js --network condor
```

### Paso 6: Verificar Deployment

```javascript
// Verificar que Teleporter funciona
npx hardhat console --network condor

> const messenger = await ethers.getContractAt(
    "TeleporterMessenger",
    "0xYOUR_DEPLOYED_ADDRESS"
  )
> await messenger.messageNonce()
0n // Debería retornar 0 si es nuevo

> await messenger.getCurrentBlockchainID()
// Debería retornar el blockchain ID de Condor
```

## Actualizar Configuración del Proyecto

Una vez desplegado Teleporter, actualiza `scripts/utils/config.js`:

```javascript
const NETWORKS = {
  condor: {
    name: "Condor Revival",
    chainId: 26530,
    rpcUrl: "https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc",
    blockchainId: "is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz",
    // ✅ ACTUALIZAR CON DIRECCIONES REALES DESPLEGADAS
    teleporterMessenger: "0xYOUR_MESSENGER_ADDRESS",
    teleporterRegistry: "0xYOUR_REGISTRY_ADDRESS",
  },
  // ...
};
```

## Opción 3: Usar Script Automatizado

Hemos creado un script automatizado para este proyecto:

```bash
# Crear el script
cat > scripts/0_deploy_teleporter_condor.js << 'EOF'
// Ver contenido del script arriba
EOF

# Ejecutar
npx hardhat run scripts/0_deploy_teleporter_condor.js --network condor
```

## Verificación Completa

Antes de continuar con ICTT, verifica:

### 1. Teleporter en Condor

```javascript
npx hardhat console --network condor
> const messenger = await ethers.getContractAt("TeleporterMessenger", "0xYOUR_ADDRESS")
> await messenger.messageNonce()
0n // OK
```

### 2. Teleporter en Fuji (ya desplegado)

```javascript
npx hardhat console --network fuji
> const messenger = await ethers.getContractAt(
    "TeleporterMessenger",
    "0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf"
  )
> await messenger.messageNonce()
// Debería retornar un número > 0 (mensajes ya enviados)
```

## Costos Estimados

- **TeleporterMessenger**: ~2-5 CONDOR (gas)
- **TeleporterRegistry**: ~1-2 CONDOR (gas)
- **Total**: ~3-7 CONDOR tokens

**Asegúrate de tener suficiente balance antes de desplegar**.

## Troubleshooting

### Error: "Out of gas"

**Solución**: Aumenta el gas limit en hardhat.config.js:

```javascript
networks: {
  condor: {
    gas: 10000000, // 10M gas
    gasPrice: 25000000000, // 25 gwei
    // ...
  }
}
```

### Error: "Contract size too large"

**Solución**: Teleporter es un contrato grande. Verifica que:
1. La red Condor soporte contratos grandes
2. El límite de tamaño de contrato esté configurado correctamente

### Error: "Nonce too high" o "Nonce too low"

**Solución**:
```bash
# Limpiar cache de Hardhat
npx hardhat clean
rm -rf cache artifacts
npx hardhat compile
```

## Siguiente Paso

Una vez que Teleporter esté desplegado en Condor Chain:

1. ✅ Actualiza `scripts/utils/config.js` con las direcciones
2. ✅ Verifica que ambos Teleporters funcionan
3. ✅ Continúa con el deployment de ICTT: `npm run deploy:usdc`

## Referencias

- [Teleporter GitHub](https://github.com/ava-labs/teleporter)
- [Teleporter Documentation](https://docs.avax.network/cross-chain/teleporter)
- [Avalanche Cross-Chain](https://docs.avax.network/cross-chain)

---

⚠️ **IMPORTANTE**: Sin Teleporter desplegado en Condor Chain, **NO PODRÁS** usar los puentes ICTT. Este es un prerequisito absolutamente necesario.

