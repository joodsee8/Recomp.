import { Schema, model, Document, Types } from 'mongoose';

/**
 * PesoLog
 * --------
 * Registra el peso corporal del usuario en UN día específico. Existe un
 * único documento por (userId, fecha): registrar el peso dos veces el
 * mismo día actualiza el valor (upsert), no crea un segundo registro.
 */

export interface IPesoLog extends Document {
  userId: Types.ObjectId;
  fecha: Date;
  pesoKg: number;
  createdAt: Date;
  updatedAt: Date;
}

const PesoLogSchema = new Schema<IPesoLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fecha: { type: Date, required: true },
    pesoKg: { type: Number, required: true, min: 30, max: 300 }
  },
  { timestamps: true }
);

PesoLogSchema.index({ userId: 1, fecha: 1 }, { unique: true });

export const PesoLog = model<IPesoLog>('PesoLog', PesoLogSchema);
