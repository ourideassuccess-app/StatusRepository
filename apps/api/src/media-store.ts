import { promises as fs } from 'fs';
import { join } from 'path';

export type ContentRecord = {
  id: string; title: string; titleTe: string; titleHi: string; type: 'VIDEO' | 'IMAGE';
  language: 'TE' | 'HI'; category: string; isFree: boolean; status: 'DRAFT' | 'LIVE' | 'UNAVAILABLE';
  fileName: string; originalName: string; mimeType: string; sizeBytes: number; mediaUrl: string;
  createdAt: string; publishedAt?: string;
};

export const uploadDirectory = join(process.cwd(), 'uploads');
const databaseFile = join(uploadDirectory, 'content-records.json');

export async function ensureUploadDirectory() {
  await fs.mkdir(uploadDirectory, { recursive: true });
}

export async function readContentRecords(): Promise<ContentRecord[]> {
  await ensureUploadDirectory();
  try {
    const raw = await fs.readFile(databaseFile, 'utf8');
    const records = JSON.parse(raw);
    return Array.isArray(records) ? records : [];
  } catch (error: any) {
    if (error?.code === 'ENOENT') return [];
    throw error;
  }
}

export async function writeContentRecords(records: ContentRecord[]) {
  await ensureUploadDirectory();
  const temporaryFile = `${databaseFile}.tmp`;
  await fs.writeFile(temporaryFile, JSON.stringify(records, null, 2), 'utf8');
  await fs.rename(temporaryFile, databaseFile);
}
