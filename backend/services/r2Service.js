const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const crypto = require('crypto');
const path = require('path');

const s3Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.CLOUDFLARE_R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY,
  },
});

const uploadToR2 = async (fileBuffer, originalName, mimeType) => {
  const ext = path.extname(originalName) || '.jpg';
  const key = `award-photos/${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME,
      Key: key,
      Body: fileBuffer,
      ContentType: mimeType || 'image/jpeg',
    })
  );

  const publicBase = (process.env.CLOUDFLARE_R2_PUBLIC_URL || '').replace(/\/$/, '');
  return {
    key,
    url: `${publicBase}/${key}`,
  };
};

module.exports = { uploadToR2 };
