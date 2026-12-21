import { PassportNotFoundError, dbErrorName } from "@/lib/dbErrors";
import { query } from "@/services/db";

export type OpenedPassport = { code: string; alias: string | null; firstTime: boolean };

/** `pasaporte.open_passport`: valida, resuelve fusiones y crea el explorador la primera vez. */
export async function openPassport(code: string): Promise<OpenedPassport> {
  try {
    const { rows } = await query<{ dekidser_code: string; alias: string | null; first_time: boolean }>(
      "select dekidser_code, alias, first_time from pasaporte.open_passport($1)",
      [code],
    );
    const row = rows[0];
    if (!row) throw new PassportNotFoundError();
    return { code: row.dekidser_code, alias: row.alias, firstTime: row.first_time };
  } catch (error) {
    if (error instanceof PassportNotFoundError) throw error;
    if (dbErrorName(error) === "passport_not_found") throw new PassportNotFoundError();
    throw error;
  }
}
