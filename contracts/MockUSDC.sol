// SPDX-License-Identifier: MIT
pragma solidity ^0.8.18;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockUSDC
 * @dev Mock USDC token for testing ICTT (Interchain Token Transfer) on Fuji C-Chain
 * 
 * This contract implements a simplified ERC20 token that mimics USDC with:
 * - 6 decimal places (like real USDC)
 * - Public mint function allowing anyone to create new tokens
 * - No initial supply (all tokens must be minted via the public mint function)
 * 
 * WARNING: This is a mock token for testnet use only. Never use this in production.
 */
contract MockUSDC is ERC20 {
    
    /**
     * @dev Constructor initializes the token with name and symbol
     * No initial supply is minted - all tokens must be created via the public mint function
     */
    constructor() ERC20("Mock USDC", "mUSDC") {
        // No initial mint - all supply comes from public mint function
    }

    /**
     * @dev Public mint function allowing anyone to create new Mock USDC tokens
     * @param to Address that will receive the minted tokens
     * @param amount Amount of tokens to mint (in base units, considering 6 decimals)
     * 
     * Example: To mint 100 mUSDC, call mint(address, 100000000)
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    /**
     * @dev Returns the number of decimals used by the token
     * Overrides the default 18 decimals to use 6 decimals like real USDC
     * @return uint8 Number of decimals (6)
     */
    function decimals() public pure override returns (uint8) {
        return 6;
    }
}

