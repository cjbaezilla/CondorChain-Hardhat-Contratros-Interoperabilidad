require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.25",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    condor: {
      url: "https://143.198.64.113.sslip.io/ext/bc/is1jTgS2NWxKFqLVaVTwLkG4R8UHkSht5MzDUtxaKZZRjBrqz/rpc",
      chainId: 26530,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
    fuji: {
      url: "https://api.avax-test.network/ext/bc/C/rpc",
      chainId: 43113,
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
    dispatch: {
      url: process.env.DISPATCH_RPC_URL || "https://subnets.avax.network/dispatch/testnet/rpc",
      chainId: parseInt(process.env.DISPATCH_CHAIN_ID || "779672"),
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
    echo: {
      url: process.env.ECHO_RPC_URL || "https://subnets.avax.network/echo/testnet/rpc",
      chainId: parseInt(process.env.ECHO_CHAIN_ID || "1297"),
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    }
  }
};
