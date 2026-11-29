import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { listarAlimentos, obtenerAlimento, crearAlimento } from '../controllers/alimento.controller';

const router = Router();

router.use(requireAuth);

router.get('/', listarAlimentos);
router.post('/', crearAlimento);
router.get('/:alimentoId', obtenerAlimento);

export default router;
