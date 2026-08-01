"use server";

import { readApps } from "./shared";

export async function getApps() {
  return readApps();
}
