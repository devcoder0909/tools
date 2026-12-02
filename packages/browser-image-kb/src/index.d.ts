export interface EncodeResult {
  size: number;
  blob?: unknown;
}

export interface CompressTargetOptions {
  targetBytes: number;
  width: number;
  height: number;
  encodeAt: (width: number, height: number, quality: number) => Promise<EncodeResult>;
  minEdge?: number;
  minQuality?: number;
  maxQuality?: number;
  qualityPasses?: number;
}

export interface CompressTargetOutput extends EncodeResult {
  width: number;
  height: number;
  quality: number;
}

export function compressToTargetBytes(
  options: CompressTargetOptions
): Promise<CompressTargetOutput | null>;
