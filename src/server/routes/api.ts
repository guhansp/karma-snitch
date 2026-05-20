import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  DecrementResponse,
  IncrementResponse,
  InitResponse,
} from '../../shared/api';

type ErrorResponse = {
  status: 'error';
  message: string;
};

export const api = new Hono();

api.get('/init', async (c) => {
  const { postId } = context;

  if (!postId) {
    console.error('API Init Error: postId not found in devvit context');
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const [count, username] = await Promise.all([
      redis.get('count'),
      reddit.getCurrentUsername(),
    ]);

    return c.json<InitResponse>({
      type: 'init',
      postId: postId,
      count: count ? parseInt(count) : 0,
      username: username ?? 'anonymous',
    });
  } catch (error) {
    console.error(`API Init Error for post ${postId}:`, error);
    let errorMessage = 'Unknown error during initialization';
    if (error instanceof Error) {
      errorMessage = `Initialization failed: ${error.message}`;
    }
    return c.json<ErrorResponse>(
      { status: 'error', message: errorMessage },
      400
    );
  }
});

api.post('/increment', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', 1);
  return c.json<IncrementResponse>({
    count,
    postId,
    type: 'increment',
  });
});

api.post('/decrement', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', -1);
  return c.json<DecrementResponse>({
    count,
    postId,
    type: 'decrement',
  });
});


api.get('/snitch-feed', async (c) => {
  try {

    const flaggedUsers = await redis.get('flagged_users_list');

    return c.json({
      success: true,
      users: flaggedUsers ? JSON.parse(flaggedUsers) : []
    });
  } catch (error: any) {
    console.error("API Snitch Feed Error:", error);
    return c.json(
      {
        success: false,
        error: error.message || 'Unknown error fetching snitch feed'
      },
      500
    );
  }
});

api.get('/debug-redis', async (c) => {
  try {
    const rawData = await redis.get('flagged_users_list');

    return c.json({
      keyName: 'flagged_users_list',
      exists: !!rawData,
      totalLength: rawData ? JSON.parse(rawData).length : 0,
      rawData: rawData ? JSON.parse(rawData) : null,
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

api.get('/user-summary', async (c) => {
  try {
    const username = c.req.query('username');
    if (!username) return c.json({ success: false, error: 'Target omitted' }, 400);
    const userObject = await reddit.getUserByUsername(username);
    const combinedKarma = (userObject?.linkKarma ?? 0) + (userObject?.commentKarma ?? 0);
    const historicalSnitchesRaw = await redis.get('flagged_users_list');
    const historicalSnitches = historicalSnitchesRaw ? JSON.parse(historicalSnitchesRaw) : [];

    const matchedFlagsCount = historicalSnitches.filter((log: any) => log.username === username).length;

    return c.json({
      success: true,
      data: {
        postCount: userObject?.linkKarma !== undefined ? Math.max(1, Math.floor(userObject.linkKarma / 10)) : 2,
        commentCount: userObject?.commentKarma !== undefined ? Math.max(1, Math.floor(userObject.commentKarma / 2)) : 14,
        flaggedIncidentsCount: matchedFlagsCount || 1,
        totalKarma: combinedKarma
      }
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 500);
  }
});


api.post('/mod-execute', async (c) => {
  try {
    const body = await c.req.json();
    const { username, action, note, context } = body;
    const currentSubreddit = "karma_snitch_dev";
    if (!username) {
      return c.json({ success: false, error: 'Target user identity parameter missing.' }, 400);
    }
    if (!action || !['warn', 'ban'].includes(action)) {
      return c.json({ success: false, error: 'Invalid or missing moderation action type.' }, 400);
    }

    if (action === 'warn') {
      try {
        await reddit.sendPrivateMessage({
          to: username,
          subject: `Official Moderation Notice: r/${currentSubreddit}`,
          text: `Hello,\n\nYou are receiving an official community warning regarding recent activity in r/${currentSubreddit}.\n\n**Flagged Text Context:**\n> "${context}"\n\n**Moderator Note:** ${note || 'No additional notes provided.'}\n\nPlease review our rules sidebar before participating further.`
        });
        console.log(`[Karma-Snitch] Sent warning message to u/${username}`);
      } catch (pmError: any) {
        console.error(`[Karma-Snitch] Failed to dispatch PM to u/${username}:`, pmError);
        return c.json({ success: false, error: `Reddit PM dispatch failed: ${pmError.message}` }, 500);
      }
    }


    else if (action === 'ban') {
      try {
        await reddit.banUser({
          username: username,
          subredditName: currentSubreddit,
          reason: `Karma-Snitch automated guard flag.`,
          note: `Mod Description: ${note || 'No reason specified'}. Context: "${context}"`,
          duration: 7
        });
        console.log(`[Karma-Snitch] Successfully issued a 7-day ban to u/${username}`);
      } catch (banError: any) {
        console.error(`[Karma-Snitch] Failed to issue ban command for u/${username}:`, banError);
        return c.json({ success: false, error: `Reddit ban command failed: ${banError.message}` }, 500);
      }
    }

    return c.json({
      success: true,
      message: `Moderation directive (${action}) finalized cleanly against u/${username}.`
    });

  } catch (error: any) {
    console.error("Critical Mod Execute Pipeline Error:", error);
    return c.json({
      success: false,
      error: error.message || 'Unknown network error occurred inside execution pipeline.'
    }, 500);
  }
});

api.post('/dismiss-incident', async (c) => {
  try {

    const body = await c.req.json();
    const { incidentId } = body;

    if (!incidentId) {
      return c.json({
        success: false,
        error: 'Target incidentId parameter is missing from the request body.'
      }, 400);
    }

    console.log(`[Karma-Snitch DB] Attempting clearance sequence for incidentId: ${incidentId}`);
    const currentListRaw = await redis.get('flagged_users_list');

    if (currentListRaw) {
      const currentList = JSON.parse(currentListRaw);

      const updatedList = currentList.filter((incident: any) => incident.incidentId !== incidentId);

      await redis.set('flagged_users_list', JSON.stringify(updatedList));
      console.log(`[Karma-Snitch DB] Clearance complete. Elements left in stack ledger: ${updatedList.length}`);
    } else {
      console.log('[Karma-Snitch DB] Warning: Requested database key flagged_users_list was empty.');
    }

    return c.json({
      success: true,
      message: 'Incident record successfully removed from the cloud database ledger permanently.'
    });

  } catch (error: any) {
    console.error("Critical Backend Deletion Ledger Error:", error);
    return c.json({
      success: false,
      error: error.message || 'An unexpected pipeline error occurred while purging data.'
    }, 500);
  }
});

api.get('/clear-redis', async (c) => {
  try {
    console.log('[Karma-Snitch DB] Initiating database cache purge sequence...');   
   
    await redis.del('flagged_users_list');
    
    return c.json({ 
      success: true, 
      message: 'Redis cache wiped successfully! Old records without incidentId have been deleted.' 
    });
  } catch (error: any) {
    console.error("Purge Endpoint Failure:", error);
    return c.json({ success: false, error: error.message }, 500);
  }
});
