import bcrypt from 'bcryptjs';

export interface StoredUser {
  id: string;
  name: string | null;
  email: string;
  passwordHash?: string;
  image?: string | null;
}

declare global {
  var __USER_STORE__: Map<string, StoredUser> | undefined;
}

const globalUsers = globalThis.__USER_STORE__ ?? new Map<string, StoredUser>();
if (!globalThis.__USER_STORE__) {
  globalThis.__USER_STORE__ = globalUsers;
}

export async function createUser(name: string, email: string, password: string): Promise<StoredUser> {
  const normalizedEmail = email.toLowerCase();
  const existingUser = findUserByEmail(normalizedEmail);

  if (existingUser) {
    throw new Error('A user with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name,
    email: normalizedEmail,
    passwordHash,
  };

  globalUsers.set(user.id, user);
  return user;
}

export function findUserByEmail(email: string): StoredUser | undefined {
  const normalizedEmail = email.toLowerCase();
  for (const user of globalUsers.values()) {
    if (user.email === normalizedEmail) {
      return user;
    }
  }
  return undefined;
}

export function findUserById(id: string): StoredUser | undefined {
  return globalUsers.get(id);
}

export async function verifyUserCredentials(email: string, password: string): Promise<StoredUser | null> {
  const user = findUserByEmail(email);
  if (!user || !user.passwordHash) {
    return null;
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  return isValid ? user : null;
}
