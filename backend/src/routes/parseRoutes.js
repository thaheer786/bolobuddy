import { Router } from 'express';
import { parseSpeechController } from '../controllers/parseController.js';

export function createParseRouter() {
  const router = Router();
  router.post('/', parseSpeechController);
  return router;
}
