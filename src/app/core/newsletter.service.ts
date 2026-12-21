import { Injectable } from '@angular/core';
import { readStore, writeStore } from './storage';

@Injectable({ providedIn: 'root' })
export class NewsletterService {
  subscribe(email: string): boolean {
    const list = readStore<string[]>('he.avisos', []);
    const clean = email.trim().toLowerCase();
    if (list.includes(clean)) return false;
    writeStore('he.avisos', [...list, clean]);
    return true;
  }
}
