import type { UserDoc } from './db.js';
import { ANIMAL_IDS } from '../shared/pieces.js';
import { ANIMAL_PIECE_TO_PET, LEGACY_PET, petById } from '../shared/shop.js';

/** 상점 구조 변경 이전 계정 정리. 바뀔 게 없으면 null */
export function migrateShop(u: UserDoc): Partial<UserDoc> | null {
  const pieces = u.ownedPieces ?? [];
  const pets = u.ownedPets ?? [];
  const newPets = new Set(pets.map((x) => LEGACY_PET[x] ?? x).filter((x) => petById(x)));
  for (const id of pieces) if (ANIMAL_PIECE_TO_PET.includes(id)) newPets.add(id);
  const newPieces = pieces.filter((id) => !ANIMAL_IDS.has(id));
  const pet = u.pet ? (LEGACY_PET[u.pet] ?? u.pet) : null;
  const set: Partial<UserDoc> = {};
  if (newPieces.length !== pieces.length) set.ownedPieces = newPieces;
  if (newPets.size !== pets.length || pets.some((x) => !newPets.has(x))) set.ownedPets = [...newPets];
  if (pet !== (u.pet ?? null)) set.pet = pet && petById(pet) ? pet : null;
  if (u.piece?.kind === 'preset' && ANIMAL_IDS.has(u.piece.id)) set.piece = { kind: 'preset', id: 'car' };
  return Object.keys(set).length ? set : null;
}
