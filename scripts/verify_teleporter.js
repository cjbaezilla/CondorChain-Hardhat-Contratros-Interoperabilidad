const hre = require("hardhat");
const { NETWORKS } = require("./utils/config");

/**
 * Verify Teleporter contracts are deployed
 */

async function main() {
  console.log("\n🔍 Verifying Teleporter Contracts...\n");

  // Check Condor
  console.log("Checking Condor Chain:");
  const condorProvider = new hre.ethers.JsonRpcProvider(NETWORKS.condor.rpcUrl);
  const condorMessengerCode = await condorProvider.getCode("0x35d91EA1e070a710600057e58BFfab11d0eE4DcE");
  console.log(`  TeleporterMessenger: 0x35d91EA1e070a710600057e58BFfab11d0eE4DcE`);
  console.log(`  Has code: ${condorMessengerCode !== '0x' ? '✅ YES' : '❌ NO'}`);
  console.log(`  Code length: ${condorMessengerCode.length} bytes\n`);

  const condorRegistryCode = await condorProvider.getCode("0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD");
  console.log(`  TeleporterRegistry: 0xECDB42FAe01F74546365B5719c9f23b1D05e0AcD`);
  console.log(`  Has code: ${condorRegistryCode !== '0x' ? '✅ YES' : '❌ NO'}`);
  console.log(`  Code length: ${condorRegistryCode.length} bytes\n`);

  // Check Fuji
  console.log("Checking Fuji C-Chain:");
  const fujiProvider = new hre.ethers.JsonRpcProvider(NETWORKS.fuji.rpcUrl);
  const fujiMessengerCode = await fujiProvider.getCode("0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c");
  console.log(`  TeleporterMessenger: 0xC7e221709bB687bDCA65df4CdcbbBD245cbf6d5c`);
  console.log(`  Has code: ${fujiMessengerCode !== '0x' ? '✅ YES' : '❌ NO'}`);
  console.log(`  Code length: ${fujiMessengerCode.length} bytes\n`);

  const fujiRegistryCode = await fujiProvider.getCode("0x454cc81eC679973965D6497410aF3239dEdEA506");
  console.log(`  TeleporterRegistry: 0x454cc81eC679973965D6497410aF3239dEdEA506`);
  console.log(`  Has code: ${fujiRegistryCode !== '0x' ? '✅ YES' : '❌ NO'}`);
  console.log(`  Code length: ${fujiRegistryCode.length} bytes\n`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Verification failed:", error);
    process.exit(1);
  });

