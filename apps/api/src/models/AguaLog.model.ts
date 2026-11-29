import { Schema, model, Document, Types } from 'mongoose';

/**
 * AguaLog
 * --------
 * Registra los mililitros de agua bebidos por el usuario en UN día
 * específico. Existe un único documento por (userId, fecha): cada
 * registro del día SUMA ($inc) al total, no lo reemplaza.
 */

export interface IAguaLog extends Document {
  userId: Types.ObjectId;
  fecha: Date;
  ml: number;
  createdAt: Date;
  updatedAt: Date;
}

const AguaLogSchema = new Schema<IAguaLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fecha: { type: Date, required: true },
    ml: { type: Number, required: true, default: 0, min: 0 }
  },
  { timestamps: true }
);

AguaLogSchema.index({ userId: 1, fecha: 1 }, { unique: true });

export const AguaLog = model<IAguaLog>('AguaLog', AguaLogSchema);
