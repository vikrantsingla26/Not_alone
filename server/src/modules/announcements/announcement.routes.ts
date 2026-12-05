import { Router, Response, NextFunction } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { AuthenticatedRequest } from '../../types/index.js';
import { Announcement } from './announcement.model.js';
import { sendSuccess } from '../../utils/response.js';

const router = Router();

router.use(authenticate);

// Student announcements feed (filtered to 'all' or student's hostel zone)
router.get('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userZone = req.user?.location?.zone;
    const targets: string[] = ['all'];
    if (userZone) {
      targets.push(userZone);
    }

    const items = await Announcement.find({ target: { $in: targets } })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('createdBy', 'name role')
      .lean();

    const mapped = items.map((a) => ({
      id: a._id.toString(),
      title: a.title,
      body: a.body,
      target: a.target,
      createdAt: a.createdAt,
      createdBy: (a.createdBy as unknown as { name?: string })?.name || 'Admin',
    }));

    sendSuccess(res, mapped);
  } catch (err) {
    next(err);
  }
});

export const announcementRoutes = router;
