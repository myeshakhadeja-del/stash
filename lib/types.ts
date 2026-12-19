// Shared contract between the data layer, the lock screen and the UI.

export const CATEGORIES = ["Notes", "Links", "Credentials", "Codes", "Personal"] as const;
export type Category = (typeof CATEGORIES)[number];

// Folders. New items land in "Unsorted" and get moved later, if ever.
export const BUCKETS = ["Unsorted", "School", "Study", "Ideas", "Personal"] as const;
export type Bucket = (typeof BUCKETS)[number];
export const bucketLabel = (bucket: Bucket) => (bucket === "Unsorted" ? "Unsorted Pile" : bucket);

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
  bucket: Bucket;
  due_on: string | null; // YYYY-MM-DD in the owner's local time; set = a "Don't Forget" item
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
  files: VaultFile[];
};

export type ItemInput = {
  title: string;
  category: Category;
  content: string;
  tags: string[];
  bucket: Bucket;
  due_on: string | null;
};
