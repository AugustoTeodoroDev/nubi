export type CarouselItemType = {
  id: string;
  url: string;
  type: "IMAGE" | "VIDEO";
  altText: string | null;
  position: number;
};
