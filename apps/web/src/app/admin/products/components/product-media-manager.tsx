"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  LoaderCircle,
  Package,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ProductMedia = {
  id: string;
  url: string;
  mediaType: "IMAGE" | "VIDEO";
  mimeType: string;
  sizeBytes: number;
  altText: string | null;
  position: number;
};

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

export default function ProductMediaManager({
  initialMedia,
  productId,
  productName,
}: {
  initialMedia: ProductMedia[];
  productId: string;
  productName: string;
}) {
  const { getToken } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [media, setMedia] = useState(initialMedia);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [isWorking, setIsWorking] = useState(false);

  async function authorizedHeaders(): Promise<Record<string, string>> {
    const token = await getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  function moveMedia(index: number, offset: -1 | 1) {
    const target = index + offset;
    if (target < 0 || target >= media.length) return;
    const reordered = [...media];
    [reordered[index], reordered[target]] = [
      reordered[target],
      reordered[index],
    ];
    setMedia(reordered);
  }

  async function saveOrder() {
    setIsWorking(true);
    setError("");
    try {
      const response = await fetch(
        new URL(
          `/api/products/${encodeURIComponent(productId)}/images/reorder`,
          process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001",
        ),
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(await authorizedHeaders()),
          },
          body: JSON.stringify({ mediaIds: media.map((item) => item.id) }),
        },
      );
      if (!response.ok) {
        throw new Error(await getResponseMessage(response));
      }
      setMedia((await response.json()) as ProductMedia[]);
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Não foi possível salvar a ordem das mídias.",
      );
    } finally {
      setIsWorking(false);
    }
  }

  async function deleteMedia(mediaId: string) {
    if (!window.confirm("Remover esta mídia do produto?")) return;
    setIsWorking(true);
    setError("");
    try {
      const response = await fetch(
        new URL(
          `/api/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(mediaId)}`,
          process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001",
        ),
        { method: "DELETE", headers: await authorizedHeaders() },
      );
      if (!response.ok) {
        throw new Error(await getResponseMessage(response));
      }
      setMedia((current) => current.filter((item) => item.id !== mediaId));
      router.refresh();
    } catch (deleteError) {
      router.refresh();
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Não foi possível remover a mídia.",
      );
    } finally {
      setIsWorking(false);
    }
  }

  function selectFiles(files: FileList | null) {
    if (!files) return;
    const selected = Array.from(files);
    if (media.length + selected.length > MAX_MEDIA_FILES) {
      setError(`Um produto pode ter no máximo ${MAX_MEDIA_FILES} mídias.`);
      return;
    }
    const invalidFile = selected.find(
      (file) =>
        !ALLOWED_MEDIA_TYPES.has(file.type) ||
        file.size >
          (file.type.startsWith("video/")
            ? MAX_VIDEO_FILE_SIZE
            : MAX_IMAGE_FILE_SIZE),
    );
    if (invalidFile) {
      setError(
        "Use imagens JPEG, PNG ou WebP de até 8 MB e vídeos MP4, MOV ou WebM de até 50 MB.",
      );
      return;
    }
    setPendingFiles(selected);
    setError("");
  }

  async function uploadMedia() {
    setIsWorking(true);
    setError("");
    let uploadedCount = 0;
    try {
      const headers = await authorizedHeaders();
      for (const [index, file] of pendingFiles.entries()) {
        const data = new FormData();
        data.set("file", file, file.name);
        data.set("position", String(media.length + index));
        const response = await fetch(
          new URL(
            `/api/products/${encodeURIComponent(productId)}/images`,
            process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001",
          ),
          { method: "POST", headers, body: data },
        );
        if (!response.ok) {
          throw new Error(await getResponseMessage(response));
        }
        const uploadedMedia = (await response.json()) as ProductMedia;
        setMedia((current) => [...current, uploadedMedia]);
        uploadedCount += 1;
      }
      setPendingFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      router.refresh();
    } catch (uploadError) {
      setPendingFiles((files) => files.slice(uploadedCount));
      router.refresh();
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Não foi possível enviar as mídias.",
      );
    } finally {
      setIsWorking(false);
    }
  }

  const orderChanged = media.some(
    (item, index) => item.id !== initialMedia[index]?.id,
  );

  return (
    <section className="space-y-4 rounded-xl border bg-background p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Mídias do produto</h2>
          <p className="text-sm text-muted-foreground">
            {media.length} de {MAX_MEDIA_FILES} arquivos
          </p>
        </div>
        <Button
          disabled={isWorking || !orderChanged}
          onClick={saveOrder}
          type="button"
          variant="outline"
        >
          Salvar ordem
        </Button>
      </header>

      {media.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {media.map((item, index) => (
            <li
              className="overflow-hidden rounded-lg border bg-muted"
              key={item.id}
            >
              {item.mediaType === "VIDEO" ? (
                <video
                  aria-label={item.altText ?? productName}
                  className="aspect-video w-full object-contain"
                  controls
                  playsInline
                  src={item.url}
                />
              ) : (
                <div className="relative aspect-video">
                  <Image
                    alt={item.altText ?? productName}
                    className="object-contain"
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    src={item.url}
                    unoptimized
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2 p-2">
                <span className="min-w-0 truncate text-xs text-muted-foreground">
                  {index + 1}. {item.mimeType}
                </span>
                <div className="flex shrink-0 gap-1">
                  <Button
                    aria-label={`Mover mídia ${index + 1} para cima`}
                    disabled={isWorking || index === 0}
                    onClick={() => moveMedia(index, -1)}
                    size="icon"
                    type="button"
                    variant="outline"
                  >
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    aria-label={`Mover mídia ${index + 1} para baixo`}
                    disabled={isWorking || index === media.length - 1}
                    onClick={() => moveMedia(index, 1)}
                    size="icon"
                    type="button"
                    variant="outline"
                  >
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    aria-label={`Remover mídia ${index + 1}`}
                    disabled={isWorking}
                    onClick={() => deleteMedia(item.id)}
                    size="icon"
                    type="button"
                    variant="outline"
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center rounded-lg border border-dashed px-6 py-10 text-center">
          <Package
            aria-hidden="true"
            className="size-8 text-muted-foreground"
          />
          <p className="mt-3 text-sm text-muted-foreground">
            Este produto ainda não tem fotos ou vídeos.
          </p>
        </div>
      )}

      {media.length < MAX_MEDIA_FILES && (
        <div className="space-y-3 border-t pt-4">
          <Label className="block text-sm font-medium" htmlFor="product-media">
            Adicionar fotos ou vídeos
          </Label>
          <Input
            accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
            disabled={isWorking}
            id="product-media"
            multiple
            onChange={(event) => {
              selectFiles(event.target.files);
              event.target.value = "";
            }}
            ref={fileInputRef}
            type="file"
          />
          <p className="text-xs text-muted-foreground">
            Até {MAX_MEDIA_FILES} arquivos: imagens de até 8 MB e vídeos de até
            50 MB cada.
          </p>
          {pendingFiles.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                {pendingFiles.length} arquivo(s) selecionado(s)
              </p>
              <Button disabled={isWorking} onClick={uploadMedia} type="button">
                {isWorking && (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                )}
                Enviar mídias
              </Button>
            </div>
          )}
        </div>
      )}

      {error && (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}
    </section>
  );
}

async function getResponseMessage(response: Response) {
  const body = (await response.json().catch(() => null)) as {
    message?: string | string[];
  } | null;
  const message = Array.isArray(body?.message)
    ? body.message.join(" ")
    : body?.message;
  return (
    message ||
    `A solicitação falhou (HTTP ${response.status}). Atualize a página e tente novamente.`
  );
}
