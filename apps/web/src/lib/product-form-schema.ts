import { z } from "zod";

const skuPattern = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function measurementSchema(label: string, precision: number, max: number) {
  return z
    .string()
    .trim()
    .regex(
      new RegExp(`^\\d+(?:[.,]\\d{1,${precision}})?$`),
      `Informe ${label} válido.`,
    )
    .transform((value) => Number(value.replace(",", ".")))
    .pipe(
      z
        .number()
        .finite()
        .positive(`Informe ${label} maior que zero.`)
        .max(max, `${label} acima do limite permitido.`),
    );
}

export const productFormSchema = z.object({
  name: z.string().trim().min(2, "Informe ao menos 2 caracteres.").max(160),
  description: z.string().trim().max(5000, "Máximo de 5.000 caracteres."),
  sku: z
    .string()
    .trim()
    .max(64, "O SKU deve ter no máximo 64 caracteres.")
    .transform((value) => value || null)
    .refine(
      (value) =>
        value === null || (value.length >= 2 && skuPattern.test(value)),
      "Use um SKU com ao menos 2 caracteres: letras, números, ponto, hífen ou sublinhado.",
    ),
  price: z
    .string()
    .trim()
    .regex(
      /^\d{1,8}(?:[.,]\d{1,2})?$/,
      "Informe um preço válido, ex.: 2499,90.",
    )
    .transform((value) => value.replace(",", "."))
    .refine((value) => Number(value) > 0, "O preço deve ser maior que zero."),
  stock: z
    .string()
    .regex(/^\d+$/, "Informe uma quantidade inteira.")
    .transform(Number)
    .pipe(
      z
        .number()
        .int()
        .min(0, "O estoque não pode ser negativo.")
        .max(2_000_000_000, "Quantidade acima do limite."),
    ),
  weight: measurementSchema("um peso em kg", 3, 99_999.999),
  height: measurementSchema("uma altura em cm", 2, 99_999.99),
  width: measurementSchema("uma largura em cm", 2, 99_999.99),
  length: measurementSchema("um comprimento em cm", 2, 99_999.99),
});

export type ProductFormValues = z.input<typeof productFormSchema>;
export type ValidProductFormValues = z.output<typeof productFormSchema>;

export const emptyProductForm: ProductFormValues = {
  name: "",
  description: "",
  sku: "",
  price: "",
  stock: "0",
  weight: "",
  height: "",
  width: "",
  length: "",
};
