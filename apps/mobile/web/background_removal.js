(() => {
  const modelVersion = '0.1.1675465747';
  const maxDimension = 1280;
  let modelScript;

  function loadModelScript() {
    if (window.SelfieSegmentation) return Promise.resolve();
    if (!modelScript) {
      modelScript = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@${modelVersion}/selfie_segmentation.js`;
        script.onload = resolve;
        script.onerror = () => {
          modelScript = null;
          reject(new Error('Could not load the photo background model.'));
        };
        document.head.appendChild(script);
      });
    }
    return modelScript;
  }

  function toBase64(blob) {
    return blob.arrayBuffer().then(buffer => {
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      return btoa(binary);
    });
  }

  window.removeStatusPhotoBackground = async dataUrl => {
    await loadModelScript();

    const image = new Image();
    image.src = dataUrl;
    await image.decode();

    const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const source = document.createElement('canvas');
    source.width = width;
    source.height = height;
    const sourceContext = source.getContext('2d', { willReadFrequently: true });
    if (!sourceContext) throw new Error('Photo processing is not supported by this browser.');
    sourceContext.drawImage(image, 0, 0, width, height);

    const segmentation = new window.SelfieSegmentation({
      locateFile: file => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@${modelVersion}/${file}`,
    });
    segmentation.setOptions({ modelSelection: 1 });

    try {
      const blob = await new Promise((resolve, reject) => {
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
            source.toBlob(result => {
              if (result) resolve(result);
              else reject(new Error('Could not create the background-removed photo.'));
            }, 'image/png');
          } catch (error) {
            reject(error);
          }
        });
        segmentation.send({ image: source }).catch(reject);
      });
      return await toBase64(blob);
    } finally {
      await segmentation.close();
    }
  };
})();
