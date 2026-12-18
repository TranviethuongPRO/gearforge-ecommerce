import axios from 'axios';
import { api, type ApiResponse } from '../../lib/api';
import type { UserProfile } from '../../stores/useAuthStore';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  fullName: string;
  phone?: string;
}

export interface Address {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
  isDefault: boolean;
  createdAt: string;
}

export interface AddressPayload {
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
  isDefault: boolean;
}

export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  const res = await api.post<ApiResponse<AuthResponse>>('/auth/register', payload);
  return res.data.data;
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const res = await api.post<ApiResponse<AuthResponse>>('/auth/login', payload);
  return res.data.data;
}

export async function logout(refreshToken: string): Promise<void> {
  await api.post<ApiResponse<null>>('/auth/logout', { refreshToken });
}

export async function getMe(): Promise<UserProfile> {
  const res = await api.get<ApiResponse<UserProfile>>('/users/me');
  return res.data.data;
}

export async function updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
  const res = await api.put<ApiResponse<UserProfile>>('/users/me', payload);
  return res.data.data;
}

export async function getAddresses(): Promise<Address[]> {
  const res = await api.get<ApiResponse<Address[]>>('/users/me/addresses');
  return res.data.data;
}

export async function createAddress(payload: AddressPayload): Promise<Address> {
  const res = await api.post<ApiResponse<Address>>('/users/me/addresses', payload);
  return res.data.data;
}

export async function updateAddress(
  id: string,
  payload: AddressPayload,
): Promise<Address> {
  const res = await api.put<ApiResponse<Address>>(
    `/users/me/addresses/${id}`,
    payload,
  );
  return res.data.data;
}

export async function deleteAddress(id: string): Promise<void> {
  await api.delete<ApiResponse<null>>(`/users/me/addresses/${id}`);
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  return fallback;
}
