// `midtrans-client` tidak menyertakan tipe TypeScript.
// Deklarasi minimal sesuai API resmi (Snap).
declare module "midtrans-client" {
  interface MidtransApiConfigOptions {
    isProduction: boolean;
    serverKey: string;
    clientKey?: string;
  }

  interface MidtransSnapTransactionItemDetail {
    id: string;
    price: number;
    quantity: number;
    name: string;
    brand?: string;
    category?: string;
    merchant_name?: string;
    url?: string;
  }

  interface MidtransSnapCustomerDetails {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
    billing_address?: Record<string, unknown>;
    shipping_address?: Record<string, unknown>;
  }

  interface MidtransSnapTransactionParameter {
    transaction_details: {
      order_id: string;
      gross_amount: number;
      [key: string]: unknown;
    };
    item_details?: MidtransSnapTransactionItemDetail[];
    customer_details?: MidtransSnapCustomerDetails;
    custom_field1?: string;
    custom_field2?: string;
    custom_field3?: string;
    metadata?: Record<string, unknown>;
    expiry?: { start_time?: string; unit: string; duration: number };
    [key: string]: unknown;
  }

  interface MidtransSnapTransactionResponse {
    token: string;
    redirect_url: string;
    [key: string]: unknown;
  }

  interface MidtransSnap {
    createTransaction(
      parameter?: MidtransSnapTransactionParameter,
    ): Promise<MidtransSnapTransactionResponse>;
    createTransactionToken(
      parameter?: MidtransSnapTransactionParameter,
    ): Promise<string>;
    createTransactionRedirectUrl(
      parameter?: MidtransSnapTransactionParameter,
    ): Promise<string>;
  }

  const MidtransClient: {
    Snap: new (options?: MidtransApiConfigOptions) => MidtransSnap;
    CoreApi: new (options?: MidtransApiConfigOptions) => unknown;
    Iris: new (options?: MidtransApiConfigOptions) => unknown;
    MidtransError: new (...args: unknown[]) => Error;
  };

  export = MidtransClient;
}
