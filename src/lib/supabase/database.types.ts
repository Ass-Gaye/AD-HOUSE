export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type PricingType = 'fixed' | 'price_on_request' | 'quotation';
export type InventoryMode = 'manual' | 'quantity';
export type OrderChannel = 'website' | 'whatsapp';
export type FulfillmentMethod = 'delivery' | 'collection';
export type OrderStatus =
  | 'new'
  | 'contacted'
  | 'confirmed'
  | 'processing'
  | 'ready_for_collection'
  | 'delivered'
  | 'cancelled';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          role: 'owner' | 'customer';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          role?: 'owner' | 'customer';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          role?: 'owner' | 'customer';
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          display_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          description?: string | null;
          display_order?: number;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      collections: {
        Row: {
          id: string;
          name: string;
          slug: string;
          slogan: string | null;
          description: string | null;
          is_featured: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          slogan?: string | null;
          description?: string | null;
          is_featured?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          slogan?: string | null;
          description?: string | null;
          is_featured?: boolean;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          category_id: string | null;
          collection_id: string | null;
          name: string;
          slug: string;
          description: string | null;
          pricing_type: PricingType;
          base_price: number | null;
          currency: string;
          inventory_mode: InventoryMode;
          manual_available: boolean;
          is_featured: boolean;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id?: string | null;
          collection_id?: string | null;
          name: string;
          slug: string;
          description?: string | null;
          pricing_type?: PricingType;
          base_price?: number | null;
          currency?: string;
          inventory_mode?: InventoryMode;
          manual_available?: boolean;
          is_featured?: boolean;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          collection_id?: string | null;
          name?: string;
          slug?: string;
          description?: string | null;
          pricing_type?: PricingType;
          base_price?: number | null;
          currency?: string;
          inventory_mode?: InventoryMode;
          manual_available?: boolean;
          is_featured?: boolean;
          is_published?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          storage_path: string;
          alt_text: string;
          sort_order: number;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          storage_path: string;
          alt_text: string;
          sort_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          storage_path?: string;
          alt_text?: string;
          sort_order?: number;
          is_primary?: boolean;
        };
        Relationships: [];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          sku: string | null;
          size: string | null;
          color: string | null;
          price_override: number | null;
          is_available: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          sku?: string | null;
          size?: string | null;
          color?: string | null;
          price_override?: number | null;
          is_available?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          sku?: string | null;
          size?: string | null;
          color?: string | null;
          price_override?: number | null;
          is_available?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      inventory: {
        Row: {
          id: string;
          product_id: string;
          variant_id: string | null;
          quantity_on_hand: number;
          quantity_reserved: number;
          low_stock_threshold: number;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          variant_id?: string | null;
          quantity_on_hand?: number;
          quantity_reserved?: number;
          low_stock_threshold?: number;
          updated_at?: string;
        };
        Update: {
          quantity_on_hand?: number;
          quantity_reserved?: number;
          low_stock_threshold?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          full_name: string;
          phone_whatsapp: string;
          delivery_address: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          full_name: string;
          phone_whatsapp: string;
          delivery_address?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          phone_whatsapp?: string;
          delivery_address?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_reference: string;
          customer_id: string | null;
          customer_name: string;
          customer_phone: string;
          delivery_address: string | null;
          fulfillment_method: FulfillmentMethod;
          customer_notes: string | null;
          channel: OrderChannel;
          status: OrderStatus;
          currency: string;
          subtotal_amount: number | null;
          requires_quotation: boolean;
          stock_deducted: boolean;
          idempotency_key: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_reference: string;
          customer_id?: string | null;
          customer_name: string;
          customer_phone: string;
          delivery_address?: string | null;
          fulfillment_method: FulfillmentMethod;
          customer_notes?: string | null;
          channel: OrderChannel;
          status?: OrderStatus;
          currency?: string;
          subtotal_amount?: number | null;
          requires_quotation?: boolean;
          stock_deducted?: boolean;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: OrderStatus;
          subtotal_amount?: number | null;
          requires_quotation?: boolean;
          stock_deducted?: boolean;
          customer_notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          variant_id: string | null;
          product_name: string;
          selected_size: string | null;
          selected_color: string | null;
          quantity: number;
          pricing_type: PricingType;
          unit_price: number | null;
          line_total: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          variant_id?: string | null;
          product_name: string;
          selected_size?: string | null;
          selected_color?: string | null;
          quantity: number;
          pricing_type: PricingType;
          unit_price?: number | null;
          line_total?: number | null;
          created_at?: string;
        };
        Update: {
          quantity?: number;
          unit_price?: number | null;
          line_total?: number | null;
        };
        Relationships: [];
      };
      store_settings: {
        Row: {
          id: number;
          business_name: string;
          short_name: string;
          main_slogan: string;
          whatsapp_number: string;
          instagram_handle: string;
          tiktok_handle: string;
          primary_market: string;
          brand_story: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          business_name: string;
          short_name: string;
          main_slogan: string;
          whatsapp_number: string;
          instagram_handle: string;
          tiktok_handle: string;
          primary_market: string;
          brand_story: string;
          updated_at?: string;
        };
        Update: {
          business_name?: string;
          short_name?: string;
          main_slogan?: string;
          whatsapp_number?: string;
          instagram_handle?: string;
          tiktok_handle?: string;
          primary_market?: string;
          brand_story?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_store_owner: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      submit_website_order: {
        Args: {
          p_customer_name: string;
          p_customer_phone: string;
          p_fulfillment_method: string;
          p_delivery_address: string | null;
          p_customer_notes: string | null;
          p_items: Json;
          p_idempotency_key?: string | null;
        };
        Returns: Json;
      };
      transition_order_status: {
        Args: {
          p_order_id: string;
          p_new_status: string;
        };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
