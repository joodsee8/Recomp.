import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { exportarHistorial } from '../controllers/historial.controller';

const router = Router();

router.use(requireAuth);

router.get('/exportar', exportarHistorial);

export default router;
