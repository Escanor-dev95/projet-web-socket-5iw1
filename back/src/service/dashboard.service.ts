import { prisma } from "../db";
import { countConnectedUsers, sendToAdmins } from "./sse.service";

export async function sendDashboard() {
  const lots = await prisma.lot.findMany({
    where: { status: "OPEN" },
    orderBy: { endsAt: "asc" },
    select: { id: true, title: true, currentPrice: true, endsAt: true },
  });

  sendToAdmins("dashboard", {
    connectedUsers: countConnectedUsers(),
    lots: lots.map((lot) => ({ ...lot, bidders: 0 })),
  });
}
