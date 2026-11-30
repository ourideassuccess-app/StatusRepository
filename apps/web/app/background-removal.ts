const modelVersion = '0.1.1675465747';
const maxProcessingDimension = 1280;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The selected photo could not be opened.'));
    image.src = url;
  });
}

export async function removePhotoBackground(photoUrl: string): Promise<Blob> {
  const image = await loadImage(photoUrl);
  const scale = Math.min(1, maxProcessingDimension / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const source = document.createElement('canvas');
  source.width = width;
  source.height = height;

  const sourceContext = source.getContext('2d', { willReadFrequently: true });
  if (!sourceContext) throw new Error('Photo processing is not supported by this browser.');
  sourceContext.drawImage(image, 0, 0, width, height);

  const { SelfieSegmentation } = await import('@mediapipe/selfie_segmentation');
  const segmentation = new SelfieSegmentation({
    locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@${modelVersion}/${file}`,
  });
  segmentation.setOptions({ modelSelection: 1 });

  try {
    return await new Promise<Blob>((resolve, reject) => {
      segmentation.onResults(results => {
        try {
          const mask = document.createElement('canvas');
          mask.width = width;
          mask.height = height;
          const maskContext = mask.getContext('2d', { willReadFrequently: true });
          if (!maskContext) throw new Error('Could not prepare the background mask.');
          maskContext.drawImage(results.segmentationMask, 0, 0, width, height);

          const sourcePixels = sourceContext.getImageData(0, 0, width, height);
          const maskPixels = maskContext.getImageData(0, 0, width, height);
          for (let index = 0; index < sourcePixels.data.length; index += 4) {
            sourcePixels.data[index + 3] = Math.round(
              sourcePixels.data[index + 3] * maskPixels.data[index] / 255,
            );
          }
          sourceContext.putImageData(sourcePixels, 0, 0);
          source.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error('Could not create the background-removed photo.'));
          }, 'image/png');
        } catch (error) {
          reject(error);
        }
      });

      segmentation.send({ image: source }).catch(reject);
    });
  } finally {
    await segmentation.close();
  }
}
