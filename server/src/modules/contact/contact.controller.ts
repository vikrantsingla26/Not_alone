import { Response, NextFunction } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { AuthenticatedRequest } from '../../types/index.js';
import { contactService } from './contact.service.js';
import { sendSuccess, sendError } from '../../utils/response.js';
import { verifyAccessToken } from '../../utils/tokens.js';
import { COOKIE_ACCESS_NAME } from '../../utils/cookies.js';

const getOptionalUserId = (req: AuthenticatedRequest): string | undefined => {
  if (req.user?._id) return req.user._id.toString();
  let token = req.cookies?.[COOKIE_ACCESS_NAME];
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return undefined;
  try {
    return verifyAccessToken(token)?.userId;
  } catch {
    return undefined;
  }
};

export class ContactController {
  public async submit(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const io = req.app.get('io') as SocketIOServer | undefined;
      const created = await contactService.submitMessage({
        submittedById: getOptionalUserId(req),
        senderName: req.body.senderName,
        senderEmail: req.body.senderEmail,
        category: req.body.category,
        subject: req.body.subject,
        message: req.body.message,
        pageUrl: req.body.pageUrl,
        ip: req.ip,
        io,
      });
      sendSuccess(
        res,
        created,
        'Your message has been sent to the admin team.',
        201
      );
    } catch (error) {
      next(error);
    }
  }

  public async listMine(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const items = await contactService.listMyMessages(
        req.user._id.toString()
      );
      sendSuccess(res, items);
    } catch (error) {
      next(error);
    }
  }
}

export const contactController = new ContactController();
