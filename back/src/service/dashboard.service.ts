import { prisma } from "../db";
import { roomParticipants } from "../socket";
import { countConnectedUsers, sendToAdmins } from "./sse.service";

function countBidders(lotId: number) {
  const participants = [...roomParticipants(`lot:${lotId}`).values()];
  return participants.filter((user) => user.role === "USER").length;
}

export async function sendDashboard() {
  const lots = await prisma.lot.findMany({
    where: { status: "OPEN" },
    orderBy: { endsAt: "asc" },
    select: { id: true, title: true, currentPrice: true, endsAt: true },
  });

  sendToAdmins("dashboard", {
    connectedUsers: countConnectedUsers(),
    lots: lots.map((lot) => ({ ...lot, bidders: countBidders(lot.id) })),
  });
}
