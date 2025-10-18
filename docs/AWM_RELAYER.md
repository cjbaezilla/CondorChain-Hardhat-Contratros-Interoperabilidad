# Guía del AWM Relayer Multi-Red

Esta guía proporciona instrucciones completas para configurar y ejecutar el AWM (Avalanche Warp Messaging) Relayer para retransmitir mensajes cross-chain entre las 4 redes del proyecto.

---

## Tabla de Contenidos

1. [¿Qué es el AWM Relayer?](#qué-es-el-awm-relayer)
2. [¿Por qué lo necesitamos?](#por-qué-lo-necesitamos)
3. [Prerequisitos](#prerequisitos)
4. [Instalación](#instalación)
5. [Configuración](#configuración)
6. [Ejecución](#ejecución)
7. [Verificación](#verificación)
8. [Costos Operacionales](#costos-operacionales)
9. [Mantenimiento](#mantenimiento)
10. [Troubleshooting](#troubleshooting)

---

## ¿Qué es el AWM Relayer?

El **AWM Relayer** es un software de código abierto desarrollado por Ava Labs que actúa como **puente de comunicación** entre diferentes blockchains de Avalanche.

### Función Principal

El relayer realiza tres tareas fundamentales:

1. **Monitorea** eventos de mensajes cross-chain en las cadenas origen
2. **Recopila** firmas de validadores (Warp signatures) 
3. **Retransmite** los mensajes firmados a las cadenas destino

### Arquitectura Multi-Red

Este proyecto está configurado para operar con **4 redes**:

```
    Fuji C-Chain
         ↕
    Condor Chain  ←→  Dispatch Testnet
         ↕                 ↕
    Echo Testnet  ←────────┘
```

El relayer maneja hasta **12 rutas bidireccionales** simultáneas entre todas las combinaciones de redes.

---

## ¿Por qué lo necesitamos?

### Direcciones Personalizadas de Teleporter

Este proyecto utiliza **direcciones personalizadas** de TeleporterMessenger en lugar de las direcciones oficiales:

| Red | Dirección TeleporterMessenger |
|-----|-------------------------------|
| Fuji | `0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c` |
| Condor | `0x35d91EA1e070a710600057e58BFfab11d0eE4DcE` |
| Dispatch | `0xa802b4B10e4376A552113445A442cCA007b079F3` |
| Echo | `0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD` |

**Dirección oficial** (no usada): `0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf`

### Problema

Los relayers públicos de Avalanche **solo monitorean la dirección oficial**. Por lo tanto:

- ❌ Los relayers públicos **NO detectarán** nuestros mensajes
- ❌ Los mensajes cross-chain **NO se retransmitirán** automáticamente
- ❌ Los bridges ICTT **NO funcionarán** sin un relayer

### Solución

Ejecutar nuestro **propio AWM Relayer** configurado con nuestras direcciones personalizadas.

---

## Prerequisitos

### 1. Software Requerido

#### Go 1.21 o superior

Verifica la instalación:

```bash
go version
# Debe mostrar: go version go1.21.x o superior
```

Si no está instalado, descarga desde: https://go.dev/dl/

#### Git (ya instalado)

```bash
git --version
```

### 2. Fondos en Todas las Redes

El relayer necesita **pagar gas** en la cadena destino cada vez que retransmite un mensaje.

#### Fondos Mínimos Recomendados

| Red | Token Nativo | Mínimo Recomendado | Cómo Obtener |
|-----|--------------|-------------------|--------------|
| **Fuji C-Chain** | AVAX | 1-2 AVAX | [Faucet Oficial](https://faucet.avax.network/) |
| **Condor Chain** | CONDOR | 10-20 tokens | Contactar administrador |
| **Dispatch Testnet** | DISPATCH | 10-20 tokens | Contactar administrador |
| **Echo Testnet** | ECHO | 10-20 tokens | Contactar administrador |

#### Verificar Balances

```javascript
// Usando Hardhat console
npx hardhat console --network fuji
> const balance = await ethers.provider.getBalance("0xTU_RELAYER_ADDRESS")
> ethers.formatEther(balance)

npx hardhat console --network condor
> const balance = await ethers.provider.getBalance("0xTU_RELAYER_ADDRESS")
> ethers.formatEther(balance)

// Repetir para dispatch y echo
```

### 3. Private Key

Necesitas una **wallet dedicada** para el relayer con fondos en las 4 redes.

**⚠️ SEGURIDAD:**
- Usa una wallet **separada**, no tu wallet principal
- Nunca compartas la private key
- Guárdala de forma segura

---

## Instalación

### Paso 1: Navegar al directorio

El AWM Relayer ya está clonado en el proyecto:

```bash
cd awm-relayer
```

### Paso 2: Verificar Go

```bash
go version
```

### Paso 3: Compilar el Relayer

```bash
go build -o awm-relayer ./relayer/main
```

**Salida esperada:**

```
go: downloading github.com/ava-labs/...
...
(compilación exitosa sin errores)
```

Esto creará el binario `awm-relayer` (o `awm-relayer.exe` en Windows).

### Paso 4: Verificar el binario

```bash
# En Linux/Mac
./awm-relayer --help

# En Windows
.\awm-relayer.exe --help
```

Deberías ver el menú de ayuda del relayer.

---

## Configuración

### Información Técnica de las Redes

#### Blockchain IDs (formato CB58)

| Red | Blockchain ID |
|-----|---------------|
| Fuji C-Chain | `yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp` |
| Condor Chain | `is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz` |
| Dispatch Testnet | `2D8RG4UpSXbPbvPCAWppNJyqTG2i2CAXSkTgmTBBvs7GKNZjsY` |
| Echo Testnet | `98qnjenm7MBd8G2cPZoRvZrgJC33JGSAAKghsQ6eojbLCeRNp` |

#### Subnet IDs

| Red | Subnet ID |
|-----|-----------|
| Fuji C-Chain | `11111111111111111111111111111111LpoYY` (Primary Network) |
| Condor Chain | `2Bbh3uULbfoVS5yAsjkwrhR2hwQNMwrS9crzAiLhVNTpJSK95J` |
| Dispatch Testnet | `7WtoAMPhrmh5KosDUsFL9yTcvw7YSxiKHPpdfs4JsgW47oZT5` |
| Echo Testnet | `i9gFpZQHPLcGfZaQLiwFAStddQD7iTKBpFfurPFJsXm1CkTZK` |

#### Endpoints

| Red | Chain ID | RPC | WebSocket |
|-----|----------|-----|-----------|
| Fuji | 43113 | `https://api.avax-test.network/ext/bc/C/rpc` | `wss://api.avax-test.network/ext/bc/C/ws` |
| Condor | 26530 | `https://143.198.64.113.sslip.io/ext/bc/.../rpc` | `wss://143.198.64.113.sslip.io/ext/bc/.../ws` |
| Dispatch | 779672 | `https://subnets.avax.network/dispatch/testnet/rpc` | `wss://subnets.avax.network/dispatch/testnet/ws` |
| Echo | 173750 | `https://subnets.avax.network/echo/testnet/rpc` | `wss://subnets.avax.network/echo/testnet/ws` |

### Archivo de Configuración: relayer-config.json

El archivo `awm-relayer/relayer-config.json` ya está creado con la configuración base.

**Estructura:**

```json
{
  "log-level": "info",
  "info-api": {
    "base-url": "https://api.avax-test.network"
  },
  "p-chain-api": {
    "base-url": "https://api.avax-test.network"
  },
  "source-blockchains": [...],
  "destination-blockchains": [...]
}
```

#### Secciones Importantes

**1. `source-blockchains`**: Redes que el relayer monitorea para nuevos mensajes

Cada entrada incluye:
- `subnet-id`: ID de la subnet
- `blockchain-id`: ID de la blockchain (CB58)
- `rpc-endpoint`: Endpoint HTTP/HTTPS
- `ws-endpoint`: Endpoint WebSocket (opcional pero recomendado)
- `message-contracts`: Direcciones de TeleporterMessenger a monitorear

**2. `destination-blockchains`**: Redes donde el relayer enviará mensajes

Cada entrada incluye:
- `subnet-id`: ID de la subnet
- `blockchain-id`: ID de la blockchain (CB58)
- `rpc-endpoint`: Endpoint HTTP/HTTPS
- `account-private-key`: Private key del relayer (variable de entorno)

### Variables de Entorno: .env.relayer

#### Paso 1: Copiar el ejemplo

```bash
cp .env.relayer.example .env.relayer
```

#### Paso 2: Editar .env.relayer

```bash
# En Windows
notepad .env.relayer

# En Linux/Mac
nano .env.relayer
```

#### Paso 3: Configurar las variables

```bash
# Private key del relayer (SIN el prefijo 0x)
RELAYER_PRIVATE_KEY=tu_private_key_aqui_sin_0x

# Dirección del relayer (CON el prefijo 0x)
RELAYER_REWARD_ADDRESS=0xTuDireccionAqui
```

**Ejemplo:**

```bash
RELAYER_PRIVATE_KEY=1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef
RELAYER_REWARD_ADDRESS=0x742d35Cc6634C0532925a3b844Bc454e4438f44e
```

**⚠️ SEGURIDAD:** Nunca compartas tu `.env.relayer` ni lo subas a Git.

### Actualizar Blockchain IDs y Subnet IDs

Si tienes los IDs reales de Dispatch y Echo, actualiza `relayer-config.json`:

```json
{
  "blockchain-id": "ID_REAL_AQUI",
  "subnet-id": "SUBNET_ID_REAL_AQUI"
}
```

Si no los tienes, el relayer puede funcionar pero es recomendable obtenerlos.

---

## Ejecución

### Método 1: Script Automatizado (Recomendado)

```bash
# En Linux/Mac
./start-relayer.sh

# En Windows PowerShell
bash start-relayer.sh
# O ejecuta los comandos del script manualmente
```

El script:
1. ✅ Verifica que existan los archivos de configuración
2. ✅ Carga las variables de entorno
3. ✅ Compila el relayer si es necesario
4. ✅ Muestra advertencias importantes
5. ✅ Ejecuta el relayer

### Método 2: Ejecución Manual

```bash
# Cargar variables de entorno
source .env.relayer  # En Linux/Mac
# O manualmente exportar en Windows

# Ejecutar el relayer
./awm-relayer --config-file relayer-config.json --log-level info
```

### Flags Importantes

| Flag | Descripción | Valores |
|------|-------------|---------|
| `--config-file` | Ruta al archivo de configuración | `relayer-config.json` |
| `--log-level` | Nivel de logging | `debug`, `info`, `warn`, `error` |

### Logs de Inicio Esperados

```
{"level":"info","timestamp":"2025-10-16T...","msg":"Initializing relayer"}
{"level":"info","msg":"Connecting to source blockchain","blockchainID":"yH8D7ThN..."}
{"level":"info","msg":"Listening for messages","contract":"0xC7e221709bB6..."}
{"level":"info","msg":"Connecting to source blockchain","blockchainID":"is1jTgS2..."}
{"level":"info","msg":"Listening for messages","contract":"0x35d91EA1..."}
...
{"level":"info","msg":"Relayer initialization complete"}
```

### Ejecutar en Segundo Plano

#### Linux/Mac

```bash
nohup ./awm-relayer --config-file relayer-config.json --log-level info > relayer.log 2>&1 &
```

#### Windows

```powershell
Start-Process -NoNewWindow -FilePath ".\awm-relayer.exe" -ArgumentList "--config-file","relayer-config.json","--log-level","info" -RedirectStandardOutput "relayer.log"
```

---

## Verificación

### 1. Verificar que el Relayer está Corriendo

```bash
# Ver logs en tiempo real
tail -f relayer.log  # Linux/Mac
Get-Content relayer.log -Wait  # Windows PowerShell
```

### 2. Logs de Conexión Exitosa

Busca estos mensajes en los logs:

```
{"level":"info","msg":"Listening for messages","contract":"0xC7e221709bB6...","blockchain":"yH8D7..."}
{"level":"info","msg":"Listening for messages","contract":"0x35d91EA1...","blockchain":"is1jTgS2..."}
{"level":"info","msg":"Listening for messages","contract":"0x84Da1075...","blockchain":"DISPATCH..."}
{"level":"info","msg":"Listening for messages","contract":"0xa802b4B1...","blockchain":"ECHO..."}
```

Debes ver **4 mensajes** de "Listening for messages", uno por cada red.

### 3. Logs de Mensaje Retransmitido

Cuando el relayer retransmite un mensaje exitosamente:

```
{"level":"info","msg":"Received ICM message","sourceBlockchain":"yH8D7...","messageID":"0x..."}
{"level":"info","msg":"Relaying message","sourceBlockchain":"yH8D7...","destinationBlockchain":"is1jTgS2..."}
{"level":"info","msg":"Message delivered successfully","messageID":"0x...","txHash":"0x..."}
```

### 4. Prueba End-to-End

Realiza una transferencia cross-chain y verifica que se complete:

```bash
# Ejemplo: Transferir USDC de Fuji a Condor
npx hardhat run scripts/transfer_usdc_to_condor.js --network fuji
```

Observa los logs del relayer para ver:
1. "Received ICM message" (mensaje detectado en Fuji)
2. "Relaying message" (retransmitiendo a Condor)
3. "Message delivered successfully" (mensaje entregado)

### 5. Verificar Balances del Relayer

Monitorea que el relayer tenga fondos suficientes:

```javascript
// Script de verificación rápida
const networks = ['fuji', 'condor', 'dispatch', 'echo'];
const relayerAddress = "0xTU_RELAYER_ADDRESS";

for (const network of networks) {
  const balance = await ethers.provider.getBalance(relayerAddress);
  console.log(`${network}: ${ethers.formatEther(balance)} tokens`);
}
```

---

## Costos Operacionales

### Estimación de Gas por Mensaje

| Red Destino | Gas por Mensaje | Costo Aprox. |
|-------------|----------------|--------------|
| Fuji C-Chain | ~100,000 gas | ~0.0025 AVAX |
| Condor Chain | ~100,000 gas | ~0.0025 tokens |
| Dispatch Testnet | ~100,000 gas | ~0.0025 tokens |
| Echo Testnet | ~100,000 gas | ~0.0025 tokens |

### Frecuencia de Transacciones

Depende del uso de los bridges:
- **Bajo uso**: 1-10 mensajes/día por ruta
- **Uso moderado**: 50-100 mensajes/día por ruta
- **Alto uso**: 500+ mensajes/día por ruta

### Costo Estimado Mensual

**Escenario de bajo uso** (10 mensajes/día, 300 mensajes/mes):

| Red | Costo Mensual |
|-----|---------------|
| Fuji | ~0.75 AVAX (~$30 USD) |
| Condor | ~0.75 tokens |
| Dispatch | ~0.75 tokens |
| Echo | ~0.75 tokens |

**Total**: ~3 tokens nativos por red al mes

### Recompensas del Relayer

El relayer puede recibir recompensas si los usuarios especifican fees en sus mensajes cross-chain.

La dirección configurada en `RELAYER_REWARD_ADDRESS` recibirá estas recompensas.

### Fondeo del Relayer

**Recomendación**: Configurar alertas cuando el balance baje de:
- 0.5 AVAX en Fuji
- 5 tokens en cada subnet

Script de monitoreo automático (ver `scripts/monitor_relayer_balance.js` - por crear).

---

## Mantenimiento

### Actualización del Relayer

```bash
cd awm-relayer

# Hacer backup de la configuración
cp relayer-config.json relayer-config.json.backup
cp .env.relayer .env.relayer.backup

# Obtener última versión
git pull origin main

# Recompilar
go build -o awm-relayer ./relayer/main

# Verificar compilación
./awm-relayer --help

# Reiniciar relayer
./start-relayer.sh
```

### Monitoreo de Balances

Script recomendado para ejecutar diariamente:

```javascript
// scripts/check_relayer_balances.js
const RELAYER_ADDRESS = process.env.RELAYER_REWARD_ADDRESS;
const THRESHOLDS = {
  fuji: ethers.parseEther("0.5"),
  condor: ethers.parseEther("5"),
  dispatch: ethers.parseEther("5"),
  echo: ethers.parseEther("5")
};

// Verificar cada red y enviar alerta si está bajo
```

### Backup y Recuperación

**Archivos críticos a respaldar:**
1. `.env.relayer` (credenciales)
2. `relayer-config.json` (configuración)
3. Logs del relayer

```bash
# Backup automático
mkdir -p backups
cp .env.relayer backups/.env.relayer.$(date +%Y%m%d)
cp relayer-config.json backups/relayer-config.json.$(date +%Y%m%d)
```

### Logs y Debugging

#### Aumentar nivel de logging

```bash
./awm-relayer --config-file relayer-config.json --log-level debug
```

#### Rotar logs

```bash
# Linux/Mac - usar logrotate
# O manualmente:
mv relayer.log relayer.log.$(date +%Y%m%d)
```

---

## Troubleshooting

### Problema: "Failed to connect to blockchain"

**Síntomas:**
```
{"level":"error","msg":"Failed to connect to blockchain","error":"..."}
```

**Soluciones:**
1. Verificar que el endpoint RPC esté accesible:
   ```bash
   curl https://api.avax-test.network/ext/bc/C/rpc
   ```

2. Verificar conectividad de red

3. Verificar que el Blockchain ID sea correcto

### Problema: "Insufficient funds for gas"

**Síntomas:**
```
{"level":"error","msg":"Failed to send transaction","error":"insufficient funds"}
```

**Soluciones:**
1. Verificar balance del relayer en la red destino
2. Fondear la wallet del relayer
3. Reducir el gas price si es configurable

### Problema: "Message delivery timeout"

**Síntomas:**
```
{"level":"warn","msg":"Message delivery timeout","messageID":"0x..."}
```

**Causas posibles:**
1. Red destino congestionada
2. Gas insuficiente
3. Contrato destino con error

**Soluciones:**
1. Aumentar timeout en configuración
2. Verificar que el contrato destino funcione
3. Reintentar manualmente

### Problema: "WebSocket connection failed"

**Síntomas:**
```
{"level":"warn","msg":"WebSocket connection failed, falling back to polling"}
```

**Soluciones:**
1. Esto no es crítico, el relayer usará polling
2. Para mejor rendimiento, contactar al admin de la subnet para habilitar WebSocket
3. O remover la configuración `ws-endpoint` del config

### Problema: El relayer no detecta mensajes

**Verificar:**

1. **Dirección correcta de TeleporterMessenger:**
   ```json
   "message-contracts": {
     "0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c": { // ¿Es la correcta?
   ```

2. **Blockchain ID correcto:**
   ```json
   "blockchain-id": "yH8D7ThNJkxmtkuv2jgBa4P1Rn3Qpr4pPr7QYNfcdoS6k6HWp"
   ```

3. **El relayer está escuchando la red correcta:**
   Busca en los logs "Listening for messages" para esa red

4. **El mensaje fue enviado en la cadena origen:**
   Verifica la transacción en un explorer

### Problema: Compilación falla

**Síntomas:**
```
go: errors parsing go.mod
```

**Soluciones:**
```bash
# Limpiar caché de Go
go clean -modcache

# Actualizar dependencias
go mod tidy

# Reintentar compilación
go build -o awm-relayer ./relayer/main
```

### Obtener Ayuda

1. **Logs del relayer**: Aumentar a `debug` y revisar
2. **Documentación oficial**: https://github.com/ava-labs/awm-relayer
3. **Avalanche Forum**: https://forum.avax.network/
4. **Discord de Avalanche**: https://chat.avax.network/

---

## Recursos Adicionales

- [AWM Relayer GitHub](https://github.com/ava-labs/awm-relayer)
- [Avalanche Warp Messaging Documentation](https://docs.avax.network/cross-chain/awm)
- [Teleporter Documentation](https://docs.avax.network/cross-chain/teleporter)
- [Avalanche Network Status](https://status.avax.network/)

---

## Resumen

✅ El AWM Relayer es **esencial** para que funcionen los bridges ICTT con direcciones personalizadas

✅ Necesitas **fondos en las 4 redes** (Fuji, Condor, Dispatch, Echo)

✅ El relayer debe estar **corriendo 24/7**

✅ Monitorea los **balances** regularmente

✅ Revisa los **logs** para verificar funcionamiento

✅ Mantén **backups** de la configuración y credenciales

---

Para más información sobre el proyecto completo, consulta:
- [README.md principal](../README.md)
- [Guía de Deployment](DEPLOYMENT.md)
- [Guía de Uso](USAGE.md)

