import { useSyncExternalStore } from "react";
import { z } from "zod";

// Sample wallets shared by the Admin Wallet Manager and the Mini App Wallet page.
// In-memory only: changes show instantly across pages but reset on reload until a backend is connected.
// No withdrawals: the owner said the app never pays money out.
export const ME = "@chetan";
export type TxType = "Deposit" | "Plan Purchase" | "Admin Credit" | "Admin Debit";
export type TxStatus = "Pending" | "Success" | "Failed" | "Rejected";
export type Tx = { id: string; user: string; type: TxType; amount: number; gateway: string; status: TxStatus; date: string; note?: string };
export type Gateway = { id: string; name: string; detail: string; active: boolean };
type State = { balances: Record<string, number>; txs: Tx[]; gateways: Gateway[] };

const initial: State = {
  balances: { [ME]: 4850, "@Rahul123": 1250, "@AmitX": 560, "@Suresh_01": 0, "@VikashPro": 3200, "@DeepakYT": 0 },
  txs: [
    { id: "TXN7845620", user: "@Rahul123", type: "Deposit", amount: 499, gateway: "UPI", status: "Success", date: "01 Dec 2026, 10:24 AM" },
    { id: "TXN7845619", user: ME, type: "Deposit", amount: 999, gateway: "UPI", status: "Pending", date: "01 Dec 2026, 09:58 AM" },
    { id: "TXN7845618", user: "@Suresh_01", type: "Deposit", amount: 299, gateway: "Paytm", status: "Pending", date: "30 Nov 2026, 11:42 PM" },
    { id: "TXN7845617", user: ME, type: "Plan Purchase", amount: -499, gateway: "Wallet", status: "Success", date: "30 Nov 2026, 09:18 PM" },
    { id: "TXN7845616", user: "@DeepakYT", type: "Deposit", amount: 1299, gateway: "USDT (BEP20)", status: "Failed", date: "30 Nov 2026, 07:06 PM" },
    { id: "TXN7845615", user: ME, type: "Deposit", amount: 2499, gateway: "Binance Pay", status: "Success", date: "29 Nov 2026, 04:27 PM" },
  ],
  gateways: ["UPI (Auto)|UPI ID: yonic@upi", "Paytm|Merchant", "PhonePe|Merchant", "USDT (TRC20)|TRON wallet", "USDT (BEP20)|BNB Smart Chain wallet", "Binance Pay|Pay ID", "Bank Transfer|Account details"]
    .map((g, i) => { const [name = "", detail = ""] = g.split("|"); return { id: `g${i}`, name, detail, active: true }; }),
};
let state: State = initial;
const listeners = new Set<() => void>();
const set = (s: State) => { state = s; listeners.forEach(l => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export function useWallet() { return useSyncExternalStore(subscribe, () => state, () => initial); }
export function getWallet() { return state; }
export function resetWallet() { set(initial); }
const now = () => new Date().toLocaleString("en-IN");
const newId = () => `TXN${Date.now().toString().slice(-7)}${Math.floor(Math.random() * 10)}`;
const amountSchema = z.number().finite().positive("Amount must be more than 0").max(10000000);

/** Owner adds or deducts balance; balance can never go below zero. */
export function adjustUserBalance(user: string, amount: number, deduct: boolean, note = "Manual adjustment") {
  const a = amountSchema.parse(amount);
  if (!(user in state.balances)) throw new Error("User not found");
  const cur = state.balances[user] ?? 0;
  if (deduct && a > cur) throw new Error("Cannot deduct more than the user's balance");
  set({ ...state, balances: { ...state.balances, [user]: Math.round((cur + (deduct ? -a : a)) * 100) / 100 },
    txs: [{ id: newId(), user, type: deduct ? "Admin Debit" : "Admin Credit", amount: deduct ? -a : a, gateway: "Admin", status: "Success", date: now(), note }, ...state.txs] });
}
/** Approve credits the user's wallet once; reject leaves balance unchanged. Only pending deposits can change. */
export function decideDeposit(id: string, approve: boolean) {
  const tx = state.txs.find(t => t.id === id);
  if (!tx || tx.type !== "Deposit" || tx.status !== "Pending") throw new Error("Only pending deposits can be approved or rejected");
  set({ ...state, txs: state.txs.map(t => t.id === id ? { ...t, status: approve ? "Success" : "Rejected" } : t),
    balances: approve ? { ...state.balances, [tx.user]: (state.balances[tx.user] ?? 0) + tx.amount } : state.balances });
}
/** Mini App user submits a deposit request; it waits for owner approval. */
export function requestDeposit(user: string, amount: number, gateway: string) {
  const a = amountSchema.parse(amount);
  if (!state.gateways.some(g => g.name === gateway && g.active)) throw new Error("This payment method is turned off");
  set({ ...state, txs: [{ id: newId(), user, type: "Deposit", amount: a, gateway, status: "Pending", date: now() }, ...state.txs] });
}
const gwSchema = z.object({ name: z.string().trim().min(1, "Gateway name is required").max(40), detail: z.string().trim().max(120) });
export function saveGateway(g: { id?: string; name: string; detail: string; active?: boolean }) {
  const v = gwSchema.parse(g);
  if (state.gateways.some(x => x.id !== g.id && x.name.toLowerCase() === v.name.toLowerCase())) throw new Error("Gateway already exists");
  set({ ...state, gateways: g.id ? state.gateways.map(x => x.id === g.id ? { ...x, ...v } : x) : [...state.gateways, { id: crypto.randomUUID(), ...v, active: g.active ?? true }] });
}
export function toggleGateway(id: string) { set({ ...state, gateways: state.gateways.map(g => g.id === id ? { ...g, active: !g.active } : g) }); }
export function deleteGateway(id: string) { set({ ...state, gateways: state.gateways.filter(g => g.id !== id) }); }
export function txCsv(txs: Tx[]) {
  const cell = (v: unknown) => { let t = String(v ?? ""); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; };
  return [["id", "user", "type", "amount", "gateway", "status", "date"].join(","), ...txs.map(t => [t.id, t.user, t.type, t.amount, t.gateway, t.status, t.date].map(cell).join(","))].join("\r\n");
}
