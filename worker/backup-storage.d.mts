export interface BackupStorage {
  put(key: string, bytes: Buffer): Promise<void>;
  get(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
  downloadLink(key: string): Promise<{ url: string; expiresIn: number }>;
}
export function storageConfig(env?: Record<string, string | undefined>): {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
};
export function backupStorage(env?: Record<string, string | undefined>): BackupStorage;
