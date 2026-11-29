import { Schema, model, Document } from 'mongoose';

/**
 * User
 * ----
 * Modelo mínimo de usuario para poder emitir JWT y scopear WorkoutLog/
 * MacroLog por userId.
 *
 * `perfil` es opcional y se completa desde la pantalla Perfil: con esos 6
 * datos se calcula la meta calórica PERSONAL (ver perfilMacros.service.ts).
 * Sin perfil completo, la app usa la meta general de dieta.json como
 * fallback — nunca se bloquea el registro por no tener perfil.
 */

export type Sexo = 'hombre' | 'mujer';
export type NivelActividad = 'sedentario' | 'ligero' | 'moderado' | 'activo' | 'muy_activo';
export type Objetivo = 'recomposicion' | 'bajar' | 'subir' | 'mantener';

export interface IPerfil {
  pesoKg?: number;
  alturaCm?: number;
  edad?: number;
  sexo?: Sexo;
  nivelActividad?: NivelActividad;
  objetivo?: Objetivo;
}

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  nombre: string;
  perfil?: IPerfil;
  createdAt: Date;
  updatedAt: Date;
}

const PerfilSchema = new Schema<IPerfil>(
  {
    pesoKg: { type: Number, min: 30, max: 300 },
    alturaCm: { type: Number, min: 120, max: 230 },
    edad: { type: Number, min: 14, max: 90 },
    sexo: { type: String, enum: ['hombre', 'mujer'] },
    nivelActividad: { type: String, enum: ['sedentario', 'ligero', 'moderado', 'activo', 'muy_activo'] },
    objetivo: { type: String, enum: ['recomposicion', 'bajar', 'subir', 'mantener'] }
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Email inválido']
    },
    passwordHash: { type: String, required: true, select: false },
    nombre: { type: String, required: true, trim: true },
    perfil: { type: PerfilSchema, required: false }
  },
  { timestamps: true }
);

export const User = model<IUser>('User', UserSchema);
