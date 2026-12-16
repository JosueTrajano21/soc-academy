import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database.types";

export type UserProfile = Tables<"profiles">;

export interface AuthenticatedContext {
  userId: string;
  email: string;
  profile: UserProfile;
}

export function sanitizeNextPath(nextPath: string | null | undefined): string {
  if (!nextPath) return "/";
  const trimmed = nextPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("\r") ||
    trimmed.includes("\n")
  ) {
    return "/";
  }
  return trimmed;
}

export async function getAuthenticatedApiUser(): Promise<AuthenticatedContext | null> {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || !user.email) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email,
    profile,
  };
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedContext> {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || !user.email) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    redirect("/login");
  }

  return {
    userId: user.id,
    email: user.email,
    profile,
  };
}
