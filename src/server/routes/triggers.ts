import { Hono } from 'hono';
import type { OnAppInstallRequest, TriggerResponse } from '@devvit/web/shared';
import { context, redis, reddit } from '@devvit/web/server';
import { createPost } from '../core/post';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    const post = await createPost();
    const input = await c.req.json<OnAppInstallRequest>();

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `Post created in subreddit ${context.subredditName} with id ${post.id} (trigger: ${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to create post',
      },
      400
    );
  }
});


triggers.post('/on-comment-submit', async (c) => {
  try {
    console.log('[Karma-Snitch] Received on-comment-submit trigger');
    const body = await c.req.json();

    const comment = body.comment;
    const authorName = body.author?.username || body.author?.name || comment?.author;

    if (!authorName || authorName === 'AutoModerator') {
      return c.json({ status: 'ignored' });
    }

    const user = await reddit.getUserByUsername(authorName);
    const commentKarma = user?.commentKarma ?? 0;

    if (commentKarma < 10) {
      const currentListRaw = await redis.get('flagged_users_list');
      const currentList = currentListRaw ? JSON.parse(currentListRaw) : [];

      const currentTimestamp = Date.now();
      const newIncidentReport = {
        incidentId: `${authorName}_${currentTimestamp}`,
        username: authorName,
        reason: 'Low Comment Karma Alert',
        karma: commentKarma,
        timestamp: currentTimestamp,
        commentBody: comment?.body || 'No comment body text'
      };
      currentList.unshift(newIncidentReport);


      await redis.set('flagged_users_list', JSON.stringify(currentList.slice(0, 50)));
      console.log(`[Karma-Snitch] Flagged u/${authorName} with ${commentKarma} karma. ID generated: ${newIncidentReport.incidentId}`);
    }

    return c.json({ status: 'success' });
  } catch (error: any) {
    console.error('Trigger Handler Error:', error);
    return c.json({ status: 'error', message: error.message }, 500);
  }
});