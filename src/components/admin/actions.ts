// THE swap point for the admin actions: the Server Actions from src/app/admin/actions.ts (E4-09), same names and
// result shapes as contract.ts. The stubs in contract.ts stay for the UI tests only.
import { deleteImage, discardDraft, keepAlive, login, logout, publish, saveDraft, uploadImage } from "@/app/admin/actions";
import type { AdminActions, LoginAction } from "./contract";

export const adminActions: AdminActions = { saveDraft, publish, discardDraft, uploadImage, deleteImage, logout, keepAlive };
export const loginAction: LoginAction = login;
