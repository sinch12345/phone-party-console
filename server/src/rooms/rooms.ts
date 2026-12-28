import { randomInt, randomUUID } from "node:crypto";

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const COLOURS = ["#FF5C5C", "#3454D1", "#55D6A0", "#FFD43B", "#FF914D", "#F5109B", "#72DDF7", "#9200C8"];

export type Player = { id: string; token: string; socketId: string; name: string; colour: string; connected: boolean };
export type Room = { code: string; hostId: string; players: Player[] };

const rooms = new Map<string, Room>();

export function createRoom(hostId: string): Room {
  let code = "";
  do {
    code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
  } while (rooms.has(code));
  const room: Room = { code, hostId, players: [] };
  rooms.set(code, room);
  return room;
}

export const getRoom = (code: string) => rooms.get(code);
export const deleteRoom = (code: string) => rooms.delete(code);

export const publicPlayers = (room: Room) =>
  room.players.map(({ id, name, colour, connected }) => ({ id, name, colour, connected }));

export function joinRoom(room: Room, socketId: string, name: string, colour: string, token?: string) {
  const existing = room.players.find((p) => p.token === token);
  if (existing) {
    Object.assign(existing, { socketId, connected: true });
    return existing;
  }
  if (room.players.length >= 8 || !name || !COLOURS.includes(colour)) return null;
  const player: Player = { id: randomUUID(), token: randomUUID(), socketId, name, colour, connected: true };
  room.players.push(player);
  return player;
}
