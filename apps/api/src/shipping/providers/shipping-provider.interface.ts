export type ShippingProduct = {
  id: string;
  width: number;
  height: number;
  length: number;
  weight: number;
  insuranceValue: number;
  quantity: number;
};

export type ShippingQuote = {
  id: string | number;
  serviceName: string;
  carrierName: string;
  price: number;
  deliveryDays: number | null;
};

export type OAuthTokenResponse = {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
};

export interface ShippingProvider {
  getAuthorizationUrl(state: string): string;
  exchangeAuthorizationCode(code: string): Promise<OAuthTokenResponse>;
  refreshAccessToken(refreshToken: string): Promise<OAuthTokenResponse>;
  calculate(
    accessToken: string,
    destinationPostalCode: string,
    products: ShippingProduct[],
  ): Promise<ShippingQuote[]>;
}
