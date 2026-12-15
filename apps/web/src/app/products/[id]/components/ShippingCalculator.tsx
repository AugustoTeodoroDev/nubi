"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculateShipping, type ShippingQuote } from "@/lib/api/shipping";

type Props = {
  productId: string;
  stock: number;
  weight: string | null;
  height: string | null;
  width: string | null;
  length: string | null;
};

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export default function ShippingCalculator({
  productId,
  stock,
  weight,
  height,
  width,
  length,
}: Props) {
  const [postalCode, setPostalCode] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [quotes, setQuotes] = useState<ShippingQuote[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const missingShippingData = [
    weight === null && "peso",
    height === null && "altura",
    width === null && "largura",
    length === null && "comprimento",
  ].filter((field): field is string => Boolean(field));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const digits = postalCode.replace(/\D/g, "");
    const requestedQuantity = Number(quantity);

    if (digits.length !== 8) {
      setError("Informe um CEP válido com 8 números.");
      setQuotes(null);
      return;
    }
    if (
      !Number.isInteger(requestedQuantity) ||
      requestedQuantity < 1 ||
      requestedQuantity > stock
    ) {
      setError("Informe uma quantidade disponível em estoque.");
      setQuotes(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    setQuotes(null);
    try {
      setQuotes(await calculateShipping(productId, digits, requestedQuantity));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível calcular o frete.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Truck aria-hidden="true" className="size-5" />
          Calcular frete
        </CardTitle>
      </CardHeader>
      <CardContent>
        {missingShippingData.length > 0 ? (
          <p className="text-sm text-muted-foreground" role="status">
            A cotação ainda não está disponível porque a loja não cadastrou{" "}
            {missingShippingData.join(", ")} deste produto. Entre em contato com
            a loja para consultar o frete.
          </p>
        ) : (
          <>
            <form
              className="flex flex-col gap-4 sm:flex-row sm:items-end"
              onSubmit={submit}
            >
              <div className="flex-1">
                <Label className="mb-2" htmlFor="shipping-postal-code">
                  CEP de entrega
                </Label>
                <Input
                  autoComplete="postal-code"
                  className="h-10"
                  id="shipping-postal-code"
                  inputMode="numeric"
                  maxLength={9}
                  onChange={(event) => {
                    const digits = event.target.value
                      .replace(/\D/g, "")
                      .slice(0, 8);
                    setPostalCode(
                      digits.length > 5
                        ? `${digits.slice(0, 5)}-${digits.slice(5)}`
                        : digits,
                    );
                    setQuotes(null);
                    setError(null);
                  }}
                  placeholder="00000-000"
                  value={postalCode}
                />
              </div>
              <div className="w-full sm:w-28">
                <Label className="mb-2" htmlFor="shipping-quantity">
                  Quantidade
                </Label>
                <Input
                  className="h-10"
                  id="shipping-quantity"
                  max={stock}
                  min={1}
                  onChange={(event) => {
                    setQuantity(event.target.value);
                    setQuotes(null);
                  }}
                  type="number"
                  value={quantity}
                />
              </div>
              <Button disabled={isLoading || stock < 1} type="submit">
                {isLoading ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                ) : (
                  "Calcular"
                )}
              </Button>
            </form>

            {error && (
              <p className="mt-4 text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            {quotes && quotes.length === 0 && (
              <p className="mt-4 text-sm text-muted-foreground" role="status">
                Nenhuma opção de frete disponível para este CEP.
              </p>
            )}
            {quotes && quotes.length > 0 && (
              <ul
                aria-label="Opções de frete"
                className="mt-4 divide-y rounded-lg border"
              >
                {quotes.map((quote) => (
                  <li
                    className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
                    key={`${quote.id}-${quote.serviceName}`}
                  >
                    <div>
                      <p className="font-medium">{quote.carrierName}</p>
                      <p className="text-muted-foreground">
                        {quote.serviceName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        {currency.format(quote.price)}
                      </p>
                      <p className="text-muted-foreground">
                        {quote.deliveryDays === null
                          ? "Prazo não informado"
                          : `${quote.deliveryDays} dias úteis`}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Valores e prazos estimados pela transportadora.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
