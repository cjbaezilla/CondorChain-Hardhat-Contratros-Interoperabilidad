const hre = require("hardhat");
const { NETWORKS, updateDeployment } = require("./utils/config");

/**
 * Desplegar TeleporterRegistry en Echo Testnet
 * 
 * Este script despliega el TeleporterMessenger y TeleporterRegistry
 * en la red Echo para habilitar comunicación cross-chain vía ICTT.
 */
async function main() {
  console.log("\n🚀 Desplegando TeleporterRegistry en Echo Testnet...\n");

  const echoProvider = new hre.ethers.JsonRpcProvider(NETWORKS.echo.rpcUrl);
  const echoWallet = new hre.ethers.Wallet(process.env.PRIVATE_KEY, echoProvider);

  console.log(`Deployer address: ${echoWallet.address}`);
  const balance = await echoProvider.getBalance(echoWallet.address);
  console.log(`Balance: ${hre.ethers.formatEther(balance)} tokens\n`);

  if (balance < hre.ethers.parseEther("1")) {
    console.error("❌ Saldo insuficiente. Necesitas al menos 1 token nativo para el deployment.");
    console.log("   Contacta al administrador de Echo para obtener tokens testnet\n");
    process.exit(1);
  }

  try {
    // 1. Desplegar TeleporterMessenger
    console.log("📄 Paso 1: Desplegando TeleporterMessenger...\n");
    
    const TeleporterMessenger = await hre.ethers.getContractFactory(
      "TeleporterMessenger",
      echoWallet
    );
    
    console.log("   → Desplegando contrato...");
    const teleporterMessenger = await TeleporterMessenger.deploy();
    await teleporterMessenger.waitForDeployment();
    
    const messengerAddress = await teleporterMessenger.getAddress();
    console.log(`   ✅ TeleporterMessenger desplegado: ${messengerAddress}\n`);

    // 2. Desplegar TeleporterRegistry
    console.log("📄 Paso 2: Desplegando TeleporterRegistry...\n");
    
    const TeleporterRegistry = await hre.ethers.getContractFactory(
      "TeleporterRegistry",
      echoWallet
    );
    
    // Configurar la versión inicial
    const initialEntries = [
      {
        version: 1n,
        protocolAddress: messengerAddress
      }
    ];
    
    console.log("   → Desplegando contrato con versión inicial...");
    const teleporterRegistry = await TeleporterRegistry.deploy(initialEntries);
    await teleporterRegistry.waitForDeployment();
    
    const registryAddress = await teleporterRegistry.getAddress();
    console.log(`   ✅ TeleporterRegistry desplegado: ${registryAddress}\n`);

    // 3. Verificar deployment
    console.log("📄 Paso 3: Verificando deployment...\n");
    
    const latestVersion = await teleporterRegistry.latestVersion();
    console.log(`   ✅ Versión más reciente: ${latestVersion}`);
    
    const latestTeleporter = await teleporterRegistry.getLatestTeleporter();
    console.log(`   ✅ Dirección del Teleporter: ${latestTeleporter.addr}`);
    console.log(`   ✅ Versión: ${latestTeleporter.version}\n`);

    // 4. Guardar direcciones
    updateDeployment("teleporterMessenger", messengerAddress, "echo", {
      initialNonce: "0",
      blockchainId: NETWORKS.echo.blockchainId
    });
    
    updateDeployment("teleporterRegistry", registryAddress, "echo", {
      latestVersion: latestVersion.toString(),
      messengerAddress: messengerAddress
    });

    console.log("\n✅ Deployment completado exitosamente!\n");
    console.log("=".repeat(60));
    console.log("📋 Resumen de Deployment");
    console.log("=".repeat(60));
    console.log(`TeleporterMessenger: ${messengerAddress}`);
    console.log(`TeleporterRegistry:  ${registryAddress}`);
    console.log("=".repeat(60));
    console.log("\n💡 Próximos pasos:");
    console.log("   1. Actualiza scripts/utils/config.js con estas direcciones:");
    console.log(`      teleporterMessenger: "${messengerAddress}",`);
    console.log(`      teleporterRegistry: "${registryAddress}",`);
    console.log("\n   2. Ahora puedes desplegar puentes ICTT que conecten con Echo");
    console.log("      Ver docs/DEPLOYMENT.md para instrucciones detalladas\n");

  } catch (error) {
    console.error("\n❌ Error durante el deployment:");
    console.error(error);
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

