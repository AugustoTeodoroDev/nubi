"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileImage,
  LoaderCircle,
  X,
} from "lucide-react";
import {
  emptyProductForm,
  productFormSchema,
  type ProductFormValues,
} from "@/lib/product-form-schema";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

type FormErrors = Partial<Record<keyof ProductFormValues, string>>;
type MediaPreview = { file: File; url: string };
const MAX_MEDIA_FILES = 6;
const MAX_IMAGE_FILE_SIZE = 8 * 1024 * 1024;
const MAX_VIDEO_FILE_SIZE = 50 * 1024 * 1024;
const ALLOWED_MEDIA_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
  "video/webm",
]);

export default function NewProductForm() {
  const { getToken } = useAuth();
  const [values, setValues] = useState<ProductFormValues>(emptyProductForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [requestError, setRequestError] = useState("");
  const [createdProduct, setCreatedProduct] = useState("");
  const [createdProductId, setCreatedProductId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaError, setMediaError] = useState("");
  const [mediaPreviews, setMediaPreviews] = useState<MediaPreview[]>([]);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const mediaPreviewUrls = useRef(new Set<string>());

  useEffect(() => {
    const previewUrls = mediaPreviewUrls.current;
    return () => {
      for (const url of previewUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  function updateField(name: keyof ProductFormValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setRequestError("");
    setCreatedProduct("");
    setCreatedProductId("");
  }

  function updateMediaFiles(selectedFiles: FileList | null) {
    if (!selectedFiles) return;

    const nextFiles = [...mediaFiles, ...Array.from(selectedFiles)];
    if (nextFiles.length > MAX_MEDIA_FILES) {
      setMediaError(`Selecione no máximo ${MAX_MEDIA_FILES} mídias.`);
      return;
    }

    const invalidFile = nextFiles.find(
      (file) =>
        !ALLOWED_MEDIA_TYPES.has(file.type) ||
        file.size >
          (file.type.startsWith("video/")
            ? MAX_VIDEO_FILE_SIZE
            : MAX_IMAGE_FILE_SIZE),
    );
    if (invalidFile) {
      setMediaError(
        "Use imagens JPEG, PNG ou WebP de até 8 MB e vídeos MP4, MOV ou WebM de até 50 MB cada.",
      );
      return;
    }

    const newPreviews = Array.from(selectedFiles).map((file) => {
      const url = URL.createObjectURL(file);
      mediaPreviewUrls.current.add(url);
      return { file, url };
    });
    setMediaFiles(nextFiles);
    setMediaPreviews((previews) => [...previews, ...newPreviews]);
    setMediaError("");
    setRequestError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestError("");
    setCreatedProduct("");
    setCreatedProductId("");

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
    setIsSubmitting(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
      const token = await getToken();
      const response = await fetch(new URL("/api/products", apiUrl), {
        method: "POST",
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
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          message?: string | string[];
        } | null;
        const message = Array.isArray(body?.message)
          ? body.message.join(" ")
          : body?.message;
        throw new Error(
          message || `Não foi possível salvar o produto (${response.status}).`,
        );
      }

      const product = (await response.json()) as { id: string; name: string };
      setCreatedProduct(product.name);
      setCreatedProductId(product.id);

      for (const [position, file] of mediaFiles.entries()) {
        const mediaData = new FormData();
        mediaData.set("file", file, file.name);
        mediaData.set("position", String(position));
        let mediaResponse: Response;
        try {
          mediaResponse = await fetch(
            new URL(
              `/api/products/${encodeURIComponent(product.id)}/images`,
              apiUrl,
            ),
            {
              method: "POST",
              headers: token ? { Authorization: `Bearer ${token}` } : {},
              body: mediaData,
            },
          );
        } catch {
          setRequestError(
            `O produto foi criado, mas não foi possível enviar "${file.name}". Verifique a conexão e o Supabase.`,
          );
          break;
        }
        if (!mediaResponse.ok) {
          const body = (await mediaResponse.json().catch(() => null)) as {
            message?: string | string[];
          } | null;
          const message = Array.isArray(body?.message)
            ? body.message.join(" ")
            : body?.message;
          setRequestError(
            `O produto foi criado, mas não foi possível enviar "${file.name}": ${message || `HTTP ${mediaResponse.status}`}`,
          );
          break;
        }
      }

      setValues(emptyProductForm);
      setMediaFiles([]);
      for (const url of mediaPreviewUrls.current) {
        URL.revokeObjectURL(url);
      }
      mediaPreviewUrls.current.clear();
      setMediaPreviews([]);
      setMediaError("");
      if (mediaInputRef.current) mediaInputRef.current.value = "";
    } catch (error) {
      setRequestError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar o produto. Tente novamente.",
      );
    } finally {
      setIsSubmitting(false);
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
          placeholder="Ex.: Smartphone X 256 GB"
          required
          value={values.name}
        />
        <FormField
          error={errors.sku}
          label="SKU"
          name="sku"
          onChange={updateField}
          placeholder="SMART-X-256"
          value={values.sku}
        />
        <FormField
          error={errors.price}
          label="Preço (R$)"
          name="price"
          onChange={updateField}
          placeholder="2499,90"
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
          placeholder="0.500"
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
          placeholder="10"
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
          placeholder="10"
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
          placeholder="15"
          required
          step="0.01"
          type="number"
          value={values.length}
        />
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
            className="min-h-28 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive"
            id="description"
            maxLength={5000}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="Descreva os detalhes do produto."
            value={values.description}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-destructive" id="description-error">
              {errors.description}
            </p>
          )}
        </div>
        <div className="sm:col-span-2">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <Label className="text-sm font-medium" htmlFor="product-media">
              Fotos e vídeos{" "}
              <span className="text-muted-foreground">(opcional)</span>
            </Label>
            <span className="text-xs text-muted-foreground">
              {mediaFiles.length} de {MAX_MEDIA_FILES} arquivos
            </span>
          </div>
          <Label
            className="group flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-5 py-7 text-center transition-colors hover:border-foreground/30 hover:bg-muted/40 has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/30 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            htmlFor="product-media"
            aria-disabled={isSubmitting}
          >
            <span className="mb-3 flex size-12 items-center justify-center rounded-xl border bg-background text-muted-foreground shadow-sm transition-colors group-hover:text-foreground">
              <FileImage aria-hidden="true" className="size-6" />
            </span>
            <span className="text-sm font-medium">
              Escolha fotos ou vídeos do produto
            </span>
            <span className="mt-1 text-xs text-muted-foreground">
              JPEG, PNG, WebP, MP4, MOV ou WebM
            </span>
            <span className="mt-4 inline-flex h-9 items-center rounded-lg border bg-background px-3 text-sm font-medium shadow-sm transition-colors group-hover:bg-muted">
              Selecionar arquivos
            </span>
            <input
              accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
              aria-describedby="product-media-help"
              aria-label="Selecionar fotos e vídeos do produto"
              className="sr-only focus-visible:outline-none"
              disabled={isSubmitting}
              id="product-media"
              multiple
              onChange={(event) => {
                updateMediaFiles(event.target.files);
                event.target.value = "";
              }}
              ref={mediaInputRef}
              type="file"
            />
          </Label>
          <p
            className="mt-2 text-xs text-muted-foreground"
            id="product-media-help"
          >
            Até {MAX_MEDIA_FILES} arquivos. Imagens de até 8 MB e vídeos de até
            50 MB cada.
          </p>
          {mediaError && (
            <p className="mt-1 text-xs text-destructive" role="alert">
              {mediaError}
            </p>
          )}
          {mediaPreviews.length > 0 && (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {mediaPreviews.map((preview, index) => (
                <li
                  className="overflow-hidden rounded-xl border bg-background"
                  key={preview.url}
                >
                  <div className="relative aspect-4/3 overflow-hidden bg-muted">
                    {preview.file.type.startsWith("video/") ? (
                      <video
                        className="h-full w-full object-contain"
                        controls
                        src={preview.url}
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        alt={`Prévia de ${preview.file.name}`}
                        className="h-full w-full object-cover"
                        src={preview.url}
                      />
                    )}
                    <Button
                      aria-label={`Remover ${preview.file.name}`}
                      className="absolute right-2 top-2 bg-background/90 shadow-sm"
                      disabled={isSubmitting}
                      onClick={() => {
                        URL.revokeObjectURL(preview.url);
                        mediaPreviewUrls.current.delete(preview.url);
                        setMediaFiles((files) =>
                          files.filter((_, fileIndex) => fileIndex !== index),
                        );
                        setMediaPreviews((previews) =>
                          previews.filter(
                            (_, previewIndex) => previewIndex !== index,
                          ),
                        );
                        setMediaError("");
                      }}
                      size="icon-sm"
                      type="button"
                      variant="outline"
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </div>
                  <p
                    className="truncate border-t px-3 py-2 text-xs text-muted-foreground"
                    title={preview.file.name}
                  >
                    {preview.file.name}
                  </p>
                </li>
              ))}
            </ul>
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
      {createdProduct && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm text-foreground"
          role="status"
        >
          <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
          Produto “{createdProduct}” cadastrado.
          <Link
            className="font-medium underline underline-offset-4"
            href={`/admin/products/${encodeURIComponent(createdProductId)}`}
          >
            Ver produto
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        <Link
          className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          href="/admin"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Voltar ao painel
        </Link>
        <Button
          className="h-10 gap-2 px-4"
          disabled={isSubmitting || Boolean(createdProductId)}
          type="submit"
        >
          {isSubmitting && (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          )}
          {isSubmitting ? "Salvando..." : "Cadastrar produto"}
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
  placeholder,
  required = false,
  step,
  type = "text",
  value,
}: {
  error?: string;
  label: string;
  name: keyof ProductFormValues;
  onChange: (name: keyof ProductFormValues, value: string) => void;
  placeholder?: string;
  required?: boolean;
  type?: "text" | "number" | "url";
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
        placeholder={placeholder}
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
