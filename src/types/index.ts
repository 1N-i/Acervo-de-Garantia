export type WarrantyStatus = 'Ativa' | 'Vencendo em breve' | 'Expirada';

export type WarrantyStatusFilter = 'Todas' | 'Ativas' | 'Vencendo' | 'Expiradas';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  createdAt: string;
}

export interface Warranty {
  id: string;
  userId: string;
  productName: string;
  storeName: string;
  purchaseDate: string; // Formato ISO YYYY-MM-DD
  expirationDate: string; // Formato ISO YYYY-MM-DD
  notes: string;
  imageUri?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WarrantyFormInput {
  productName: string;
  storeName: string;
  purchaseDate: string; // Formato ISO YYYY-MM-DD
  expirationDate: string; // Formato ISO YYYY-MM-DD
  notes: string;
  imageUri?: string;
}
