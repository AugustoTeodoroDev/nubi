"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  productFormSchema,
  type ProductFormValues,
} from "@/lib/product-form-schema";
import { ProductType } from "@/lib/types/product/ProductType";

type FormErrors = Partial<Record<keyof ProductFormValues, string>>;

export default function EditProductForm({ product }: { product: ProductType }) {
  const { getToken } = useAuth();
  const router = useRouter();
  const [values, setValues] = useState<ProductFormValues>({
    name: product.name,
    description: product.description ?? "",
    sku: product.sku ?? "",
    price: product.price,
    stock: String(product.stock),
    weight: product.weight ?? "",
    height: product.height ?? "",
    width: product.width ?? "",
    length: product.length ?? "",
  });
  const [status, setStatus] = useState(product.status);
  const [errors, setErrors] = useState<FormErrors>({});
  const [requestError, setRequestError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function updateField(name: keyof ProductFormValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setRequestError("");
    setSaved(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestError("");
    setSaved(false);

    const result = productFormSchema.safeParse(values);
    if (!result.success) {
      const nextErrors: FormErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (
          typeof field === "string" &&
          field in values &&
          !nextErrors[field as keyof ProductFormValues]
        ) {
          nextErrors[field as keyof ProductFormValues] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      const token = await getToken();

      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
      const response = await fetch(
        new URL(`/api/products/${encodeURIComponent(product.id)}`, apiUrl),
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            name: result.data.name,
            description: result.data.description || null,
            sku: result.data.sku,
            price: Number(result.data.price),
            stock: result.data.stock,
            weight: result.data.weight,
            height: result.data.height,
            width: result.data.width,
            length: result.data.length,
            status,
          }),
        },
      );

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string | string[];
        } | null;
        const message = Array.isArray(body?.message)
          ? body.message.join(" ")
          : body?.message;
        throw new Error(
          message ||
            `Não foi possível atualizar o produto (HTTP ${response.status}).`,
        );
      }

      setSaved(true);
      router.refresh();
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o produto.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="space-y-6" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          error={errors.name}
          label="Nome do produto"
          name="name"
          onChange={updateField}
          required
          value={values.name}
        />
        <FormField
          error={errors.sku}
          label="SKU"
          name="sku"
          onChange={updateField}
          value={values.sku}
        />
        <FormField
          error={errors.price}
          label="Preço (R$)"
          name="price"
          onChange={updateField}
          required
          value={values.price}
        />
        <FormField
          error={errors.stock}
          label="Quantidade em estoque"
          name="stock"
          onChange={updateField}
          required
          type="number"
          value={values.stock}
        />
        <FormField
          error={errors.weight}
          label="Peso (kg)"
          name="weight"
          onChange={updateField}
          required
          step="0.001"
          type="number"
          value={values.weight}
        />
        <FormField
          error={errors.height}
          label="Altura (cm)"
          name="height"
          onChange={updateField}
          required
          step="0.01"
          type="number"
          value={values.height}
        />
        <FormField
          error={errors.width}
          label="Largura (cm)"
          name="width"
          onChange={updateField}
          required
          step="0.01"
          type="number"
          value={values.width}
        />
        <FormField
          error={errors.length}
          label="Comprimento (cm)"
          name="length"
          onChange={updateField}
          required
          step="0.01"
          type="number"
          value={values.length}
        />
        <div>
          <Label className="mb-2 block text-sm font-medium" htmlFor="status">
            Disponibilidade
          </Label>
          <select
            className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
            id="status"
            onChange={(event) =>
              setStatus(event.target.value as "ACTIVE" | "INACTIVE")
            }
            value={status}
          >
            <option value="ACTIVE">Ativo</option>
            <option value="INACTIVE">Inativo</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <Label
            className="mb-2 block text-sm font-medium"
            htmlFor="description"
          >
            Descrição (opcional)
          </Label>
          <Textarea
            aria-describedby={
              errors.description ? "description-error" : undefined
            }
            aria-invalid={Boolean(errors.description)}
            className="min-h-28 w-full rounded-lg border bg-background px-3 py-2 text-sm"
            id="description"
            maxLength={5000}
            onChange={(event) => updateField("description", event.target.value)}
            value={values.description}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-destructive" id="description-error">
              {errors.description}
            </p>
          )}
        </div>
      </div>

      {requestError && (
        <p
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {requestError}
        </p>
      )}
      {saved && (
        <p
          className="flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm"
          role="status"
        >
          <CheckCircle2 aria-hidden="true" className="size-4" />
          Produto atualizado.
        </p>
      )}

      <div className="flex justify-end border-t pt-5">
        <Button disabled={isSaving} type="submit">
          {isSaving && (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          )}
          {isSaving ? "Salvando..." : "Salvar alterações"}
        </Button>
      </div>
    </form>
  );
}

function FormField({
  error,
  label,
  name,
  onChange,
  required = false,
  step,
  type = "text",
  value,
}: {
  error?: string;
  label: string;
  name: keyof ProductFormValues;
  onChange: (name: keyof ProductFormValues, value: string) => void;
  required?: boolean;
  type?: "text" | "number";
  step?: string;
  value: string;
}) {
  const inputId = `product-${name}`;
  const errorId = `${inputId}-error`;

  return (
    <div>
      <Label className="mb-2 block text-sm font-medium" htmlFor={inputId}>
        {label}
        {required && <span className="ml-1 text-destructive">*</span>}
      </Label>
      <Input
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        className="h-10 w-full rounded-lg bg-background px-3 text-sm"
        id={inputId}
        min={type === "number" ? 0 : undefined}
        onChange={(event) => onChange(name, event.target.value)}
        required={required}
        step={step ?? (type === "number" ? 1 : undefined)}
        type={type}
        value={value}
      />
      {error && (
        <p className="mt-1 text-xs text-destructive" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
