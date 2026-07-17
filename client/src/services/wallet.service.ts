import api from "./api";
import type { Jar, GlobalWallet, RazorpayOrder, RazorpayPaymentResult } from "@/types/wallet";

export interface CreateJarInput {
  name: string;
  targetAmount: number;
  targetDate: string;
}

export interface UpdateJarInput {
  name?: string;
  targetAmount?: number;
  targetDate?: string;
}

export async function getJars(): Promise<Jar[]> {
  const { data } = await api.get<{ wallets: Jar[] }>("/wallet");
  return data.wallets;
}

export async function getJar(id: string): Promise<Jar> {
  const { data } = await api.get<{ wallet: Jar }>(`/wallet/${id}`);
  return data.wallet;
}

export async function createJar(input: CreateJarInput): Promise<Jar> {
  const { data } = await api.post<{ wallet: Jar }>("/wallet", input);
  return data.wallet;
}

export async function updateJar(id: string, input: UpdateJarInput): Promise<Jar> {
  const { data } = await api.patch<{ wallet: Jar }>(`/wallet/${id}`, input);
  return data.wallet;
}

export async function withdrawJar(id: string): Promise<Jar> {
  const { data } = await api.delete<{ wallet: Jar }>(`/wallet/${id}`);
  return data.wallet;
}

export async function createJarOrder(id: string, amount: number): Promise<RazorpayOrder> {
  const { data } = await api.post<{ order: RazorpayOrder }>(`/wallet/${id}/create-order`, {
    amount,
  });
  return data.order;
}

export async function verifyJarPayment(
  id: string,
  payload: RazorpayPaymentResult
): Promise<{ wallet: Jar; message: string }> {
  const { data } = await api.post<{ wallet: Jar; message: string }>(
    `/wallet/${id}/verify-payment`,
    payload
  );
  return data;
}

export async function getGlobalWallet(): Promise<GlobalWallet> {
  const { data } = await api.get<{ wallet: GlobalWallet }>("/wallet/global");
  return data.wallet;
}

export async function createGlobalWalletOrder(amount: number): Promise<RazorpayOrder> {
  const { data } = await api.post<{ order: RazorpayOrder }>("/wallet/global/create-order", {
    amount,
  });
  return data.order;
}

export async function verifyGlobalWalletPayment(
  payload: RazorpayPaymentResult
): Promise<GlobalWallet> {
  const { data } = await api.post<{ wallet: GlobalWallet }>(
    "/wallet/global/verify-payment",
    payload
  );
  return data.wallet;
}

export async function cancelJar(
  id: string
): Promise<{ globalWallet: GlobalWallet; wallet: Jar }> {
  const { data } = await api.post<{ globalWallet: GlobalWallet; wallet: Jar }>(
    `/wallet/${id}/cancel`
  );
  return data;
}

export async function transferFromGlobal(
  jarId: string,
  amount: number
): Promise<{ globalWallet: GlobalWallet; wallet: Jar; message: string }> {
  const { data } = await api.post<{ globalWallet: GlobalWallet; wallet: Jar; message: string }>(
    `/wallet/${jarId}/transfer-from-global`,
    { amount }
  );
  return data;
}
