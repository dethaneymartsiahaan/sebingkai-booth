export type LayoutType = "strip3" | "strip4" | "polaroid" | "grid2x2";

export type ImageFormat = "png" | "jpg";

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  width: number;
  height: number;
  capturedAt: number;
}
