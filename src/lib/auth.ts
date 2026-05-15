import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Profile, Rol } from "./types";

export async function getProfileOrRedirect(): Promise<Profile> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !profile) redirect("/login");
  return profile as Profile;
}

export async function requireRol(allowed: Rol[]): Promise<Profile> {
  const profile = await getProfileOrRedirect();
  if (!allowed.includes(profile.rol)) {
    redirect(profile.rol === "cliente" ? "/cliente/dashboard" : "/dashboard");
  }
  return profile;
}
