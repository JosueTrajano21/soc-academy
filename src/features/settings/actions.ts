"use server";

import { revalidatePath } from "next/cache";
import { updateProfileSchema } from "@/features/settings/schemas";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface UpdateProfileState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: {
    displayName?: string;
    roleTitle?: string;
  };
}

export async function updateProfileAction(
  _prevState: UpdateProfileState,
  formData: FormData,
): Promise<UpdateProfileState> {
  const parsed = updateProfileSchema.safeParse({
    displayName: formData.get("displayName"),
    roleTitle: formData.get("roleTitle"),
  });

  if (!parsed.success) {
    const fieldErrors: UpdateProfileState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "displayName" && !fieldErrors.displayName) {
        fieldErrors.displayName = issue.message;
      }
      if (key === "roleTitle" && !fieldErrors.roleTitle) {
        fieldErrors.roleTitle = issue.message;
      }
    }

    return {
      status: "error",
      message: "Revise os campos destacados antes de salvar.",
      fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      status: "error",
      message: "Sessão expirada. Faça login novamente para atualizar seu perfil.",
    };
  }

  const { data: updatedRows, error: updateError } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.displayName,
      role_title: parsed.data.roleTitle,
    })
    .eq("id", user.id)
    .select("id");

  if (updateError || !updatedRows || updatedRows.length === 0) {
    return {
      status: "error",
      message: "Não foi possível salvar as alterações do perfil. Tente novamente.",
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/configuracoes");

  return {
    status: "success",
    message: "Perfil atualizado com sucesso no banco de dados.",
  };
}
