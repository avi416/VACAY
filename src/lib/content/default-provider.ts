// The default provider: nothing is managed, the site shows the in-code content (architecture-E4 §4).
import { ContentError, type ContentRepository } from "./repository";

export const defaultProvider: ContentRepository = {
  name: "default",
  writable: false,
  get: async () => null,
  put: async () => {
    throw new ContentError("read_only");
  },
};
