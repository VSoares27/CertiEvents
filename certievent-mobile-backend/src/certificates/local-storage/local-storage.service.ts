import { Injectable } from '@nestjs/common';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

@Injectable()
export class LocalStorageService {
  private readonly storageDir = join(process.cwd(), 'storage', 'certificates');

  constructor() {
    if (!existsSync(this.storageDir)) {
      mkdirSync(this.storageDir, { recursive: true });
    }
  }

  getCertificatePath(id: string): string {
    return join(this.storageDir, `${id}.pdf`);
  }

  exists(id: string): boolean {
    return existsSync(this.getCertificatePath(id));
  }

  saveCertificate(id: string, buffer: Buffer): void {
    writeFileSync(this.getCertificatePath(id), buffer);
  }
}