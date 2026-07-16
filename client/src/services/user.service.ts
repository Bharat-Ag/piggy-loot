import api from "@/services/api";

export interface PersonSearchResult {
  id: string;
  name: string;
  phone: string;
}

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export async function getCurrentUser(): Promise<CurrentUser> {
  const { data } = await api.get<{ user: CurrentUser }>("/users/me");
  return data.user;
}

export async function searchPersonByPhone(phone: string): Promise<PersonSearchResult> {
  const { data } = await api.get<{ user: PersonSearchResult }>("/users/search", {
    params: { phone },
  });
  return data.user;
}
