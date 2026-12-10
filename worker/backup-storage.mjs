import { AwsClient } from "aws4fetch";
export function storageConfig(env = process.env) {
  const endpoint = env.BACKUP_S3_ENDPOINT,
    bucket = env.BACKUP_S3_BUCKET,
    accessKeyId = env.BACKUP_S3_ACCESS_KEY_ID,
    secretAccessKey = env.BACKUP_S3_SECRET_ACCESS_KEY,
    region = env.BACKUP_S3_REGION ?? "us-east-1";
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey)
    throw new Error("S3 backup storage is not configured");
  const u = new URL(endpoint);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)
  )
    throw new Error("Invalid S3 backup configuration");
  return {
    endpoint: u.toString().replace(/\/$/, ""),
    bucket,
    accessKeyId,
    secretAccessKey,
    region,
  };
}
export function backupStorage(env = process.env) {
  const c = storageConfig(env),
    client = new AwsClient({
      accessKeyId: c.accessKeyId,
      secretAccessKey: c.secretAccessKey,
      region: c.region,
      service: "s3",
      retries: 0,
    });
  const url = (key) => {
    if (!/^yonic-backups\/[a-f0-9]{24}\.ybk$/.test(key)) throw new Error("Invalid backup object");
    return `${c.endpoint}/${c.bucket}/${key}`;
  };
  return {
    async put(key, bytes) {
      const r = await client.fetch(url(key), {
        method: "PUT",
        body: bytes,
        headers: { "content-type": "application/octet-stream" },
        signal: AbortSignal.timeout(30000),
      });
      if (!r.ok) throw new Error("Backup upload failed");
    },
    async get(key) {
      const r = await client.fetch(url(key), { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error("Backup download failed");
      const reader = r.body?.getReader();
      if (!reader) throw new Error("Empty backup object");
      const chunks = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 12 * 1024 * 1024 + 32) {
          await reader.cancel();
          throw new Error("Backup object exceeds safe limit");
        }
        chunks.push(value);
      }
      return Buffer.concat(chunks);
    },
    async remove(key) {
      const r = await client.fetch(url(key), {
        method: "DELETE",
        signal: AbortSignal.timeout(30000),
      });
      if (!r.ok) throw new Error("Backup deletion failed");
    },
    async downloadLink(key) {
      const u = new URL(url(key));
      u.searchParams.set("X-Amz-Expires", "60");
      const r = await client.sign(u, { aws: { signQuery: true }, headers: {} });
      return { url: r.url, expiresIn: 60 };
    },
  };
}
