import "server-only";

import { S3Client } from "@aws-sdk/client-s3";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const s3Client = new S3Client({
  endpoint: requiredEnv("SUPABASE_S3_ENDPOINT"),
  region: requiredEnv("SUPABASE_S3_REGION"),
  forcePathStyle: true,
  credentials: {
    accessKeyId: requiredEnv("SUPABASE_S3_ACCESS_KEY_ID"),
    secretAccessKey: requiredEnv("SUPABASE_S3_SECRET_ACCESS_KEY"),
  },
});
