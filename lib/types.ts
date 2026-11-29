// Shared contract between the data layer, the lock screen and the UI.

export const CATEGORIES = ["Notes", "Links", "Credentials", "Codes", "Personal"] as const;
export type Category = (typeof CATEGORIES)[number];

// Vercel rejects request bodies over 4.5 MB, so one 4 MB file plus form overhead is the ceiling.
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

// File types the browser may display in place; everything else downloads.
export const INLINE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp", "application/pdf"];

export type VaultFile = {
  id: string;
  name: string;
  mime: string;
  size: number; // bytes
};

export type VaultItem = {
  id: string;
  title: string;
  category: Category;
  content: string;
  tags: string[];
  is_pinned: boolean;
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
  files: VaultFile[];
};

export type ItemInput = {
  title: string;
  category: Category;
  content: string;
  tags: string[];
};
