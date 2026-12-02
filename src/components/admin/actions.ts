// THE swap point for the admin actions: the Server Actions from src/app/admin/actions.ts (E4-09), same names and
// result shapes as contract.ts. The stubs in contract.ts stay for the UI tests only.
import { deleteImage, deleteVideo, discardDraft, finishVideoUpload, keepAlive, listVersions, login, logout, publish, restoreVersion, saveDraft, uploadImage, uploadVideoPiece } from "@/app/admin/actions";
import type { AdminActions, LoginAction } from "./contract";

export const adminActions: AdminActions = { saveDraft, publish, discardDraft, uploadImage, deleteImage, uploadVideoPiece, finishVideoUpload, deleteVideo, logout, keepAlive, listVersions, restoreVersion };
export const loginAction: LoginAction = login;
