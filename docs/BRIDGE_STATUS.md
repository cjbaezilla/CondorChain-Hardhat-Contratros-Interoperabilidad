# Estado del Bridge Condor ↔ Fuji

## 📅 Última actualización
2025-10-16

## ✅ Componentes Desplegados

### Condor Chain
- ✅ TeleporterMessenger: `0x35d91EA1e070a710600057e58BFfab11d0eE4DcE`
- ✅ TeleporterRegistry: `0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD`
- ✅ USDC TokenRemote: `0x953B1DB946dFF86Ede99dc11B7d468aFEbED5c24`
- ✅ Native CONDOR TokenHome: `0x5449004F4c0e58E910AEe89bd110A7822421B7Aa`
- ✅ Wrapped CONDOR Token: `0x5db05a3EE740c1aec919D0F948Ec5adb5Aa46bAd`
- ✅ AVAX TokenRemote: `0xe6DBFADC4B20fE907528C819C245Ae46f0eEB7fA`

### Fuji C-Chain
- ✅ TeleporterMessenger: `0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c`
- ✅ TeleporterRegistry: `0x454cc81eC679973965D6497410aF3239dEdEA506`
- ✅ MockUSDC: `0x133217c634f12b54DDc6c1928526DE4eEA555D9D`
- ✅ USDC TokenHome: `0xF8c406c057C36d20AaD080D4A64e8e13618726A0`
- ✅ Native CONDOR TokenRemote: `0x2765041E22Cf49438dA4bfe751252f9fEa1F1Be3`
- ✅ AVAX TokenHome: `0xCF430711D6d04A62018db3Ba5C1b3eC7387Cd422`

## ⚠️ Estado de Registros

### CONDOR Native → Fuji Bridge
- **Estado:** ❌ NO Registrado
- **Problema:** AWM Relayer no puede entregar mensaje de registro
- **Mensajes enviados:** 2 intentos
  - TX 1: `0x5f9996ffba73daa34e13ca1444da123a11ee3b4806a976e84dd6f438f4278c0c`
  - TX 2: `0x36495436b5be11ea2cab930550f173d1068fa2a6c387ef37ad3bbd24c5bbe91a`

### USDC Condor → Fuji Bridge
- **Estado:** ❌ NO Registrado
- **Problema:** AWM Relayer no puede entregar mensaje de registro
- **Mensajes enviados:** 1 intento
  - TX: `0x3c5163e97b705c4977860cc6198bd8f616967cff20b166b2785fd1b29e856a4c`

## 🔴 Problema del AWM Relayer

### Error
```
Failed to check if message has been delivered to destination chain.
error: no contract code at given address
```

### Diagnóstico
- ✅ Configuración del relayer es correcta (direcciones validadas)
- ✅ Contratos están desplegados y accesibles
- ✅ RPCs funcionan correctamente
- ❌ El relayer tiene un bug al verificar el estado de entrega de mensajes

### Posibles Causas
1. Bug en la versión del AWM Relayer
2. Problema de configuración RPC en el relayer
3. Problema de permisos o acceso del relayer

## 📜 Scripts Creados

### Transferencias
- `scripts/transfer_condor_to_fuji.js` - Transferir native CONDOR a Fuji (⚠️ Requiere registro)
- `scripts/transfer_usdc_to_condor.js` - Transferir USDC de Fuji a Condor (⚠️ Requiere registro)
- `scripts/transfer_usdc_to_fuji.js` - Transferir USDC de Condor a Fuji (⚠️ Requiere registro)

### Registro
- `scripts/register_remote_condor.js` - Registrar CONDOR TokenRemote
- `scripts/register_usdc_remote.js` - Registrar USDC TokenRemote

### Verificación
- `scripts/check_registration.js` - Verificar registro de CONDOR bridge
- `scripts/check_usdc_registration.js` - Verificar registro de USDC bridge
- `scripts/validate_relayer_config.js` - Validar configuración del relayer
- `scripts/verify_teleporter.js` - Verificar contratos Teleporter
- `scripts/check_teleporter_registry.js` - Verificar TeleporterRegistry
- `scripts/test_relayer_connectivity.js` - Probar conectividad RPC

### Debug
- `scripts/debug_relayer_issue.js` - Diagnosticar problemas del relayer
- `scripts/analyze_registration_events.js` - Analizar eventos de registro
- `scripts/manual_delivery_check.js` - Verificar mensajes manualmente

## 🛠️ Soluciones Pendientes

### Para usar el bridge:
1. **Arreglar AWM Relayer:**
   - Reiniciar servicio
   - Verificar configuración RPC
   - Actualizar a versión más reciente
   - Revisar logs completos

2. **O usar registro manual:**
   - Implementar script de registro manual (bypassing AWM Relayer)
   - Requiere firma de Warp message directamente

3. **O desplegar en ambiente diferente:**
   - Probar en testnets públicas donde el relayer funcione

## 📝 Uso (Una vez registrado)

### Transferir CONDOR de Condor a Fuji
```bash
# Cantidad por defecto (0.1 CONDOR)
npx hardhat run scripts/transfer_condor_to_fuji.js --network condor

# Cantidad personalizada
AMOUNT=1 npx hardhat run scripts/transfer_condor_to_fuji.js --network condor

# A dirección específica
AMOUNT=1 RECIPIENT=0x... npx hardhat run scripts/transfer_condor_to_fuji.js --network condor
```

### Verificar registro
```bash
# CONDOR bridge
npx hardhat run scripts/check_registration.js --network condor

# USDC bridge
node scripts/check_usdc_registration.js
```

## 🔗 Referencias
- AWM Relayer Config: `awm-relayer/relayer-config.json`
- Deployments: `deployments.json`
- Documentación: `docs/`

