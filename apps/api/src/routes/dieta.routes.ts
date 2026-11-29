import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { obtenerPlan, guardarPlan, obtenerCompras, sugerirPlan } from '../controllers/dieta.controller';

const router = Router();

router.use(requireAuth);

router.get('/plan', obtenerPlan);
router.put('/plan', guardarPlan);
router.get('/compras', obtenerCompras);
router.post('/sugerir', sugerirPlan);

export default router;
