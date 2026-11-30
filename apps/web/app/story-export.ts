type Point = { x: number; y: number };

type StoryExportOptions = {
  stage: HTMLElement;
  title: string;
  name: string;
  namePosition: Point;
  nameSize: number;
  photoPosition: Point;
  photoSize: number;
  mediaFit: 'cover' | 'contain';
};

const storyWidth = 1080;
const storyHeight = 1920;

function drawFittedImage(
  context: CanvasRenderingContext2D,
  image: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  fit: 'cover' | 'contain',
) {
  if (!sourceWidth || !sourceHeight) throw new Error('The status media is not ready yet.');
  const scale = fit === 'cover'
    ? Math.max(storyWidth / sourceWidth, storyHeight / sourceHeight)
    : Math.min(storyWidth / sourceWidth, storyHeight / sourceHeight);
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;
  context.drawImage(image, (storyWidth - width) / 2, (storyHeight - height) / 2, width, height);
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not load the photo for export.'));
    image.src = source;
  });
}

export async function createStoryPng(options: StoryExportOptions): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = storyWidth;
  canvas.height = storyHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('PNG export is not supported by this browser.');

  context.fillStyle = '#090f1d';
  context.fillRect(0, 0, storyWidth, storyHeight);

  const video = options.stage.querySelector('video');
  const background = options.stage.querySelector<HTMLImageElement>('[data-status-background]');
  if (video) {
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      throw new Error('Play or wait for the status video to load before exporting its current frame.');
    }
    drawFittedImage(context, video, video.videoWidth, video.videoHeight, options.mediaFit);
  } else if (background) {
    const image = await loadImage(background.src);
    drawFittedImage(context, image, image.naturalWidth, image.naturalHeight, options.mediaFit);
  } else {
    context.fillStyle = '#fff';
    context.font = 'bold 68px Arial, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(options.title, storyWidth / 2, storyHeight / 2, storyWidth * 0.9);
  }

  const photo = options.stage.querySelector<HTMLImageElement>('[data-personal-photo]');
  if (photo) {
    const image = await loadImage(photo.src);
    const size = options.photoSize / 100 * storyWidth;
    const x = options.photoPosition.x / 100 * storyWidth;
    const y = options.photoPosition.y / 100 * storyHeight;
    context.save();
    context.beginPath();
    context.arc(x, y, size / 2, 0, Math.PI * 2);
    context.clip();
    context.drawImage(image, x - size / 2, y - size / 2, size, size);
    context.restore();
    context.beginPath();
    context.arc(x, y, size / 2, 0, Math.PI * 2);
    context.strokeStyle = '#fff';
    context.lineWidth = 8;
    context.stroke();
  }

  if (options.name) {
    const fontSize = options.nameSize * storyWidth / options.stage.clientWidth;
    const maxWidth = storyWidth * 0.9;
    const x = options.namePosition.x / 100 * storyWidth;
    const y = options.namePosition.y / 100 * storyHeight;
    context.font = `bold ${fontSize}px Arial, sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#fff';
    context.shadowColor = '#000';
    context.shadowBlur = 12;
    context.shadowOffsetY = 4;

    const lines: string[] = [];
    for (const paragraph of options.name.split('\n')) {
      let line = '';
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && context.measureText(candidate).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      lines.push(line);
    }
    const lineHeight = fontSize * 1.15;
    lines.forEach((line, index) => {
      context.fillText(line, x, y + (index - (lines.length - 1) / 2) * lineHeight, maxWidth);
    });
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('Could not create the PNG story.'));
    }, 'image/png');
  });
}
