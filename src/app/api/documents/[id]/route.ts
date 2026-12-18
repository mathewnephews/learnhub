import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { getViewer } from "@/lib/auth";
import { loadFile } from "@/lib/files";

/** Serves a provider document to Upwise admins and to the provider that uploaded it. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return new Response("Not found", { status: 404 });
  const [doc] = await db.select().from(s.providerDocuments).where(eq(s.providerDocuments.id, Number(id)));
  const allowed = doc && (viewer.role === "admin" || (viewer.role === "provider" && viewer.providerId === doc.providerId));
  if (!allowed || !doc.fileKey) return new Response("Not found", { status: 404 });
  const file = await loadFile(doc.fileKey);
  return new Response(new Uint8Array(file.body), {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": `inline; filename="${(doc.fileName ?? "document").replace(/[^\w.\- ]/g, "_")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
