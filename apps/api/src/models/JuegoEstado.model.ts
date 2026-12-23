import { Schema, model, Document, Types } from 'mongoose';

export interface IJuegoEstado extends Document {
  userId: Types.ObjectId;
  xpTotal: number;
  clavesXp: string[];
  titulos: string[];
  tituloActual?: string;
  escudosExtra: number;
  cajasAbiertas: string[];
  createdAt: Date;
  updatedAt: Date;
}

const JuegoEstadoSchema = new Schema<IJuegoEstado>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    xpTotal: { type: Number, required: true, default: 0, min: 0 },
    clavesXp: { type: [String], default: [] },
    titulos: { type: [String], default: [] },
    tituloActual: { type: String, trim: true },
    escudosExtra: { type: Number, default: 0, min: 0 },
    cajasAbiertas: { type: [String], default: [] }
  },
  { timestamps: true }
);

export const JuegoEstado = model<IJuegoEstado>('JuegoEstado', JuegoEstadoSchema);
