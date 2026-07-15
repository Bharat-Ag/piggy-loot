export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user: PublicUser;
  token: string;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  user: PublicUser;
}
