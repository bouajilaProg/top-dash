import NiceModal from "@ebay/nice-modal-react";
import AddAppModal from "./AddAppModal";
import EditAppModal from "./EditAppModal";
import SettingsModal from "./SettingsModal";


export default function initNiceModal() {
  NiceModal.register("add-app-modal", AddAppModal);
  NiceModal.register("edit-app-modal", EditAppModal);
  NiceModal.register("settings-modal", SettingsModal);
}
