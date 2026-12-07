import axios from 'axios';
import { User, UserDisplay, transformUserForDisplay } from '@/data/models/User';
import { accountEndpoints } from '../endpoints/accounts';

const unwrapList = (value: unknown): unknown[] => {
  let current = value;
  for (let depth = 0; depth < 4; depth += 1) {
    if (Array.isArray(current)) return current;
    if (typeof current !== 'object' || current === null) return [];
    const record = current as Record<string, unknown>;
    if (Array.isArray(record.data)) return record.data;
    if (Array.isArray(record.items)) return record.items;
    current = record.data;
  }
  return [];
};

const toUser = (value: unknown): User | undefined => {
  if (typeof value !== 'object' || value === null) return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record.id !== 'string') return undefined;
  return {
    ...record,
    id: record.id,
    firstname: typeof record.firstname === 'string' ? record.firstname : '',
    lastname: typeof record.lastname === 'string' ? record.lastname : '',
    phone: typeof record.phone === 'string' ? record.phone : '',
    email: typeof record.email === 'string' ? record.email : '',
    solde: typeof record.solde === 'number' ? record.solde : 0,
    isActivated: record.isActivated !== false,
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : '',
    password: '',
    askForReset: record.askForReset === true,
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : undefined,
    deletedAt: typeof record.deletedAt === 'string' ? record.deletedAt : null,
    role:
      typeof record.platformRole === 'string'
        ? record.platformRole
        : typeof record.role === 'string'
          ? record.role
          : undefined,
    organizationId: typeof record.organizationId === 'string' ? record.organizationId : undefined,
    status: typeof record.status === 'string' ? record.status : undefined,
    avatar: typeof record.avatar === 'string' ? record.avatar : undefined,
    country: typeof record.country === 'string' ? record.country : undefined,
    isBlocked: record.isBlocked === true,
  };
};

class UserService {
  async getAllUsers(): Promise<UserDisplay[]> {
    try {
      const response = await accountEndpoints.getAll();
      return unwrapList(response.data)
        .map(toUser)
        .filter((user): user is User => user !== undefined)
        .map(transformUserForDisplay);
    } catch (error) {
      console.error('Erreur chargement comptes:', error);
      if (axios.isAxiosError<{ message?: string }>(error)) {
        throw new Error(error.response?.data?.message || 'Erreur lors du chargement des comptes');
      }
      throw error;
    }
  }

  async getUserById(id: string): Promise<UserDisplay> {
    const response = await accountEndpoints.getById(id);
    const data: unknown = response.data;
    const unwrapped = typeof data === 'object' && data !== null && 'data' in data
      ? (data as { data: unknown }).data
      : data;
    const user = toUser(unwrapped);
    if (!user) throw new Error('Le compte renvoyé par l’API est invalide.');
    return transformUserForDisplay(user);
  }
}

export default new UserService();
