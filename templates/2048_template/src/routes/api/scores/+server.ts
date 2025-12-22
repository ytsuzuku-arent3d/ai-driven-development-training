import { json } from '@sveltejs/kit';
import { PrismaClient } from '@prisma/client';

// Prismaクライアントのシングルトンインスタンス
const prisma = globalThis.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
	globalThis.prisma = prisma;
}

/** @type {import('./$types').RequestHandler} */
export async function GET() {
	try {
		// 上位5位のランキングを取得（pointsの降順）
		const topScores = await prisma.score.findMany({
			orderBy: {
				points: 'desc'
			},
			take: 5
		});

		return json(topScores);
	} catch (error) {
		console.error('Error fetching scores:', error);
		return json({ error: 'Failed to fetch scores' }, { status: 500 });
	}
}

/** @type {import('./$types').RequestHandler} */
export async function POST({ request }) {
	try {
		const { player, points } = await request.json();

		// バリデーション
		if (!player || typeof player !== 'string' || player.trim() === '') {
			return json({ error: 'Player name is required' }, { status: 400 });
		}

		if (typeof points !== 'number' || points < 0) {
			return json({ error: 'Points must be a non-negative number' }, { status: 400 });
		}

		// スコアを登録
		const score = await prisma.score.create({
			data: {
				player: player.trim(),
				points: points
			}
		});

		return json(score, { status: 201 });
	} catch (error) {
		console.error('Error creating score:', error);
		return json({ error: 'Failed to create score' }, { status: 500 });
	}
}
