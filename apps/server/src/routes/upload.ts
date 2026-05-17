import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import { storage } from '../config/firebase';
import { AuthRequest, requireAuth, requireRole } from '../middleware/auth';

const router = Router();

// Use memory storage so we can process before uploading
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
  },
});

// Upload image to Firebase Storage
router.post('/', requireAuth, requireRole('owner', 'manager'), upload.single('image'), async (req: AuthRequest, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: { code: 'NO_FILE', message: 'No image file provided' } });
    }

    const { type = 'menu' } = req.body; // 'menu' | 'logo' | 'restaurant'
    const restaurantId = req.user!.restaurantId;
    const fileId = uuidv4();
    const fileName = `${type}/${fileId}.webp`;
    const filePath = `restaurants/${restaurantId}/${fileName}`;

    // Resize and convert to WebP
    const processedBuffer = await sharp(req.file.buffer)
      .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();

    // Upload to Firebase Storage
    const bucket = storage.bucket();
    const file = bucket.file(filePath);

    await file.save(processedBuffer, {
      metadata: {
        contentType: 'image/webp',
        metadata: {
          uploadedBy: req.user!.uid,
          restaurantId,
          originalName: req.file.originalname,
        },
      },
    });

    // Make file publicly accessible
    await file.makePublic();

    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;

    res.status(201).json({
      url: publicUrl,
      path: filePath,
      type,
    });
  } catch (err) {
    next(err);
  }
});

export { router as uploadRouter };
