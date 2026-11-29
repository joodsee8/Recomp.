import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { registrarAgua, obtenerAguaDeHoy } from '../controllers/agua.controller';

const router = Router();

router.use(requireAuth);

router.post('/', registrarAgua);
router.get('/hoy', obtenerAguaDeHoy);

export default router;
