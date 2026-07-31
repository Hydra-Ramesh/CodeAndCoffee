import { S3Client } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';

dotenv.config();

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || 'your_account_id';
const accessKeyId = process.env.R2_ACCESS_KEY_ID || 'your_access_key_id';
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY || 'your_secret_access_key';

export const r2Client = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});
