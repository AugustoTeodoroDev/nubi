export type MediaType = {
  id: string;
  url: string;
  storagePath: string;
  mediaType: "IMAGE" | "VIDEO";
  mimeType: string;
  sizeBytes: number;
  altText: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
};
