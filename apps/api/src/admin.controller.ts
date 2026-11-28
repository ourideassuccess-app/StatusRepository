import {
  BadRequestException, Body, Controller, Get, NotFoundException, Param, Post,
  UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { ContentRecord, readContentRecords, uploadDirectory, writeContentRecords } from './media-store';

const allowedMimeTypes = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm', 'video/quicktime',
]);
const allowedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.mov']);

@Controller('admin/content')
export class AdminController {
  @Get()
  async list() {
    return readContentRecords();
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: async (_req, _file, callback) => {
        try { const fs = await import('fs'); fs.mkdirSync(uploadDirectory, { recursive: true }); callback(null, uploadDirectory); }
        catch (error) { callback(error as Error, uploadDirectory); }
      },
      filename: (_req, file, callback) => callback(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 150 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, callback) => {
      const extension = extname(file.originalname).toLowerCase();
      if (!allowedMimeTypes.has(file.mimetype) || !allowedExtensions.has(extension)) {
        return callback(new BadRequestException('Unsupported file. Upload JPG, PNG, WEBP, GIF, MP4, WEBM or MOV.'), false);
      }
      callback(null, true);
    },
  }))
  async upload(@UploadedFile() file: Express.Multer.File, @Body() body: any) {
    if (!file) throw new BadRequestException('Choose an image or video before uploading.');
    const language = body.language === 'HI' ? 'HI' : body.language === 'TE' ? 'TE' : null;
    if (!language) throw new BadRequestException('Choose Telugu or Hindi.');
    const type = file.mimetype.startsWith('video/') ? 'VIDEO' : 'IMAGE';
    const title = String(body.title || file.originalname).trim().slice(0, 160);
    const record: ContentRecord = {
      id: randomUUID(), title,
      titleTe: String(body.titleTe || (language === 'TE' ? title : '')).trim().slice(0, 160),
      titleHi: String(body.titleHi || (language === 'HI' ? title : '')).trim().slice(0, 160),
      type, language, category: String(body.category || 'General').trim().slice(0, 80),
      isFree: body.isFree === 'true', status: 'DRAFT', fileName: file.filename,
      originalName: file.originalname, mimeType: file.mimetype, sizeBytes: file.size,
      mediaUrl: `${process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 4000}/api`}/media/${file.filename}`,
      createdAt: new Date().toISOString(),
    };
    const records = await readContentRecords();
    records.unshift(record);
    await writeContentRecords(records);
    return record;
  }

  @Post('status')
  async status(@Body() body: any) {
    const records = await readContentRecords();
    const index = records.findIndex(item => item.id === body.id);
    if (index < 0) throw new NotFoundException('Content record not found.');
    if (!['DRAFT', 'LIVE', 'UNAVAILABLE'].includes(body.status)) throw new BadRequestException('Invalid content status.');
    records[index].status = body.status;
    if (body.status === 'LIVE') records[index].publishedAt = new Date().toISOString();
    await writeContentRecords(records);
    return records[index];
  }
}
