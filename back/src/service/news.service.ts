import { prisma } from "../db";
import { broadcast } from "./sse.service";

const withAuthor = { author: { select: { id: true, username: true } } };

export function listNews() {
  return prisma.news.findMany({ orderBy: { createdAt: "desc" }, include: withAuthor });
}

export async function createNews(title: string, content: string, authorId: number) {
  const news = await prisma.news.create({
    data: { title, content, authorId },
    include: withAuthor,
  });
  broadcast("news", news);
  return news;
}
