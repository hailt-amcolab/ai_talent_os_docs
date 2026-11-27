import { z } from 'zod'
import type { TaskDef } from './define.ts'

// Today's news and topics for the morning themes (要件定義書 0.3 §2-4-4 「AI が作るもの」: 世の中の話題・ニュースは、AI の Web 検索の機能で調べる).
// ONE run per Japan date, shared by every Talent (CR-05 / Q&A No.38, KS 確認16): no Talent data in this prompt.
export type DailyTrendsInput = { date: string; weekday: string }
const Trends = z.object({
  items: z.array(z.object({ title: z.string().min(1).max(60), summary: z.string().min(1).max(200), url: z.string().min(8).max(500), source: z.string().min(1).max(80) })).max(10),
})
export type DailyTrends = z.infer<typeof Trends>
export type TrendItem = DailyTrends['items'][number]

export const dailyTrends: TaskDef<DailyTrendsInput, DailyTrends> = {
  // v2 (live run 27/11): reasoning 'low', larger output budget, at most 2 searches — v1 spent all 1500 tokens on reasoning.
  name: 'daily_trends', prompt: { key: 'task.daily_trends', version: 2 }, maxOutputTokens: 4000, reasoningEffort: 'low', output: Trends,
  tools: [{ type: 'web_search', search_context_size: 'low', user_location: { type: 'approximate', country: 'JP', timezone: 'Asia/Tokyo' } }],
  toolChoice: 'required', include: ['web_search_call.action.sources'],
  instructions: () => [
    'あなたはAI育成OSのリサーチ担当です。指定の日付に日本で話題になっていること、ニュース、季節の行事・記念日を Web 検索で調べます。',
    'タレントが今日 Instagram・TikTok・YouTube に投稿するテーマのヒントになるものを最大10件、日本語で書きます。titleは短く、summaryは1〜2文です。',
    '検索は2回までにします。url は実際に検索結果で開いたページの URL、source は媒体名です。検索で確認できなかったことは書きません。',
    // ponytail: internal default, not a client rule yet; move to the AI instructions (theme_suggestions) once Adesso decides.
    '事件・事故・災害・政治、特定の個人への批判は含めません。',
  ].join('\n'),
  input: ({ date, weekday }) => `日付: ${date}(${weekday}) 日本時間`,
}
