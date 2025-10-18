const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MockUSDC", function () {
  let mockUSDC;
  let owner;
  let addr1;
  let addr2;

  beforeEach(async function () {
    // Get signers
    [owner, addr1, addr2] = await ethers.getSigners();
    
    // Deploy MockUSDC
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    mockUSDC = await MockUSDC.deploy();
    await mockUSDC.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should have correct name and symbol", async function () {
      expect(await mockUSDC.name()).to.equal("Mock USDC");
      expect(await mockUSDC.symbol()).to.equal("mUSDC");
    });

    it("Should have 6 decimals", async function () {
      expect(await mockUSDC.decimals()).to.equal(6);
    });

    it("Should have zero initial supply", async function () {
      const totalSupply = await mockUSDC.totalSupply();
      expect(totalSupply).to.equal(0);
    });
  });

  describe("Minting", function () {
    it("Should allow anyone to mint tokens", async function () {
      const amount = ethers.parseUnits("1000", 6); // 1000 mUSDC
      
      await mockUSDC.connect(addr1).mint(addr1.address, amount);
      
      const balance = await mockUSDC.balanceOf(addr1.address);
      expect(balance).to.equal(amount);
    });

    it("Should update total supply when minting", async function () {
      const amount = ethers.parseUnits("1000", 6);
      
      await mockUSDC.mint(owner.address, amount);
      
      const totalSupply = await mockUSDC.totalSupply();
      expect(totalSupply).to.equal(amount);
    });

    it("Should mint to different addresses", async function () {
      const amount1 = ethers.parseUnits("100", 6);
      const amount2 = ethers.parseUnits("200", 6);
      
      await mockUSDC.mint(addr1.address, amount1);
      await mockUSDC.mint(addr2.address, amount2);
      
      expect(await mockUSDC.balanceOf(addr1.address)).to.equal(amount1);
      expect(await mockUSDC.balanceOf(addr2.address)).to.equal(amount2);
      expect(await mockUSDC.totalSupply()).to.equal(amount1 + amount2);
    });

    it("Should emit Transfer event when minting", async function () {
      const amount = ethers.parseUnits("1000", 6);
      
      await expect(mockUSDC.mint(addr1.address, amount))
        .to.emit(mockUSDC, "Transfer")
        .withArgs(ethers.ZeroAddress, addr1.address, amount);
    });
  });

  describe("ERC20 Functionality", function () {
    beforeEach(async function () {
      // Mint tokens to owner for testing transfers
      const amount = ethers.parseUnits("1000", 6);
      await mockUSDC.mint(owner.address, amount);
    });

    it("Should transfer tokens between accounts", async function () {
      const amount = ethers.parseUnits("100", 6);
      
      await mockUSDC.transfer(addr1.address, amount);
      
      expect(await mockUSDC.balanceOf(addr1.address)).to.equal(amount);
      expect(await mockUSDC.balanceOf(owner.address)).to.equal(
        ethers.parseUnits("900", 6)
      );
    });

    it("Should approve and transferFrom", async function () {
      const amount = ethers.parseUnits("100", 6);
      
      // Owner approves addr1 to spend
      await mockUSDC.approve(addr1.address, amount);
      
      // Check allowance
      expect(await mockUSDC.allowance(owner.address, addr1.address)).to.equal(amount);
      
      // addr1 transfers from owner to addr2
      await mockUSDC.connect(addr1).transferFrom(owner.address, addr2.address, amount);
      
      expect(await mockUSDC.balanceOf(addr2.address)).to.equal(amount);
      expect(await mockUSDC.balanceOf(owner.address)).to.equal(
        ethers.parseUnits("900", 6)
      );
    });

    it("Should fail if sender doesn't have enough tokens", async function () {
      const largeAmount = ethers.parseUnits("2000", 6);
      
      await expect(
        mockUSDC.transfer(addr1.address, largeAmount)
      ).to.be.reverted;
    });
  });

  describe("Decimals handling", function () {
    it("Should handle amounts with 6 decimals correctly", async function () {
      // 1 mUSDC = 1,000,000 base units
      const oneMUSDC = 1000000n;
      
      await mockUSDC.mint(addr1.address, oneMUSDC);
      
      const balance = await mockUSDC.balanceOf(addr1.address);
      expect(balance).to.equal(oneMUSDC);
      
      // Verify formatting
      const formatted = ethers.formatUnits(balance, 6);
      expect(formatted).to.equal("1.0");
    });

    it("Should handle fractional amounts", async function () {
      // 1.5 mUSDC = 1,500,000 base units
      const fractionalAmount = 1500000n;
      
      await mockUSDC.mint(addr1.address, fractionalAmount);
      
      const balance = await mockUSDC.balanceOf(addr1.address);
      expect(balance).to.equal(fractionalAmount);
      
      const formatted = ethers.formatUnits(balance, 6);
      expect(formatted).to.equal("1.5");
    });
  });
});

