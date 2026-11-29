import { randomBytes } from 'node:crypto';
import { Request, Response } from 'express';
import { Alimento, IMacrosPor100g } from '../models/Alimento.model';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

const CAMPOS_MACROS: (keyof IMacrosPor100g)[] = [
  'calorias',
  'proteinaG',
  'carbohidratosG',
  'grasasG',
  'fibraG'
];

/** Escapa caracteres especiales para usar la búsqueda `q` como regex literal. */
function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validarMacrosPor100g(macros: unknown): macros is IMacrosPor100g {
  if (!macros || typeof macros !== 'object') return false;
  return CAMPOS_MACROS.every(
    (campo) =>
      typeof (macros as Record<string, unknown>)[campo] === 'number' &&
      Number.isFinite((macros as Record<string, unknown>)[campo] as number) &&
      ((macros as Record<string, unknown>)[campo] as number) >= 0
  );
}

export const listarAlimentos = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const { q, categoria } = req.query as { q?: string; categoria?: string };

  // El usuario ve el catálogo semilla (sin userId) más SUS alimentos
  // personalizados; nunca los de otro usuario.
  const filtro: Record<string, unknown> = {
    $or: [{ userId: null }, { userId }]
  };
  if (categoria) filtro.categoria = categoria.toLowerCase();
  // Búsqueda por nombre con regex en vez de $text: MongoDB no permite
  // combinar $text con el $or de propiedad en la misma query, y el
  // orden ya era alfabético (no por relevancia del índice de texto).
  if (q) filtro.nombre = { $regex: escaparRegex(q), $options: 'i' };

  const alimentos = await Alimento.find(filtro).sort({ nombre: 1 }).limit(100);

  res.json({ alimentos });
});

export const obtenerAlimento = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const alimento = await Alimento.findOne({ alimentoId: req.params.alimentoId });

  if (!alimento) {
    throw new AppError(404, `No existe un alimento con alimentoId "${req.params.alimentoId}"`);
  }

  // Un alimento personalizado de otro usuario no existe para este usuario.
  if (alimento.esPersonalizado && alimento.userId?.toString() !== userId) {
    throw new AppError(404, `No existe un alimento con alimentoId "${req.params.alimentoId}"`);
  }

  res.json({ alimento });
});

export const crearAlimento = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.userId as string;
  const { nombre, categoria, marca, macrosPor100g, porcionComunG, porcionComunNombre } =
    req.body as {
      nombre?: string;
      categoria?: string;
      marca?: string;
      macrosPor100g?: unknown;
      porcionComunG?: number;
      porcionComunNombre?: string;
    };

  if (!nombre || typeof nombre !== 'string' || nombre.trim().length === 0) {
    throw new AppError(400, 'nombre es requerido');
  }
  if (!categoria || typeof categoria !== 'string' || categoria.trim().length === 0) {
    throw new AppError(400, 'categoria es requerida');
  }
  if (!validarMacrosPor100g(macrosPor100g)) {
    throw new AppError(
      400,
      'macrosPor100g es requerido con los 5 números (calorias, proteinaG, carbohidratosG, grasasG, fibraG) mayores o iguales a 0'
    );
  }
  if (
    porcionComunG !== undefined &&
    (typeof porcionComunG !== 'number' || !Number.isFinite(porcionComunG) || porcionComunG < 0)
  ) {
    throw new AppError(400, 'porcionComunG debe ser un número mayor o igual a 0');
  }

  const alimento = await Alimento.create({
    alimentoId: `personal-${randomBytes(4).toString('hex')}`,
    nombre: nombre.trim(),
    categoria: categoria.trim(),
    marca: marca?.trim() || undefined,
    macrosPor100g,
    porcionComunG,
    porcionComunNombre: porcionComunNombre?.trim() || undefined,
    userId,
    esPersonalizado: true
  });

  res.status(201).json({ alimento });
});
