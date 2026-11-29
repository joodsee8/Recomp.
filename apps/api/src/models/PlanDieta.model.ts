import { Schema, model, Document, Types } from 'mongoose';

/**
 * PlanDieta
 * ---------
 * Plan semanal de dieta de UN usuario (un único documento por userId).
 * Cada día (0 = lunes … 6 = domingo) lista las comidas previstas, que
 * pueden referenciar un alimento del catálogo (alimentoId + cantidadG),
 * una comida estructurada del catálogo (comidaId + porciones) o ser un
 * texto libre (nombreLibre, ej. "comida fuera de casa").
 *
 * Los ids son referencias LÓGICAS (strings, igual que Alimento.alimentoId
 * y Comida.comidaId), no ObjectIds: el catálogo se siembra desde
 * dieta.json con esos ids estables.
 */

export type TipoComidaPlan = 'desayuno' | 'comida' | 'cena' | 'snack';

export const TIPOS_COMIDA_PLAN: TipoComidaPlan[] = ['desayuno', 'comida', 'cena', 'snack'];

export interface IComidaDelPlan {
  tipo: TipoComidaPlan;
  alimentoId?: string;
  comidaId?: string;
  /** Gramos, solo con alimentoId. */
  cantidadG?: number;
  /** Nº de porciones, solo con comidaId. Default 1. */
  porciones?: number;
  /** Texto libre, cuando no es ni alimento ni comida del catálogo. */
  nombreLibre?: string;
}

export interface IDiaPlan {
  /** 0 = lunes … 6 = domingo. */
  dia: number;
  comidas: IComidaDelPlan[];
}

export interface IPlanDieta extends Document {
  userId: Types.ObjectId;
  dias: Types.DocumentArray<IDiaPlan>;
  createdAt: Date;
  updatedAt: Date;
}

const ComidaDelPlanSchema = new Schema<IComidaDelPlan>(
  {
    tipo: { type: String, enum: TIPOS_COMIDA_PLAN, required: true },
    alimentoId: { type: String, trim: true, lowercase: true },
    comidaId: { type: String, trim: true, lowercase: true },
    cantidadG: { type: Number, min: 0 },
    porciones: { type: Number, min: 1, default: 1 },
    nombreLibre: { type: String, trim: true }
  },
  { _id: false }
);

const DiaPlanSchema = new Schema<IDiaPlan>(
  {
    dia: { type: Number, required: true, min: 0, max: 6 },
    comidas: {
      type: [ComidaDelPlanSchema],
      default: [],
      validate: {
        validator: (comidas: IComidaDelPlan[]) =>
          comidas.every((c) => Boolean(c.alimentoId || c.comidaId || c.nombreLibre)),
        message: 'Cada comida del plan debe tener alimentoId, comidaId o nombreLibre'
      }
    }
  },
  { _id: false }
);

const PlanDietaSchema = new Schema<IPlanDieta>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    dias: {
      type: [DiaPlanSchema],
      default: [],
      validate: {
        validator: (dias: IDiaPlan[]) => {
          if (dias.length > 7) return false;
          const vistos = new Set(dias.map((d) => d.dia));
          return vistos.size === dias.length;
        },
        message: 'El plan tiene como máximo 7 días y cada día (0-6) solo puede aparecer una vez'
      }
    }
  },
  { timestamps: true }
);

export const PlanDieta = model<IPlanDieta>('PlanDieta', PlanDietaSchema);
