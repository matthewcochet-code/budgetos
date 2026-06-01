"use server";

import { createServerClient } from "@/lib/supabase/server";
const supabase = createServerClient();
import { revalidatePath } from "next/cache";
import { z } from "zod";

const TagSchema = z.object({
  name: z.string().min(1).max(30),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

async function getUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return { supabase, user };
}

export async function getTags() {
  const { supabase, user } = await getUser();
  const { data } = await supabase
    .from("tags")
    .select("*")
    .eq("user_id", user.id)
    .order("name");
  return data ?? [];
}

export async function createTag(input: z.infer<typeof TagSchema>) {
  const { supabase, user } = await getUser();
  const data = TagSchema.parse(input);
  const { data: tag, error } = await supabase
    .from("tags")
    .insert({ ...data, user_id: user.id })
    .select()
    .single();
  if (error) throw error;
  revalidatePath("/");
  return tag;
}

export async function deleteTag(tagId: string) {
  const { supabase, user } = await getUser();
  await supabase.from("tags").delete().eq("id", tagId).eq("user_id", user.id);
  revalidatePath("/");
}

export async function setTransactionTags(transactionId: string, tagIds: string[]) {
  const { supabase, user } = await getUser();
  await supabase.from("transaction_tags").delete().eq("transaction_id", transactionId);
  if (tagIds.length > 0) {
    await supabase.from("transaction_tags")
      .insert(tagIds.map((tag_id) => ({ transaction_id: transactionId, tag_id })));
  }
  revalidatePath("/expenses");
}