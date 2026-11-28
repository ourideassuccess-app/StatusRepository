import { Controller, Get, Query } from '@nestjs/common';
import { readContentRecords } from './media-store';

const demo = [
  { id: 'demo-1', type: 'VIDEO', status: 'LIVE', title: 'శుభోదయం', titleTe: 'శుభోదయం', titleHi: 'सुप्रभात', category: 'Good Morning', language: 'TE', isFree: true },
  { id: 'demo-2', type: 'VIDEO', status: 'LIVE', title: 'प्रेरणा', titleTe: 'ప్రేరణ', titleHi: 'प्रेरणा', category: 'Motivation', language: 'HI', isFree: false },
  { id: 'demo-3', type: 'IMAGE', status: 'LIVE', title: 'శుభాకాంక్షలు', titleTe: 'శుభాకాంక్షలు', titleHi: 'शुभकामनाएँ', category: 'Wishes', language: 'TE', isFree: true },
];

@Controller('content')
export class ContentController {
  @Get()
  async list(@Query('language') language?: string) {
    const uploaded = (await readContentRecords()).filter(item => item.status === 'LIVE');
    const records = [...uploaded, ...demo];
    return records.filter(item => !language || item.language === language);
  }
}
