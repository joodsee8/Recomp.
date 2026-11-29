import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { registrarPeso, listarPeso } from '../controllers/peso.controller';

const router = Router();

router.use(requireAuth);

router.post('/', registrarPeso);
router.get('/', listarPeso);

export default router;
