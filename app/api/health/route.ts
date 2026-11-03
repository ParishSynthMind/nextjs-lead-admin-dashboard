import { dataSource } from "@/lib/repo";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ ok: true, dataSource: dataSource() });
}
