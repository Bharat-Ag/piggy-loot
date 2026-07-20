import api from "./api";
import type { AuthResponse, RegisterResponse } from "@/types/auth";

export interface RegisterInput {
  name: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ResetPasswordInput {
  email: string;
  password: string;
}

export async function registerUser(input: RegisterInput): Promise<RegisterResponse> {
  const { data } = await api.post<RegisterResponse>("/auth/register", input);
  return data;
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/login", input);
  return data;
}

export async function resetPassword(input: ResetPasswordInput): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/auth/reset-password", input);
  return data;
}

/** Pushes a real-time sign-out to this account's other open tabs/devices - see `SessionEventsListener`. */
export async function logoutOtherDevices(): Promise<void> {
  await api.post("/auth/logout-other-devices");
}
