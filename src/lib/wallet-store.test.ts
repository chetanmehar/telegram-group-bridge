import { describe, it, expect, beforeEach } from "vitest";
import { adjustUserBalance, decideDeposit, requestDeposit, toggleGateway, getWallet, resetWallet, ME } from "./wallet-store";
describe("Wallet manager rules", () => {
  beforeEach(() => resetWallet());
  it("admin add/deduct changes the user's wallet; no negative balance", () => {
    adjustUserBalance(ME, 150, false); expect(getWallet().balances[ME]).toBe(5000);
    adjustUserBalance(ME, 1000, true); expect(getWallet().balances[ME]).toBe(4000);
    expect(() => adjustUserBalance(ME, 4001, true)).toThrow();
  });
  it("approving a pending deposit credits once; rejecting does not", () => {
    decideDeposit("TXN7845619", true); expect(getWallet().balances[ME]).toBe(4850 + 999);
    expect(() => decideDeposit("TXN7845619", true)).toThrow();
    decideDeposit("TXN7845618", false); expect(getWallet().balances["@Suresh_01"]).toBe(0);
  });
  it("deposit request is pending and blocked when gateway is off", () => {
    requestDeposit(ME, 500, "Paytm"); expect(getWallet().txs[0]!.status).toBe("Pending"); expect(getWallet().balances[ME]).toBe(4850);
    toggleGateway("g1"); expect(() => requestDeposit(ME, 500, "Paytm")).toThrow();
  });
});
