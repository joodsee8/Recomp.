import { readFile } from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { Alimento, IMacrosPor100g } from '../models/Alimento.model';
import { Comida, IIngredienteDeComida } from '../models/Comida.model';

interface DietaJsonAlimento {
  alimentoId: string;
  nombre: string;
  categoria: string;
  marca?: string;
  macrosPor100g: IMacrosPor100g;
  porcionComunG?: number;
  porcionComunNombre?: string;
}

interface DietaJsonComida {
  comidaId: string;
  nombre: string;
  tipo?: string;
  horarioSugerido?: string;
  ingredientes: IIngredienteDeComida[];
  notas?: string;
}

interface DietaJson {
  alimentos: DietaJsonAlimento[];
  comidas?: DietaJsonComida[];
}

const RUTA_DIETA_JSON = path.join(__dirname, '..', '..', 'data', 'dieta.json');

export async function seedDieta(rutaArchivo: string = RUTA_DIETA_JSON): Promise<void> {
  const contenidoRaw = await readFile(rutaArchivo, 'utf-8');
  const dieta = JSON.parse(contenidoRaw) as DietaJson;

  if (!Array.isArray(dieta.alimentos) || dieta.alimentos.length === 0) {
    throw new Error('dieta.json no contiene un array "alimentos" válido o está vacío');
  }

  const resultadoAlimentos = await Alimento.bulkWrite(
    dieta.alimentos.map((alimento) => ({
      updateOne: {
        filter: { alimentoId: alimento.alimentoId },
        update: { $set: { ...alimento, esPersonalizado: false } },
        upsert: true
      }
    }))
  );
  console.log(
    `[seedDieta] Alimento: ${resultadoAlimentos.upsertedCount} nuevos, ${resultadoAlimentos.modifiedCount} actualizados`
  );

  if (Array.isArray(dieta.comidas) && dieta.comidas.length > 0) {
    const resultadoComidas = await Comida.bulkWrite(
      dieta.comidas.map((comida) => ({
        updateOne: {
          filter: { comidaId: comida.comidaId },
          update: { $set: comida },
          upsert: true
        }
      }))
    );
    console.log(
      `[seedDieta] Comida: ${resultadoComidas.upsertedCount} nuevas, ${resultadoComidas.modifiedCount} actualizadas`
    );
  }
}

async function ejecutarComoScript(): Promise<void> {
  try {
    await connectDB();
    await seedDieta();
    console.log('[seedDieta] completado con éxito');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('[seedDieta] error durante el seed:', error);
    await mongoose.disconnect().catch(() => undefined);
    process.exit(1);
  }
}

if (require.main === module) {
  void ejecutarComoScript();
}
