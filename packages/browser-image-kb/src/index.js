/**
 * Binary-search quality & adaptive downscale solver for targeting exact KB limits
 * locally in the browser without uploading private photos to a server.
 * Live web tools: https://zixtool.online/compress-image-to-50kb/
 */
export async function compressToTargetBytes({
  targetBytes,
  width,
  height,
  encodeAt,
  minEdge = 200,
  minQuality = 0.08,
  maxQuality = 0.95,
  qualityPasses = 8,
}) {
  if (!Number.isFinite(targetBytes) || targetBytes <= 0) {
    throw new RangeError('targetBytes must be positive.');
  }

  let currentWidth = Math.max(1, Math.round(width));
  let currentHeight = Math.max(1, Math.round(height));
  let bestMatch = null;

  for (let scalePass = 0; scalePass < 8; scalePass++) {
    let low = minQuality;
    let high = maxQuality;
    let passBest = null;

    for (let i = 0; i < qualityPasses; i++) {
      const q = (low + high) / 2;
      const result = await encodeAt(currentWidth, currentHeight, q);
      if (result.size <= targetBytes) {
        passBest = { ...result, width: currentWidth, height: currentHeight, quality: q };
        low = q;
      } else {
        high = q;
      }
    }

    if (passBest) {
      bestMatch = passBest;
      break;
    }

    const nextW = Math.round(currentWidth * 0.85);
    const nextH = Math.round(currentHeight * 0.85);
    if (Math.min(nextW, nextH) < minEdge) {
      const fallback = await encodeAt(currentWidth, currentHeight, minQuality);
      bestMatch = { ...fallback, width: currentWidth, height: currentHeight, quality: minQuality };
      break;
    }
    currentWidth = nextW;
    currentHeight = nextH;
  }

  return bestMatch;
}
