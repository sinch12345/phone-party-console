import { randomInt } from "node:crypto";

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const rooms = new Map<string, { hostId: string }>();

export function createRoom(hostId: string): string {
  let code = "";
  do {
    code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
  } while (rooms.has(code));
  rooms.set(code, { hostId });
  return code;
}

export function removeRoomsOf(hostId: string) {
  for (const [code, room] of rooms) {
    if (room.hostId === hostId) rooms.delete(code);
  }
}
