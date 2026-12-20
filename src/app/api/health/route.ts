import { connection } from "next/server";
import { databaseConfigured, googleOAuthConfigured, isHostedRuntime } from "@/lib/env";
import { json } from "@/lib/http";

export async function GET() {
  await connection();
  return json({
    ok: true,
    hosted: isHostedRuntime(),
    databaseConfigured: databaseConfigured() || !isHostedRuntime(),
    googleConfigured: googleOAuthConfigured(),
  });
}
