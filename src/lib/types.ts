export type DietaryType = 'veg' | 'egg' | 'non-veg';

export interface ItemVariant {
  id: string;
  label: string;
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  categoryId: string;
  dietary: DietaryType;
  description?: string;
  badge?: string;
  image: string;
  price?: number;
  variants?: ItemVariant[];
  inStock: boolean;
}

export interface MenuCategory {
  id: string;
  name: string;
  subtitle?: string;
  callout?: string;
}

export interface StoreSettings {
  name: string;
  subtitle: string;
  tagline1: string;
  tagline2: string;
  whatsapp: string;
  instagram?: string;
  address: string;
  fssai: string;
  deliveryNote: string;
}

export interface MenuData {
  settings: StoreSettings;
  categories: MenuCategory[];
  items: MenuItem[];
  updatedAt: string;
}
