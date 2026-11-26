import { NextRequest } from "next/server";
import { GET as maintenanceGet, POST as maintenancePost } from "../daily-maintenance/route";

export async function GET(request: NextRequest) {
  return maintenanceGet(request);
}

export async function POST(request: NextRequest) {
  return maintenancePost(request);
}
