import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { User } from '../models/User.model';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  calcularMeta,
  normalizarPerfil,
  obtenerMetaParaUsuario,
  perfilCompleto,
  validarCamposPerfil
} from '../services/perfilMacros.service';
import { obtenerMetaCaloricaVigente } from '../services/macroCalculator.service';

const SALT_ROUNDS = 10;

// El mismo patrón que valida el modelo User: antes, un email sin forma
// llegaba hasta Mongoose y el error salía como 500 en vez de 400.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generarToken(userId: string): string {
  const opciones: SignOptions = { expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'] };
  return jwt.sign({ userId }, env.jwtSecret, opciones);
}

export const registrar = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, nombre } = req.body as { email?: string; password?: string; nombre?: string };

  if (!email || !password || !nombre) {
    throw new AppError(400, 'email, password y nombre son requeridos');
  }
  const emailNormalizado = email.toLowerCase().trim();
  if (!EMAIL_REGEX.test(emailNormalizado)) {
    throw new AppError(400, 'Email inválido');
  }
  if (password.length < 8) {
    throw new AppError(400, 'La contraseña debe tener al menos 8 caracteres');
  }

  const existente = await User.findOne({ email: emailNormalizado });
  if (existente) {
    throw new AppError(409, 'Ya existe una cuenta con ese email');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const usuario = await User.create({ email: emailNormalizado, passwordHash, nombre });

  const token = generarToken(usuario.id);
  res.status(201).json({
    token,
    usuario: { id: usuario.id, email: usuario.email, nombre: usuario.nombre }
  });
});

export const iniciarSesion = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    throw new AppError(400, 'email y password son requeridos');
  }
  if (!EMAIL_REGEX.test(email.toLowerCase().trim())) {
    throw new AppError(400, 'Email inválido');
  }

  const usuario = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  if (!usuario) {
    throw new AppError(401, 'Credenciales inválidas');
  }

  const passwordValido = await bcrypt.compare(password, usuario.passwordHash);
  if (!passwordValido) {
    throw new AppError(401, 'Credenciales inválidas');
  }

  const token = generarToken(usuario.id);
  res.json({
    token,
    usuario: { id: usuario.id, email: usuario.email, nombre: usuario.nombre }
  });
});

export const obtenerPerfil = asyncHandler(async (req: Request, res: Response) => {
  const usuario = await User.findById(req.userId);
  if (!usuario) {
    throw new AppError(404, 'Usuario no encontrado');
  }
  // La meta se calcula acá desde el usuario ya cargado (sin otra query):
  // personal si el perfil está completo, si no la general de dieta.json.
  const perfil = usuario.perfil;
  if (perfilCompleto(perfil)) {
    res.json({
      usuario: { id: usuario.id, email: usuario.email, nombre: usuario.nombre, perfil: perfil ?? null },
      meta: calcularMeta(perfil),
      metaOrigen: 'personal' as const
    });
    return;
  }
  res.json({
    usuario: { id: usuario.id, email: usuario.email, nombre: usuario.nombre, perfil: perfil ?? null },
    meta: await obtenerMetaCaloricaVigente(),
    metaOrigen: 'general' as const
  });
});

/**
 * PUT /api/auth/perfil — guarda (o completa) el perfil. Acepta cambios
 * parciales: solo se validan los campos enviados, y el perfil puede quedar
 * incompleto (la meta sigue siendo la general hasta completarlo).
 */
export const actualizarPerfil = asyncHandler(async (req: Request, res: Response) => {
  const usuario = await User.findById(req.userId);
  if (!usuario) {
    throw new AppError(404, 'Usuario no encontrado');
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const errores = validarCamposPerfil(body);
  if (errores.length > 0) {
    throw new AppError(400, errores.join('; '));
  }

  usuario.perfil = { ...(usuario.perfil ?? {}), ...normalizarPerfil(body) };
  await usuario.save();

  const { meta, metaOrigen } = await obtenerMetaParaUsuario(usuario.id);
  res.json({
    usuario: { id: usuario.id, email: usuario.email, nombre: usuario.nombre, perfil: usuario.perfil ?? null },
    meta,
    metaOrigen
  });
});
