import { Router } from 'express';
import authRoutes from './auth.routes';
import rutinaRoutes from './rutina.routes';
import ejercicioRoutes from './ejercicio.routes';
import alimentoRoutes from './alimento.routes';
import comidaRoutes from './comida.routes';
import workoutLogRoutes from './workoutLog.routes';
import macroLogRoutes from './macroLog.routes';
import logroRoutes from './logro.routes';
import chatRoutes from './chat.routes';
import dietaRoutes from './dieta.routes';
import pesoRoutes from './peso.routes';
import aguaRoutes from './agua.routes';
import historialRoutes from './historial.routes';
import juegoRoutes from './juego.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/rutinas', rutinaRoutes);
router.use('/ejercicios', ejercicioRoutes);
router.use('/alimentos', alimentoRoutes);
router.use('/comidas', comidaRoutes);
router.use('/workout-logs', workoutLogRoutes);
router.use('/macro-logs', macroLogRoutes);
router.use('/logros', logroRoutes);
router.use('/chat', chatRoutes);
router.use('/dieta', dietaRoutes);
router.use('/peso', pesoRoutes);
router.use('/agua', aguaRoutes);
router.use('/historial', historialRoutes);
router.use('/juego', juegoRoutes);

export default router;
