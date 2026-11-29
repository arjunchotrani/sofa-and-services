import { CLEANING_SPECIALISTS } from '../data/catalog';
import type { CleaningSpecialist } from '../types/booking';

/**
 * Specialists ranked by how many of the selected services they lead,
 * best match first. Ties keep catalog order.
 */
export function rankSpecialists(serviceIds: string[]): CleaningSpecialist[] {
  return CLEANING_SPECIALISTS.map((sp, index) => ({
    sp,
    index,
    score: sp.serviceIds.filter((id) => serviceIds.includes(id)).length,
  }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((x) => x.sp);
}

/** Best-matching specialist who is not already busy, or undefined. */
export function pickSpecialist(
  serviceIds: string[],
  busySpecialistIds: string[]
): CleaningSpecialist | undefined {
  return rankSpecialists(serviceIds).find((sp) => !busySpecialistIds.includes(sp.id));
}

export function findSpecialist(id: string): CleaningSpecialist | undefined {
  return CLEANING_SPECIALISTS.find((sp) => sp.id === id);
}
