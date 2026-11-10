import { createClient } from '@supabase/supabase-js';

export type Product = {
  id: number;
  slug: string;
  name: string;
  description: string;
  colour: string;
  image_path: string;
  price: number;
  sort_order: number;
  is_live: boolean;
};

export const PRODUCT_COLUMNS = 'id, slug, name, description, colour, image_path, price, sort_order, is_live';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Reads the products the visitor may see: live flavours only (admins also see hidden ones). Database rules decide.
export async function getProducts(): Promise<Product[]> {
  if (!url || !key) throw new Error('Supabase URL or publishable key is missing from .env.local');
  const supabase = createClient(url, key);
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .order('sort_order');
  if (error) throw new Error(`Could not load products: ${error.message}`);
  return data;
}
