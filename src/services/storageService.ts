import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Warranty, WarrantyFormInput } from '@/src/types';
import { getOffsetIsoDate } from '@/src/utils/dateUtils';

const STORAGE_KEYS = {
  USERS: '@acervo_garantia:users',
  SESSION: '@acervo_garantia:session',
  WARRANTIES: '@acervo_garantia:warranties',
  SEEDED: '@acervo_garantia:seeded_v1',
} as const;

const DEFAULT_ADMIN_USER: User = {
  id: 'user-admin-default',
  name: 'Administrador Acervo',
  email: 'admin@acervo.com',
  password: '123456',
  createdAt: new Date().toISOString(),
};

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export const storageService = {
  /**
   * Pré-cadastra automaticamente o usuário de teste (admin@acervo.com / 123456)
   * e três garantias de exemplo na primeira inicialização do app.
   */
  async initializeSeedData(): Promise<void> {
    try {
      const alreadySeeded = await AsyncStorage.getItem(STORAGE_KEYS.SEEDED);
      const existingUsersRaw = await AsyncStorage.getItem(STORAGE_KEYS.USERS);
      const existingUsers: User[] = existingUsersRaw ? JSON.parse(existingUsersRaw) : [];

      const adminExists = existingUsers.some(
        (u) => u.email.toLowerCase() === DEFAULT_ADMIN_USER.email.toLowerCase()
      );

      if (!adminExists) {
        const updatedUsers = [...existingUsers, DEFAULT_ADMIN_USER];
        await AsyncStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers));
      }

      if (!alreadySeeded) {
        const existingWarrantiesRaw = await AsyncStorage.getItem(STORAGE_KEYS.WARRANTIES);
        const existingWarranties: Warranty[] = existingWarrantiesRaw
          ? JSON.parse(existingWarrantiesRaw)
          : [];

        const nowIso = new Date().toISOString();
        const sampleWarranties: Warranty[] = [
          {
            id: 'warranty-seed-1',
            userId: DEFAULT_ADMIN_USER.id,
            productName: 'Notebook Dell Inspiron 15',
            storeName: 'Amazon Brasil',
            purchaseDate: getOffsetIsoDate(-120),
            expirationDate: getOffsetIsoDate(245),
            notes: 'Garantia estendida de 12 meses fabricante. Número de série registrado na caixa.',
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          {
            id: 'warranty-seed-2',
            userId: DEFAULT_ADMIN_USER.id,
            productName: 'Fone Bluetooth Sony WH-1000XM5',
            storeName: 'Fast Shop',
            purchaseDate: getOffsetIsoDate(-350),
            expirationDate: getOffsetIsoDate(15),
            notes: 'Verificar bateria do lado direito antes do término da garantia.',
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          {
            id: 'warranty-seed-3',
            userId: DEFAULT_ADMIN_USER.id,
            productName: 'Cafeteira Expresso Nespresso',
            storeName: 'Magazine Luiza',
            purchaseDate: getOffsetIsoDate(-400),
            expirationDate: getOffsetIsoDate(-35),
            notes: 'Nota fiscal eletrônica arquivada no e-mail pessoal.',
            createdAt: nowIso,
            updatedAt: nowIso,
          },
        ];

        await AsyncStorage.setItem(
          STORAGE_KEYS.WARRANTIES,
          JSON.stringify([...existingWarranties, ...sampleWarranties])
        );
        await AsyncStorage.setItem(STORAGE_KEYS.SEEDED, 'true');
      }
    } catch (error) {
      console.error('Erro ao inicializar dados padrão no AsyncStorage:', error);
      throw new Error('Não foi possível inicializar o armazenamento local.');
    }
  },

  /**
   * Cadastra um novo usuário validando duplicidade de e-mail.
   */
  async registerUser(name: string, email: string, password: string): Promise<User> {
    const normalizedEmail = email.trim().toLowerCase();
    const rawUsers = await AsyncStorage.getItem(STORAGE_KEYS.USERS);
    const users: User[] = rawUsers ? JSON.parse(rawUsers) : [];

    const emailAlreadyUsed = users.some(
      (user) => user.email.toLowerCase() === normalizedEmail
    );

    if (emailAlreadyUsed) {
      throw new Error('Já existe uma conta cadastrada com este e-mail.');
    }

    const newUser: User = {
      id: generateId('user'),
      name: name.trim(),
      email: normalizedEmail,
      password,
      createdAt: new Date().toISOString(),
    };

    const updatedUsers = [...users, newUser];
    await AsyncStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers));
    return newUser;
  },

  /**
   * Valida credenciais e retorna o usuário autenticado.
   */
  async authenticateUser(email: string, password: string): Promise<User> {
    const normalizedEmail = email.trim().toLowerCase();
    const rawUsers = await AsyncStorage.getItem(STORAGE_KEYS.USERS);
    const users: User[] = rawUsers ? JSON.parse(rawUsers) : [];

    const matchedUser = users.find(
      (user) =>
        user.email.toLowerCase() === normalizedEmail && user.password === password
    );

    if (!matchedUser) {
      throw new Error('E-mail ou senha inválidos. Verifique suas credenciais.');
    }

    return matchedUser;
  },

  /**
   * Salva a sessão ativa para persistência ao fechar/reabrir o app.
   */
  async saveSession(user: User): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user));
  },

  /**
   * Recupera a sessão persistida no dispositivo.
   */
  async getSession(): Promise<User | null> {
    const rawSession = await AsyncStorage.getItem(STORAGE_KEYS.SESSION);
    if (!rawSession) {
      return null;
    }
    return JSON.parse(rawSession) as User;
  },

  /**
   * Encerra a sessão ativa (Logout).
   */
  async clearSession(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
  },

  /**
   * Lista todas as garantias pertencentes ao usuário logado,
   * ordenadas pela data de vencimento mais próxima.
   */
  async getWarrantiesByUser(userId: string): Promise<Warranty[]> {
    const rawWarranties = await AsyncStorage.getItem(STORAGE_KEYS.WARRANTIES);
    const allWarranties: Warranty[] = rawWarranties ? JSON.parse(rawWarranties) : [];

    return allWarranties
      .filter((item) => item.userId === userId)
      .sort((a, b) => a.expirationDate.localeCompare(b.expirationDate));
  },

  /**
   * Busca uma garantia específica pelo ID (validando propriedade do usuário).
   */
  async getWarrantyById(warrantyId: string, userId: string): Promise<Warranty | null> {
    const userWarranties = await this.getWarrantiesByUser(userId);
    return userWarranties.find((item) => item.id === warrantyId) ?? null;
  },

  /**
   * Cria uma nova garantia vinculada ao usuário logado.
   */
  async createWarranty(userId: string, input: WarrantyFormInput): Promise<Warranty> {
    const rawWarranties = await AsyncStorage.getItem(STORAGE_KEYS.WARRANTIES);
    const allWarranties: Warranty[] = rawWarranties ? JSON.parse(rawWarranties) : [];

    const nowIso = new Date().toISOString();
    const newWarranty: Warranty = {
      id: generateId('warranty'),
      userId,
      productName: input.productName.trim(),
      storeName: input.storeName.trim(),
      purchaseDate: input.purchaseDate,
      expirationDate: input.expirationDate,
      notes: input.notes.trim(),
      imageUri: input.imageUri,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const updatedWarranties = [newWarranty, ...allWarranties];
    await AsyncStorage.setItem(STORAGE_KEYS.WARRANTIES, JSON.stringify(updatedWarranties));
    return newWarranty;
  },

  /**
   * Atualiza os dados de uma garantia existente.
   */
  async updateWarranty(
    warrantyId: string,
    userId: string,
    input: WarrantyFormInput
  ): Promise<Warranty> {
    const rawWarranties = await AsyncStorage.getItem(STORAGE_KEYS.WARRANTIES);
    const allWarranties: Warranty[] = rawWarranties ? JSON.parse(rawWarranties) : [];

    const index = allWarranties.findIndex(
      (item) => item.id === warrantyId && item.userId === userId
    );

    if (index === -1) {
      throw new Error('Registro de garantia não encontrado.');
    }

    const updatedWarranty: Warranty = {
      ...allWarranties[index],
      productName: input.productName.trim(),
      storeName: input.storeName.trim(),
      purchaseDate: input.purchaseDate,
      expirationDate: input.expirationDate,
      notes: input.notes.trim(),
      imageUri: input.imageUri,
      updatedAt: new Date().toISOString(),
    };

    allWarranties[index] = updatedWarranty;
    await AsyncStorage.setItem(STORAGE_KEYS.WARRANTIES, JSON.stringify(allWarranties));
    return updatedWarranty;
  },

  /**
   * Exclui permanentemente uma garantia do usuário.
   */
  async deleteWarranty(warrantyId: string, userId: string): Promise<void> {
    const rawWarranties = await AsyncStorage.getItem(STORAGE_KEYS.WARRANTIES);
    const allWarranties: Warranty[] = rawWarranties ? JSON.parse(rawWarranties) : [];

    const filtered = allWarranties.filter(
      (item) => !(item.id === warrantyId && item.userId === userId)
    );

    await AsyncStorage.setItem(STORAGE_KEYS.WARRANTIES, JSON.stringify(filtered));
  },
};
