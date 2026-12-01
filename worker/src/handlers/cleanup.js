// worker/src/handlers/cleanup.js

export async function cleanupExpiredGifts(env) {
  const now = Math.floor(Date.now() / 1000);

  let deleted = 0;

  // Process at most 500 expired gifts per execution.
  for (let batch = 0; batch < 5; batch++) {
    const { results = [] } = await env.DB.prepare(`
      SELECT id, audio_key
      FROM gifts
      WHERE expires_at <= ?
      ORDER BY expires_at
      LIMIT 100
    `)
      .bind(now)
      .all();

    if (results.length === 0) break;

    for (const gift of results) {
      try {
        // Delete the private music file first.
        await env.AUDIO_BUCKET.delete(gift.audio_key);

        // Delete database record only after R2 deletion succeeds.
        await env.DB.prepare(`
          DELETE FROM gifts
          WHERE id = ? AND expires_at <= ?
        `)
          .bind(gift.id, now)
          .run();

        deleted++;
      } catch (error) {
        console.error(
          `Cleanup failed for gift ${gift.id}:`,
          error
        );
      }
    }
  }

  console.log(`Expired gifts deleted: ${deleted}`);

  return deleted;
}