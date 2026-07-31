import multer from 'multer';

// Memory storage keeps the file in memory as a Buffer. 
// We can then upload it to Cloudflare R2 or Cloudinary via their SDKs.
const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB limit for now
  },
});
