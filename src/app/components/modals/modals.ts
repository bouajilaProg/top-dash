import NiceModal from "@ebay/nice-modal-react";
import type { App } from "@/static/MockData";
import AddAppModal from "./AddAppModal";
import DeleteAppModal from "./DeleteAppModal";
import EditAppModal from "./EditAppModal";
import AvailabilityModal from "./AvailabilityModal";
import SettingsModal from "./SettingsModal";

// 1. Define distinct prop types
export type AddAppModalProps = { onAdded: () => void };
export type EditAppModalProps = { app: App; onEdited: () => void };
export type SettingsModalProps = Record<string, never>;

// 2. Map IDs to their exact Prop signatures
export type ModalRegistry = {
  "add-app-modal": AddAppModalProps;
  "edit-app-modal": EditAppModalProps;
  "delete-app-modal": { app: App; onDeleted: () => void };
  "settings-modal": SettingsModalProps;
  "availability-modal": { app: App };
};

export type ModalName = keyof ModalRegistry;

/**
 * Registers all modals with NiceModal
 */
export default function initNiceModal() {
  NiceModal.register("add-app-modal", AddAppModal);
  NiceModal.register("edit-app-modal", EditAppModal);
  NiceModal.register("delete-app-modal", DeleteAppModal);
  NiceModal.register("settings-modal", SettingsModal);
  NiceModal.register("availability-modal", AvailabilityModal);
}

/**
 * Single unified helper to trigger any registered modal with strict typing
 */
export function openModal<T extends ModalName>(
  id: T,
  ...args: ModalRegistry[T] extends Record<string, never> ? [props?: ModalRegistry[T]] : [props: ModalRegistry[T]]
) {
  return NiceModal.show(id, args[0] ?? {});
}
