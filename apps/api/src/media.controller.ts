import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { Response } from 'express';
import { basename, join } from 'path';
import { promises as fs } from 'fs';
import { uploadDirectory } from './media-store';

@Controller('media')
export class MediaController {
  @Get(':filename')
  async serve(@Param('filename') filename: string, @Res() response: Response) {
    const safeName = basename(filename);
    if (!safeName || safeName !== filename) throw new NotFoundException();
    const path = join(uploadDirectory, safeName);
    try { await fs.access(path); }
    catch { throw new NotFoundException('Media file not found.'); }
    return response.sendFile(path);
  }
}
