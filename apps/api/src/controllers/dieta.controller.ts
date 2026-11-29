import { Request, Response } from 'express';
import { Alimento } from '../models/Alimento.model';
import { Comida } from '../models/Comida.model';
import { PlanDieta, IDiaPlan } from '../models/PlanDieta.model';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { agregarCompras, sugerirPlanParaUsuario } from '../services/dieta.service';

export const obtenerPlan = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;

  const plan = await PlanDieta.findOne({ userId });

  res.json({ plan: plan ?? null });
});

export const guardarPlan = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const { dias } = req.body as { dias?: IDiaPlan[] };

  if (!Array.isArray(dias)) {
    throw new AppError(400, 'dias debe ser un arreglo de días (0 = lunes … 6 = domingo)');
  }

  // Cada alimentoId / comidaId referenciado debe existir en su catálogo.
  const alimentoIds = new Set<string>();
  const comidaIds = new Set<string>();
  for (const dia of dias) {
    for (const comida of dia.comidas ?? []) {
      if (comida.alimentoId) alimentoIds.add(comida.alimentoId);
      if (comida.comidaId) comidaIds.add(comida.comidaId);
    }
  }

  if (alimentoIds.size > 0) {
    const existentes = await Alimento.find({ alimentoId: { $in: [...alimentoIds] } })
      .select('alimentoId')
      .lean();
    const conocidos = new Set(existentes.map((a) => a.alimentoId));
    const faltante = [...alimentoIds].find((id) => !conocidos.has(id));
    if (faltante) {
      throw new AppError(404, `No existe un alimento con alimentoId "${faltante}"`);
    }
  }

  if (comidaIds.size > 0) {
    const existentes = await Comida.find({ comidaId: { $in: [...comidaIds] } })
      .select('comidaId')
      .lean();
    const conocidos = new Set(existentes.map((c) => c.comidaId));
    const faltante = [...comidaIds].find((id) => !conocidos.has(id));
    if (faltante) {
      throw new AppError(404, `No existe una comida con comidaId "${faltante}"`);
    }
  }

  const plan = await PlanDieta.findOneAndUpdate(
    { userId },
    { userId, dias },
    { upsert: true, new: true, runValidators: true }
  );

  res.json({ plan });
});

export const obtenerCompras = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;

  const plan = await PlanDieta.findOne({ userId });
  if (!plan) {
    throw new AppError(404, 'Aún no tienes un plan de dieta');
  }

  const comidaIds = new Set<string>();
  for (const dia of plan.dias) {
    for (const comida of dia.comidas ?? []) {
      if (comida.comidaId) comidaIds.add(comida.comidaId);
    }
  }

  const comidas = await Comida.find({ comidaId: { $in: [...comidaIds] } });
  const comidasPorId = new Map(comidas.map((c) => [c.comidaId, c]));

  const alimentos = await Alimento.find().select('alimentoId nombre categoria').lean();
  const alimentosPorId = new Map(
    alimentos.map((a) => [a.alimentoId, { nombre: a.nombre, categoria: a.categoria }])
  );

  const compras = agregarCompras(plan.dias, comidasPorId, alimentosPorId);

  res.json({ compras });
});

export const sugerirPlan = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;

  // Solo sugiere: no guarda nada. La web hace PUT /plan si el usuario acepta.
  const resultado = await sugerirPlanParaUsuario(userId);

  res.json(resultado);
});
