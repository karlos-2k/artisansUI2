/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

/**
 * Artisans - Login Activity domain models
 */
export interface UserRef {
  id: number;
  username?: string | null;
  email?: string | null;
}

export interface LoginActivity {
  id: number;
  user?: UserRef | number | null;
  status: string;
  /** ISO-8601 timestamp */
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number; // current page index (0-based)
  size: number; // page size
}

export interface ArtisanProfile {
  id?: number | null;
  user?: UserRef | number | null;
  bio: string;
  instagramLink: string;
  photoUrl: string;
  coverUrl?: string | null;
  location?: string | null;
  email?: string | null;
  phone?: string | null;
  skills?: string[] | null;
}

export type MediaType = "photo" | "video";

export interface ArtisanUpload {
  id: number;
  type: MediaType;
  url: string;
  thumbnailUrl?: string | null;
  createdAt: string; // ISO
  title?: string | null;
  description?: string | null;
  isProfilePhoto?: boolean | null;
  isCoverPhoto?: boolean | null;
}

export interface ArtisanPublicProfile extends ArtisanProfile {
  totalUploads?: number;
}

export interface ArtisanStats {
  posts: number;
  followers: number;
  following: number;
}
