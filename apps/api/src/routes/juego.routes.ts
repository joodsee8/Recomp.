import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware';
import { sincronizarJuego, abrirCaja } from '../controllers/juego.controller';

const router = Router();

router.use(requireAuth);

router.post('/sincronizar', sincronizarJuego);
router.post('/caja', abrirCaja);

export default router;
