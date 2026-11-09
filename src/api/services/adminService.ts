import { Admin, AdminDisplay, transformAdminForDisplay } from '@/data/models/Admin';
import { adminEndpoints } from '../endpoints/admins';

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

class AdminService {
  async getAllAdmins(): Promise<AdminDisplay[]> {
    const response = await adminEndpoints.getAll();
    return unwrapList(response.data).flatMap((item) => {
      if (typeof item !== 'object' || item === null) return [];
      const record = item as Record<string, unknown>;
      if (typeof record.id !== 'string') return [];
      const name = typeof record.name === 'string'
        ? record.name
        : [record.firstname, record.lastname].filter((part): part is string => typeof part === 'string').join(' ');
      const account: Admin = {
        id: record.id,
        nom: typeof record.nom === 'string' ? record.nom : name || 'Administrateur',
        email: typeof record.email === 'string' ? record.email : '',
        password: '',
        createdAt: typeof record.createdAt === 'string' ? record.createdAt : undefined,
        updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : undefined,
      };
      return [transformAdminForDisplay(account)];
    });
  }
}

export default new AdminService();
