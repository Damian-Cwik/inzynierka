import { api } from "../lib/api";
import { useAuthStore } from "../stores/useAuthStore";
import {
  changePasswordInputSchema,
  createUserInputSchema,
  emptyResponseSchema,
  listUsersParamsSchema,
  updateProfileInputSchema,
  updateUserInputSchema,
  userListResponseSchema,
  userResponseSchema,
} from "../types/users";
import type {
  ChangePasswordInput,
  CreateUserInput,
  ListUsersParams,
  UpdateProfileInput,
  UpdateUserInput,
  UserDto,
  UserListData,
} from "../types/users";

function syncAuthStore(user: UserDto): void {
  useAuthStore.getState().setUser({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
}

export async function getMyProfile(): Promise<UserDto> {
  const response = await api.get<unknown>("/users/me");
  const parsed = userResponseSchema.parse(response.data);

  syncAuthStore(parsed.data.user);

  return parsed.data.user;
}

export async function updateMyProfile(
  input: UpdateProfileInput,
): Promise<UserDto> {
  const body = updateProfileInputSchema.parse(input);
  const response = await api.patch<unknown>("/users/me", body);
  const parsed = userResponseSchema.parse(response.data);

  syncAuthStore(parsed.data.user);

  return parsed.data.user;
}

export async function changeMyPassword(
  input: ChangePasswordInput,
): Promise<void> {
  const body = changePasswordInputSchema.parse(input);
  const response = await api.patch<unknown>("/users/me/password", body);

  emptyResponseSchema.parse(response.data);
}

export async function listUsers(
  params: ListUsersParams = {},
): Promise<UserListData> {
  const validated = listUsersParamsSchema.parse(params);
  const response = await api.get<unknown>("/users", { params: validated });

  return userListResponseSchema.parse(response.data).data;
}

export async function getUser(id: string): Promise<UserDto> {
  const response = await api.get<unknown>(`/users/${encodeURIComponent(id)}`);

  return userResponseSchema.parse(response.data).data.user;
}

export async function createUser(input: CreateUserInput): Promise<UserDto> {
  const body = createUserInputSchema.parse(input);
  const response = await api.post<unknown>("/users", body);

  return userResponseSchema.parse(response.data).data.user;
}

export async function updateUser(
  id: string,
  input: UpdateUserInput,
): Promise<UserDto> {
  const body = updateUserInputSchema.parse(input);
  const response = await api.patch<unknown>(
    `/users/${encodeURIComponent(id)}`,
    body,
  );

  return userResponseSchema.parse(response.data).data.user;
}

export async function deleteUser(id: string): Promise<void> {
  const response = await api.delete<unknown>(
    `/users/${encodeURIComponent(id)}`,
  );

  emptyResponseSchema.parse(response.data);
}
